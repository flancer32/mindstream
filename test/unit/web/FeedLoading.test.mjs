import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestContainer } from '../di-node.mjs';

class Element {
  constructor() { this.hidden = false; this._text = ''; this.children = /** @type {Element[]} */ ([]); this.events = new Map(); this.attributes = new Map(); this.className = ''; this.classList = {toggle() {}}; this.style = {}; }
  get textContent() { return this._text; }
  set textContent(value) { this._text = String(value); this.children = []; }
  setAttribute(/** @type {string} */ name, /** @type {string} */ value) { this.attributes.set(name, value); }
  getAttribute(/** @type {string} */ name) { return this.attributes.get(name) ?? null; }
  remove() { this.removed = true; }
  append(/** @type {Element} */ child) { this.children.push(child); }
  prepend(/** @type {Element} */ child) { this.children.unshift(child); }
  insertBefore(/** @type {Element} */ child) { this.children.push(...child.children); }
  addEventListener(/** @type {string} */ name, /** @type {() => unknown} */ callback) { this.events.set(name, callback); }
}

async function setup(/** @type {object} */ transport, href = 'https://mindstream.test/', hasInterestProfile = false, scoreItem = () => null) {
  const container = await createTestContainer();
  container.register('Mindstream_Web_Platform_Browser$', {HTMLElement: Element, URL, getLocation: () => ({href, origin: new URL(href).origin}), document: {createElement: () => new Element(), createElementNS: () => new Element(), createDocumentFragment: () => new Element()}});
  container.register('Mindstream_Web_Transport_Feed$', transport);
  container.register('Mindstream_Web_InterestFilter$', {defaults: {enabled: false}});
  container.register('Mindstream_Web_InterestIndicator$', {});
  container.register('Mindstream_Web_InterestScore$', {
    init() {},
    initAttention() {},
    scoreItem,
    setScoringVectors() {},
    resolveVectors: (items) => transport.getScoringVectors(items.map((item) => item.id)),
    hasInterestProfile: () => hasInterestProfile,
  });
  const Feed = await container.get('Mindstream_Web_Component_Feed$');
  const feed = new Feed();
  feed._state.attentionReady = hasInterestProfile;
  feed._status = new Element();
  feed._renderItem = (/** @type {{id: number}} */ item) => { const card = new Element(); feed._state.markers.set(item.id, {card, root: new Element(), fill: new Element(), value: new Element()}); return card; };
  feed._refreshProjection = () => { for (const card of feed._state.cards.values()) card.hidden = false; if (feed._state.scoringError) feed._showScoringUnavailable(); else feed._updateStatus(''); };
  return feed;
}

test('active filtering keeps a new initial page unpublished while vectors are pending', async () => {
  let releaseVectors;
  let vectorsReady = false;
  const feed = await setup({
    getPage: async () => ({sources: [], items: [{id: 1}], cursor: null}),
    getScoringVectors: () => new Promise((resolve) => { releaseVectors = resolve; }),
  }, 'https://mindstream.test/', true, () => vectorsReady ? 0.5 : null);
  feed._state.filterEnabled = true;
  feed._refreshButton = new Element();

  const loading = feed._loadMore();
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(feed._refreshButton.disabled, true, 'Refresh is disabled while feed data is loading');
  assert.equal(feed.children.length, 1);
  assert.equal(feed.children[0].hidden, true, 'new card stays hidden until the projection is ready');
  vectorsReady = true;
  releaseVectors({items: [{publicationId: 1, revision: 'revision-1', vector: Array(1536).fill(0.01)}]});
  await loading;
  assert.equal(feed._refreshButton.disabled, false, 'Refresh becomes available after loading');
  assert.equal(feed.children[0].hidden, false, 'completed projection publishes the card');
});

test('active filtering keeps a new next page unpublished while vectors are pending', async () => {
  let releaseVectors;
  let page = 0;
  let vectorsReady = false;
  const feed = await setup({
    getPage: async () => ({sources: [], items: [{id: ++page}], cursor: page === 1 ? {id: 1, publishedAt: '2026-09-07T00:00:00Z'} : null}),
    getScoringVectors: (ids) => page === 1
      ? (vectorsReady = true, Promise.resolve({items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))}))
      : new Promise((resolve) => { releaseVectors = resolve; }),
  }, 'https://mindstream.test/', true, () => vectorsReady ? 0.5 : null);
  feed._state.filterEnabled = true;
  await feed._loadMore();

  const loading = feed._loadMore();
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(feed.children.length, 2);
  assert.equal(feed.children[1].hidden, true, 'new card stays hidden until the projection is ready');
  vectorsReady = true;
  releaseVectors({items: [{publicationId: 2, revision: 'revision-2', vector: Array(1536).fill(0.02)}]});
  await loading;
  assert.equal(feed.children[1].hidden, false, 'completed projection publishes the next-page card');
});

