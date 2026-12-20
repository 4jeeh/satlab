import {
  ArrowHelper, BufferGeometry, Color, Float32BufferAttribute, LineLoop, LineBasicMaterial,
  Vector3, Group, Points, PointsMaterial,
} from 'three';
import { DEG, EARTH_RADIUS_KM, TURN } from '../physics/orbitalMechanics.js';

export function createOrbitSystem() {
  const root = new Group();
  const geometry = new BufferGeometry();
  const points = [];
  const colors = [];
  const faded = new Color(0x388577);
  const bright = new Color(0x61ffbe);
  const color = new Color();
  const segments = 512;
  for (let i = 0; i < segments; i++) {
    const fraction = i / segments;
    const angle = fraction * TURN;
    points.push(Math.cos(angle), 0, -Math.sin(angle));
    color.copy(faded).lerp(bright, fraction ** 2.6);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const track = new LineLoop(geometry, new LineBasicMaterial({ vertexColors: true }));
  const plane = new Group();
  plane.add(track);
  const arrow = new ArrowHelper(new Vector3(1, 0, 0), new Vector3(), 1, 0xf59e0b);
  root.add(plane, arrow);
  return {
    root,
    update(state, satellite, tangent) {
      const r = state.orbit.radius / EARTH_RADIUS_KM;
      plane.visible = state.layers.path;
      plane.rotation.x = state.orbit.inclination * DEG;
      track.rotation.y = state.phase;
      track.scale.setScalar(r);
      arrow.visible = state.layers.vector;
      if (arrow.visible) {
        arrow.position.copy(satellite.position);
        arrow.setDirection(tangent);
        arrow.setLength(satellite.scale.x * 6);
      }
    },
  };
}

export function createStars() {
  const group = new Group();
  let seed = 701;
  function random() {
    seed = Math.imul(seed, 16807) >>> 0;
    return seed / 4294967296;
  }
  for (const [count, size, opacity] of [[36000, 1, .42], [5000, 1.45, .75], [440, 2, .94]]) {
    const geometry = new BufferGeometry();
    const stars = [];
    const colors = [];
    const v = new Vector3();
    for (let i = 0; i < count; i++) {
      v.setFromSphericalCoords(80, Math.acos(1 - 2 * random()), random() * TURN);
      stars.push(v.x, v.y, v.z);
      const b = .17 + random() ** 2 * .8;
      colors.push(b * .82, b * .91, b);
    }
    geometry.setAttribute('position', new Float32BufferAttribute(stars, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    group.add(new Points(geometry, new PointsMaterial({
      vertexColors: true, size, sizeAttenuation: false, transparent: true, opacity, depthWrite: false,
    })));
  }
  return group;
}
