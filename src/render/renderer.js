import {
  AmbientLight, DirectionalLight, Matrix4, NeutralToneMapping, Scene, Vector3, WebGLRenderer,
} from 'three';
import { EARTH_RADIUS_KM } from '../physics/orbitalMechanics.js';
import { createOrbitSystem, createStars } from '../scene/createOrbitSystem.js';
import { createPlanet } from '../scene/createPlanet.js';
import { createSatellite } from '../scene/createSatellite.js';
import { createCamera } from './camera.js';

function disposeScene(scene) {
  const resources = new Set();
  scene.traverse(({ geometry, material }) => {
    if (geometry) resources.add(geometry);
    if (!material) return;
    resources.add(material);
    for (const uniform of Object.values(material.uniforms ?? {})) {
      if (uniform.value?.isTexture) resources.add(uniform.value);
    }
  });
  for (const resource of resources) resource.dispose();
}

export async function createRenderer(canvas, frame, tag, state, signal) {
  const gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL 2 tidak tersedia. Aktifkan akselerasi grafis atau coba peramban lain.');
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true });
  renderer.setClearColor(0x050508);
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const sun = new DirectionalLight(0xfff5e7, 3.75);
  sun.position.set(-.08, .56, .82).normalize();
  const fill = new DirectionalLight(0xc5e1ff, 2.3);
  fill.position.set(1, .2, -.45);
  const lens = createCamera(canvas, frame, state);
  const { camera } = lens;
  const orbit = createOrbitSystem();
  const satellite = createSatellite();
  const stars = createStars();
  scene.add(sun, fill, new AmbientLight(0xdce6ff, 1), orbit.root, satellite, stars);
  const resizeObserver = new ResizeObserver(resize);
  function dispose() {
    resizeObserver.disconnect();
    lens.dispose();
    disposeScene(scene);
    renderer.dispose();
  }
  signal.addEventListener('abort', dispose, { once: true });
  // Drop the old GL bindings before Three.js creates a new context cache.
  canvas.addEventListener('webglcontextlost', () => disposeScene(scene), { signal });
  const compact = renderer.capabilities.maxTextureSize < 4096 || Math.min(canvas.clientWidth, canvas.clientHeight) < 600;
  const planet = await createPlanet(sun.position, compact);
  if (signal.aborted) {
    disposeScene(planet.globe);
    signal.throwIfAborted();
  }
  scene.add(planet.globe);
  const radial = new Vector3();
  const tangent = new Vector3();
  const normal = new Vector3();
  const basis = new Matrix4();
  const projected = new Vector3();
  const ray = new Vector3();
  let adaptiveRatio = 1.5;
  let width, height;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const cap = { auto: adaptiveRatio, low: .8, high: 2 }[state.quality];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, cap));
    renderer.setSize(width, height, false);
    lens.resize();
    const focalLength = height / (2 * Math.tan(camera.fov * Math.PI / 360));
    const density = Math.min(1, (focalLength / 1250) ** 2);
    for (const layer of stars.children) {
      layer.geometry.setDrawRange(0, Math.round(layer.geometry.attributes.position.count * density));
    }
  }

  function adapt(fps) {
    if (state.quality !== 'auto') return;
    const previous = adaptiveRatio;
    if (fps < 32) adaptiveRatio = Math.max(.8, Math.min(devicePixelRatio, adaptiveRatio) - .25);
    if (fps > 55) adaptiveRatio = Math.min(1.5, devicePixelRatio, adaptiveRatio + .125);
    if (adaptiveRatio !== previous && Math.min(devicePixelRatio, previous) !== adaptiveRatio) resize();
  }

  function positionLabel() {
    const { position } = satellite;
    const bounds = lens.bounds;
    projected.copy(position).project(camera);
    const x = (projected.x + 1) * width / 2;
    const y = (1 - projected.y) * height / 2;
    ray.subVectors(position, camera.position).normalize();
    const behind = position.dot(ray) > 0 && normal.crossVectors(ray, position).lengthSq() < 1;
    const visible = state.layers.label && state.focus === 'earth' && !behind &&
      Math.abs(projected.z) < 1 && x > bounds.left && x < bounds.right && y > bounds.top && y < bounds.bottom;
    if (tag.hidden === visible) tag.hidden = !visible;
    if (!visible) return;
    const offset = Math.max(32, 0.36 * satellite.scale.x * height * camera.projectionMatrix.elements[5] * 8 /
      camera.position.distanceTo(position));
    const room = bounds.right - x > offset * .73 + 80;
    const left = Math.max(bounds.left, Math.min(bounds.right - 90, room ? x + offset * .73 : x - 30));
    const above = y - (room ? offset * .72 + 16 : offset + 30);
    const top = above >= bounds.top ? above : Math.min(bounds.bottom - 40, y + offset);
    const transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
    if (tag.style.transform !== transform) tag.style.transform = transform;
  }

  let lastOrbit;
  function render(sample, dt) {
    if (lastOrbit !== state.orbit) {
      lastOrbit = state.orbit;
      satellite.scale.setScalar(Math.min(.068, state.orbit.height / EARTH_RADIUS_KM * .67));
      lens.fit();
    }
    satellite.position.set(sample.x, sample.z, -sample.y).divideScalar(EARTH_RADIUS_KM);
    radial.copy(satellite.position).normalize();
    tangent.set(sample.vx, sample.vz, -sample.vy).normalize();
    normal.crossVectors(radial, tangent);
    satellite.quaternion.setFromRotationMatrix(basis.makeBasis(tangent, normal, radial));
    satellite.material.wireframe = state.layers.wire;
    planet.update(state);
    orbit.update(state, satellite, tangent);
    lens.update(satellite, dt);
    stars.position.copy(camera.position);
    positionLabel();
    renderer.render(scene, camera);
  }
  resize();
  resizeObserver.observe(frame);
  window.addEventListener('resize', resize, { signal });
  return { render, adapt, lens, resize };
}
