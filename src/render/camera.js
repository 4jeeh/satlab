import { PerspectiveCamera, Vector3, Quaternion, Spherical } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DEG, EARTH_RADIUS_KM } from '../physics/orbitalMechanics.js';

const START = new Vector3().setFromSphericalCoords(1, 73 * DEG, 76 * DEG);
const CHASE = new Vector3(-.79, .22, .61).normalize();

export function createCamera(canvas, frame, state) {
  const camera = new PerspectiveCamera(30, 1, .002, 150);
  const rig = new PerspectiveCamera();
  const controls = new OrbitControls(rig, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = .12;
  controls.rotateSpeed = .65;
  const target = new Vector3();
  const direction = new Vector3();
  const former = new Vector3();
  const next = new Vector3();
  const arc = new Quaternion();
  const identity = new Quaternion();
  const startRotation = new Quaternion();
  const polar = new Spherical();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let transition = 1;
  let startDistance = 0;
  let span = 1;
  let defaultDistance = 0;
  let width, height, bounds;
  let previousSize = 0;

  function fit() {
    const r = state.orbit.radius / EARTH_RADIUS_KM;
    const aspect = bounds.width / bounds.height;
    const padding = aspect < .9 ? 1.04 : 1.19;
    const verticalExtent = Math.max(.8, 1.13 * state.orbit.sinI);
    const halfHeight = Math.max(1.22, r * verticalExtent, (r * padding) / aspect);
    const extent = Math.max(1, 1 / aspect);
    const tan = Math.tan(15 * DEG) * extent;
    camera.fov = 2 * Math.atan(tan * height / bounds.height) / DEG;
    camera.setViewOffset(width, height, width / 2 - bounds.left - bounds.width / 2,
      height / 2 - bounds.top - bounds.height / 2, width, height);
    camera.updateProjectionMatrix();
    const tracking = state.focus === 'satellite';
    const distance = tracking ? (span * 1.12) / (tan * Math.min(1, aspect)) : halfHeight / tan;
    if (defaultDistance) rig.position.multiplyScalar(distance / defaultDistance);
    defaultDistance = distance;
    controls.minDistance = tracking ? span * .69 : 1.22;
    controls.maxDistance = Math.max(defaultDistance * 2, 8);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    bounds = frame.getBoundingClientRect();
    fit();
  }

  function reset(animate = true) {
    fit();
    startRotation.copy(camera.quaternion);
    startDistance = camera.position.length();
    former.copy(camera.position).normalize();
    transition = animate && !reduce.matches ? 0 : 1;
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    rig.position.copy(state.focus === 'satellite' ? CHASE : START).multiplyScalar(defaultDistance);
    controls.update();
  }

  function update(satellite, dt) {
    if (previousSize !== satellite.scale.x) {
      previousSize = satellite.scale.x;
      span = previousSize * 8.1;
      fit();
    }
    controls.update();
    target.set(0, 0, 0);
    direction.copy(rig.position);
    if (state.focus === 'satellite') {
      direction.applyQuaternion(satellite.quaternion);
      target.copy(satellite.position);
      // Keep the sightline above the local horizon when circling the spacecraft.
      next.copy(target).normalize();
      const projection = direction.dot(next);
      if (projection < 0) direction.addScaledVector(next, -2 * projection);
    }
    camera.position.copy(target).add(direction);
    camera.lookAt(target);
    if (bounds.width / bounds.height < .9 && state.focus === 'earth') camera.rotateZ(-17 * DEG);
    if (transition < 1) {
      transition = Math.min(1, transition + dt / 750);
      const t = transition * transition * (3 - 2 * transition);
      const length = camera.position.length();
      next.copy(camera.position).normalize();
      arc.setFromUnitVectors(former, next).slerp(identity, 1 - t);
      camera.position.copy(former).applyQuaternion(arc).multiplyScalar(startDistance * (1 - t) + length * t);
      camera.quaternion.slerp(startRotation, 1 - t);
    }
    camera.updateMatrixWorld();
  }

  function rotate(dx, dy) {
    polar.setFromVector3(rig.position);
    polar.theta += dx * .12;
    polar.phi += dy * .12;
    polar.makeSafe();
    rig.position.setFromSpherical(polar);
  }

  resize();
  reset(false);
  return {
    camera, update, reset, resize, rotate, fit,
    get bounds() { return bounds; },
    zoom(factor) { rig.position.multiplyScalar(factor); },
    dispose() { controls.dispose(); },
  };
}
