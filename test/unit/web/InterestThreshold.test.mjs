import assert from 'node:assert/strict';
import test from 'node:test';

import { createTestContainer } from '../di-node.mjs';

test('manual threshold uses displayed integer percentages for highlighting and hiding', async () => {
  const container = await createTestContainer();
  const indicator = await container.get('Mindstream_Web_InterestIndicator$');
  const filter = await container.get('Mindstream_Web_InterestFilter$');
  const entries = [
    { pubId: 1, score: 0.799 },
    { pubId: 2, score: 0.501 },
    { pubId: 3, score: 0.504 },
    { pubId: 4, score: 0.95 },
  ];
  const result = indicator.resolveTopInterestRangeManual(entries, 50);
  assert.equal(result.threshold, 50);
  assert.deepEqual([...result.topIds], [1, 2, 3, 4]);
  for (const { pubId, score } of entries) {
    assert.equal(result.topIds.has(pubId), filter.shouldShowPublication({ score, enabled: true, thresholdPercent: 50, hasInterestProfile: true }));
  }
  assert.equal(filter.shouldShowPublication({ score: 0.799, enabled: true, thresholdPercent: 80, hasInterestProfile: true }), true);
});

test('automatic threshold gives identical decisions to equal displayed percentages', async () => {
  const container = await createTestContainer();
  const indicator = await container.get('Mindstream_Web_InterestIndicator$');
  const filter = await container.get('Mindstream_Web_InterestFilter$');
  const entries = [
    { pubId: 1, score: 0.501 },
    { pubId: 2, score: 0.504 },
    { pubId: 3, score: 0.95 },
  ];
  const result = indicator.resolveTopInterestRange(entries);
  assert.equal(result.threshold, 50);
  assert.equal(result.topIds.has(1), result.topIds.has(2));
  assert.equal(result.topIds.has(2), result.topIds.has(3));
  for (const { pubId, score } of entries) {
    assert.equal(result.topIds.has(pubId), filter.shouldShowPublication({ score, enabled: true, thresholdPercent: result.threshold, hasInterestProfile: true }));
  }
});

test('automatic threshold preserves the 0.9 and 0.8 range formulas and degenerate sets', async () => {
  const container = await createTestContainer();
  const indicator = await container.get('Mindstream_Web_InterestIndicator$');
  const representative = indicator.resolveTopInterestRange([
    { pubId: 1, score: 0.1 },
    { pubId: 2, score: 0.2 },
    { pubId: 3, score: 0.3 },
    { pubId: 4, score: 0.95 },
  ]);
  assert.equal(representative.threshold, 26);
  assert.deepEqual([...representative.topIds], [3, 4]);

  const uniform = indicator.resolveTopInterestRange([
    { pubId: 5, score: 0.5 },
    { pubId: 6, score: 0.504 },
  ]);
  assert.equal(uniform.threshold, 50);
  assert.deepEqual([...uniform.topIds], [5, 6]);

  const empty = indicator.resolveTopInterestRange([]);
  assert.equal(empty.threshold, 0);
  assert.deepEqual([...empty.topIds], []);
});
