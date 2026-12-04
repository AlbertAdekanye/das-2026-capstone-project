import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../src/lib/rateLimit.js';

test('rate limiter', async (t) => {
  await t.test('allows requests up to the configured limit', () => {
    const limiter = createRateLimiter({
      limit: 2,
      windowMs: 1000,
    });

    assert.equal(limiter.consume('127.0.0.1').allowed, true);
    assert.equal(limiter.consume('127.0.0.1').allowed, true);
    assert.equal(limiter.consume('127.0.0.1').allowed, false);
  });

  await t.test('tracks different IP addresses independently', () => {
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 1000,
    });

    assert.equal(limiter.consume('192.168.1.1').allowed, true);
    assert.equal(limiter.consume('192.168.1.1').allowed, false);
    assert.equal(limiter.consume('192.168.1.2').allowed, true);
  });

  await t.test('resets the limit after the time window', () => {
    let currentTime = 1000;

    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 500,
      now: () => currentTime,
    });

    assert.equal(limiter.consume('127.0.0.1').allowed, true);
    assert.equal(limiter.consume('127.0.0.1').allowed, false);

    currentTime = 1500;

    assert.equal(limiter.consume('127.0.0.1').allowed, true);
  });

  await t.test('rejects invalid configuration', () => {
    assert.throws(() => createRateLimiter({
      limit: 0,
      windowMs: 1000,
    }));

    assert.throws(() => createRateLimiter({
      limit: 5,
      windowMs: 0,
    }));
  });
});
