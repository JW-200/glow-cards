import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';

const definitions = new Map();
function element() {
  const classes = new Set();
  const properties = new Map();
  return {
    dataset:{}, attributes:{}, children:[],
    style:{ setProperty:(name, value) => properties.set(name, String(value)), getPropertyValue:name => properties.get(name) || '' },
    classList:{
      toggle(name, enabled) { enabled ? classes.add(name) : classes.delete(name); },
      contains(name) { return classes.has(name); },
    },
    setAttribute(name, value) { this.attributes[name] = value; },
    replaceChildren(...children) { this.children = children; },
    addEventListener() {},
  };
}
const context = vm.createContext({
  URL, Event, HTMLElement:class {}, window:{}, console:{ info() {} },
  setTimeout, clearTimeout,
  document:{ createElement:element },
  customElements:{ get:name => definitions.get(name), define:(name, klass) => definitions.set(name, klass) },
});
const source = await readFile(new URL('../dist/glow-cards.js', import.meta.url), 'utf8');
const module = new vm.SourceTextModule(source, {
  context,
  initializeImportMeta(meta) { meta.url = new URL('../dist/glow-cards.js', import.meta.url).href; },
});
await module.link(() => {});
await module.evaluate();

function vacuum(config) {
  const card = Object.create(definitions.get('vacuum-card').prototype);
  const selectors = ['.card', '.name', '.state', '.vacuum-indicators', '.vacuum-chevron',
    '.vacuum-picture', '.vacuum-picture-image', '.vacuum-picture-status'];
  let nodes;
  card.shadowRoot = {
    set innerHTML(_) { nodes = new Map(selectors.map(selector => [selector, element()])); },
    querySelector(selector) { return nodes.get(selector) || null; },
    prepend() {},
  };
  card.bindCard = () => {};
  card.dispatchEvent = () => {};
  card.setConfig(config);
  return card;
}

function pictureVacuum(image, callWS) {
  const card = vacuum({ image });
  card._hass = { callWS, hassUrl:url => `http://ha.test${url}` };
  card.updatePicture();
  return card;
}

for (const [entityId, states] of [
  ['binary_sensor.water_empty', { on:true, off:false, unknown:false, unavailable:false }],
  ['sensor.dock_error', { water_empty:true, waste_water_tank_full:true, ok:false, none:false, '0':false, dirty_water_tank_full:false, unknown:false, unavailable:false }],
]) {
  test(`one water indicator follows ${entityId} and updates when the state changes`, () => {
    const card = vacuum({ water_entity:entityId });
    const [indicator] = card._els.indicators.children;
    for (const [state, expected] of Object.entries(states)) {
      card.hass = { states:{ [entityId]:{ entity_id:entityId, state, attributes:{} } } };
      assert.equal(card._els.indicators.children.length, 1);
      assert.equal(card._els.indicators.children[0], indicator, 'state changes reuse the button');
      assert.equal(indicator.classList.contains('reset-required'), expected, state);
      assert.equal(indicator.classList.contains('unavailable'), ['unknown', 'unavailable'].includes(state), state);
      assert.doesNotMatch(indicator.innerHTML, /reset-mark/);
    }
    card.hass = { states:{} };
    assert.equal(card._els.indicators.children[0].classList.contains('reset-required'), false);
    assert.equal(card._els.indicators.children[0].classList.contains('unavailable'), true);
  });
}

test('water is optional and maintenance counters retain zero-based reset behavior', () => {
  const card = vacuum({ filter_entity:'sensor.filter' });
  card.hass = { states:{ 'sensor.filter':{ state:'0', attributes:{} } } };
  assert.equal(card._els.indicators.children.length, 1);
  assert.equal(card._els.indicators.children[0].classList.contains('reset-required'), true);
});

test('active icon color stays separate from the default green card through warning changes', () => {
  const card = vacuum({ water_entity:'sensor.dock_error', filter_entity:'sensor.filter', active_icon_color:[123, 45, 210] });
  for (const [water, filter, expected] of [
    ['ok', '75', false],
    ['water_empty', '75', true],
    ['waste_water_tank_full', '0', true],
    ['ok', '0', true],
    ['ok', '75', false],
  ]) {
    card.hass = { states:{ 'sensor.dock_error':{ state:water }, 'sensor.filter':{ state:filter } } };
    const panel = card._els.card;
    assert.equal(panel.classList.contains('active'), expected, `${water}, filter ${filter}`);
    assert.equal(panel.style.getPropertyValue('--accent-rgb'), '95,212,190');
    assert.equal(panel.style.getPropertyValue('--vacuum-active-rgb'), '123,45,210');
    assert.equal(card._els.indicators.children[0].classList.contains('reset-required'), water !== 'ok');
    assert.equal(card._els.indicators.children[1].classList.contains('reset-required'), filter === '0');
  }
});

test('vacuum activity preserves a custom card color independently of active icons', () => {
  const card = vacuum({ entity:'vacuum.robot', card_color:'#345678', active_icon_color:'#123456' });
  for (const state of ['cleaning', 'returning', 'error', 'docked', 'idle', 'unavailable']) {
    card.hass = { states:{ 'vacuum.robot':{ state } } };
    const expected = ['cleaning', 'returning', 'error'].includes(state);
    assert.equal(card._els.card.classList.contains('active'), expected, state);
    assert.equal(card._els.card.style.getPropertyValue('--accent-rgb'), '52,86,120', state);
    assert.equal(card._els.card.style.getPropertyValue('--vacuum-inactive-rgb'), '52,86,120', state);
    assert.equal(card._els.card.style.getPropertyValue('--vacuum-active-rgb'), '18,52,86', state);
  }
});