test('failed pagination retains articles and cursor, then permits an explicit retry', async () => {
  let calls = 0;
  const cursor = {id: 1, publishedAt: '2026-09-07T00:00:00Z'};
  const feed = await setup({getScoringVectors: async (ids) => ({items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(publicationId / 100)}))}), getPage: async (/** @type {{cursor?: object}} */ options) => {
    calls++;
    if (calls === 1) return {sources: [], items: [{id: 1}], cursor};
    assert.deepEqual(options.cursor, cursor);
    if (calls === 2) throw new Error('Connection lost');
    return {sources: [], items: [{id: 2}]};
  }});
  await feed._loadMore();
  await feed._loadMore();
  assert.equal(feed._state.items.size, 1);
  assert.equal(feed._state.done, false);
  assert.match(feed._status.textContent, /keep reading/);
  assert.equal(feed._status.children.at(-1).textContent, 'Try again');
  await feed._loadMore();
  assert.equal(calls, 2, 'observer callbacks must not repeatedly retry failures');
  await feed._status.children.at(-1).events.get('click')();
  assert.equal(feed._state.items.size, 2);
  assert.equal(feed._state.done, true);
});

test('feed without an interest profile renders without requesting scoring vectors', async () => {
  let vectorRequests = 0;
  const feed = await setup({
    getPage: async () => ({sources: [], items: [{id: 1}], cursor: null}),
    getScoringVectors: async () => { vectorRequests++; throw new Error('must not fetch vectors'); },
  });

  await feed._loadMore();

  assert.equal(feed._state.items.has(1), true);
  assert.equal(vectorRequests, 0);
  assert.equal(feed._state.scoringError, false);
});

test('header filter button and settings share one saved filter state', async () => {
  const feed = await setup({}, 'https://mindstream.test/', false);
  feed._identityMenu = {};
  feed._filterButton = new Element();
  feed._filterOffMark = new Element();
  let saved = 0;
  feed._saveSettings = () => { saved++; };

  feed._setFilterEnabled(true);
  assert.equal(feed._identityMenu.filterEnabled, true);
  assert.equal(feed._filterButton.getAttribute('aria-pressed'), 'true');
  assert.equal(feed._filterOffMark.style.display, 'none');
  feed._setFilterEnabled(false);
  assert.equal(feed._identityMenu.filterEnabled, false);
  assert.equal(feed._filterButton.getAttribute('aria-pressed'), 'false');
  assert.equal(feed._filterOffMark.style.display, '');
  assert.equal(saved, 2);
});

test('Refresh reloads the feed from its first page without reloading the document', async () => {
  const cursors = [];
  const feed = await setup({getPage: async ({cursor}) => { cursors.push(cursor); return {sources: [], items: [{id: cursors.length}], cursor: null}; }});
  await feed._loadMore();
  const oldCard = feed._state.cards.get(1);
  await feed._refreshFeed();
  assert.deepEqual(cursors, [null, null]);
  assert.equal(oldCard.removed, true);
  assert.deepEqual([...feed._state.items.keys()], [2]);
});

test('failed Refresh keeps previously readable publications', async () => {
  let requests = 0;
  const feed = await setup({getPage: async () => { if (++requests === 1) return {sources: [], items: [{id: 1}], cursor: null}; throw new Error('Refresh failed'); }});
  await feed._loadMore();
  const card = feed._state.cards.get(1);
  const originalError = console.error;
  console.error = () => {};
  try { await feed._refreshFeed(); } finally { console.error = originalError; }
  assert.equal(feed._state.cards.get(1), card);
  assert.equal(card.removed, undefined);
  assert.equal(feed._refreshFailed, true);
});

test('active profile with hiding disabled loads vectors without delaying feed publication', async () => {
  let vectorRequests = 0;
  let vectorsReady = false;
  const feed = await setup({
    getPage: async () => ({sources: [], items: [{id: 1}], cursor: null}),
    getScoringVectors: async (ids) => { vectorRequests++; vectorsReady = true; return {items: ids.map((publicationId) => ({publicationId, revision: 'revision-1', vector: Array(1536).fill(0.01)}))}; },
  }, 'https://mindstream.test/', true, () => vectorsReady ? 0.5 : null);

  await feed._loadMore();

  assert.equal(feed.children[0].hidden, false);
  assert.equal(vectorRequests, 1);
});

