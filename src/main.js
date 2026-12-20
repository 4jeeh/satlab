import './styles/telemetry.css';
import './styles/responsive.css';
import { sampleOrbit } from './physics/orbitalMechanics.js';
import { createSimulation, advance, frameMeter } from './simulation/state.js';
import { bindControls } from './ui/controller.js';
import { mountIcons } from './ui/icons.js';
import { createTelemetry } from './ui/telemetry.js';

const status = document.getElementById('status');
const canvas = document.getElementById('satlab-canvas');
const owner = new AbortController();
const { signal } = owner;

function message(text) {
  const retry = document.createElement('button');
  retry.textContent = 'Muat ulang';
  retry.onclick = () => location.reload();
  status.replaceChildren(text, retry);
  status.hidden = false;
}

async function main() {
  mountIcons();
  const state = createSimulation();
  const { createRenderer } = await import('./render/renderer.js');
  signal.throwIfAborted();
  const view = await createRenderer(canvas, document.getElementById('space'),
    document.getElementById('tag'), state, signal);
  const hud = createTelemetry(state);
  const sample = {};
  let meter = frameMeter();
  let lastTick = performance.now();
  let lastFrame;
  let request;
  let lost = false;
  function tick(now) {
    if (!lost && !document.hidden && now > lastTick) {
      advance(state, now - lastTick);
      lastTick = now;
    }
    sampleOrbit(state.orbit, state.phase, state.rotation, sample);
  }
  function sync(action) {
    const now = performance.now();
    tick(now);
    if (action) {
      action();
      sampleOrbit(state.orbit, state.phase, state.rotation, sample);
    }
    hud.paint(now, sample, true);
  }
  function frame(now) {
    const dt = lastFrame === undefined ? 0 : now - lastFrame;
    lastFrame = now;
    tick(now);
    const fps = meter(dt);
    if (fps !== null) {
      hud.fps(fps);
      view.adapt(fps);
    }
    hud.paint(now, sample);
    view.render(sample, dt);
    request = requestAnimationFrame(frame);
  }
  function schedule() {
    cancelAnimationFrame(request);
    lastTick = performance.now();
    lastFrame = undefined;
    meter = frameMeter();
    if (!document.hidden && !lost) request = requestAnimationFrame(frame);
  }
  bindControls(state, view, sync, signal);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    schedule();
    message('Konteks grafis terputus. Menunggu pemulihan…');
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    status.hidden = true;
    view.resize();
    schedule();
  }, { signal });
  document.addEventListener('visibilitychange', schedule, { signal });
  window.addEventListener('pageshow', schedule, { signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(request), { once: true });
  status.hidden = true;
  document.body.dataset.ready = 'true';
  schedule();
}

window.addEventListener('pagehide', event => {
  if (!event.persisted) owner.abort();
}, { signal });
if (import.meta.hot) import.meta.hot.dispose(() => owner.abort());

main().catch(error => {
  if (signal.aborted) return;
  owner.abort();
  document.querySelector('nav').hidden = true;
  for (const node of document.querySelectorAll('aside, .focus, .zoom, #time')) node.hidden = true;
  document.body.classList.add('folded');
  message(error.message ?? 'Gagal memuat aset simulasi. Periksa koneksi.');
});