test('active icon color takes precedence over the previous active color setting', () => {
  const card = vacuum({ active_color:'#123456' });
  card.hass = { states:{} };
  assert.equal(card._els.card.style.getPropertyValue('--vacuum-active-rgb'), '18,52,86');
  card._config.active_icon_color = '#abcdef';
  card.update();
  assert.equal(card._els.card.style.getPropertyValue('--vacuum-active-rgb'), '171,205,239');
  assert.equal(card._els.card.style.getPropertyValue('--accent-rgb'), '95,212,190');
});

test('vacuum editor offers a single water entity for either sensor domain', () => {
  const editor = Object.create(definitions.get('reference-glow-cards-editor').prototype);
  editor.kind = 'vacuum';
  const fields = editor.schema().filter(field => field.name.includes('water'));
  assert.equal(fields.length, 1);
  assert.equal(fields[0].name, 'water_entity');
  assert.deepEqual(Array.from(fields[0].selector.entity.domain), ['binary_sensor', 'sensor']);
  const image = editor.schema().find(field => field.name === 'image');
  assert.deepEqual(Array.from(image.selector.media.accept), ['image/*']);
  const imageZoom = editor.schema().find(field => field.name === 'image_zoom');
  assert.equal(imageZoom.selector.number.min, 1);
  const colors = editor.schema().filter(field => field.name.endsWith('_color')).map(field => field.name);
  assert.deepEqual(Array.from(colors), ['card_color', 'active_icon_color']);
});

test('picture is hidden by default and signed media resolves only when expanded', async () => {
  const calls = [];
  const card = pictureVacuum({ media_content_id:'media-source://media_source/local/vacuum.jpg', media_content_type:'image/jpeg' }, async request => {
    calls.push(request);
    return { url:'/media/vacuum.jpg?authSig=test' };
  });
  assert.equal(card._els.picture.hidden, true);
  assert.equal(card._els.toggle.hidden, false);
  assert.equal(card._els.toggle.attributes['aria-expanded'], 'false');
  assert.equal(calls.length, 0);
  assert.equal(card.getGridOptions().rows, 'auto');
  card.togglePicture();
  await new Promise(setImmediate);
  assert.equal(card._els.picture.hidden, false);
  assert.equal(card._els.toggle.attributes['aria-expanded'], 'true');
  assert.equal(card._els.image.src, 'http://ha.test/media/vacuum.jpg?authSig=test');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].type, 'media_source/resolve_media');
  assert.equal(calls[0].media_content_id, card.config.image.media_content_id);
  card.togglePicture();
  assert.equal(card._els.picture.hidden, true);
  card.togglePicture();
  await new Promise(setImmediate);
  assert.equal(calls.length, 1, 'reopening reuses the signed URL');
  card._pictureExpires = 0;
  await card.loadPicture();
  assert.equal(calls.length, 2, 'expired media URLs resolve again');
});

test('an unconfigured picture cannot expand', () => {
  const card = pictureVacuum(undefined);
  card.togglePicture();
  assert.equal(card._els.toggle.disabled, true);
  assert.equal(card._els.toggle.hidden, true);
  assert.equal(card._els.picture.hidden, true);
  assert.equal(card.getGridOptions().rows, 2);
});

test('direct picture URLs work without the media resolver', async () => {
  const card = pictureVacuum('/local/vacuum.jpg', () => assert.fail('unexpected media request'));
  card.togglePicture();
  await new Promise(setImmediate);
  assert.equal(card._els.image.src, 'http://ha.test/local/vacuum.jpg');
});

test('picture zoom applies a multiplier and falls back to the original scale', () => {
  const card = vacuum({ image:'/local/vacuum.jpg' });
  for (const [zoom, expected] of [
    [1.5, '1.5'], ['2', '2'], [undefined, ''], [1, ''], [0.5, ''], [Infinity, ''], ['invalid', ''],
  ]) {
    card.setConfig({ image:'/local/vacuum.jpg', image_zoom:zoom });
    assert.equal(card._els.image.style.getPropertyValue('--vacuum-image-zoom'), expected);
  }
});

test('failed media can be retried by closing and reopening the picture', async () => {
  let calls = 0;
  const card = pictureVacuum({ media_content_id:'media-source://media_source/local/vacuum.jpg' }, async () => {
    if (++calls === 1) throw new Error('Unavailable');
    return { url:'/media/vacuum.jpg' };
  });
  card.togglePicture();
  await new Promise(setImmediate);
  assert.equal(card._els.pictureStatus.textContent, 'Unable to load picture.');
  assert.equal(card._els.image.hidden, true);
  card.updatePicture();
  assert.equal(calls, 1, 'failed media does not retry on each state update');
  card.togglePicture();
  card.togglePicture();
  await new Promise(setImmediate);
  assert.equal(card._els.image.src, 'http://ha.test/media/vacuum.jpg');
});

test('changing the configured picture discards an in-flight media response', async () => {
  let resolve;
  const card = pictureVacuum({ media_content_id:'media-source://media_source/local/old.jpg' }, () => new Promise(done => { resolve = done; }));
  card.togglePicture();
  card.setConfig({ image:'/local/new.jpg' });
  resolve({ url:'/media/old.jpg' });
  await new Promise(setImmediate);
  assert.equal(card._els.picture.hidden, true);
  assert.equal(card._els.image.src, undefined);
  card.togglePicture();
  await new Promise(setImmediate);
  assert.equal(card._els.image.src, 'http://ha.test/local/new.jpg');
});
