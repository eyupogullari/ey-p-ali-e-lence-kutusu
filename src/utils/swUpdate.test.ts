import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyInstantSWUpdate,
  clearAppCaches,
  shouldTriggerBackgroundCheck,
} from './swUpdate';

test('shouldTriggerBackgroundCheck only triggers when app returns visible', () => {
  assert.equal(shouldTriggerBackgroundCheck('visible'), true);
  assert.equal(shouldTriggerBackgroundCheck('hidden'), false);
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

test('applyInstantSWUpdate clears cache, invokes skipWaiting updateSW(true), and reloads', async () => {
  const order: string[] = [];
  await applyInstantSWUpdate({
    clearCaches: async () => {
      order.push('clear');
      return 1;
    },
    updateSW: async (reloadPage?: boolean) => {
      order.push(`updateSW:${String(reloadPage)}`);
    },
    reload: () => {
      order.push('reload');
    },
    fallbackDelayMs: 0,
  });
  assert.deepEqual(order, ['clear', 'updateSW:true', 'reload']);
});
