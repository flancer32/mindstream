import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestContainer } from '../di-node.mjs';

class Element {
  constructor() { this.hidden = false; this.textContent = ''; this.children = /** @type {Element[]} */ ([]); this.events = new Map(); }
  setAttribute() {}
  append(/** @type {Element} */ child) { this.children.push(child); }
  addEventListener(/** @type {string} */ name, /** @type {() => unknown} */ callback) { this.events.set(name, callback); }
}

async function setup(/** @type {object} */ transport, href = 'https://mindstream.test/', hasInterestProfile = false) {
  const container = await createTestContainer();
  container.register('Mindstream_Web_Platform_Browser$', {HTMLElement: Element, URL, getLocation: () => ({href}), document: {createElement: () => new Element()}});
  container.register('Mindstream_Web_Transport_Feed$', transport);
  container.register('Mindstream_Web_InterestFilter$', {defaults: {enabled: false}});
  container.register('Mindstream_Web_InterestIndicator$', {});
  container.register('Mindstream_Web_InterestScore$', {
    init() {},
    initAttention() {},
    scoreItem() { return null; },
    setScoringVectors() {},
    resolveVectors: (items) => transport.getScoringVectors(items.map((item) => item.id)),
    hasInterestProfile: () => hasInterestProfile,
  });
  const Feed = await container.get('Mindstream_Web_Component_Feed$');
  const feed = new Feed();
  feed._state.attentionReady = hasInterestProfile;
  feed._status = new Element();
  feed._appendItems = (/** @type {Array<{id: number}>} */ items) => { for (const item of items) { feed._state.items.set(item.id, item); feed._state.cards.set(item.id, {hidden: false}); } };
  feed._refreshProjection = () => feed._updateStatus('');
  return feed;
}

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

test('scoring-vector request failure keeps the loaded article and pagination cursor', async () => {
  const cursor = {id: 1, publishedAt: '2026-09-07T00:00:00Z'};
  const feed = await setup({
    getPage: async () => ({sources: [], items: [{id: 1}], cursor}),
    getScoringVectors: async () => { throw new Error('Scoring service unavailable'); },
  }, 'https://mindstream.test/', true);
  const originalError = console.error;
  console.error = () => {};
  try {
    await feed._loadMore();
  } finally {
    console.error = originalError;
  }

  assert.equal(feed._state.items.has(1), true);
  assert.deepEqual(feed._state.cursor, cursor);
  assert.equal(feed._state.done, false);
  assert.equal(feed._state.scoringError, true);
  assert.match(feed._status.textContent, /interest scores are unavailable/u);
});

test('permalink view never loads a feed page and can recover from a failed request', async () => {
  let calls = 0;
  const feed = await setup({getScoringVectors: async (ids) => ({items: ids.map((publicationId) => ({publicationId, revision: `revision-${publicationId}`, vector: Array(1536).fill(publicationId / 100)}))}), getPage: () => assert.fail('permalink must not paginate'), getPublication: async (/** @type {number} */ id) => {
    assert.equal(id, 7);
    if (++calls === 1) throw new Error('Connection lost');
    return {sources: [], items: [{id: 7}]};
  }}, 'https://mindstream.test/?publication=7');
  await feed._loadMore();
  await feed._loadInitial();
  assert.equal(feed._loadFailed, true);
  await feed._status.children.at(-1).events.get('click')();
  assert.equal(feed._state.items.has(7), true);
});
