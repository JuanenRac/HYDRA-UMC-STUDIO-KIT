// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
import { describe, expect, it } from 'vitest';
import {
  ago, bool, clientHeader, createConnectionsApi, createHttpClient, createMemoryStorage, createPrefs, createRecentList, finite, fraction,
  integerBetween, nullableFraction, oneOf, parseClient, parseEvent, shortText, type FetchLike,
} from '../src/index.js';

describe('validators at their exact limits', () => {
  it('finite takes any finite number and nothing else', () => {
    expect(finite(0)).toBe(0);
    expect(finite(-0.5)).toBe(-0.5);
    expect(finite(Number.NaN)).toBeUndefined();
    expect(finite(Infinity)).toBeUndefined();
    expect(finite(-Infinity)).toBeUndefined();
    expect(finite('1')).toBeUndefined();
    expect(finite(null)).toBeUndefined();
    expect(finite({})).toBeUndefined();
  });

  it('fraction takes 0 and 1 and refuses what is just outside them, NaN and text', () => {
    expect(fraction(0)).toBe(0);
    expect(fraction(1)).toBe(1);
    expect(fraction(-Number.EPSILON)).toBeUndefined();
    expect(fraction(1 + Number.EPSILON)).toBeUndefined();
    expect(fraction(Number.NaN)).toBeUndefined();
    expect(fraction('0.5')).toBeUndefined();
    expect(fraction(null)).toBeUndefined();
    expect(nullableFraction(undefined)).toBeUndefined();
    expect(nullableFraction(Number.NaN)).toBeUndefined();
  });

  it('integerBetween takes both ends and refuses the next integer, NaN, infinity and a fraction', () => {
    const one = integerBetween(1, 5);
    expect(one(1)).toBe(1);
    expect(one(5)).toBe(5);
    expect(one(0)).toBeUndefined();
    expect(one(6)).toBeUndefined();
    expect(one(Number.NaN)).toBeUndefined();
    expect(one(Infinity)).toBeUndefined();
    expect(one(2.0000001)).toBeUndefined();
    expect(one('2')).toBeUndefined();
    expect(integerBetween(-3, -1)(-3)).toBe(-3);
  });

  it('bool refuses numbers, text and null', () => {
    expect(bool(false)).toBe(false);
    expect(bool(0)).toBeUndefined();
    expect(bool('true')).toBeUndefined();
    expect(bool(null)).toBeUndefined();
  });

  it('shortText takes the exact length and the empty text and refuses a longer one or a non-string', () => {
    expect(shortText(3)('abc')).toBe('abc');
    expect(shortText(3)('')).toBe('');
    expect(shortText(3)('abcd')).toBeUndefined();
    expect(shortText(3)(123)).toBeUndefined();
    expect(shortText(3)(['a'])).toBeUndefined();
  });

  it('oneOf matches the exact value only', () => {
    const size = oneOf('small', 'large');
    expect(size('small')).toBe('small');
    expect(size('Small')).toBeUndefined();
    expect(size(undefined)).toBeUndefined();
    expect(size(['small'])).toBeUndefined();
  });
});

describe('createPrefs with odd stored values and patches', () => {
  const defaults = { shown: true, zoom: 3 };
  const schema = { shown: bool, zoom: integerBetween(1, 5) } as const;

  it('uses the defaults when the stored JSON is null, a number, a text or an array', () => {
    for (const stored of ['null', '7', '"text"', '[]', 'true']) {
      const prefs = createPrefs({ storage: createMemoryStorage({ p: stored }), key: 'p', defaults, schema });
      expect(prefs.get()).toEqual(defaults);
    }
  });

  it('keeps a valid field when its neighbour is invalid', () => {
    const prefs = createPrefs({ storage: createMemoryStorage({ p: JSON.stringify({ shown: false, zoom: Number.NaN }) }), key: 'p', defaults, schema });
    expect(prefs.get()).toEqual({ shown: false, zoom: 3 });
  });

  it('ignores a field that is not in the schema and an empty patch keeps the value', () => {
    const storage = createMemoryStorage();
    const prefs = createPrefs({ storage, key: 'p', defaults, schema });
    prefs.set({ extra: 1 } as unknown as Partial<typeof defaults>);
    prefs.set({});
    expect(prefs.get()).toEqual(defaults);
    expect(JSON.parse(storage.getItem('p') as string)).toEqual(defaults);
  });

  it('a patch with an invalid zoom at the limit leaves the old one and applies the other field', () => {
    const prefs = createPrefs({ storage: null, key: 'p', defaults, schema });
    prefs.set({ zoom: 5, shown: false });
    prefs.set({ zoom: 6, shown: true });
    expect(prefs.get()).toEqual({ shown: true, zoom: 5 });
  });
});

