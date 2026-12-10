import assert from 'node:assert/strict';
import test from 'node:test';

import { createTestContainer } from '../di-node.mjs';

const createStorage = (initialValues = {}) => {
  const values = new Map(Object.entries(initialValues));
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key), values };
};

const createBrowser = (initialValues) => {
  const storage = createStorage(initialValues);
  const beacons = [];
  const fetchRequests = [];
  const definitions = new Map();
  class Element { constructor() { this.classList = { add() {}, toggle() {} }; } }
  const customElements = { get: (name) => definitions.get(name), define: (name, value) => definitions.set(name, value) };
  return {
    HTMLElement: Element,
    IntersectionObserver: class {},
    URL,
    Blob,
    crypto: { randomUUID: () => '00000000-0000-4000-8000-000000000000' },
    document: {},
    fetch: async (url, options) => { fetchRequests.push({ url, options }); return { ok: true, json: async () => ({}) }; },
    getStorage: () => storage,
    getNavigator: () => ({ sendBeacon: (url) => { beacons.push(url); return true; } }),
    getLocation: () => ({ origin: 'https://mindstream.test' }),
    getWindow: () => ({ customElements, confirm: () => true }),
    addEventListener() {},
    removeEventListener() {},
    definitions,
    storage,
    beacons,
    fetchRequests,
  };
};

test('browser application links services and component definitions through DI', async () => {
  const container = await createTestContainer();
  const browser = createBrowser();
  container.register('Mindstream_Web_Platform_Browser$', browser);

  const app = await container.get('Mindstream_Web_App$');
  app.start();

  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  const storedVector = JSON.parse(browser.storage.getItem('mindstream.attention.interestVector'));
  assert.equal(storedVector.dim, 1536);
  assert.equal(storedVector.vector.length, 1536);
  assert.ok(storedVector.vector.every((value) => value === 0));
  assert.equal(interestScore.hasInterestProfile(), false);
  assert.equal(browser.storage.getItem('mindstream.identity.uuid'), null);
  assert.deepEqual(browser.beacons, []);

  app.start();
  assert.deepEqual(JSON.parse(browser.storage.getItem('mindstream.attention.interestVector')), storedVector);
  assert.deepEqual(browser.beacons, []);

  assert.ok(browser.definitions.get('mindstream-feed'));
  assert.ok(browser.definitions.get('mindstream-identity-menu'));

  const identity = await container.get('Mindstream_Web_Identity$');
  assert.equal(identity.activateIdentity(), '00000000-0000-4000-8000-000000000000');

  const attention = await container.get('Mindstream_Web_Attention$');
  attention.init({ dim: 2 });
  await attention.recordAttention({ type: 'source_click', pubId: 7 }, [1, 0]);
  const firstScore = attention.scorePublication([1, 0]);
  await attention.recordAttention({ type: 'source_click', pubId: 7 }, [0, 1]);
  await identity.ensureIdentityRegistered();
  await Promise.resolve();
  assert.ok(attention.scorePublication([1, 0]) < firstScore);
  assert.ok(attention.hasInterestProfile());
  assert.equal(browser.fetchRequests[0].url, '/api/identity');
  assert.ok(browser.fetchRequests.length > 0);
});

test('browser application restores an existing local interest vector at startup', async () => {
  const vector = Array(1536).fill(0);
  vector[0] = 1;
  const browser = createBrowser({
    'mindstream.attention.interestVector': JSON.stringify({ dim: 1536, vector }),
    'mindstream.attention.recentSignals': JSON.stringify([{ type: 'overview_open', pubId: 7 }]),
  });
  const container = await createTestContainer();
  container.register('Mindstream_Web_Platform_Browser$', browser);

  const app = await container.get('Mindstream_Web_App$');
  app.start();

  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  assert.equal(interestScore.hasInterestProfile(), true);
  assert.deepEqual(browser.beacons, []);
});