test('scoring-vector failure preserves readable cards and Refresh publishes the staged page', async () => {
  let vectorRequests = 0;
  let pageRequests = 0;
  let vectorAvailable = false;
  const feed = await setup({
    getPage: async () => {
      const id = ++pageRequests;
      return {sources: [], items: [{id}], cursor: id < 2 ? {id, publishedAt: `2026-09-0${id}T00:00:00Z`} : null};
    },
    getScoringVectors: async (ids) => {
      if (++vectorRequests === 2) throw new Error('Scoring service unavailable');
      vectorAvailable = true;
      return {items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))};
    },
  }, 'https://mindstream.test/', true, () => vectorAvailable ? 0.5 : null);
  feed._state.filterEnabled = true;
  await feed._loadMore();
  assert.equal(feed._state.cards.get(1).hidden, false, 'previously published card is readable');
  const originalError = console.error;
  console.error = () => {};
  try {
    await feed._loadMore();
  } finally {
    console.error = originalError;
  }

  assert.equal(feed._state.items.has(1), true);
  assert.equal(feed._state.items.has(2), true);
  assert.equal(feed._state.cursor, null);
  assert.equal(feed._state.done, true);
  assert.equal(feed._state.scoringError, true);
  assert.match(feed._status.textContent, /interest scores are unavailable/u);
  assert.equal(feed._state.cards.get(1).hidden, false, 'previously published card stays readable');
  assert.equal(feed._state.cards.get(2).hidden, true, 'new card stays staged while its score is unresolved');
  assert.equal(feed._status.children.at(-1).getAttribute('aria-label'), 'Refresh');
  assert.equal(feed._status.children.length, 1, 'final-page status retains exactly one Refresh action');

  await feed._status.children.at(-1).events.get('click')();
  assert.equal(vectorRequests, 3);
  assert.equal(feed._state.scoringError, false);
  assert.equal(feed._state.cards.get(2).hidden, false, 'Refresh publishes the staged card after its score resolves');
});

test('permalink view never loads a feed page and can recover from a failed request', async () => {
  let calls = 0;
  let vectorRequests = 0;
  const feed = await setup({getScoringVectors: async (ids) => { vectorRequests++; return {items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(publicationId / 100)}))}; }, getPage: () => assert.fail('permalink must not paginate'), getPublication: async (/** @type {number} */ id) => {
    assert.equal(id, 7);
    if (++calls === 1) throw new Error('Connection lost');
    return {sources: [], items: [{id: 7}]};
  }}, 'https://mindstream.test/?publication=7');
  feed._state.filterEnabled = true;
  await feed._loadMore();
  await feed._loadInitial();
  assert.equal(feed._loadFailed, true);
  await feed._status.children.at(-1).events.get('click')();
  assert.equal(feed._state.items.has(7), true);
  assert.equal(feed.children[0].hidden, false, 'permalink publication remains readable');
  assert.equal(vectorRequests, 0, 'permalink publication does not wait for vectors');
  assert.equal(feed._status.textContent, '', 'successful permalink clears the loading announcement');
});

test('enabling hiding resolves vectors for the complete loaded feed', async () => {
  let vectorRequests = 0;
  let releaseVectors;
  let vectorsReady = false;
  const feed = await setup({
    getPage: async () => ({sources: [], items: [{id: 1}, {id: 2}], cursor: null}),
    getScoringVectors: (ids) => { vectorRequests++; assert.deepEqual(ids, [1, 2]); return new Promise((resolve) => { releaseVectors = () => { vectorsReady = true; resolve({items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))}); }; }); },
  }, 'https://mindstream.test/', true, () => vectorsReady ? 0.6 : null);
  await feed._loadMore();
  assert.equal(feed._state.items.size, 2);
  assert.equal(vectorRequests, 1, 'hiding-disabled startup begins loading scores in the background');
  assert.equal(feed._state.cards.get(1).hidden, false, 'cards are published while scores are pending');

  feed._state.filterEnabled = true;
  const filtering = feed._resolveLoadedScores();
  assert.equal(feed._state.cards.get(1).hidden, true, 'unscored cards are staged as soon as hiding is enabled');
  releaseVectors();
  await new Promise((resolve) => setImmediate(resolve));
  await filtering;

  assert.equal(vectorRequests, 1);
  assert.equal(feed._state.scoringError, false);
});

