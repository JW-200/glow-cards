import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';

function element() {
  const classes = new Set();
  const listeners = new Map();
  const captures = new Set();
  return {
    dataset:{}, value:'0', disabled:false,
    style:{ setProperty() {} },
    classList:{
      add:name => classes.add(name),
      remove:name => classes.delete(name),
      contains:name => classes.has(name),
      toggle(name, enabled) { enabled ? classes.add(name) : classes.delete(name); },
    },
    setAttribute() {}, prepend() {}, focus() {},
    querySelector() { return null; },
    getBoundingClientRect() { return { left:0, width:218 }; },
    setPointerCapture:id => captures.add(id),
    hasPointerCapture:id => captures.has(id),
    releasePointerCapture:id => captures.delete(id),
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    emit(type, options = {}) {
      const event = {
        pointerId:1, pointerType:'touch', isPrimary:true, button:0,
        clientX:49, clientY:100, preventDefault() {}, ...options,
      };
      for (const listener of listeners.get(type) || []) listener(event);
    },
  };
}

const definitions = new Map();
const context = vm.createContext({
  URL, HTMLElement:class {}, window:{}, console:{ info() {} },
  setTimeout:() => 1, clearTimeout() {},
  document:{ createElement:element },
  customElements:{ get:name => definitions.get(name), define:(name, klass) => definitions.set(name, klass) },
});
const module = new vm.SourceTextModule(
  await readFile(new URL('../dist/glow-cards.js', import.meta.url), 'utf8'),
  { context, initializeImportMeta(meta) { meta.url = new URL('../dist/glow-cards.js', import.meta.url).href; } },
);
await module.link(() => {});
await module.evaluate();

function brightness(state = 'off', percentage = 0) {
  const calls = [];
  const card = Object.create(definitions.get('brightness-light-card').prototype);
  const nodes = new Map(['.card', '.slider-wrap', 'input[type=range]', '.slider-tooltip', '.name', '.state', '.main-icon']
    .map(selector => [selector, element()]));
  card.shadowRoot = { prepend() {}, querySelector:selector => nodes.get(selector) || null };
  card.bindCard = () => {};
  card._config = { entity:'light.test' };
  card._hass = {
    states:{ 'light.test':{ state, attributes:{ brightness_percent:percentage } } },
    callService:(...args) => { calls.push(args); return Promise.resolve(); },
  };
  card.render();
  card.update();
  return { card, calls, slider:card._els.slider, wrap:nodes.get('.slider-wrap') };
}

for (const [state, percentage] of [['off', 0], ['on', 35]]) {
  test(`scrolls and incidental touches preserve an ${state} light's brightness`, () => {
    const { card, calls, slider, wrap } = brightness(state, percentage);
    for (const dy of [-50, 50]) {
      wrap.emit('pointerdown');
      assert.equal(Number(slider.value), percentage, 'touch-down cannot move the slider');
      wrap.emit('pointermove', { clientX:52, clientY:100 + dy });
      wrap.emit('pointermove', { clientX:180, clientY:100 + dy });
      wrap.emit('pointerup', { clientX:180, clientY:100 + dy });
    }
    wrap.emit('pointerdown');
    wrap.emit('pointermove', { clientX:52, clientY:102 });
    wrap.emit('pointerup');
    wrap.emit('pointerdown');
    wrap.emit('pointercancel');
    assert.equal(Number(slider.value), percentage);
    assert.equal(card._els.tooltip.textContent, `${percentage}%`);
    assert.equal(card._els.card.classList.contains('active'), state === 'on');
    assert.equal(card._els.card.classList.contains('slider-interacting'), false);
    assert.equal(card._editing, false);
    assert.equal(calls.length, 0);
  });
}

test('a deliberate horizontal touch drag previews and commits once on release', () => {
  const { card, calls, slider, wrap } = brightness();
  wrap.emit('pointerdown');
  wrap.emit('pointermove', { clientX:149, clientY:102 });
  assert.equal(Number(slider.value), 70);
  assert.equal(card._els.tooltip.textContent, '70%');
  assert.equal(calls.length, 0);
  wrap.emit('pointerup', { clientX:149, clientY:102 });
  wrap.emit('lostpointercapture');
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'light');
  assert.equal(calls[0][1], 'turn_on');
  assert.equal(calls[0][2].brightness_pct, 70);
  assert.equal(card._editing, false);
});

for (const cancel of ['pointercancel', 'lostpointercapture']) {
  test(`${cancel} restores actual brightness after a drag without changing the light`, () => {
    const { card, calls, slider, wrap } = brightness('on', 35);
    wrap.emit('pointerdown');
    wrap.emit('pointermove', { clientX:149 });
    assert.equal(Number(slider.value), 70);
    wrap.emit(cancel);
    wrap.emit('pointerup');
    assert.equal(Number(slider.value), 35);
    assert.equal(card._els.tooltip.textContent, '35%');
    assert.equal(card._editing, false);
    assert.equal(calls.length, 0);
    // A canceled gesture must not leave subsequent drags blocked.
    wrap.emit('pointerdown');
    wrap.emit('pointermove', { clientX:109 });
    wrap.emit('pointerup');
    assert.equal(calls.length, 1);
    assert.equal(calls[0][2].brightness_pct, 50);
  });
}

test('mouse clicks and native keyboard changes still set brightness', () => {
  const { calls, slider, wrap } = brightness();
  wrap.emit('pointerdown', { pointerType:'mouse', clientX:109 });
  wrap.emit('pointerup', { pointerType:'mouse', clientX:109 });
  assert.equal(calls[0][2].brightness_pct, 50);
  slider.value = '51';
  slider.emit('input');
  slider.emit('change');
  assert.equal(calls[1][2].brightness_pct, 51);
  slider.value = '0';
  slider.emit('input');
  slider.emit('change');
  assert.equal(calls[2][1], 'turn_off');
});

test('disabled controls and other pointers cannot change brightness', () => {
  const { calls, slider, wrap } = brightness();
  slider.disabled = true;
  wrap.emit('pointerdown');
  wrap.emit('pointermove', { clientX:149 });
  wrap.emit('pointerup');
  assert.equal(calls.length, 0);
  slider.disabled = false;
  wrap.emit('pointerdown');
  wrap.emit('pointermove', { pointerId:2, clientX:149 });
  wrap.emit('pointerup', { pointerId:2 });
  wrap.emit('pointerup');
  assert.equal(calls.length, 0);
  assert.equal(Number(slider.value), 0);
});

test('a drag measures the slider once and the next drag measures it again', () => {
  const { slider, wrap } = brightness();
  let measurements = 0;
  let width = 218;
  slider.getBoundingClientRect = () => {
    measurements++;
    return { left:0, width };
  };
  wrap.emit('pointerdown');
  wrap.emit('pointermove', { clientX:49, clientY:160 });
  wrap.emit('pointerup');
  assert.equal(measurements, 0);

  wrap.emit('pointerdown');
  for (const clientX of [70, 109, 149]) wrap.emit('pointermove', { clientX });
  assert.equal(Number(slider.value), 70);
  assert.equal(measurements, 1);
  wrap.emit('pointercancel');

  width = 298;
  wrap.emit('pointerdown');
  wrap.emit('pointermove', { clientX:149 });
  assert.equal(Number(slider.value), 50);
  assert.equal(measurements, 2);
  wrap.emit('pointercancel');
});
