import { Injectable, Logger } from '@nestjs/common';

/**
 * A short-lived read cache in front of the Swiggy MCP tools.
 *
 * The reason this exists: Swiggy rate-limits us, and we were earning it. One
 * visit to the group cart fetched the address book repeatedly, each fetch
 * retried up to three times, and nothing remembered an answer that had not
 * changed in minutes. A 429 then surfaced as "Swiggy hiccuped, retry" — so the
 * app retried, and the limit deepened.
 *
 * Deliberately in-process rather than Redis. The API runs as a single
 * container, so a Map gets essentially all of the benefit with no new
 * dependency and nothing to operate; the cost is a cold cache after a deploy,
 * which is a few extra calls once. Moving to Redis later only changes this
 * file — callers never see it.
 *
 * Three mechanisms, and the later two matter as much as the first:
 *   TTL           — an answer stays fresh for a tool-specific window.
 *   Single-flight — concurrent identical calls share ONE upstream request,
 *                   which is what a component mounting twice actually does.
 *   Breaker       — once Swiggy says 429, stop asking. Caching only successes
 *                   left every page load free to poke a rate limiter and renew
 *                   the very window it was waiting out.
 */

/** Freshness window per tool. A tool absent from this map is NEVER cached. */
const TTL_MS: Readonly<Record<string, number>> = {
  // Address book: changes when the user edits it, and we invalidate on that.
  get_addresses: 10 * 60_000,
  // Payment instruments change about as often.
  get_payment_options: 10 * 60_000,
  // A restaurant's menu moves slowly; items go out of stock, prices rarely.
  get_restaurant_menu: 10 * 60_000,
  // Discovery. Short, because availability and ETA genuinely shift.
  search_restaurants: 3 * 60_000,
  search_menu: 5 * 60_000,
  search_products: 5 * 60_000,
  // Order history is polled by the orders screen. 30s is enough to collapse a
  // poll loop without making a just-placed order invisible.
  get_food_orders: 30_000,
  get_orders: 30_000,
};

/**
 * What a mutation makes stale. Anything not listed keeps its own TTL.
 *
 * Carts and tracking are absent from TTL_MS on purpose: they change under the
 * user's hands, and a stale cart is a wrong order.
 */
const INVALIDATES: Readonly<Record<string, readonly string[]>> = {
  create_address: ['get_addresses'],
  place_food_order: ['get_food_orders', 'get_orders'],
  place_order: ['get_orders', 'get_food_orders'],
};

/** Hard ceiling, so a long-running process cannot grow one entry per search. */
const MAX_ENTRIES = 500;

/**
 * Breaker cooldowns. Swiggy sends no Retry-After, so we pick one and escalate
 * while it keeps refusing — a fixed short cooldown against a long window is
 * just a slower version of the same mistake.
 */
const COOLDOWN_START_MS = 60_000;
const COOLDOWN_MAX_MS = 15 * 60_000;

interface Entry {
  value: unknown;
  expiresAt: number;
}

@Injectable()
export class McpCacheService {
  private readonly log = new Logger(McpCacheService.name);
  private readonly entries = new Map<string, Entry>();
  private readonly inFlight = new Map<string, Promise<unknown>>();

  /** (user:server) → when we may call Swiggy again, and how long we waited. */
  private readonly breakers = new Map<string, { until: number; cooldownMs: number }>();

  private hits = 0;
  private misses = 0;
  private coalesced = 0;
  private shortCircuited = 0;

  /** Whether this tool's answers may be reused at all. */
  cacheable(toolName: string): boolean {
    return toolName in TTL_MS;
  }

  /**
   * Run `load`, reusing a fresh answer or an identical in-flight call.
   *
   * Non-cacheable tools still get single-flight: two components asking for the
   * same cart at the same moment is one question, whatever the freshness rules.
   */
  async through<T>(
    userId: string,
    server: string,
    toolName: string,
    params: Record<string, unknown>,
    load: () => Promise<T>,
  ): Promise<T> {
    const key = this.key(userId, server, toolName, params);
    const ttl = TTL_MS[toolName];

    if (ttl !== undefined) {
      const hit = this.entries.get(key);
      if (hit && hit.expiresAt > Date.now()) {
        this.hits += 1;
        return hit.value as T;
      }
      if (hit) this.entries.delete(key); // expired
    }

    const flying = this.inFlight.get(key);
    if (flying) {
      this.coalesced += 1;
      return flying as Promise<T>;
    }

    this.misses += 1;
    const run = load()
      .then((value) => {
        // Only successes are cached; a failure must not be served to the next
        // caller as though it were an answer.
        if (ttl !== undefined) this.store(key, value, ttl);
        return value;
      })
      .finally(() => this.inFlight.delete(key));

    this.inFlight.set(key, run);
    return run;
  }