test('fully hidden pages continue sequentially until a visible page or the feed end', async () => {
  let calls = 0;
  const feed = await setup({
    getPage: async () => {
      const id = ++calls;
      return {sources: [], items: [{id}], cursor: id < 3 ? {id, publishedAt: `2026-09-0${id}T00:00:00Z`} : null};
    },
    getScoringVectors: async () => ({items: []}),
  }, 'https://mindstream.test/', true);
  feed._state.filterEnabled = true;
  feed._refreshProjection = () => {
    for (const [id, card] of feed._state.cards) card.hidden = id < 3;
  };
  feed._loadScoringVectors = async () => feed._refreshProjection();

  await feed._loadMore();

  assert.equal(calls, 3);
  assert.equal(feed._state.cards.get(1).hidden, true);
  assert.equal(feed._state.cards.get(2).hidden, true);
  assert.equal(feed._state.cards.get(3).hidden, false);
  assert.equal(feed._state.done, true);
});

test('pagination rechecks a sentinel still in range after a visible page', async () => {
  let requests = 0;
  let nextCheck;
  const feed = await setup({
    getPage: async () => {
      const id = ++requests;
      return {sources: [], items: [{id}], cursor: id < 2 ? {id, publishedAt: '2026-09-07T00:00:00Z'} : null};
    },
    getScoringVectors: async () => {},
  }, 'https://mindstream.test/', true, () => 0.9);
  feed._state.filterEnabled = true;
  feed._sentinel = new Element();
  feed._pageObserver = {
    unobserve(target) { assert.equal(target, feed._sentinel); },
    observe(target) { assert.equal(target, feed._sentinel); nextCheck = feed._loadMore(); },
  };

  await feed._loadMore();
  await nextCheck;

  assert.equal(requests, 2, 'a visible but short page must not leave the sentinel without another check');
  assert.equal(feed._state.done, true);
});

test('successful Refresh continues pagination when its recovered batch stays hidden', async () => {
  let pageRequests = 0;
  let vectorRequests = 0;
  let ready = false;
  const feed = await setup({
    getPage: async () => { const id = ++pageRequests; return {sources: [], items: [{id}], cursor: id === 1 ? {id: 1, publishedAt: '2026-09-07T00:00:00Z'} : null}; },
    getScoringVectors: async (ids) => { if (++vectorRequests === 1) throw new Error('Scoring unavailable'); ready = true; return {items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))}; },
  }, 'https://mindstream.test/', true, (item) => ready ? (item.id === 1 ? 0.1 : 0.9) : null);
  feed._state.filterEnabled = true;
  feed._refreshProjection = () => { for (const [id, card] of feed._state.cards) card.hidden = id === 1; };
  const originalError = console.error;
  console.error = () => {};
  try { await feed._loadMore(); } finally { console.error = originalError; }
  assert.equal(pageRequests, 1);
  assert.equal(feed._state.scoringError, true);
  await feed._loadMore();
  assert.equal(pageRequests, 1, 'observer pagination remains gated while the batch needs Refresh');

  await feed._status.children.at(-1).events.get('click')();

  assert.equal(pageRequests, 2, 'retry resumes sequential pagination after the recovered batch stays hidden');
  assert.equal(feed._state.items.has(2), true);
  assert.equal(feed._state.cards.get(2).hidden, false);
});

test('Refresh continues after a hidden failed page even when an earlier page is visible', async () => {
  let pageRequests = 0;
  let vectorRequests = 0;
  const ready = new Set();
  const feed = await setup({
    getPage: async () => { const id = ++pageRequests; return {sources: [], items: [{id}], cursor: id < 3 ? {id, publishedAt: `2026-09-0${id}T00:00:00Z`} : null}; },
    getScoringVectors: async (ids) => {
      if (++vectorRequests === 2) throw new Error('Second page vectors unavailable');
      for (const id of ids) ready.add(id);
      return {items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))};
    },
  }, 'https://mindstream.test/', true, (item) => ready.has(item.id) ? (item.id === 2 ? 0.1 : 0.9) : null);
  feed._state.filterEnabled = true;
  feed._state.manualThreshold = 50;
  feed._refreshProjection = () => { for (const [id, card] of feed._state.cards) card.hidden = !ready.has(id) || id === 2; };
  await feed._loadMore();
  const originalError = console.error;
  console.error = () => {};
  try { await feed._loadMore(); } finally { console.error = originalError; }
  assert.equal(pageRequests, 2);
  assert.equal(feed._state.cards.get(1).hidden, false, 'earlier card remains visible');

  await feed._status.children.at(-1).events.get('click')();

  assert.equal(pageRequests, 3, 'Refresh continues from the recovered batch despite the earlier visible card');
  assert.equal(feed._state.cards.get(2).hidden, true);
  assert.equal(feed._state.cards.get(3).hidden, false);
});

