import assert from 'node:assert/strict';
import test from 'node:test';

import { createTestContainer } from '../di-node.mjs';

const deferred = () => {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
};

test('attention waits for a 204 registration acknowledgment for the current identity', async () => {
  const first = deferred();
  const second = deferred();
  const third = deferred();
  const requests = [];
  const signals = [];
  const values = new Map([['mindstream.identity.uuid', '11111111-1111-4111-8111-111111111111']]);
  let storageHandler;
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const browser = {
    getStorage: () => storage,
    fetch: (url, options) => {
      requests.push({ url, options });
      return [first.promise, second.promise, third.promise][requests.length - 1];
    },
    addEventListener: (_name, handler) => { storageHandler = handler; },
    removeEventListener() {},
    getNavigator: () => ({ sendBeacon: (_url, body) => { signals.push(JSON.parse(body)); return true; } }),
    getLocation: () => ({ origin: 'https://mindstream.test' }),
    URL,
    Blob: null,
  };
  const container = await createTestContainer();
  container.register('Mindstream_Web_Platform_Browser$', browser);
  const identity = await container.get('Mindstream_Web_Identity$');

  identity.watchIdentity(() => {});
  const oldSignal = identity.sendAttentionSignal({ type: 'overview_open', pubId: 7 });
  values.set('mindstream.identity.uuid', '22222222-2222-4222-8222-222222222222');
  storageHandler({ key: 'mindstream.identity.uuid' });
  const currentSignal = identity.sendAttentionSignal({ type: 'overview_open', pubId: 8 });

  first.resolve({ status: 204 });
  assert.equal(await oldSignal, false);
  assert.deepEqual(signals, []);
  second.resolve({ status: 200 });
  assert.equal(await currentSignal, false);
  assert.deepEqual(signals, []);

  const acknowledgedSignal = identity.sendAttentionSignal({ type: 'overview_open', pubId: 9 });
  third.resolve({ status: 204 });
  assert.equal(await acknowledgedSignal, true);
  assert.equal(signals.length, 1);
  assert.equal(signals[0].identity, '22222222-2222-4222-8222-222222222222');
});