describe('parsers at their limits', () => {
  const client = {
    id: '0123456789abcdef', kind: 'studio', first_seen_utc: '2026-01-01T00:00:00Z', last_seen_utc: '2026-01-02T00:00:00Z',
  };
  const event = { id: 1, at_utc: '2026-01-01T00:00:00Z', action: 'login', client_kind: 'ios', client_id: 'c' };

  it('a client id must be exactly 16 lower-case hexadecimal characters', () => {
    expect(parseClient({ ...client, id: '0123456789abcde' })).toBeNull();
    expect(parseClient({ ...client, id: '0123456789abcdef0' })).toBeNull();
    expect(parseClient({ ...client, id: '0123456789ABCDEF' })).toBeNull();
    expect(parseClient({ ...client, id: 1234567890123456 })).toBeNull();
  });

  it('counters default to zero and refuse negative, fractional, NaN and text values', () => {
    for (const bad of [-1, 1.5, Number.NaN, '3', null]) {
      expect(parseClient({ ...client, active_sessions: bad, logins_ok: bad, logins_failed: bad })).toMatchObject({ activeSessions: 0, loginsOk: 0, loginsFailed: 0 });
    }
    expect(parseClient({ ...client, active_sessions: 0, logins_ok: 7 })).toMatchObject({ activeSessions: 0, loginsOk: 7 });
  });

  it('text fields are cut at their limit, and an empty or blank one is dropped', () => {
    const parsed = parseClient({ ...client, user: 'u'.repeat(61), app_version: 'v'.repeat(25), ip: '1'.repeat(65) });
    expect(parsed?.user).toHaveLength(60);
    expect(parsed?.appVersion).toHaveLength(24);
    expect(parsed?.ip).toHaveLength(64);
    const blank = parseClient({ ...client, user: '   ', agent: '', ip: 5 });
    expect(blank).not.toHaveProperty('user');
    expect(blank).not.toHaveProperty('agent');
    expect(blank).not.toHaveProperty('ip');
  });

  it('only a boolean is kept as two-factor, and only local or remote as origin', () => {
    expect(parseClient({ ...client, two_factor: 'true', origin: 'LOCAL' })).not.toHaveProperty('twoFactor');
    expect(parseClient({ ...client, two_factor: false, origin: 'remote' })).toMatchObject({ twoFactor: false, origin: 'remote' });
    expect(parseClient({ ...client, origin: 'LOCAL' })).not.toHaveProperty('origin');
  });

  it('an array or a text is not a client or an event', () => {
    expect(parseClient([])).toBeNull();
    expect(parseClient('x')).toBeNull();
    expect(parseEvent([])).toBeNull();
    expect(parseEvent(7)).toBeNull();
  });

  it('an event accepts the id 1, refuses a negative id, NaN, a text id and a missing client', () => {
    expect(parseEvent(event)).toMatchObject({ id: 1, kind: 'ios' });
    expect(parseEvent({ ...event, id: -1 })).toBeNull();
    expect(parseEvent({ ...event, id: Number.NaN })).toBeNull();
    expect(parseEvent({ ...event, id: '1' })).toBeNull();
    expect(parseEvent({ ...event, client_id: undefined })).toBeNull();
    expect(parseEvent({ ...event, at_utc: 'not a date' })).toBeNull();
    expect(parseEvent({ ...event, at_utc: 5 })).toBeNull();
  });
});

