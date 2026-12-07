import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import vm from 'node:vm';

const source = await readFile(new URL('../dist/glow-cards.js', import.meta.url), 'utf8');

async function loadCards(fetch) {
  const definitions = new Map();
  const context = vm.createContext({
    URL, fetch, HTMLElement:class {}, window:{}, console:{ info() {} },
    CSSStyleSheet:class {
      async replace(css) { this.css = css; }
    },
    document:{
      createElement(tag) {
        return Object.assign(new EventTarget(), {
          tag, dataset:{}, removed:false,
          remove() { this.removed = true; },
        });
      },
    },
    customElements:{ get:name => definitions.get(name), define:(name, klass) => definitions.set(name, klass) },
  });
  const module = new vm.SourceTextModule(source, {
    context,
    initializeImportMeta(meta) { meta.url = 'https://ha.test/local/glow-cards.js?dev=42'; },
  });
  await module.link(() => {});
  await module.evaluate();
  return definitions.get('reference-glow-cards-editor').prototype;
}

function renderEditor(prototype) {
  const editor = Object.create(prototype);
  const form = new EventTarget();
  const nodes = [];
  const root = {
    adoptedStyleSheets:[],
    prepend(node) { nodes.unshift(node); },
    querySelector(selector) {
      if (selector === 'ha-form') return form;
      return nodes.find(node => 'glowStyles' in node.dataset) || null;
    },
  };
  editor.shadowRoot = root;
  editor.setConfig({});
  const guard = nodes.find(node => 'glowStyleGuard' in node.dataset);
  return { root, guard };
}

test('a stylesheet fetch failure before the first render is handled and the fallback removes the render guard', async () => {
  const prototype = await loadCards(async () => { throw new TypeError('Failed to fetch'); });
  await setImmediate();

  const { root, guard } = renderEditor(prototype);
  await setImmediate();
  const link = root.querySelector('link[data-glow-styles]');
  assert.equal(link?.rel, 'stylesheet');
  assert.match(link.href, /^https:\/\/ha\.test\/local\/glow-card\.css\?v=.+&dev=42$/);
  assert.equal(guard.removed, false);

  link.dispatchEvent(new Event('load'));
  assert.equal(guard.removed, true);
});

test('successful stylesheet loading shares one sheet across shadow roots', async () => {
  const css = '.card { display:block; }';
  const prototype = await loadCards(async () => ({ ok:true, text:async () => css }));
  const first = renderEditor(prototype);
  const second = renderEditor(prototype);
  await setImmediate();

  const [sheet] = first.root.adoptedStyleSheets;
  assert.equal(sheet.css, css);
  assert.equal(second.root.adoptedStyleSheets[0], sheet);
  assert.equal(first.root.querySelector('link[data-glow-styles]'), null);
  assert.equal(first.guard.removed, true);
  assert.equal(second.guard.removed, true);
});
