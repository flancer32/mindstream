import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestContainer } from '../di-node.mjs';

class Element {
  constructor() { this.hidden = false; this._text = ''; this.children = /** @type {Element[]} */ ([]); this.events = new Map(); this.attributes = new Map(); this.className = ''; this.classList = {toggle() {}}; this.style = {}; }
  get textContent() { return this._text; }
  set textContent(value) { this._text = String(value); this.children = []; }
  setAttribute(/** @type {string} */ name, /** @type {string} */ value) { this.attributes.set(name, value); }
  getAttribute(/** @type {string} */ name) { return this.attributes.get(name) ?? null; }
  querySelector() { return null; }
  remove() { this.removed = true; }
  replaceChildren(.../** @type {Element[]} */ children) { this.children = children; }
  append(.../** @type {Element[]} */ children) { this.children.push(...children); }
  prepend(/** @type {Element} */ child) { this.children.unshift(child); }
  insertBefore(/** @type {Element} */ child) { this.children.push(...child.children); }
  addEventListener(/** @type {string} */ name, /** @type {() => unknown} */ callback) { this.events.set(name, callback); }
}

async function setup(/** @type {object} */ transport, href = 'https://mindstream.test/', hasInterestProfile = false, scoreItem = () => null) {
  const container = await createTestContainer();
  const attentionCalls = [];
  container.register('Mindstream_Web_Platform_Browser$', {HTMLElement: Element, URL, getLocation: () => ({href, origin: new URL(href).origin}), document: {createElement: () => new Element(), createElementNS: () => new Element(), createDocumentFragment: () => new Element()}});
  container.register('Mindstream_Web_Transport_Feed$', transport);
  container.register('Mindstream_Web_InterestScore$', {
    init() {},
    initAttention() {},
    scoreItem,
    hasScoringVector: (item) => scoreItem(item) !== null,
    getScore: () => null,
    projectAttention() {},
    recordAttention: async (payload, item, options) => attentionCalls.push({payload, item, options}),
    setScoringVectors() {},
    resolveVectors: (items) => transport.getScoringVectors(items.map((item) => item.id)),
    hasInterestProfile: () => typeof hasInterestProfile === 'function' ? hasInterestProfile() : hasInterestProfile,
  });
  const Feed = await container.get('Mindstream_Web_Component_Feed$');
  const feed = new Feed();
  feed._testAttentionCalls = attentionCalls;
  feed._state.filterEnabled = false;
  feed._state.attentionReady = true;
  feed._status = new Element();
  return feed;
}

test('application header renders ordered groups and exact external links without the editorial note', async () => {
  const feed = await setup({ async getPage() { return { items: [], sources: [], cursor: null }; } });
  feed._render();
  feed._upgradeHeader();
  const header = feed.children[0];
  const [identity, controls, projects] = header.children[0].children;
  assert.deepEqual(identity.children.map((element) => element.className), ['feed-about', 'feed-home-link']);
  assert.deepEqual(controls.children.map((element) => element.className), ['feed-refresh', 'feed-filter', '']);
  assert.deepEqual(projects.children.map((element) => element.getAttribute('aria-label')), ['Send feedback', 'Source code']);
  assert.equal(projects.children[0].href, 'https://github.com/flancer32/mindstream/issues/new');
  assert.equal(projects.children[1].href, 'https://github.com/flancer32/mindstream');
  for (const link of projects.children) {
    assert.equal(link.target, '_blank');
    assert.equal(link.rel, 'noopener noreferrer');
    assert.equal(link.children[0].getAttribute('aria-hidden'), 'true');
  }
  assert.equal(header.children[1].removed, true);
});

test('active filtering keeps a new initial page unpublished while vectors are pending', async () => {
  let releaseVectors;
  let markRequested;
  const vectorsRequested = new Promise((resolve) => { markRequested = resolve; });
  let vectorsReady = false;
  const feed = await setup({
    getPage: async () => ({sources: [], items: [{id: 1}], cursor: null}),
    getScoringVectors: () => new Promise((resolve) => { releaseVectors = resolve; markRequested(); }),
  }, 'https://mindstream.test/', true, () => vectorsReady ? 0.5 : null);
  feed._state.filterEnabled = true;
  feed._refreshButton = new Element();

  const loading = feed._loadMore();
  await vectorsRequested;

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
  let markRequested;
  const vectorsRequested = new Promise((resolve) => { markRequested = resolve; });
  let page = 0;
  let vectorsReady = false;
  const feed = await setup({
    getPage: async () => ({sources: [], items: [{id: ++page}], cursor: page === 1 ? {id: 1, publishedAt: '2026-09-07T00:00:00Z'} : null}),
    getScoringVectors: (ids) => page === 1
      ? (vectorsReady = true, Promise.resolve({items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))}))
      : new Promise((resolve) => { releaseVectors = resolve; markRequested(); }),
  }, 'https://mindstream.test/', true, () => vectorsReady ? 0.5 : null);
  feed._state.filterEnabled = true;
  await feed._loadMore();

  const loading = feed._loadMore();
  await vectorsRequested;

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
  assert.equal(feed._status.children.at(-1).getAttribute('aria-label'), 'Try again');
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