describe('ago at the edges of each unit', () => {
  const now = Date.parse('2026-01-10T00:00:00Z');
  const before = (seconds: number): string => new Date(now - seconds * 1000).toISOString();

  it('changes unit exactly at 60 s, 60 min and 48 h', () => {
    expect(ago(before(0), now)).toBe('0s');
    expect(ago(before(59), now)).toBe('59s');
    expect(ago(before(60), now)).toBe('1m');
    expect(ago(before(3599), now)).toBe('59m');
    expect(ago(before(3600), now)).toBe('1h 0m');
    expect(ago(before(48 * 3600 - 1), now)).toBe('47h 59m');
    expect(ago(before(48 * 3600), now)).toBe('2d');
  });

  it('shows a date in the future as 0s and an empty text as unknown', () => {
    expect(ago(before(-30), now)).toBe('0s');
    expect(ago('', now)).toBe('-');
  });
});

describe('clientHeader at its length limits', () => {
  it('takes 24 characters and refuses 25 or an empty text', () => {
    expect(clientHeader('a'.repeat(24), '1')['X-Hydra-Client']).toBe(`${'a'.repeat(24)}/1`);
    expect(clientHeader('a'.repeat(25), '1')['X-Hydra-Client']).toBe('other/1');
    expect(clientHeader('', '1')['X-Hydra-Client']).toBe('other/1');
    expect(clientHeader('studio', '1'.repeat(24))['X-Hydra-Client']).toBe(`studio/${'1'.repeat(24)}`);
    expect(clientHeader('studio', '1'.repeat(25))['X-Hydra-Client']).toBe('studio/0');
    expect(clientHeader('studio', '')['X-Hydra-Client']).toBe('studio/0');
  });
});

describe('the limit of the events', () => {
  const urls = (): { urls: string[]; events: (limit?: number) => Promise<unknown> } => {
    const seen: string[] = [];
    const fetch: FetchLike = async (url) => { seen.push(url); return new Response('{"events":[]}', { status: 200 }); };
    return { urls: seen, events: createConnectionsApi(createHttpClient({ fetch, retries: 0 })).events };
  };

  it('cuts a fraction down, takes the exact ends and clamps a negative number or infinity', async () => {
    const run = urls();
    for (const limit of [1.9, 1, 500, 501, -5, Infinity, -Infinity]) await run.events(limit);
    expect(run.urls).toEqual([1, 1, 500, 500, 1, 500, 1].map((limit) => `/api/connections/events?limit=${limit}`));
  });

  it('asks for the default 50 events when the limit is NaN', async () => {
    const run = urls();
    await run.events(Number.NaN);
    expect(run.urls).toEqual(['/api/connections/events?limit=50']);
  });
});

describe('createRecentList at its limits', () => {
  it('takes an entry of exactly 200 characters and refuses one of 201', () => {
    const list = createRecentList({ storage: null, key: 'k' });
    list.push('x'.repeat(200));
    list.push('y'.repeat(201));
    expect(list.get()).toEqual(['x'.repeat(200)]);
  });

  it('keeps at least one entry when max is 0, negative or a fraction', () => {
    for (const max of [0, -4, 0.4]) {
      const list = createRecentList({ storage: null, key: 'k', max });
      list.push('a');
      list.push('b');
      expect(list.get()).toEqual(['b']);
    }
  });

  it('truncates a fractional max', () => {
    const fractional = createRecentList({ storage: null, key: 'k', max: 2.9 });
    for (const item of ['a', 'b', 'c']) fractional.push(item);
    expect(fractional.get()).toEqual(['c', 'b']);
  });

  it('falls back to 10 entries when max is NaN', () => {
    const list = createRecentList({ storage: null, key: 'k', max: Number.NaN });
    for (let i = 0; i < 30; i += 1) list.push(String(i));
    expect(list.get()).toHaveLength(10);
  });

  it('removing an entry that is not there leaves the list as it was', () => {
    const list = createRecentList({ storage: createMemoryStorage(), key: 'k' });
    list.push('a');
    list.remove('zzz');
    expect(list.get()).toEqual(['a']);
  });

  it('cleans a stored list that is an object, null or text', () => {
    for (const stored of ['{"a":1}', 'null', '"abc"']) {
      expect(createRecentList({ storage: createMemoryStorage({ k: stored }), key: 'k' }).get()).toEqual([]);
    }
  });
});
