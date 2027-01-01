// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
import { describe, expect, it } from 'vitest';
import { createHttpClient, createMemoryStorage, createSession, type FetchLike, type SessionStores, type StorageLike } from '../src/index.js';

function setup() {
  const local = createMemoryStorage();
  const session = createMemoryStorage();
  const stores: SessionStores = { local, session };
  return { local, session, stores, auth: createSession({ stores }) };
}

describe('a renewal that answers late', () => {
  it('does not open a session that was signed out, nor save it on the device', () => {
    const { auth, local } = setup();
    auth.saveLoginTokens('t1', 'r1');
    expect(auth.readRefreshToken()).toBe('r1');
    auth.clear();
    auth.replaceToken('t2', 'r2');
    expect(auth.signedIn.get()).toBe(false);
    expect(auth.readToken()).toBeNull();
    expect(local.dump()).toEqual({});
  });

  it('does not write over the login that came after it', () => {
    const { auth } = setup();
    auth.saveLoginTokens('admin', 'admin-refresh');
    auth.readRefreshToken();
    auth.saveLoginTokens('operator', 'operator-refresh');
    auth.replaceToken('admin-2', 'admin-refresh-2');
    expect([auth.readToken(), auth.readRefreshToken()]).toEqual(['operator', 'operator-refresh']);
  });

  it('is thrown away when another tab signed out or signed in meanwhile', () => {
    const { auth, stores, local } = setup();
    auth.saveLoginTokens('t1', 'r1', true);
    const other = createSession({ stores });
    auth.readRefreshToken();
    other.saveLoginTokens('someone', 'else', true);
    auth.replaceToken('t2', 'r2');
    expect(local.getItem('hydra_token')).toBe('someone');
    other.clear();
    auth.replaceToken('t3');
    expect(local.dump()).toEqual({});
  });

  it('still renews the session it belongs to, twice in a row', () => {
    const { auth } = setup();
    auth.saveLoginTokens('t1', 'r1');
    for (const n of [2, 3]) {
      auth.readRefreshToken();
      auth.replaceToken(`t${n}`, `r${n}`);
      expect(auth.readToken()).toBe(`t${n}`);
    }
  });
});

describe('a login without a refresh token', () => {
  it('drops the refresh token of whoever was signed in before', () => {
    const { auth } = setup();
    auth.saveLoginTokens('admin', 'admin-refresh', true);
    auth.saveLoginTokens('operator', undefined, true);
    expect(auth.readRefreshToken()).toBeNull();
    expect(auth.allRefreshTokens()).toEqual([]);
  });
});

describe('a browser that refuses to store', () => {
  const refusing = (initial: Record<string, string> = {}): StorageLike => ({
    getItem: (key) => initial[key] ?? null,
    setItem: () => { throw new Error('blocked'); },
    removeItem: () => { throw new Error('blocked'); },
  });

  it('keeps the limited token of a launch address and never falls back to the saved login', () => {
    const auth = createSession({ stores: { session: refusing(), local: refusing({ hydra_token: 'admin', hydra_refresh_token: 'admin-refresh' }) } });
    auth.adoptLaunchToken('https://cm5.local/#token=viewer');
    expect(auth.readToken()).toBe('viewer');
    expect(auth.readRefreshToken()).toBeNull();
    auth.clear();
    expect(auth.readToken()).toBeNull();
  });

  it('keeps a login for this page when it cannot be saved', () => {
    const auth = createSession({ stores: { session: null, local: refusing() } });
    auth.saveLoginTokens('t1', 'r1', true);
    expect([auth.readToken(), auth.readRefreshToken(), auth.signedIn.get()]).toEqual(['t1', 'r1', true]);
  });
});

describe('the token and the address', () => {
  const sent = async (baseUrl: string, path: string): Promise<string | undefined> => {
    let header: string | undefined;
    const fetch: FetchLike = async (_url, init) => {
      header = (init?.headers as Record<string, string>).Authorization;
      return new Response('{}');
    };
    await createHttpClient({ baseUrl, fetch, getToken: () => 'secret' }).get(path);
    return header;
  };

  it('never goes to another server through a path that only looks like one of ours', async () => {
    for (const path of ['//other.example/x', '/\\other.example/x', '\\\\other.example/x']) {
      expect(await sent('', path)).toBeUndefined();
    }
    expect(await sent('', '/api/x')).toBe('Bearer secret');
    expect(await sent('https://cm5.local', '/api/x')).toBe('Bearer secret');
    expect(await sent('https://cm5.local', 'https://other.example/x')).toBeUndefined();
    expect(await sent('/studio', '/api/x')).toBe('Bearer secret');
  });
});

describe('a renewal that fails', () => {
  it('is told as a network failure', async () => {
    const http = createHttpClient({
      fetch: async () => new Response('', { status: 401 }),
      onUnauthorized: () => { throw new TypeError('offline'); },
    });
    const result = await http.attempt('/a');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.name).toBe('HttpError');
      expect(result.error.kind).toBe('network');
    }
  });
});