test('inactive profile clears loading status after a nonfinal page', async () => {
  const feed = await setup({getPage: async () => ({sources: [], items: [{id: 1}], cursor: {id: 1, publishedAt: '2026-09-07T00:00:00Z'}})});
  await feed._loadMore();
  assert.equal(feed._state.done, false);
  assert.equal(feed._state.loading, false);
  assert.equal(feed._status.textContent, '');
});

test('a successful background score batch does not report another pending batch as failed', async () => {
  const ready = new Set();
  const releases = new Map();
  const started = new Map();
  const feed = await setup({
    getScoringVectors: (ids) => new Promise((resolve) => {
      started.get(ids[0])?.();
      releases.set(ids[0], () => {
        ready.add(ids[0]);
        resolve({items: [{publicationId: ids[0], revision: `revision-${ids[0]}`, vector: Array(1536).fill(0.01)}]});
      });
    }),
  }, 'https://mindstream.test/', true, (item) => ready.has(item.id) ? 0.8 : null);
  const items = [{id: 1}, {id: 2}];
  feed._appendItems(items);
  let markFirstStarted;
  let markSecondStarted;
  const firstStarted = new Promise((resolve) => { markFirstStarted = resolve; });
  const secondStarted = new Promise((resolve) => { markSecondStarted = resolve; });
  started.set(1, markFirstStarted);
  started.set(2, markSecondStarted);
  const first = feed._resolveScoringItems([items[0]]);
  const second = feed._resolveScoringItems([items[1]]);
  await Promise.all([firstStarted, secondStarted]);
  releases.get(1)();
  await first;
  assert.equal(feed._state.scoringError, false);
  assert.doesNotMatch(feed._status.textContent, /scores are unavailable/u);
  releases.get(2)();
  await second;
  assert.equal(feed._state.scoringError, false);
});

test('pagination scoring waits for sibling scores started by interest activation', async () => {
  let activeProfile = false;
  let pageRequests = 0;
  const ready = new Set([1]);
  const releases = new Map();
  const requested = new Map();
  const feed = await setup({
    getPage: async () => ++pageRequests === 1
      ? {sources: [], items: [{id: 1}, {id: 2}], cursor: {id: 2, publishedAt: '2026-09-07T00:00:00Z'}}
      : {sources: [], items: [{id: 3}], cursor: null},
    getScoringVectors: (ids) => new Promise((resolve) => {
      const id = ids[0];
      requested.get(id)?.();
      releases.set(id, () => {
        ready.add(id);
        resolve({items: [{publicationId: id, revision: `revision-${id}`, vector: Array(1536).fill(0.01)}]});
      });
    }),
  }, 'https://mindstream.test/', () => activeProfile, (item) => ready.has(item.id) ? 0.8 : null);
  await feed._loadMore();
  activeProfile = true;

  let markNeighborRequested;
  const neighborRequested = new Promise((resolve) => { markNeighborRequested = resolve; });
  requested.set(2, markNeighborRequested);
  const activation = feed._recordAttention({type: 'overview_open', pubId: 1}, {id: 1});
  await neighborRequested;
  releases.get(2)();
  await activation;

  let markPageRequested;
  const pageRequested = new Promise((resolve) => { markPageRequested = resolve; });
  requested.set(3, markPageRequested);
  await feed._loadMore();
  await pageRequested;
  const pageScoring = feed._scoringPendingById.get(3);
  releases.get(3)();
  await pageScoring;
  assert.equal(feed._state.scoringError, false);
  assert.doesNotMatch(feed._status.textContent, /scores are unavailable/u);

  await feed._waitForPendingScoring();
  assert.equal(feed._state.scoringError, false);
});

