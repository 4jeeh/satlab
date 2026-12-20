import test from 'node:test';
import assert from 'node:assert/strict';
import * as physics from '../src/physics/orbitalMechanics.js';

const { circularOrbit, sampleOrbit, groundTrack, wrap } = physics;
function close(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' vs ' + expected);
}

test('orbit lingkaran 400 km dengan radius Bumi rata-rata', () => {
  const orbit = circularOrbit(400, 51.6);
  close(orbit.radius, 6771);
  close(orbit.speed, 7.6725986484);
  close(orbit.period, 5544.855096, 1e-6);
  close(orbit.rate * orbit.period, 2 * Math.PI);
});

test('orbit lebih tinggi lebih lambat, kemiringan tidak mengubah periode', () => {
  const low = circularOrbit(400, 0);
  const high = circularOrbit(7171, 180);
  close(high.period / low.period, Math.sqrt(8));
  close(high.speed / low.speed, 1 / Math.sqrt(2));
  close(circularOrbit(400, 90).period, low.period);
});

test('posisi dan kecepatan ECI ortogonal, panjang konstan termasuk retrograde', () => {
  for (const inc of [0, 34, 90, 120, 180]) {
    const orbit = circularOrbit(400, inc);
    for (let degree = 0; degree < 360; degree++) {
      const s = sampleOrbit(orbit, degree * Math.PI / 180, 0);
      close(Math.hypot(s.x, s.y, s.z), orbit.radius);
      close(Math.hypot(s.vx, s.vy, s.vz), orbit.speed);
      close(s.x * s.vx + s.y * s.vy + s.z * s.vz, 0);
      assert.ok(s.lon >= -180 && s.lon < 180);
      if (degree === 90) close(s.lat, Math.min(inc, 180 - inc));
      if (degree === 0 && inc > 90) assert.ok(s.vy < 0);
    }
  }
});

test('bujur ECEF bergeser ke barat seiring rotasi Bumi', () => {
  const orbit = circularOrbit(400, 0);
  close(sampleOrbit(orbit, 0, Math.PI / 2).lon, -90);
  close(sampleOrbit(orbit, Math.PI, 0).lon, -180);
  close(wrap(-Math.PI / 2), Math.PI * 1.5);
});

test('jejak satu putaran memperhitungkan pergeseran Bumi termasuk orbit sinkron', () => {
  for (const height of [400, 35793.1696371354]) {
    const orbit = circularOrbit(height, 0);
    const path = groundTrack(orbit, 0, 0, 360);
    assert.equal(path.length, 361);
    close(path[0].lon, 0);
    close(path[90].lon, 90 * (1 - orbit.period / 86164.09054));
    if (height > 30000) for (const point of path) close(point.lon, 0);
    else close(path.at(-1).lon, -360 * orbit.period / 86164.09054);
  }
});

test('masukan di luar domain ditolak', () => {
  for (const [h,i] of [[-100,0], [NaN,60], [Infinity,0], [400,181], [400,-1]]) {
    assert.throws(() => circularOrbit(h,i), RangeError);
  }
});
