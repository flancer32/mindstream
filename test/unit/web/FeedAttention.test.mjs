import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestContainer } from '../di-node.mjs';

class Element {
  constructor() {
    this.hidden = false;
    this.children = [];
    this.events = new Map();
    this.attributes = new Map();
    this.style = {};
    this.className = '';
    this.classList = { toggle: (name, enabled) => { this.classes ??= new Set(); enabled ? this.classes.add(name) : this.classes.delete(name); } };
  }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text ?? this.children.map((child) => child.textContent).join(''); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  append(...children) { this.children.push(...children); }
  prepend(child) { this.children.unshift(child); }
  replaceChildren(...children) { this.children = children; }
  insertBefore(child) { this.children.push(...(child.isFragment ? child.children : [child])); }
  addEventListener(name, callback) { this.events.set(name, callback); }
  querySelector(selector) {
    const className = selector.slice(1);
    for (const child of this.children) {
      if (child.className === className) return child;
      const nested = child.querySelector(selector);
      if (nested) return nested;
    }
    return null;
  }
  remove() { this.removed = true; }
}

const vector = (component) => Array.from({length: 1536}, (_, index) => index ? 0 : component);
const item = (id) => ({
  id,
  annotation: `Annotation ${id}`,
  overview: `Overview ${id}`,
  publishedAt: '2026-09-07T00:00:00Z',
  scoringVectorRevision: `revision-${id}`,
  title: `Title ${id}`,
  url: `https://source.test/${id}`,
});

async function setup(transport) {
  const container = await createTestContainer();
  const values = new Map();
  const signals = [];
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
  const browser = {
    HTMLElement: Element,
    URL,
    indexedDB: null,
    getLocation: () => ({href: 'https://mindstream.test/', origin: 'https://mindstream.test'}),
    getStorage: () => storage,
    document: {
      createElement: () => new Element(),
      createElementNS: () => new Element(),
      createDocumentFragment: () => Object.assign(new Element(), {isFragment: true}),
    },
  };
  container.register('Mindstream_Web_Platform_Browser$', browser);
  container.register('Mindstream_Web_Identity$', {sendAttentionSignal: (signal) => signals.push(signal)});
  container.register('Mindstream_Web_Transport_Feed$', transport);
  const feed = new (await container.get('Mindstream_Web_Component_Feed$'))();
  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  const attention = await container.get('Mindstream_Web_Attention$');
  interestScore.init();
  feed._state.attentionReady = true;
  feed._status = new Element();
  return {attention, feed, interestScore, signals};
}

test('Feed resolves ordinary cache misses for every loaded publication after first activation', async () => {
  const requests = [];
  const {feed, interestScore} = await setup({
    getPage: async () => ({sources: [], items: [item(1), item(2)], cursor: null}),
    getScoringVectors: async (ids) => {
      requests.push(ids);
      return {items: ids.map((id) => ({publicationId: id, revision: `revision-${id}`, vector: vector(id)}))};
    },
  });
  await feed._loadMore();

  await feed._recordAttention({type: 'overview_open', pubId: 1}, feed._state.items.get(1));
  await feed._waitForPendingScoring();

  assert.deepEqual(requests, [[1], [2]], 'the target resolves first, then the remaining loaded cache miss');
  assert.equal(interestScore.hasInterestProfile(), true);
  assert.ok(interestScore.getScore(1, 'revision-1') !== null);
  assert.ok(interestScore.getScore(2, 'revision-2') !== null);
  assert.equal(feed._state.scoringError, false);
});

test('Feed preserves a successful first attention commit when a required neighbor cannot resolve', async () => {
  const requests = [];
  const {feed, interestScore, signals} = await setup({
    getPage: async () => ({sources: [], items: [item(1), item(2)], cursor: null}),
    getScoringVectors: async (ids) => {
      requests.push(ids);
      if (ids.includes(2)) throw new Error('Scoring service unavailable');
      return {items: [{publicationId: 1, revision: 'revision-1', vector: vector(1)}]};
    },
  });
  await feed._loadMore();
  const originalError = console.error;
  console.error = () => {};
  try { await feed._recordAttention({type: 'overview_open', pubId: 1}, feed._state.items.get(1)); }
  finally { console.error = originalError; }

  assert.deepEqual(requests, [[1], [2]]);
  assert.equal(interestScore.hasInterestProfile(), true, 'the committed local interest vector is preserved');
  assert.deepEqual(signals, [{type: 'overview_open', pubId: 1}], 'the successful attention signal is submitted once');
  assert.equal(feed._state.scoringError, true);
  assert.equal(interestScore.getScore(1, 'revision-1'), null, 'the failed projection publishes no partial scores');
  for (const card of feed._state.cards.values()) assert.equal(card.hidden, false);
});

test('Feed treats an opposite contribution as an inactive profile and supports reactivation', async () => {
  const {feed, interestScore, signals} = await setup({
    getPage: async () => ({sources: [], items: [item(1), item(2)], cursor: null}),
    getScoringVectors: async (ids) => ({items: ids.map((id) => ({publicationId: id, revision: `revision-${id}`, vector: vector(id === 1 ? 1 : -1)}))}),
  });
  await feed._loadMore();
  await feed._recordAttention({type: 'overview_open', pubId: 1}, feed._state.items.get(1));
  await feed._recordAttention({type: 'overview_open', pubId: 2}, feed._state.items.get(2));

  assert.equal(interestScore.hasInterestProfile(), false);
  assert.equal(feed._state.scoringError, false);
  for (const card of feed._state.cards.values()) assert.equal(card.hidden, false);
  for (const marker of feed._state.markers.values()) {
    assert.equal(marker.root.hidden, true);
    assert.equal(marker.value.hidden, true);
  }

  await feed._recordAttention({type: 'overview_open', pubId: 1}, feed._state.items.get(1));
  assert.equal(interestScore.hasInterestProfile(), true);
  assert.equal(feed._state.scoringError, false);
  assert.ok(interestScore.getScore(2, 'revision-2') !== null);
  assert.deepEqual(signals.map(({type}) => type), ['overview_open', 'overview_open', 'overview_open']);
});

test('Feed does not publish a partial projection after a cache miss fails with filtering disabled', async () => {
  const {attention, feed, interestScore} = await setup({
    getPage: async () => ({sources: [], items: [item(1), item(2)], cursor: null}),
    getScoringVectors: async () => { throw new Error('Scoring service unavailable'); },
  });
  feed._state.filterEnabled = false;
  interestScore.setScoringVectors([{publicationId: 1, revision: 'revision-1', vector: vector(1)}]);
  await attention.recordAttention({type: 'overview_open', pubId: 1}, vector(1));
  const originalError = console.error;
  console.error = () => {};
  try {
    await feed._loadMore();
    await feed._waitForPendingScoring();
  } finally { console.error = originalError; }

  assert.equal(feed._state.filterEnabled, false);
  assert.equal(feed._state.scoringError, true);
  assert.equal(feed._state.resolvedThresholdPercent, 0, 'an incomplete set cannot establish a current threshold');
  for (const card of feed._state.cards.values()) assert.equal(card.hidden, false, 'readable cards remain visible');
  for (const marker of feed._state.markers.values()) {
    assert.equal(marker.root.hidden, true, 'partial scores are not presented');
    assert.equal(marker.value.hidden, true, 'partial indicators are not presented');
  }
});
