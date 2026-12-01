import { test } from 'node:test';
import assert from 'node:assert/strict';
import { googleAuth, pendingGoogle } from '../src/google-auth.ts';
import type { Env } from '../src/ml.ts';

function fixture(existingIdentity = false, existingEmail = false) {
  return { APP_URL: 'https://stark.test', SESSION_SECRET: 'test-secret-not-for-production', GOOGLE_CLIENT_ID: 'test-client', GOOGLE_CLIENT_SECRET: 'test-client-secret',
    DB: { prepare(sql: string) { return { bind() { return this; }, async first() { return sql.includes('google_identities') ? (existingIdentity ? { account_id: 'account-1' } : null) : (existingEmail ? { id: 'password-account' } : null); } }; } },
  } as unknown as Env;
}
async function flow(env: Env) {
  const start = await googleAuth(new Request('https://stark.test/api/auth/google/start'), env);
  const target = new URL(start!.headers.get('location')!);
  const cookie = start!.headers.getSetCookie().find(c => c.startsWith('__Host-stark_google_flow='))!.split(';')[0];
  return { target, cookie, request: new Request('https://stark.test/api/auth/google/callback?code=test-code&state=' + target.searchParams.get('state'), { headers: { cookie } }) };
}
test('Google is disabled without credentials and never redirects to Google', async () => {
  const env = fixture(); delete env.GOOGLE_CLIENT_SECRET;
  const status = await googleAuth(new Request('https://stark.test/api/auth/google/status'), env);
  assert.equal((await status!.json()).enabled, false);
  const response = await googleAuth(new Request('https://stark.test/api/auth/google/start'), env);
  assert.equal(new URL(response!.headers.get('location')!).origin, env.APP_URL);
});
test('authorization uses a fixed callback, state, PKCE and a secure cookie', async () => {
  const env = fixture(); const { target, cookie } = await flow(env);
  assert.equal(target.origin, 'https://accounts.google.com');
  assert.equal(target.searchParams.get('redirect_uri'), env.APP_URL + '/api/auth/google/callback');
  assert.equal(target.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(target.searchParams.get('code_challenge')!.length >= 43);
  assert.match(cookie, /^__Host-stark_google_flow=/);
});
test('missing or mismatched state is rejected before exchanging the code', async (t) => {
  const env = fixture(); const { cookie } = await flow(env);
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Must not fetch'); });
  for (const headers of [{}, { cookie }]) {
    const response = await googleAuth(new Request(env.APP_URL + '/api/auth/google/callback?code=x&state=wrong', { headers }), env);
    assert.match(response!.headers.get('location')!, /google_error=expired/);
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});
test('new verified Google identity produces a signed pending profile, not a login session', async (t) => {
  const env = fixture(); const { request } = await flow(env);
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (String(url).includes('/token')) {
      assert.ok(String(options!.body).includes('code_verifier='));
      return Response.json({ access_token: 'test-access', token_type: 'Bearer' });
    }
    assert.equal(new Headers(options!.headers).get('authorization'), 'Bearer test-access');
    return Response.json({ sub: 'google-123', email: 'person@example.com', email_verified: true, name: 'Pessoa Teste' });
  });
  const response = await googleAuth(request, env);
  const cookies = response!.headers.getSetCookie();
  assert.ok(!cookies.some(c => c.startsWith('sd_acct=')));
  const pending = cookies.find(c => c.startsWith('__Host-stark_google_pending='))!;
  assert.match(pending, /HttpOnly; Secure; SameSite=Lax/);
  const profile = await pendingGoogle(new Request(env.APP_URL, { headers: { cookie: pending.split(';')[0] } }), env);
  assert.equal(profile!.sub, 'google-123');
  assert.equal(profile!.email, 'person@example.com');
  assert.equal(await pendingGoogle(new Request(env.APP_URL, { headers: { cookie: pending.split(';')[0] + 'tampered' } }), env), null);
});
test('unverified Google email cannot register or log in', async (t) => {
  const env = fixture(); const { request } = await flow(env);
  t.mock.method(globalThis, 'fetch', async (url) => Response.json(String(url).includes('/token') ? { access_token: 'token', token_type: 'Bearer' } : { sub: '123', email: 'person@example.com', email_verified: false }));
  assert.match((await googleAuth(request, env))!.headers.get('location')!, /google_error=unverified/);
});
test('matching password-account email does not silently link Google', async (t) => {
  const env = fixture(false, true); const { request } = await flow(env);
  t.mock.method(globalThis, 'fetch', async (url) => Response.json(String(url).includes('/token') ? { access_token: 'token', token_type: 'Bearer' } : { sub: '123', email: 'person@example.com', email_verified: true }));
  const response = await googleAuth(request, env);
  assert.match(response!.headers.get('location')!, /google_error=existing/);
  assert.ok(!response!.headers.getSetCookie().some(c => c.startsWith('sd_acct=')));
});
test('known Google subject signs into its linked account', async (t) => {
  const env = fixture(true); const { request } = await flow(env);
  t.mock.method(globalThis, 'fetch', async (url) => Response.json(String(url).includes('/token') ? { access_token: 'token', token_type: 'Bearer' } : { sub: '123', email: 'person@example.com', email_verified: true }));
  const response = await googleAuth(request, env);
  assert.ok(response!.headers.getSetCookie().some(c => c.startsWith('sd_acct=account-1.')));
});
