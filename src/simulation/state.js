import { circularOrbit, DEG, EARTH_RATE, wrap } from '../physics/orbitalMechanics.js';

export function resetTime(state) {
  state.elapsed = 0;
  state.phase = 58 * DEG;
  state.rotation = 300 * DEG;
}

export function createSimulation() {
  const state = {
    orbit: circularOrbit(4000, 34), speed: 10, paused: false,
    focus: 'earth', quality: 'auto',
    layers: { clouds: true, path: true, vector: false, wire: false, label: true },
  };
  resetTime(state);
  return state;
}

export function setOrbit(state, height, inclination) {
  state.orbit = circularOrbit(height, inclination);
}

export function advance(state, frameMs) {
  if (state.paused || frameMs <= 0) return;
  const dt = frameMs * state.speed / 1000;
  state.elapsed += dt;
  state.phase = wrap(state.phase + state.orbit.rate * dt);
  state.rotation = wrap(state.rotation + EARTH_RATE * dt);
}

export function frameMeter() {
  let ms = 0;
  let count = 0;
  return (dt) => {
    if (dt <= 0) return null;
    ms += dt;
    count++;
    if (ms < 1000) return null;
    const fps = 1000 * count / ms;
    ms = 0;
    count = 0;
    return fps;
  };
}
