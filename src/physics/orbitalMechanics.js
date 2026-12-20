export const EARTH_RADIUS_KM = 6371;
export const EARTH_MU_KM3_S2 = 398600.4418;
export const SIDEREAL_DAY = 86164.09054;
export const TURN = Math.PI * 2;
export const DEG = Math.PI / 180;
export const EARTH_RATE = TURN / SIDEREAL_DAY;

export function wrap(angle) {
  return ((angle % TURN) + TURN) % TURN;
}

export function circularOrbit(height, inclination) {
  if (!Number.isFinite(height) || height < 0 || !Number.isFinite(inclination)
    || inclination < 0 || inclination > 180) {
    throw new RangeError('Periksa ketinggian dan inklinasi orbit.');
  }
  const radius = EARTH_RADIUS_KM + height;
  const speed = Math.sqrt(EARTH_MU_KM3_S2 / radius);
  const rate = speed / radius;
  return {
    height, inclination, radius, speed, rate, period: TURN / rate,
    sinI: Math.sin(inclination * DEG), cosI: Math.cos(inclination * DEG),
  };
}

// ECI tangan kanan, +Z utara dan +X simpul naik. Hanya target keluaran yang ditulis.
export function sampleOrbit(orbit, phase, rotation, out = {}) {
  const { radius, speed, sinI, cosI } = orbit;
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  out.x = radius * c;
  out.y = radius * s * cosI;
  out.z = radius * s * sinI;
  out.vx = -speed * s;
  out.vy = speed * c * cosI;
  out.vz = speed * c * sinI;
  out.lat = Math.asin(s * sinI) / DEG;
  out.lon = (wrap(Math.atan2(out.y, out.x) - rotation + Math.PI) - Math.PI) / DEG;
  return out;
}

export function groundTrack(orbit, phase, rotation, steps, out = []) {
  const drift = orbit.period * EARTH_RATE;
  for (let i = 0; i <= steps; i++) {
    out[i] = sampleOrbit(orbit, phase + TURN * i / steps, rotation + drift * i / steps, out[i]);
  }
  out.length = steps + 1;
  return out;
}
