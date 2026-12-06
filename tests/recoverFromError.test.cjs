const assert = require('node:assert/strict');
const { test } = require('node:test');
const { loadTypeScript } = require('./helpers.cjs');

test('stale-deploy errors are recognised, other errors are not', () => {
  const { isStaleDeployError } = loadTypeScript('lib/recoverFromError.ts', {});
  const chunk = new Error('Loading chunk 684 failed.');
  chunk.name = 'ChunkLoadError';
  assert.equal(isStaleDeployError(chunk), true);
  assert.equal(isStaleDeployError(new TypeError('Failed to fetch dynamically imported module: /x.js')), true);
  assert.equal(isStaleDeployError(new TypeError("Cannot read properties of undefined (reading 'features')")), false);
});