test('overlapping revisions resolve in order so an older response cannot replace the refreshed score', async () => {
  const container = await createTestContainer();
  const vectorRequests = [];
  const releaseByRevision = new Map();
  const requestedByRevision = new Map();
  const browser = {
    HTMLElement: Element,
    URL,
    indexedDB: null,
    getLocation: () => ({href: 'https://mindstream.test/', origin: 'https://mindstream.test'}),
    document: {createElement: () => new Element(), createElementNS: () => new Element(), createDocumentFragment: () => new Element()},
  };
  container.register('Mindstream_Web_Platform_Browser$', browser);
  container.register('Mindstream_Web_Attention$', {
    init() {},
    hasInterestProfile: () => true,
    getScore: () => null,
    scorePublication: (embedding) => embedding[0],
    recordAttention: async () => {},
  });
  container.register('Mindstream_Shared_Api_ScoringVectors$', {
    getVectorDimensions: () => 1536,
    getMaxPublicationIds: () => 50,
    createItem: (entry) => entry,
  });
  container.register('Mindstream_Web_Transport_Feed$', {
    getPage: async () => ({sources: [], items: [], cursor: null}),
    getScoringVectors: (ids) => {
      const id = ids[0];
      const revision = id === 1 ? (vectorRequests.filter((entry) => entry.id === id).length ? 'r2' : 'r1') : 'r1';
      vectorRequests.push({id, revision});
      return new Promise((resolve) => {
        requestedByRevision.get(revision)?.();
        releaseByRevision.set(revision, () => resolve({items: [{publicationId: id, revision, vector: Array(1536).fill(revision === 'r1' ? 0.1 : 0.9)}]}));
      });
    },
  });
  const Feed = await container.get('Mindstream_Web_Component_Feed$');
  const feed = new Feed();
  const interestScores = await container.get('Mindstream_Web_InterestScore$');
  const oldItem = {id: 1, scoringVectorRevision: 'r1'};
  const newItem = {id: 1, scoringVectorRevision: 'r2'};
  let markR1Requested;
  const r1Requested = new Promise((resolve) => { markR1Requested = resolve; });
  requestedByRevision.set('r1', markR1Requested);
  const oldRequest = feed._resolveVectorsTracked([oldItem]);
  await r1Requested;

  let markR2Requested;
  const r2Requested = new Promise((resolve) => { markR2Requested = resolve; });
  requestedByRevision.set('r2', markR2Requested);
  const newRequest = feed._resolveVectorsTracked([newItem]);
  assert.deepEqual(vectorRequests, [{id: 1, revision: 'r1'}], 'the new revision waits while the old request can still update the cache');

  releaseByRevision.get('r1')();
  await oldRequest;
  await r2Requested;
  releaseByRevision.get('r2')();
  await newRequest;

  assert.deepEqual(vectorRequests, [{id: 1, revision: 'r1'}, {id: 1, revision: 'r2'}]);
  assert.equal(interestScores.scoreItem(newItem), 0.9);
  assert.equal(interestScores.scoreItem(oldItem), null);
});

test('header filter button and settings share one saved filter state', async () => {
  const feed = await setup({}, 'https://mindstream.test/', false);
  feed._identityMenu = {};
  feed._filterButton = new Element();
  feed._filterButton.append(new Element());
  feed._filterButton.children[0].append(new Element());
  feed._filterOffMark = new Element();
  feed._filterMark = feed._filterButton.children[0].children[0];
  let saved = 0;
  feed._saveSettings = () => { saved++; };

  feed._setFilterEnabled(true);
  assert.equal(feed._identityMenu.filterEnabled, true);
  assert.equal(feed._filterButton.getAttribute('aria-pressed'), 'true');
  assert.equal(feed._filterOffMark.style.display, 'none');
  assert.equal(feed._filterMark.style.display, '');
  feed._setFilterEnabled(false);
  assert.equal(feed._identityMenu.filterEnabled, false);
  assert.equal(feed._filterButton.getAttribute('aria-pressed'), 'false');
  assert.equal(feed._filterOffMark.style.display, '');
  assert.equal(feed._filterMark.style.display, 'none');
  assert.equal(feed._filterOffMark.getAttribute('d'), 'M4 5h16M4 12h16M4 19h16');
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

test('active Refresh retains the old projection until one scoring resolution is ready', async () => {
  let pageRequests = 0;
  const resolvedIds = new Set();
  const vectorBatches = [];
  let markRefreshVectorsRequested;
  const refreshVectorsRequested = new Promise((resolve) => { markRefreshVectorsRequested = resolve; });
  let releaseRefreshVectors;
  const feed = await setup({
    getPage: async () => ({sources: [], items: [{id: ++pageRequests}], cursor: null}),
    getScoringVectors: (ids) => {
      vectorBatches.push(ids);
      if (pageRequests === 1) {
        for (const id of ids) resolvedIds.add(id);
        return Promise.resolve({items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))});
      }
      return new Promise((resolve) => { markRefreshVectorsRequested(); releaseRefreshVectors = () => { for (const id of ids) resolvedIds.add(id); resolve({items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))}); }; });
    },
  }, 'https://mindstream.test/', true, (item) => resolvedIds.has(item.id) ? 0.8 : null);
  feed._state.filterEnabled = true;
  await feed._loadMore();
  const oldCard = feed._state.cards.get(1);

  const refresh = feed._refreshFeed();
  await refreshVectorsRequested;
  assert.equal(feed._state.cards.get(1), oldCard);
  assert.equal(oldCard.removed, undefined, 'old publication remains readable while replacement vectors are pending');

  releaseRefreshVectors();
  await refresh;
  assert.deepEqual(vectorBatches, [[1], [2]], 'each page resolves scoring vectors once');
  assert.equal(oldCard.removed, true);
  assert.deepEqual([...feed._state.items.keys()], [2]);
});

