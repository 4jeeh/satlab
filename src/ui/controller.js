import { resetTime, setOrbit } from '../simulation/state.js';

const byId = id => document.getElementById(id);
const all = selector => document.querySelectorAll(selector);

export function bindControls(state, view, sync, signal) {
  function on(element, event, action) {
    element.addEventListener(event, action, { signal });
  }
  function click(id, action) {
    on(byId(id), 'click', action);
  }

  const small = matchMedia('(max-width: 760px), (max-height: 550px), (max-width: 980px) and (orientation: portrait)');
  const guide = byId('guide');
  const toggle = byId('toggle');
  const pause = byId('pause');
  const options = byId('options');
  function fold(collapsed) {
    byId('instruments').hidden = collapsed;
    toggle.setAttribute('aria-expanded', String(!collapsed));
    document.body.classList.toggle('folded', collapsed);
    byId('panel').scrollTop = 0;
    sync();
  }
  fold(small.matches);
  on(small, 'change', () => fold(small.matches));
  click('toggle', () => fold(!byId('instruments').hidden));
  on(byId('advanced'), 'toggle', () => {
    sync();
    if (byId('advanced').open) byId('panel').scrollTop = byId('panel').scrollHeight;
  });

  function bindNumber(key) {
    const slider = byId(key);
    const exact = byId(key + 'Exact');
    function display() {
      const value = state.orbit[key];
      slider.value = value;
      if (document.activeElement !== exact) exact.value = value;
      const progress = (value - slider.min) / (slider.max - slider.min);
      slider.style.setProperty('--pct', 100 * progress + '%');
    }
    function set(value) {
      sync(() => {
        const params = { height: state.orbit.height, inclination: state.orbit.inclination, [key]: value };
        setOrbit(state, params.height, params.inclination);
        display();
      });
    }
    on(slider, 'input', () => set(slider.valueAsNumber));
    on(exact, 'input', () => {
      if (exact.validity.valid) set(exact.valueAsNumber);
    });
    on(exact, 'blur', () => { exact.value = state.orbit[key]; });
    on(exact, 'keydown', event => {
      if (event.key === 'Enter' && exact.reportValidity()) exact.blur();
    });
    display();
  }
  bindNumber('height');
  bindNumber('inclination');

  function focus(next) {
    state.focus = next;
    for (const b of all('[data-focus]')) b.setAttribute('aria-pressed', String(next === b.dataset.focus));
    view.lens.reset();
  }
  for (const b of all('[data-focus]')) on(b, 'click', () => focus(b.dataset.focus));
  click('tag', () => focus('satellite'));
  click('in', () => view.lens.zoom(.8));
  click('out', () => view.lens.zoom(1.25));
  click('reset', () => focus('earth'));
  click('restart', () => sync(() => resetTime(state)));
  function togglePause() {
    sync(() => { state.paused = !state.paused; });
    pause.classList.toggle('paused', state.paused);
    const action = state.paused ? 'Lanjutkan' : 'Jeda';
    pause.setAttribute('aria-label', action);
    pause.title = action + ' (Spasi)';
  }
  click('pause', togglePause);
  const rate = byId('rate');
  function changeSpeed(value) {
    sync(() => { state.speed = Number(value); });
    rate.value = value;
    for (const b of all('[data-speed]')) b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === state.speed));
  }
  for (const b of all('[data-speed]')) {
    rate.add(new Option(b.textContent, b.dataset.speed));
    on(b, 'click', () => changeSpeed(b.dataset.speed));
  }
  on(rate, 'change', () => changeSpeed(rate.value));
  changeSpeed(state.speed);

  for (const box of all('#options input')) {
    box.checked = state.layers[box.name];
    on(box, 'change', () => { state.layers[box.name] = box.checked; });
  }
  on(byId('quality'), 'change', event => {
    state.quality = event.target.value;
    view.resize();
  });
  click('help', () => guide.showModal());
  const screen = byId('screen');
  screen.hidden = !document.fullscreenEnabled;
  async function fullscreen() {
    if (screen.hidden) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (error) {
      screen.title = 'Layar penuh tidak tersedia. ' + error.message;
    }
  }
  click('screen', fullscreen);
  on(document, 'fullscreenchange', () => {
    screen.title = document.fullscreenElement ? 'Keluar dari layar penuh (F)' : 'Layar penuh (F)';
    screen.setAttribute('aria-label', screen.title);
  });
  const keys = {
    ' ': togglePause, c: () => focus(state.focus === 'earth' ? 'satellite' : 'earth'),
    p: () => toggle.click(), r: () => focus('earth'), f: fullscreen,
    '?': () => guide.showModal(), '+': () => view.lens.zoom(.8), '=': () => view.lens.zoom(.8),
    '-': () => view.lens.zoom(1.25), arrowleft: () => view.lens.rotate(-1, 0),
    arrowright: () => view.lens.rotate(1, 0), arrowup: () => view.lens.rotate(0, -1),
    arrowdown: () => view.lens.rotate(0, 1),
  };
  on(document, 'keydown', event => {
    if (guide.open || options.matches(':popover-open') || event.metaKey || event.ctrlKey ||
      event.altKey || event.target.matches('input,select,textarea')) return;
    if (event.key === ' ' && event.target.matches('button,summary')) return;
    const action = keys[event.key.toLowerCase()];
    if (action) {
      event.preventDefault();
      if (!event.repeat || event.key.startsWith('Arrow')) action();
    }
  });
}
