import { DEG, groundTrack } from '../physics/orbitalMechanics.js';

const number = (n, digits) => n.toFixed(digits).replace('.', ',');
function coordinate(value, positive, negative) {
  return number(Math.abs(value), 2) + '° ' + (value < 0 ? negative : positive);
}

function formatTime(seconds) {
  return [seconds / 3600, seconds / 60 % 60, seconds % 60]
    .map(value => String(Math.floor(value)).padStart(2, '0')).join(':');
}

export function createTelemetry(state) {
  const nodes = Object.fromEntries([...document.querySelectorAll('[id]')].map(node => [node.id, node]));
  const map = nodes.map;
  const ctx = map.getContext('2d');
  const land = new Image();
  land.src = import.meta.env.BASE_URL + 'maps/land.webp';
  const { width, height } = map;
  const x = lon => (lon + 180) / 360 * width;
  const y = lat => (90 - lat) / 180 * height;

  function put(id, text) {
    if (nodes[id].textContent !== text) nodes[id].textContent = text;
  }

  const track = [];
  function drawTrack(sample) {
    groundTrack(state.orbit, state.phase, state.rotation, 360, track);
    ctx.clearRect(0, 0, width, height);
    if (land.naturalWidth) ctx.drawImage(land, 0, 0, width, height);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#b9d9ef28';
    ctx.beginPath();
    for (let lon = -120; lon <= 120; lon += 60) {
      ctx.moveTo(x(lon), 0);
      ctx.lineTo(x(lon), height);
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.moveTo(0, y(lat));
      ctx.lineTo(width, y(lat));
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#3adbab';
    let last = track[0];
    for (const point of track) {
      if (Math.abs(point.lon - last.lon) >= 179.99) ctx.moveTo(x(point.lon), y(point.lat));
      else ctx.lineTo(x(point.lon), y(point.lat));
      last = point;
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x(sample.lon), y(sample.lat), 8, 0, Math.PI * 2);
    ctx.fillStyle = '#10b981';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  }

  let lastOrbit;
  let lastTrack = -Infinity;
  let lastPaint = -Infinity;
  function paint(now, sample, force = false) {
    const { orbit } = state;
    const changed = lastOrbit !== orbit;
    if (changed) {
      lastOrbit = orbit;
      put('regime', orbit.height < 2000 ? 'Orbit Bumi rendah' :
        orbit.height < 35793 ? 'Orbit Bumi menengah' : 'Orbit Bumi tinggi');
      put('velocity', number(orbit.speed, 2));
      put('period', number(orbit.period / 60, 1));
      put('radius', number(orbit.radius, 0) + ' km');
    }
    if (!changed && !force && now - lastPaint < 100) return;
    lastPaint = now;
    if (!changed && !force && state.paused && lastTrack >= landReady) return;
    put('elapsed', formatTime(state.elapsed));
    if (nodes.instruments.hidden) return;
    put('location', coordinate(sample.lat, 'LU', 'LS') + ' · ' + coordinate(sample.lon, 'BT', 'BB'));
    if (nodes.advanced.open) {
      put('phase', number(state.phase / DEG, 2) + '°');
      put('position', [sample.x, sample.y, sample.z].map(v => number(v, 1)).join(' · '));
      put('vector', [sample.vx, sample.vy, sample.vz].map(v => number(v, 3)).join(' · '));
    }
    if (changed || force || (now - lastTrack > 250 && (!state.paused || lastTrack < landReady))) {
      drawTrack(sample);
      lastTrack = now;
    }
  }
  let landReady = 0;
  land.onload = () => { landReady = performance.now(); };
  return { paint, fps(value) { put('val-fps', number(value, 1) + ' fps'); } };
}
