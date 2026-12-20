import {
  BoxGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, LatheGeometry,
  Mesh, MeshStandardMaterial, SphereGeometry, Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const silver = 0xd0d8e0;
const gold = 0xedaf4a;
const carbon = 0x242a33;

export function createSatellite() {
  const parts = [];
  function add(geometry, tint, x, y, z, tilt = 0) {
    geometry.translate(x, y, z);
    geometry.rotateY(tilt);
    const color = new Color(tint);
    const count = geometry.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    parts.push(geometry);
  }
  function box(w, h, d, ...args) {
    add(new BoxGeometry(w, h, d), ...args);
  }
  function barrel(radius, length, tint, x, y, z) {
    add(new CylinderGeometry(radius, radius, length, 20).rotateX(Math.PI / 2), tint, x, y, z);
  }
  box(1.18, 1.05, 1.18, gold, 0, 0, 0);
  box(1.22, 1.08, .12, silver, 0, 0, .58);
  box(1.24, 1.08, .18, carbon, 0, 0, -.58);
  for (let i = -2; i <= 2; i++) {
    box(1.2, 1.06, .027, 0xb98031, 0, 0, i * .18);
  }
  for (const sign of [-1, 1]) {
    box(.095, 1.06, 1.14, silver, sign * .52, 0, 0);
    box(.14, .76, .14, silver, 0, sign * .87, 0);
    box(.36, .14, .35, carbon, 0, sign * .63, 0);
    for (let j = 0; j < 3; j++) {
      const y = sign * (1.5 + j * 1.03);
      const tilt = -.64;
      box(1.36, 1, .048, 0x9eaabc, 0, y, 0, tilt);
      box(1.31, .95, .052, 0x203e84, 0, y, 0, tilt);
      for (let k = -3; k <= 3; k++) {
        box(.009, .95, .055, 0x7494cf, k * .166, y, 0, tilt);
      }
      for (let k = -1; k <= 1; k++) {
        box(1.31, .012, .056, 0x91a9dd, 0, y + k * .239, 0, tilt);
      }
    }
  }
  barrel(.35, .18, silver, 0, 0, .72);
  barrel(.29, .1, carbon, 0, 0, .85);
  barrel(.19, .015, 0x456590, 0, 0, .91);
  barrel(.25, .23, 0x697282, 0, 0, -.78);
  box(.68, .07, .08, silver, -.84, 0, .2);
  const profile = Array.from({ length: 12 }, (_, i) => new Vector2(.04 * i, .0018 * i * i));
  add(new LatheGeometry(profile, 32).rotateX(Math.PI / 2), 0xf6f7fa, -.7, 0, .28, -.67);
  barrel(.025, .52, carbon, -.88, 0, .06);
  add(new SphereGeometry(.07, 12, 8), gold, -.70, 0, .75, -.67);
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return new Mesh(geometry, new MeshStandardMaterial({
    vertexColors: true, metalness: .24, roughness: .46, side: DoubleSide,
  }));
}
