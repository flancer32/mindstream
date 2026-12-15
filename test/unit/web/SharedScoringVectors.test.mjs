import assert from 'node:assert/strict';
import test from 'node:test';

import { createTestContainer } from '../di-node.mjs';

test('shared scoring-vector DTO rejects zero-norm vectors on every transport boundary', async () => {
  const container = await createTestContainer();
  const contract = await container.get('Mindstream_Shared_Api_ScoringVectors$');
  const zero = Array(contract.getVectorDimensions()).fill(0);

  assert.throws(() => contract.createItem({ publicationId: 1, revision: 'r1', vector: zero }), /non-zero norm/u);
  assert.throws(() => contract.createResponse({ items: [{ publicationId: 1, revision: 'r1', vector: zero }] }), /non-zero norm/u);
});