  /**
   * Milliseconds until we should call this server again, or 0 if it is open.
   *
   * Scoped to (user, server) because Swiggy's limit is on the grant — proven
   * by the same IP getting a clean 401 unauthenticated while the token got
   * 429 — so one throttled user must not stop everyone else.
   */
  rateLimitedFor(userId: string, server: string): number {
    const b = this.breakers.get(`${userId}:${server}`);
    if (!b) return 0;
    const left = b.until - Date.now();
    if (left > 0) return left;
    this.breakers.delete(`${userId}:${server}`);
    return 0;
  }

  /** Record a 429 and hold off, doubling the wait if it happens again. */
  markRateLimited(userId: string, server: string, retryAfterSec?: number): number {
    const key = `${userId}:${server}`;
    const prev = this.breakers.get(key);
    const cooldownMs = retryAfterSec
      ? retryAfterSec * 1000
      : Math.min(prev ? prev.cooldownMs * 2 : COOLDOWN_START_MS, COOLDOWN_MAX_MS);
    this.breakers.set(key, { until: Date.now() + cooldownMs, cooldownMs });
    this.log.warn(
      `Swiggy rate-limited ${server}; not calling again for ${Math.round(cooldownMs / 1000)}s`,
    );
    return cooldownMs;
  }

  /** A successful call proves the window has passed. */
  clearRateLimit(userId: string, server: string): void {
    this.breakers.delete(`${userId}:${server}`);
  }

  /** Counted when we refused locally instead of spending an upstream call. */
  countShortCircuit(): void {
    this.shortCircuited += 1;
  }

  /** Drop what a mutation just made wrong, for that user only. */
  invalidateFor(userId: string, toolName: string): void {
    const stale = INVALIDATES[toolName];
    if (!stale) return;
    let dropped = 0;
    for (const key of this.entries.keys()) {
      if (stale.some((t) => key.startsWith(`${userId}:`) && key.includes(`:${t}:`))) {
        this.entries.delete(key);
        dropped += 1;
      }
    }
    if (dropped) this.log.debug(`${toolName} invalidated ${dropped} cached entr(ies)`);
  }

  /** Everything for one user — used when their grant is re-authorised. */
  invalidateUser(userId: string): void {
    for (const key of this.entries.keys()) {
      if (key.startsWith(`${userId}:`)) this.entries.delete(key);
    }
  }

  /** Counters for a health endpoint or a log line; cheap and allocation-free. */
  stats() {
    const total = this.hits + this.misses;
    return {
      entries: this.entries.size,
      hits: this.hits,
      misses: this.misses,
      coalesced: this.coalesced,
      shortCircuited: this.shortCircuited,
      openBreakers: this.breakers.size,
      hitRate: total ? Number((this.hits / total).toFixed(3)) : 0,
    };
  }

  private store(key: string, value: unknown, ttl: number): void {
    if (this.entries.size >= MAX_ENTRIES) {
      // Insertion-ordered, so the first key is the oldest write. Evicting a
      // handful at a time keeps this off the hot path.
      let n = 0;
      for (const k of this.entries.keys()) {
        this.entries.delete(k);
        if (++n >= 32) break;
      }
    }
    this.entries.set(key, { value, expiresAt: Date.now() + ttl });
  }

  /**
   * The cache key. `userId` leads it, and that is a correctness requirement,
   * not tidiness: these answers are one person's address book and order
   * history, and a key without it would serve them to somebody else.
   */
  private key(userId: string, server: string, toolName: string, params: Record<string, unknown>): string {
    return `${userId}:${server}:${toolName}:${stableStringify(params)}`;
  }
}

/** JSON with object keys sorted, so argument order cannot split the cache. */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
    .join(',')}}`;
}
