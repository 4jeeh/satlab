import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimulation, advance, setOrbit, resetTime, frameMeter } from '../src/simulation/state.js';
import { wrap, SIDEREAL_DAY } from '../src/physics/orbitalMechanics.js';

function close(a, b) {
  assert.ok(Math.abs(a - b) < 1e-8, a + ' vs ' + b);
}

test('waktu riil tidak dipotong saat frame lambat dan 1× berarti satu detik', () => {
  const s = createSimulation();
  s.speed = 1;
  const phase = s.phase;
  const rotation = s.rotation;
  advance(s, 1000);
  close(s.elapsed, 1);
  close(s.phase, phase + s.orbit.rate);
  close(s.rotation, wrap(rotation + 2 * Math.PI / SIDEREAL_DAY));
  advance(s, (s.orbit.period - 1) * 1000);
  close(s.phase, phase);
});

test('jeda, lanjut, pengali, ganti orbit dan ulang waktu menjaga kontinuitas', () => {
  const s = createSimulation();
  const initial = s.phase;
  s.speed = 60;
  advance(s, 250);
  s.paused = true;
  const saved = { ...s };
  advance(s, 4000);
  assert.deepEqual(s, saved);
  setOrbit(s, 400, 120);
  assert.equal(s.phase, saved.phase);
  s.paused = false;
  s.speed = 300;
  advance(s, 1000);
  close(s.elapsed, 315);
  close(s.phase, saved.phase + 300 * s.orbit.rate);
  resetTime(s);
  close(s.elapsed, 0);
  close(s.phase, initial);
  close(s.orbit.radius, 6771);
});

test('FPS memakai semua milidetik termasuk frame >20 ms dan bisa melebihi 60', () => {
  const read = frameMeter();
  for (let i = 0; i < 9; i++) assert.equal(read(100), null);
  assert.equal(read(100), 10);
  for (let i = 0; i < 124; i++) read(8);
  assert.equal(read(8), 125);
});