test('disabling hiding retains scoring Refresh feedback and allows pagination', async () => {
  let pageRequests = 0;
  let vectorRequests = 0;
  const ready = new Set();
  const feed = await setup({
    getPage: async () => { const id = ++pageRequests; return {sources: [], items: [{id}], cursor: id < 3 ? {id, publishedAt: `2026-09-0${id}T00:00:00Z`} : null}; },
    getScoringVectors: async (ids) => { if (++vectorRequests === 2) throw new Error('Scoring unavailable'); for (const id of ids) ready.add(id); return {items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))}; },
  }, 'https://mindstream.test/', true, (item) => ready.has(item.id) ? 0.9 : null);
  feed._state.filterEnabled = true;
  feed._render();
  await feed._loadMore();
  const originalError = console.error;
  console.error = () => {};
  try { await feed._loadMore(); } finally { console.error = originalError; }
  await feed._identityMenu.events.get('interest-settings-change')({detail: {filterEnabled: false, thresholdPercent: 50}});
  assert.equal(feed._status.children.at(-1).getAttribute('aria-label'), 'Refresh');

  await feed._loadMore();

  assert.equal(pageRequests, 3, 'turning hiding off removes the scoring failure pagination gate');
  assert.equal(feed._state.cards.get(2).hidden, false);
  assert.equal(feed._status.children.at(-1).getAttribute('aria-label'), 'Refresh', 'scoring feedback remains actionable');
});

test('enabling hiding after a failed background request waits for explicit Refresh', async () => {
  let pageRequests = 0;
  let vectorRequests = 0;
  let rejectVectors;
  const feed = await setup({
    getPage: async () => { pageRequests++; return {sources: [], items: [{id: 1}], cursor: {id: 1, publishedAt: '2026-09-07T00:00:00Z'} }; },
    getScoringVectors: (ids) => { vectorRequests++; if (vectorRequests === 1) return new Promise((resolve, reject) => { rejectVectors = reject; }); return Promise.resolve({items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))}); },
  }, 'https://mindstream.test/', true, () => null);
  feed._render();
  await feed._loadMore();
  const originalError = console.error;
  console.error = () => {};
  try { rejectVectors(new Error('Background scoring failed')); await new Promise((resolve) => setImmediate(resolve)); } finally { console.error = originalError; }
  await feed._identityMenu.events.get('interest-settings-change')({detail: {filterEnabled: true, thresholdPercent: 50}});

  assert.equal(vectorRequests, 1, 'enabling hiding does not automatically retry a failed background request');
  assert.equal(feed._status.children.at(-1).getAttribute('aria-label'), 'Refresh');
});

test('Refresh resolves all loaded pages after multiple background scoring failures', async () => {
  let pageRequests = 0;
  const vectorCalls = [];
  const ready = new Set();
  const feed = await setup({
    getPage: async () => { const id = ++pageRequests; return {sources: [], items: [{id}], cursor: id === 1 ? {id: 1, publishedAt: '2026-09-07T00:00:00Z'} : null}; },
    getScoringVectors: async (ids) => {
      vectorCalls.push(ids);
      if (vectorCalls.length <= 2) throw new Error('Background scoring unavailable');
      for (const id of ids) ready.add(id);
      return {items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))};
    },
  }, 'https://mindstream.test/', true, (item) => ready.has(item.id) ? (item.id === 1 ? 0.1 : 0.9) : null);
  feed._render();
  const originalError = console.error;
  console.error = () => {};
  try {
    await feed._loadMore();
    await new Promise((resolve) => setImmediate(resolve));
    await feed._loadMore();
    await new Promise((resolve) => setImmediate(resolve));
  } finally { console.error = originalError; }
  assert.deepEqual(vectorCalls, [[1], [2]]);

  await feed._identityMenu.events.get('interest-settings-change')({detail: {filterEnabled: true, thresholdPercent: 50}});
  await feed._status.children.at(-1).events.get('click')();

  assert.deepEqual(vectorCalls, [[1], [2], [1, 2]], 'Refresh retries every unresolved loaded publication');
  assert.equal(ready.has(1), true);
  assert.equal(ready.has(2), true);
  assert.equal(feed._state.scoringError, false);
});
