import { McpCacheService } from './mcp-cache.service';

/**
 * This cache sits between the app and a rate limiter, so the failure that
 * matters is not "a slow page" — it is serving one user another user's address
 * book, or holding a cart that has since changed. Those are the cases here.
 */
describe('McpCacheService', () => {
  let cache: McpCacheService;
  beforeEach(() => { cache = new McpCacheService(); });

  const load = (value: unknown) => jest.fn().mockResolvedValue(value);

  it('serves a second read of a cacheable tool from memory', async () => {
    const fn = load(['home']);
    await cache.through('u1', 'food', 'get_addresses', {}, fn);
    await cache.through('u1', 'food', 'get_addresses', {}, fn);

    expect(fn).toHaveBeenCalledTimes(1);
    expect(cache.stats()).toMatchObject({ hits: 1, misses: 1 });
  });

  it('NEVER caches a cart — a stale cart is a wrong order', async () => {
    const fn = load({ items: [] });
    await cache.through('u1', 'food', 'get_food_cart', {}, fn);
    await cache.through('u1', 'food', 'get_food_cart', {}, fn);

    expect(fn).toHaveBeenCalledTimes(2);
    expect(cache.cacheable('get_food_cart')).toBe(false);
  });

  it('keeps one user out of another user\'s answers', async () => {
    const mine = load(['my-address']);
    const theirs = load(['their-address']);
    await cache.through('u1', 'food', 'get_addresses', {}, mine);
    const got = await cache.through('u2', 'food', 'get_addresses', {}, theirs);

    expect(theirs).toHaveBeenCalledTimes(1);
    expect(got).toEqual(['their-address']);
  });

  it('treats different arguments as different questions', async () => {
    const fn = load([]);
    await cache.through('u1', 'food', 'search_restaurants', { q: 'pizza' }, fn);
    await cache.through('u1', 'food', 'search_restaurants', { q: 'biryani' }, fn);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('is not fooled by argument order', async () => {
    const fn = load([]);
    await cache.through('u1', 'food', 'search_restaurants', { q: 'pizza', veg: true }, fn);
    await cache.through('u1', 'food', 'search_restaurants', { veg: true, q: 'pizza' }, fn);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('collapses concurrent identical calls into one upstream request', async () => {
    // The real case: a component mounts twice and fires the same fetch. This
    // is what tripped Swiggy's limit, as much as the missing TTL did.
    let resolve!: (v: unknown) => void;
    const fn = jest.fn(() => new Promise((r) => { resolve = r; }));

    const all = Promise.all([
      cache.through('u1', 'food', 'get_addresses', {}, fn as never),
      cache.through('u1', 'food', 'get_addresses', {}, fn as never),
      cache.through('u1', 'food', 'get_addresses', {}, fn as never),
    ]);
    resolve(['home']);
    await all;

    expect(fn).toHaveBeenCalledTimes(1);
    expect(cache.stats().coalesced).toBe(2);
  });

  it('single-flights even tools it will not cache', async () => {
    let resolve!: (v: unknown) => void;
    const fn = jest.fn(() => new Promise((r) => { resolve = r; }));
    const all = Promise.all([
      cache.through('u1', 'food', 'get_food_cart', {}, fn as never),
      cache.through('u1', 'food', 'get_food_cart', {}, fn as never),
    ]);
    resolve({ items: [] });
    await all;
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does not cache a failure', async () => {
    const boom = jest.fn().mockRejectedValue(new Error('swiggy 500'));
    await expect(cache.through('u1', 'food', 'get_addresses', {}, boom)).rejects.toThrow();

    const ok = load(['home']);
    await expect(cache.through('u1', 'food', 'get_addresses', {}, ok)).resolves.toEqual(['home']);
    expect(ok).toHaveBeenCalledTimes(1);
  });

  it('expires an entry once its window passes', async () => {
    jest.useFakeTimers();
    try {
      const fn = load(['home']);
      await cache.through('u1', 'food', 'get_addresses', {}, fn);
      jest.advanceTimersByTime(11 * 60_000); // TTL is 10 min
      await cache.through('u1', 'food', 'get_addresses', {}, fn);
      expect(fn).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  describe('invalidation', () => {
    it('drops the address book when an address is created', async () => {
      const fn = load(['home']);
      await cache.through('u1', 'food', 'get_addresses', {}, fn);
      cache.invalidateFor('u1', 'create_address');
      await cache.through('u1', 'food', 'get_addresses', {}, fn);
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('drops order history when an order is placed', async () => {
      const fn = load([]);
      await cache.through('u1', 'food', 'get_food_orders', {}, fn);
      cache.invalidateFor('u1', 'place_food_order');
      await cache.through('u1', 'food', 'get_food_orders', {}, fn);
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('invalidates only the acting user', async () => {
      const mine = load(['a']);
      const theirs = load(['b']);
      await cache.through('u1', 'food', 'get_addresses', {}, mine);
      await cache.through('u2', 'food', 'get_addresses', {}, theirs);

      cache.invalidateFor('u1', 'create_address');
      await cache.through('u2', 'food', 'get_addresses', {}, theirs);

      expect(theirs).toHaveBeenCalledTimes(1); // u2 still served from cache
    });

    it('clears everything for a user on re-auth', async () => {
      const fn = load(['home']);
      await cache.through('u1', 'food', 'get_addresses', {}, fn);
      cache.invalidateUser('u1');
      await cache.through('u1', 'food', 'get_addresses', {}, fn);
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  describe('rate-limit breaker', () => {
    it('is open until Swiggy actually refuses', () => {
      expect(cache.rateLimitedFor('u1', 'food')).toBe(0);
    });

    it('holds off after a 429, and says for how long', () => {
      const waited = cache.markRateLimited('u1', 'food');
      expect(waited).toBe(60_000);
      expect(cache.rateLimitedFor('u1', 'food')).toBeGreaterThan(0);
    });

    it('honours a Retry-After when Swiggy sends one', () => {
      expect(cache.markRateLimited('u1', 'food', 5)).toBe(5_000);
    });

    it('doubles the wait while it keeps refusing, up to a cap', () => {
      expect(cache.markRateLimited('u1', 'food')).toBe(60_000);
      expect(cache.markRateLimited('u1', 'food')).toBe(120_000);
      expect(cache.markRateLimited('u1', 'food')).toBe(240_000);
      for (let i = 0; i < 10; i += 1) cache.markRateLimited('u1', 'food');
      expect(cache.markRateLimited('u1', 'food')).toBe(15 * 60_000); // capped
    });

    it('throttles one grant without stopping everyone else', () => {
      // Proven against the real API: the same IP got a clean 401 while the
      // token got 429, so the limit is on the grant, not the address.
      cache.markRateLimited('u1', 'food');
      expect(cache.rateLimitedFor('u2', 'food')).toBe(0);
    });

    it('does not stop the other Swiggy server', () => {
      cache.markRateLimited('u1', 'food');
      expect(cache.rateLimitedFor('u1', 'instamart')).toBe(0);
    });

    it('reopens once the window passes', () => {
      jest.useFakeTimers();
      try {
        cache.markRateLimited('u1', 'food', 2);
        expect(cache.rateLimitedFor('u1', 'food')).toBeGreaterThan(0);
        jest.advanceTimersByTime(2_100);
        expect(cache.rateLimitedFor('u1', 'food')).toBe(0);
      } finally {
        jest.useRealTimers();
      }
    });

    it('reopens immediately when a call succeeds', () => {
      cache.markRateLimited('u1', 'food');
      cache.clearRateLimit('u1', 'food');
      expect(cache.rateLimitedFor('u1', 'food')).toBe(0);
    });

    it('resets the escalation after a success, so one blip is not punished forever', () => {
      cache.markRateLimited('u1', 'food');
      cache.markRateLimited('u1', 'food'); // now at 120s
      cache.clearRateLimit('u1', 'food');
      expect(cache.markRateLimited('u1', 'food')).toBe(60_000); // back to the start
    });
  });

  it('stays bounded under a flood of distinct searches', async () => {
    for (let i = 0; i < 700; i += 1) {
      await cache.through('u1', 'food', 'search_restaurants', { q: `q${i}` }, load([]));
    }
    expect(cache.stats().entries).toBeLessThanOrEqual(500);
  });
});
