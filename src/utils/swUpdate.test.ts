import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyInstantSWUpdate,
  buildCacheBustedReloadUrl,
  checkRemoteBuildUpdate,
  clearAppCaches,
  isRemoteVersionNewer,
  shouldTriggerBackgroundCheck,
} from './swUpdate';

test('shouldTriggerBackgroundCheck only triggers when app returns visible', () => {
  assert.equal(shouldTriggerBackgroundCheck('visible'), true);
  assert.equal(shouldTriggerBackgroundCheck('hidden'), false);
});

test('isRemoteVersionNewer compares build ids safely', () => {
  assert.equal(isRemoteVersionNewer('20261220100000', '20261220090000'), true);
  assert.equal(isRemoteVersionNewer('20261220090000', '20261220090000'), false);
  assert.equal(isRemoteVersionNewer('20261220100000', 'dev'), false);
  assert.equal(isRemoteVersionNewer('', '20261220090000'), false);
});

test('checkRemoteBuildUpdate fetches uncached version.json and detects newer builds', async () => {
  const newerFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    assert.ok(url.includes('version.json?t='));
    assert.equal(init?.cache, 'no-store');
    return new Response(JSON.stringify({ buildId: '20261220105500' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;

  const res = await checkRemoteBuildUpdate('20261220090000', {
    baseUrl: '/eyup-ali/',
    fetchImpl: newerFetch,
    nowMs: 12345,
  });
  assert.equal(res.hasUpdate, true);
  assert.equal(res.remoteBuildId, '20261220105500');

  // Non-JSON SPA fallback page must not trigger false update
  const htmlFetch = (async () =>
    new Response('<!doctype html><html></html>', {
      status: 200,
      headers: { 'content-type': 'text/html' },
    })) as typeof fetch;
  const htmlRes = await checkRemoteBuildUpdate('20261220090000', { fetchImpl: htmlFetch });
  assert.equal(htmlRes.hasUpdate, false);
});

test('buildCacheBustedReloadUrl attaches version query cleanly', () => {
  assert.equal(
    buildCacheBustedReloadUrl('https://example.github.io/app/?foo=1', '20261220'),
    'https://example.github.io/app/?foo=1&v=20261220'
  );
  assert.equal(
    buildCacheBustedReloadUrl('https://example.github.io/app/?v=old', 'new'),
    'https://example.github.io/app/?v=new'
  );
});

test('clearAppCaches removes all cache entries safely', async () => {
  const deleted: string[] = [];
  const mockStore = {
    keys: async () => ['workbox-precache-v2', 'google-fonts-cache'],
    delete: async (name: string) => {
      deleted.push(name);
      return true;
    },
  };
  const count = await clearAppCaches(mockStore);
  assert.equal(count, 2);
  assert.deepEqual(deleted, ['workbox-precache-v2', 'google-fonts-cache']);
});

test('applyInstantSWUpdate clears cache, invokes skipWaiting updateSW(true), unregisters stale SW, and reloads', async () => {
  const order: string[] = [];
  await applyInstantSWUpdate({
    clearCaches: async () => {
      order.push('clear');
      return 1;
    },
    updateSW: async (reloadPage?: boolean) => {
      order.push(`updateSW:${String(reloadPage)}`);
    },
    unregisterSW: async () => {
      order.push('unregister');
    },
    reload: () => {
      order.push('reload');
    },
    fallbackDelayMs: 0,
  });
  assert.deepEqual(order, ['clear', 'updateSW:true', 'unregister', 'reload']);
});