test('active Refresh preserves filtered-empty status after replacing visible content', async () => {
  let pageRequests = 0;
  const feed = await setup({
    getPage: async () => ({sources: [], items: [{id: ++pageRequests}], cursor: null}),
    getScoringVectors: async (ids) => ({items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))}),
  }, 'https://mindstream.test/', true, (item) => item.id === 1 ? 0.9 : 0.1);
  feed._state.filterEnabled = true;
  feed._state.manualThreshold = 75;
  await feed._loadMore();
  assert.equal(feed._state.cards.get(1).hidden, false);

  await feed._refreshFeed();

  assert.equal(feed._state.cards.get(2).hidden, true);
  assert.match(feed._status.textContent, /No publications match your interests/u);
  assert.equal(feed._status.children.at(-1).getAttribute('aria-label'), 'Show all publications');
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
  const vectorAvailable = new Set();
  const feed = await setup({
    getPage: async () => {
      const id = ++pageRequests;
      return {sources: [], items: [{id}], cursor: id < 2 ? {id, publishedAt: `2026-09-0${id}T00:00:00Z`} : null};
    },
    getScoringVectors: async (ids) => {
      if (++vectorRequests === 2) throw new Error('Scoring service unavailable');
      for (const id of ids) vectorAvailable.add(id);
      return {items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(0.01)}))};
    },
  }, 'https://mindstream.test/', true, (item) => vectorAvailable.has(item.id) ? 0.5 : null);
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

test('permalink opening records attention only on deliberate summary activation', async () => {
  const feed = await setup({}, 'https://mindstream.test/?publication=7', false, () => 0.8);
  const item = {id: 7, annotation: 'Annotation', overview: 'Overview', publishedAt: '2026-09-07T00:00:00Z', title: 'Title', url: 'https://source.test/article'};
  feed._state.items.set(item.id, item);
  const card = feed._renderItem(item);
  const details = card.children[2];
  const summary = details.children[0];
  assert.equal(details.open, true);
  summary.events.get('click')();
  assert.equal(feed._testAttentionCalls.length, 0, 'initial permalink expansion is not a deliberate opening');

  details.open = false;
  summary.events.get('click')();
  assert.equal(feed._testAttentionCalls.length, 1);
  assert.deepEqual(feed._testAttentionCalls[0].payload, {type: 'overview_open', pubId: item.id});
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
  }, 'https://mindstream.test/', true, (item) => item.id < 3 ? item.id / 10 : 0.9);
  feed._state.filterEnabled = true;
  feed._state.manualThreshold = 50;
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
  feed._state.manualThreshold = 50;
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
  try { rejectVectors(new Error('Background scoring failed')); await feed._waitForPendingScoring(); } finally { console.error = originalError; }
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
    await feed._waitForPendingScoring();
    await feed._loadMore();
    await feed._waitForPendingScoring();
  } finally { console.error = originalError; }
  assert.deepEqual(vectorCalls, [[1], [2]]);

  await feed._identityMenu.events.get('interest-settings-change')({detail: {filterEnabled: true, thresholdPercent: 50}});
  await feed._status.children.at(-1).events.get('click')();

  assert.deepEqual(vectorCalls, [[1], [2], [1, 2]], 'Refresh retries every unresolved loaded publication');
  assert.equal(ready.has(1), true);
  assert.equal(ready.has(2), true);
  assert.equal(feed._state.scoringError, false);
});
