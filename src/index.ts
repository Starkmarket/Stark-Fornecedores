import { notify } from './notify.ts';
import { servicesApi, serviceWebhook } from './services.ts';
import { attachReferral, creditCommission, referralApi } from './referral.ts';
import { trackDevice } from './device.ts';
import { runLifecycle, runOrderAlerts } from './lifecycle.ts';
import { appToken, authUrl, exchangeCode, merchantToken, mlGet, mlPost, type Env } from './ml.ts';
import { getCookie, readCookie } from './session.ts';
import { isEligible, scoreSeller, type SellerReputation } from './score.ts';
import { ufOf, distanceKm, samePlace, titleMatch } from './geo.ts';
import { PLANS, planById, planAllows, cycleOf, priceFor, cycleMs, storeLimit } from './plans.ts';
import { applyReset, sendReset } from './reset.ts';
import { cleanupLimits, guard, securityConfig } from './security.ts';
import { searchAddress, lookupCep } from './address.ts';
import { PENDING_VERIFY, accountId, checkPassword, clearCookie, clearPendingVerifyCookie, hashPassword, pendingVerifyCookie, sessionCookie, validCpf, validEmail } from './auth.ts';
import { safeEqual, signCallback, subscribeCard, subscribePix, type Address } from './applyfy.ts';
import { draft, answerQuestion, type ItemFacts } from './ai.ts';
import { operations, syncCatalog } from './operations.ts';
import { consumeToken, mailConfigured, sendVerification, verifyReady } from './verify.ts';
import { googleAuth, pendingGoogle, clearGooglePending } from './google-auth.ts';
import { logoResponse } from './logo.ts';
import { supplierInfo } from './supplierinfo.ts';
import { appsRoute, appIds } from './apps.ts';
import { fetchProduct, extKey, parsePrice } from './extimport.ts';
import { shopeeAuthUrl, shopeeConfigured, shopeeConn, shopeeConnect } from './shopee.ts';
import { MAX_STORES, listStores, ownerOf, storesApi } from './stores.ts';
import { capiPurchase, firstPurchaseId, saveFbCtx } from './capi.ts';
import { adminApi, adminPage, announcement, isBanned, isBannedEmail, maintenance, signupsOpen } from './admin.ts';

const json = (data: unknown, status = 200, headers: HeadersInit = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...headers } });
const attrs = 'Path=/; HttpOnly; Secure; SameSite=Lax';
const digits = (s: unknown) => String(s ?? '').replace(/\D/g, '');
const GRACE = 3 * 86_400_000;

type Sub = { plan: string; method: string; status: string; paid_until: number | null; renewal_url: string | null; webhook_token: string | null; cycle?: string };
async function getSub(env: Env, id0: string) {
  const id = await ownerOf(env, id0);
  try { return await env.DB.prepare('SELECT plan,method,status,paid_until,renewal_url,webhook_token,cycle FROM subscriptions WHERE account_id=?').bind(id).first<Sub>(); }
  catch { return env.DB.prepare('SELECT plan,method,status,paid_until,renewal_url,webhook_token FROM subscriptions WHERE account_id=?').bind(id).first<Sub>(); } // migração 0018 ainda não aplicada
}
const isActive = (s: Sub | null) => Boolean(s && s.status === 'active' && (s.paid_until ?? 0) + GRACE > Date.now());

async function mlConn(env: Env, id: string) { return env.DB.prepare('SELECT ml_user_id, nickname FROM ml_connections WHERE account_id=?').bind(id).first<{ ml_user_id: string; nickname: string }>(); }

/* ---------- ranking ---------- */
type SearchResult = { results: { id: string; title: string; price: number; thumbnail: string; seller: { id: number }; sold_quantity?: number }[] };
type MlUser = { id: number; nickname: string; logo?: string | null; seller_reputation?: SellerReputation };
const ITEM_FIELDS = 'id,title,price,available_quantity,condition,warranty,shipping,attributes,variations,sale_terms,thumbnail,permalink';
async function itemForAnswer(token: string, id: string): Promise<{ it: ItemFacts; desc: string }> {
  const it = await mlGet<ItemFacts>(`/items/${encodeURIComponent(id)}?attributes=${ITEM_FIELDS}`, token);
  const d = await mlGet<{ plain_text?: string }>(`/items/${encodeURIComponent(id)}/description`, token).catch(() => ({ plain_text: '' }));
  return { it, desc: d.plain_text ?? '' };
}

async function buildRanking(env: Env, q: string) {
  const token = (await appToken(env)).access_token;
  const found = await mlGet<SearchResult>(`/sites/MLB/search?q=${encodeURIComponent(q)}&limit=50&sort=sold_quantity_desc`, token);
  const ids = [...new Set(found.results.map((r) => r.seller.id))].slice(0, 20);
  const users = await Promise.all(ids.map((id) => mlGet<MlUser>(`/users/${id}`, token).catch(() => null)));
  const suppliers: { seller_id: string; nickname: string; level: string; score: number; completed: number; positive: number; logo: string | null; permalink: string | null }[] = [];
  const thumbs = new Map<string, string>();
  for (const r of found.results) if (r.thumbnail && !thumbs.has(String(r.seller.id))) thumbs.set(String(r.seller.id), r.thumbnail.replace(/^http:/, 'https:'));
  for (const u of users) {
    const s = u ? scoreSeller(u.seller_reputation) : null;
    if (!u || !s || !isEligible(s)) continue;
    suppliers.push({ seller_id: String(u.id), nickname: u.nickname, level: s.level, score: s.score, completed: s.completed, positive: s.positive, logo: (u.logo ? String(u.logo).replace(/^http:/, 'https:') : null) ?? thumbs.get(String(u.id)) ?? null, permalink: (u as { permalink?: string }).permalink ?? null });
  }
  suppliers.sort((a, b) => b.score - a.score);
  const ok = new Set(suppliers.map((s) => s.seller_id));
  return { suppliers, items: found.results.filter((r) => ok.has(String(r.seller.id))).slice(0, 24) };
}

/* ---------- assinatura / webhook ---------- */
async function applyWebhook(env: Env, acct: string, body: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const sub = await getSub(env, acct); if (!sub) return;
  if (!sub.webhook_token || !safeEqual(String(body?.token ?? ''), sub.webhook_token)) throw new Error('token inválido');
  const ev = String(body?.event ?? '');
  const next = body?.subscription?.nextChargeAt ? Date.parse(body.subscription.nextChargeAt) : null;
  const set = (status: string, paidUntil?: number | null, renewal?: string | null) =>
    env.DB.prepare('UPDATE subscriptions SET status=?, paid_until=COALESCE(?,paid_until), renewal_url=?, updated_at=? WHERE account_id=?').bind(status, paidUntil ?? null, renewal ?? null, Date.now(), acct).run();
  const ctx = { plan: sub.plan, method: sub.method }; const cyc = cycleOf(sub.cycle);
  if (ev === 'SUBSCRIPTION_STARTED' || ev === 'SUBSCRIPTION_RENEWED') {
    const until = next ?? Date.now() + cycleMs(cyc); await set('active', until); await creditCommission(env, acct, sub.plan, cyc);
    await capiPurchase(env, acct, sub.plan, cyc, ev === 'SUBSCRIPTION_STARTED' ? firstPurchaseId(acct) : `ren_${acct}_${until}`);
    return void (await notify(env, acct, ev === 'SUBSCRIPTION_STARTED' ? 'paid' : 'renewed', { ...ctx, paidUntil: until }));
  }
  if (ev === 'SUBSCRIPTION_RENEWAL_PENDING') {
    const url = body?.subscription?.renewalUrl ?? null;
    await env.DB.prepare('UPDATE subscriptions SET renewal_url=?, updated_at=? WHERE account_id=?').bind(url, Date.now(), acct).run();
    return void (await notify(env, acct, 'renewal_due', { ...ctx, paidUntil: sub.paid_until ?? next, renewalUrl: url }));
  }
  if (ev === 'SUBSCRIPTION_EXPIRED') { await set('past_due'); return void (await notify(env, acct, 'expired', { ...ctx, paidUntil: sub.paid_until })); }
  if (ev === 'SUBSCRIPTION_CANCELED') { await set('canceled', next); return void (await notify(env, acct, 'canceled', { ...ctx, paidUntil: next ?? sub.paid_until })); }
  if (ev === 'TRANSACTION_FAILED' || ev === 'TRANSACTION_REFUSED') return void (await notify(env, acct, 'payment_failed', { ...ctx, paidUntil: Date.now() }));
  if (ev === 'TRANSACTION_PAID' && body?.transaction?.status === 'COMPLETED' && sub.status === 'pending') {
    const until = Date.now() + cycleMs(cyc); await set('active', until); await creditCommission(env, acct, sub.plan, cyc); await capiPurchase(env, acct, sub.plan, cyc, firstPurchaseId(acct)); await notify(env, acct, 'paid', { ...ctx, paidUntil: until });
  }
}

/* ---------- handler ---------- */
const worker = {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url); const p = url.pathname;
    try {
      if (p === '/stk' || p.startsWith('/stk/')) return await adminPage(req, env);
      const adminResponse = await adminApi(req, env, p);
      if (adminResponse) return adminResponse;
      if (p.startsWith('/api/') && !p.startsWith('/api/applyfy/webhook/') && p !== '/api/plans' && p !== '/api/security/config' && p !== '/api/session' && p !== '/api/logout') {
        const mt = await maintenance(env);
        if (mt.on) return json({ error: mt.msg || 'A Stark está em manutenção rápida. Volte em alguns minutos.', code: 'maintenance' }, 503, { 'retry-after': '120' });
      }
      if (p === '/api/plans') return json({ plans: PLANS });
      if (p === '/api/security/config') return securityConfig(env);
      const googleResponse = await googleAuth(req, env);
      if (googleResponse) return googleResponse;

      const sw = p.match(/^\/api\/applyfy\/webhook\/svc\/([^/]+)\/([a-f0-9]+)$/);
      if (sw && req.method === 'POST') {
        try { await serviceWebhook(env, sw[1], sw[2], (await req.json().catch(() => ({}))) as Record<string, unknown>); } catch (e) { return json({ error: e instanceof Error ? e.message : 'erro' }, 401); }
        return json({ ok: true });
      }
      const wh = p.match(/^\/api\/applyfy\/webhook\/([^/]+)\/([a-f0-9]+)$/);
      if (wh && req.method === 'POST') {
        if (!safeEqual(wh[2], await signCallback(env, wh[1]))) return json({ error: 'assinatura inválida' }, 401);
        try { await applyWebhook(env, wh[1], await req.json().catch(() => ({}))); } catch (e) { return json({ error: e instanceof Error ? e.message : 'erro' }, 401); }
        return json({ ok: true });
      }

      if (p === '/api/unsubscribe' && req.method === 'GET') {
        const v = await readCookie(env.SESSION_SECRET, url.searchParams.get('t') ?? '');
        const ok = Boolean(v?.startsWith('unsub:'));
        if (ok) { try { await env.DB.prepare('UPDATE accounts SET mail_optout=1 WHERE id=?').bind(v!.slice(6)).run(); } catch { /* migração 0013 ausente */ } }
        const msg = ok ? 'Pronto. Você não vai mais receber e-mails opcionais da Stark. Avisos de cobrança e segurança continuam chegando.' : 'Este link é inválido ou expirou.';
        return new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stark</title><body style="margin:0;font-family:Inter,Arial,sans-serif;background:#F6F8FB;color:#0B1B3A;display:grid;place-items:center;min-height:100vh"><div style="max-width:420px;margin:16px;background:#fff;border:1px solid #E3E8EF;border-radius:8px;padding:32px"><h1 style="margin:0 0 12px;font-size:22px">${ok ? 'Preferência salva' : 'Link inválido'}</h1><p style="margin:0 0 20px;color:#3C4A66;line-height:1.6">${msg}</p><a href="/" style="display:block;text-align:center;background:#2563EB;color:#fff;text-decoration:none;font-weight:600;padding:14px;border-radius:6px">Ir para a Stark</a></div>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
      }
      if (p === '/api/signup' && req.method === 'POST') {
        if (!(await signupsOpen(env))) return json({ error: 'Novos cadastros estão temporariamente fechados. Volte em breve.', code: 'signups_closed' }, 403);
        const b = (await req.json()) as Record<string, string>;
        const google = b.google ? await pendingGoogle(req, env) : null;
        if (b.google && (!google || req.headers.get('origin') !== new URL(env.APP_URL).origin)) return json({ error: 'Confirme sua conta Google novamente.' }, 401);
        const name = String(b.name ?? '').trim(), email = google ? google.email : String(b.email ?? '').trim().toLowerCase(), phone = digits(b.phone), cpf = digits(b.cpf), pw = google ? crypto.randomUUID() + crypto.randomUUID() : String(b.password ?? '');
        if (name.length < 3) return json({ error: 'Informe seu nome completo' }, 400);
        if (!validEmail(email)) return json({ error: 'E-mail inválido' }, 400);
        if (phone.length < 10 || phone.length > 11) return json({ error: 'Telefone inválido' }, 400);
        if (!validCpf(cpf)) return json({ error: 'CPF inválido' }, 400);
        if (pw.length < 8) return json({ error: 'A senha precisa de 8 caracteres ou mais' }, 400);
        const exists = await env.DB.prepare('SELECT 1 FROM accounts WHERE email=?').bind(email).first();
        if (exists) return json({ error: 'Já existe uma conta com esse e-mail. Entre.' }, 409);
        const phoneUsed = await env.DB.prepare('SELECT 1 FROM accounts WHERE phone=?').bind(phone).first();
        if (phoneUsed) return json({ error: 'Esse telefone já está cadastrado em outra conta. Entre nela ou use outro número.' }, 409);
        const { salt, hash } = await hashPassword(pw); const id = crypto.randomUUID();
        const needVerify = !google && (await verifyReady(env)) && mailConfigured(env);
        const hasCol = await verifyReady(env);
        const create = hasCol
          ? env.DB.prepare('INSERT INTO accounts (id,name,email,phone,document,pass_salt,pass_hash,niche,quiz,created_at,email_verified) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(id, name, email, phone, cpf, salt, hash, String(b.niche ?? '').slice(0, 80), JSON.stringify(b.quiz ?? {}).slice(0, 1000), Date.now(), needVerify ? 0 : 1)
          : env.DB.prepare('INSERT INTO accounts (id,name,email,phone,document,pass_salt,pass_hash,niche,quiz,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(id, name, email, phone, cpf, salt, hash, String(b.niche ?? '').slice(0, 80), JSON.stringify(b.quiz ?? {}).slice(0, 1000), Date.now());
        if (google) await env.DB.batch([create, env.DB.prepare('INSERT INTO google_identities (google_sub,account_id,created_at) VALUES (?,?,?)').bind(google.sub, id, Date.now())]);
        else await create.run();
        await attachReferral(env, req, id);
        if (needVerify) {
          const sent = await sendVerification(env, id, email, name);
          return json({ ok: true, verify: true, email, sent: sent === 'sent' }, 200, { 'cache-control': 'no-store', 'set-cookie': await pendingVerifyCookie(env, id) });
        }
        await notify(env, id, 'welcome');
        const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
        headers.append('set-cookie', await sessionCookie(env, id));
        if (google) headers.append('set-cookie', clearGooglePending());
        return new Response(JSON.stringify({ ok: true }), { headers });
      }
      if (p === '/api/login' && req.method === 'POST') {
        const b = (await req.json()) as Record<string, string>;
        const vr = await verifyReady(env);
        const a = await env.DB.prepare(`SELECT id,name,email,pass_salt,pass_hash${vr ? ',email_verified' : ''} FROM accounts WHERE email=?`).bind(String(b.email ?? '').trim().toLowerCase()).first<{ id: string; name: string; email: string; pass_salt: string; pass_hash: string; email_verified?: number }>();
        if (!a || !(await checkPassword(String(b.password ?? ''), a.pass_salt, a.pass_hash))) return json({ error: 'E-mail ou senha incorretos' }, 401);
        if (await isBannedEmail(env, a.email)) return json({ error: 'Esta conta foi suspensa. Fale com o suporte.', code: 'banned' }, 403);
        if (vr && a.email_verified === 0) return json({ error: 'Confirme seu e-mail para entrar. Enviamos um link para a sua caixa de entrada.', code: 'unverified', email: a.email }, 403);
        await trackDevice(env, req, a.id);
        return json({ ok: true }, 200, { 'set-cookie': await sessionCookie(env, a.id) });
      }
      if (p === '/api/verify-email' && req.method === 'GET') {
        const acct = await consumeToken(env, new URL(req.url).searchParams.get('token') ?? '');
        if (!acct) return Response.redirect(`${env.APP_URL}/entrar/?verificacao=invalido`, 302);
        const h = new Headers({ location: `${env.APP_URL}/comecar/?email=confirmado`, 'cache-control': 'no-store' });
        h.append('set-cookie', await sessionCookie(env, acct));
        await notify(env, acct, 'welcome');
        return new Response(null, { status: 302, headers: h });
      }
      if (p === '/api/verify-status' && req.method === 'GET') {
        const nc = { 'cache-control': 'no-store' };
        const raw = await readCookie(env.SESSION_SECRET, getCookie(req, PENDING_VERIFY));
        const acct = raw?.startsWith('pv:') ? raw.slice(3) : null;
        if (!acct || !(await verifyReady(env))) return json({ verified: false }, 200, nc);
        const a = await env.DB.prepare('SELECT email,email_verified FROM accounts WHERE id=?').bind(acct).first<{ email: string; email_verified: number }>();
        if (!a || a.email_verified !== 1) return json({ verified: false }, 200, nc);
        if (await isBannedEmail(env, a.email)) return json({ verified: false }, 200, nc);
        await trackDevice(env, req, acct);
        const h = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
        h.append('set-cookie', await sessionCookie(env, acct));
        h.append('set-cookie', clearPendingVerifyCookie());
        return new Response(JSON.stringify({ verified: true }), { headers: h });
      }
      if (p === '/api/resend-verification' && req.method === 'POST') {
        const b = (await req.json().catch(() => ({}))) as Record<string, string>;
        const email = String(b.email ?? '').trim().toLowerCase();
        if (validEmail(email) && (await verifyReady(env)) && mailConfigured(env)) {
          const a = await env.DB.prepare('SELECT id,name FROM accounts WHERE email=? AND email_verified=0').bind(email).first<{ id: string; name: string }>();
          if (a) await sendVerification(env, a.id, email, a.name);
        }
        return json({ ok: true });
      }
      if (p === '/api/forgot' && req.method === 'POST') {
        const b = (await req.json().catch(() => ({}))) as Record<string, string>;
        const email = String(b.email ?? '').trim().toLowerCase();
        if (validEmail(email)) ctx.waitUntil(sendReset(env, email));
        return json({ ok: true });
      }
      if (p === '/api/reset' && req.method === 'POST') {
        const b = (await req.json().catch(() => ({}))) as Record<string, string>;
        const pw = String(b.password ?? '');
        if (pw.length < 8 || pw.length > 128) return json({ error: 'A senha precisa de 8 caracteres ou mais' }, 400);
        const who = await applyReset(env, String(b.token ?? ''), pw);
        if (!who) return json({ error: 'Este link expirou ou já foi usado. Peça um novo.' }, 400);
        await notify(env, who, 'password_changed', { ref: String(Date.now()) });
        return json({ ok: true });
      }
      if (p === '/api/logout') return json({ ok: true }, 200, { 'set-cookie': clearCookie() });

      if (p.startsWith('/api/')) {
        const acct = await accountId(req, env);
        if (!acct) return p === '/api/session' ? json({ account: null, subscription: null, ml: null }) : json({ error: 'Entre na sua conta' }, 401);
        if (await isBanned(env, acct)) return json(p === '/api/session' ? { account: null, subscription: null, ml: null, banned: true } : { error: 'Esta conta foi suspensa. Fale com o suporte.', code: 'banned' }, p === '/api/session' ? 200 : 401, { 'set-cookie': clearCookie() });

        if (p === '/api/address/search') {
          const q = (url.searchParams.get('q') ?? '').trim();
          if (q.length < 4) return json({ items: [] });
          return json({ items: await searchAddress(q).catch(() => []) });
        }
        if (p === '/api/address/cep') {
          const c = digits(url.searchParams.get('cep'));
          if (c.length !== 8) return json({ error: 'CEP inválido' }, 400);
          return json({ item: await lookupCep(c).catch(() => null) });
        }

        if (p === '/api/quiz' && req.method === 'POST') {
          const b = (await req.json().catch(() => ({}))) as { niche?: string; quiz?: unknown };
          const niche = String(b.niche ?? '').trim().slice(0, 80);
          if (niche.length < 2) return json({ error: 'Responda as perguntas para continuar' }, 400);
          await env.DB.prepare('UPDATE accounts SET niche=?, quiz=? WHERE id=?').bind(niche, JSON.stringify(b.quiz ?? {}).slice(0, 1000), acct).run();
          return json({ ok: true });
        }

        { const sr = await storesApi(env, req, p, acct, (id) => sessionCookie(env, id)); if (sr) return sr; }

        if (p === '/api/me' || p === '/api/session') {
          const a0 = await env.DB.prepare('SELECT name,email,document,niche,quiz,auto_answer FROM accounts WHERE id=?').bind(acct).first<{ name: string; email: string; document: string; niche: string; quiz: string | null; auto_answer: number }>();
          if (!a0) return json({ error: 'Entre na sua conta' }, 401);
          const { quiz: qz, ...a } = a0; (a as Record<string, unknown>).quiz_done = quizDone(a0.niche, qz);
          try { const pf = await env.DB.prepare('SELECT mail_optout o FROM accounts WHERE id=?').bind(acct).first<{ o: number }>(); (a as Record<string, unknown>).mail_optout = pf?.o === 1; } catch { /* coluna ausente */ }
          const s = await getSub(env, acct); const ml = await mlConn(env, acct);
          const gl = await env.DB.prepare('SELECT 1 x FROM google_identities WHERE account_id=?').bind(acct).first().catch(() => null);
          (a as Record<string, unknown>).google = !!gl; (a as Record<string, unknown>).google_enabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
          { const A = a as Record<string, unknown>; const own = await ownerOf(env, acct);
            A.store_name = a0.name;
            if (own !== acct) { const o = await env.DB.prepare('SELECT name,email,document FROM accounts WHERE id=?').bind(own).first<{ name: string; email: string; document: string }>(); if (o) { A.name = o.name; A.email = o.email; A.document = o.document; } }
            A.stores = (await listStores(env, own)).map((x) => ({ id: x.id, name: x.name, active: x.id === acct, main: x.id === own })); A.max_stores = Math.min(MAX_STORES, storeLimit(s?.plan));
            { const pl = planById(s?.plan ?? ''); const n = (await env.DB.prepare('SELECT COUNT(*) n FROM catalog WHERE merchant_id=?').bind(acct).first<{ n: number }>().catch(() => null))?.n ?? 0; A.usage = { products: n, max_products: pl?.max_products ?? null }; } }
          return json({ account: a, subscription: s ? { plan: s.plan, cycle: s.cycle ?? 'month', method: s.method, status: s.status, paid_until: s.paid_until, renewal_url: s.renewal_url, active: isActive(s) } : null, ml: ml ? { nickname: ml.nickname } : null, shopee: await shopeeConn(env, acct).then((c) => (c ? { name: c.shop_name } : null)), shopee_available: shopeeConfigured(env), apps: await appIds(env, acct), announcement: await announcement(env) });
        }

        if (p === '/api/subscribe' && req.method === 'POST') {
          const billId = await ownerOf(env, acct); // assinatura é da conta principal; todas as lojas usam a mesma
          const b = (await req.json()) as { plan?: string; cycle?: string; method?: string; fbp?: string; fbc?: string; document?: string; card?: { number: string; owner: string; expiresAt: string; cvv: string }; address?: Address };
          const plan = planById(String(b.plan)); if (!plan) return json({ error: 'Plano inválido' }, 400);
          const a = await env.DB.prepare('SELECT name,email,phone,document FROM accounts WHERE id=?').bind(billId).first<{ name: string; email: string; phone: string; document: string }>();
          if (!a) return json({ error: 'Conta não encontrada' }, 404);
          const qr = await env.DB.prepare('SELECT niche,quiz FROM accounts WHERE id=?').bind(billId).first<{ niche: string; quiz: string | null }>();
          if (!qr || !quizDone(qr.niche, qr.quiz)) return json({ error: 'Responda as perguntas antes de escolher o plano' }, 409);
          const cur = await getSub(env, billId);
          if (isActive(cur)) return json({ error: 'Você já tem uma assinatura ativa' }, 409);
          const cycle = cycleOf(b.cycle);
          if (cycle === 'year') { try { await env.DB.prepare('SELECT cycle FROM subscriptions LIMIT 1').first(); } catch { return json({ error: 'Plano anual indisponível no momento. Tente o plano mensal.' }, 503); } }
          const months = cycle === 'year' ? 12 : 1; const amount = priceFor(plan, cycle) / 100; const identifier = `${billId}-${Date.now()}`;
          const callbackUrl = `${env.APP_URL}/api/applyfy/webhook/${billId}/${await signCallback(env, billId)}`;
          const docIn = digits(b.document);
          if (docIn && docIn !== digits(a.document)) { if (!(docIn.length === 11 ? validCpf(docIn) : docIn.length === 14)) return json({ error: 'CPF ou CNPJ inválido' }, 400); a.document = docIn; }
          const client = { name: a.name, email: a.email, phone: a.phone, document: a.document };
          let r;
          if (b.method === 'pix') r = await subscribePix(env, { identifier, amount, planId: plan.id, planName: plan.name, months, client, callbackUrl, orderId: billId });
          else if (b.method === 'card') {
            const c = b.card, ad = b.address;
            if (!c || digits(c.number).length < 13 || digits(c.cvv).length < 3 || !/^\d{4}-\d{2}$/.test(String(c.expiresAt)) || String(c.owner ?? '').trim().length < 3) return json({ error: 'Confira os dados do cartão' }, 400);
            if (!ad || digits(ad.zipCode).length !== 8 || !ad.street || !ad.number || !ad.city || !ad.state || !ad.neighborhood) return json({ error: 'Preencha o endereço da fatura' }, 400);
            const ip = (req.headers.get('cf-connecting-ip') ?? '').match(/^\d{1,3}(\.\d{1,3}){3}$/)?.[0] ?? '0.0.0.0';
            r = await subscribeCard(env, { identifier, amount, planId: plan.id, planName: plan.name, months, client, card: { number: digits(c.number), owner: c.owner.trim().toUpperCase(), expiresAt: c.expiresAt, cvv: digits(c.cvv) }, address: { ...ad, country: 'BR', zipCode: digits(ad.zipCode) }, clientIp: ip, callbackUrl, orderId: billId });
          } else return json({ error: 'Escolha Pix ou cartão' }, 400);
          if (r.status === 'FAILED') return json({ error: r.errorDescription ?? 'Pagamento recusado. Tente outro cartão ou use Pix.' }, 402);
          const approved = r.status === 'OK';
          try {
          await env.DB.prepare(`INSERT INTO subscriptions (account_id,plan,method,status,applyfy_subscription_id,applyfy_transaction_id,webhook_token,paid_until,updated_at,cycle) VALUES (?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(account_id) DO UPDATE SET plan=excluded.plan, method=excluded.method, status=excluded.status, applyfy_subscription_id=excluded.applyfy_subscription_id, applyfy_transaction_id=excluded.applyfy_transaction_id, webhook_token=excluded.webhook_token, paid_until=excluded.paid_until, renewal_url=NULL, updated_at=excluded.updated_at, cycle=excluded.cycle`)
            .bind(billId, plan.id, b.method, approved ? 'active' : 'pending', r.subscriptionId, r.transactionId, r.webhookToken, approved ? (r.nextChargeAt ?? Date.now() + cycleMs(cycle)) : null, Date.now(), cycle).run();
          } catch (e) {
          await env.DB.prepare(`INSERT INTO subscriptions (account_id,plan,method,status,applyfy_subscription_id,applyfy_transaction_id,webhook_token,paid_until,updated_at) VALUES (?,?,?,?,?,?,?,?,?)
            ON CONFLICT(account_id) DO UPDATE SET plan=excluded.plan, method=excluded.method, status=excluded.status, applyfy_subscription_id=excluded.applyfy_subscription_id, applyfy_transaction_id=excluded.applyfy_transaction_id, webhook_token=excluded.webhook_token, paid_until=excluded.paid_until, renewal_url=NULL, updated_at=excluded.updated_at`)
            .bind(billId, plan.id, b.method, approved ? 'active' : 'pending', r.subscriptionId, r.transactionId, r.webhookToken, approved ? (r.nextChargeAt ?? Date.now() + cycleMs(cycle)) : null, Date.now()).run();
          }
          await saveFbCtx(env, billId, { fbp: b.fbp, fbc: b.fbc, ip: req.headers.get('cf-connecting-ip') ?? '', ua: req.headers.get('user-agent') ?? '' });
          if (approved) { await capiPurchase(env, billId, plan.id, cycle, firstPurchaseId(billId)); await notify(env, billId, 'paid', { plan: plan.id, method: b.method, paidUntil: r.nextChargeAt ?? Date.now() + cycleMs(cycle) }); }
          return json({ eid: firstPurchaseId(billId), status: approved ? 'active' : 'pending', pix: r.pixCode ? { code: r.pixCode, expires_at: r.pixExpiresAt } : null, need_three_ds: r.needThreeDs });
        }
        if ((p === '/api/shopee/auth' || p === '/api/shopee/callback') && !isActive(await getSub(env, acct))) return json({ error: 'Assinatura inativa. Escolha um plano para continuar.', code: 'subscription' }, 402);
        if (p === '/api/shopee/auth') {
          if (!shopeeConfigured(env)) return json({ error: 'A conexão com a Shopee ainda não está disponível. Fale com o suporte.' }, 503);
          const state = crypto.randomUUID();
          return new Response(null, { status: 302, headers: { location: await shopeeAuthUrl(env, state), 'set-cookie': `sd_sstate=${state}; ${attrs}; Max-Age=600` } });
        }
        if (p === '/api/shopee/callback') {
          const code = url.searchParams.get('code'), shop = url.searchParams.get('shop_id') ?? '', state = url.searchParams.get('s');
          if (!shopeeConfigured(env) || !code || !/^\d{1,20}$/.test(shop) || !state || state !== getCookie(req, 'sd_sstate')) return json({ error: 'estado inválido' }, 400);
          try { await shopeeConnect(env, acct, code, shop); } catch (e) { console.error('[shopee]', e instanceof Error ? e.message : e); return new Response(null, { status: 302, headers: { location: '/painel/#integracoes-shopee' } }); }
          return new Response(null, { status: 302, headers: { location: '/painel/#integracoes-shopee', 'set-cookie': `sd_sstate=; ${attrs}; Max-Age=0` } });
        }
        if (p === '/api/shopee/disconnect' && req.method === 'POST') {
          await env.DB.prepare('DELETE FROM shopee_connections WHERE account_id=?').bind(acct).run().catch(() => null);
          return json({ ok: true });
        }
        if (p === '/api/subscription/status') { const s = await getSub(env, acct); return json({ active: isActive(s), status: s?.status ?? 'none', eid: firstPurchaseId(await ownerOf(env, acct)) }); }

        if ((p === '/api/ml/auth' || p === '/api/ml/callback') && !isActive(await getSub(env, acct))) return json({ error: 'Assinatura inativa. Escolha um plano para continuar.', code: 'subscription' }, 402);
        if (p === '/api/ml/auth') {
          const state = crypto.randomUUID();
          return new Response(null, { status: 302, headers: { location: authUrl(env, state), 'set-cookie': `sd_state=${state}; ${attrs}; Max-Age=600` } });
        }
        if (p === '/api/ml/callback') {
          const code = url.searchParams.get('code'); const state = url.searchParams.get('state');
          if (!code || !state || state !== getCookie(req, 'sd_state')) return json({ error: 'estado inválido' }, 400);
          const t = await exchangeCode(env, code);
          const me = await mlGet<{ id: number; nickname: string }>('/users/me', t.access_token);
          await env.DB.prepare(`INSERT INTO ml_connections (account_id,ml_user_id,nickname,access_token,refresh_token,token_expires_at) VALUES (?,?,?,?,?,?)
            ON CONFLICT(account_id) DO UPDATE SET ml_user_id=excluded.ml_user_id, nickname=excluded.nickname, access_token=excluded.access_token, refresh_token=excluded.refresh_token, token_expires_at=excluded.token_expires_at`)
            .bind(acct, String(me.id), me.nickname, t.access_token, t.refresh_token ?? null, Date.now() + t.expires_in * 1000).run();
          return new Response(null, { status: 302, headers: { location: '/painel/' } });
        }

        /* Pesquisa de produtos em alta (somente leitura, dados reais do Mercado Livre): liberada na prévia, sem importar nem publicar. */
        if (p === '/api/supplier-info' && req.method === 'GET') return supplierInfo(url.searchParams.get('d') ?? '', (globalThis as { caches?: { default?: Cache } }).caches?.default);
        if (p === '/api/logo' && req.method === 'GET') return logoResponse(url.searchParams.get('d') ?? '', (globalThis as { caches?: { default?: Cache } }).caches?.default);
        if (p === '/api/suppliers' && req.method === 'GET') {
          const q = (url.searchParams.get('q') ?? '').trim();
          if (q.length < 2) return json({ error: 'Informe o nicho ou produto' }, 400);
          if (!env.ML_CLIENT_ID || !env.ML_CLIENT_SECRET) return json({ error: 'A pesquisa do Mercado Livre ainda não está disponível. Fale com o suporte.' }, 503);
          try { return json(await buildRanking(env, q)); }
          catch (e) { console.error('[suppliers]', e instanceof Error ? e.message : e); return json({ error: 'Não foi possível consultar o Mercado Livre agora. Tente de novo em instantes.' }, 502); }
        }
        if (p.startsWith('/api/services')) { const own = await ownerOf(env, acct); const sr = await servicesApi(req, env, p, acct, own, isActive(await getSub(env, acct))); if (sr) return sr; }
        if (p.startsWith('/api/referral')) { const rr = await referralApi(req, env, acct, p); if (rr) return rr; }
        /* --- daqui para baixo: só com assinatura ativa --- */
        if (!isActive(await getSub(env, acct))) return json({ error: 'Assinatura inativa. Escolha um plano para continuar.', code: 'subscription' }, 402);
        if (p === '/api/account/profile' && req.method === 'POST') {
          const b = (await req.json().catch(() => ({}))) as { name?: string };
          const name = String(b.name ?? '').trim().replace(/\s+/g, ' ');
          if (name.length < 2 || name.length > 80) return json({ error: 'Informe seu nome (2 a 80 caracteres)' }, 400);
          await env.DB.prepare('UPDATE accounts SET name=? WHERE id=?').bind(name, await ownerOf(env, acct)).run();
          return json({ ok: true, name });
        }
        if (p === '/api/account/password' && req.method === 'POST') {
          const b = (await req.json().catch(() => ({}))) as { current?: string; next?: string };
          const next = String(b.next ?? '');
          if (next.length < 8 || next.length > 128) return json({ error: 'A nova senha precisa de 8 caracteres ou mais' }, 400);
          const a = await env.DB.prepare('SELECT pass_salt,pass_hash FROM accounts WHERE id=?').bind(await ownerOf(env, acct)).first<{ pass_salt: string; pass_hash: string }>();
          if (!a || !(await checkPassword(String(b.current ?? ''), a.pass_salt, a.pass_hash))) return json({ error: 'A senha atual está incorreta' }, 400);
          const { salt, hash } = await hashPassword(next);
          await env.DB.prepare('UPDATE accounts SET pass_salt=?, pass_hash=? WHERE id=?').bind(salt, hash, await ownerOf(env, acct)).run();
          await notify(env, acct, 'password_changed', { ref: String(Date.now()) });
          return json({ ok: true });
        }
        if (p === '/api/account/prefs' && req.method === 'POST') {
          const b = (await req.json().catch(() => ({}))) as { mail_optout?: boolean };
          if (typeof b.mail_optout !== 'boolean') return json({ error: 'Dados inválidos' }, 400);
          try { await env.DB.prepare('UPDATE accounts SET mail_optout=? WHERE id=?').bind(b.mail_optout ? 1 : 0, await ownerOf(env, acct)).run(); } catch { return json({ error: 'Preferência indisponível no momento' }, 503); }
          return json({ ok: true });
        }
        if (p === '/api/ml/disconnect' && req.method === 'POST') {
          await env.DB.prepare('DELETE FROM ml_connections WHERE account_id=?').bind(acct).run();
          return json({ ok: true });
        }
        if (p === '/api/notifications' && req.method === 'GET') {
          try {
            const rows = (await env.DB.prepare('SELECT id,kind,title,body,link,created_at,read_at FROM notifications WHERE account_id=? ORDER BY created_at DESC LIMIT 30').bind(acct).all()).results;
            const unread = (await env.DB.prepare('SELECT COUNT(*) n FROM notifications WHERE account_id=? AND read_at IS NULL').bind(acct).first<{ n: number }>())?.n ?? 0;
            return json({ items: rows, unread });
          } catch { return json({ items: [], unread: 0 }); }
        }
        if (p === '/api/notifications/read' && req.method === 'POST') {
          try { await env.DB.prepare('UPDATE notifications SET read_at=? WHERE account_id=? AND read_at IS NULL').bind(Date.now(), acct).run(); } catch { /* tabela ausente */ }
          return json({ ok: true });
        }
        const appsRes = await appsRoute(req, env, acct, p); if (appsRes) return appsRes;
        const operation = await operations(req, env, acct);
        if (operation) return operation;

        if (p === '/api/import' && req.method === 'POST') {
          const { item_id, markup_pct } = (await req.json()) as { item_id?: string; markup_pct?: number };
          if (!item_id || !/^MLB\d+$/.test(item_id)) return json({ error: 'item_id inválido' }, 400);
          if (markup_pct !== undefined && !Number.isFinite(markup_pct)) return json({ error: 'Margem inválida' }, 400);
          const existing = await env.DB.prepare('SELECT id FROM catalog WHERE merchant_id=? AND source_item_id=?').bind(acct, item_id).first<{ id: string }>();
          if (existing) return json({ id: existing.id, already_imported: true });
          const sub = await getSub(env, acct); const plan = planById(sub!.plan);
          if (plan?.max_products) { const c = await env.DB.prepare('SELECT COUNT(*) n FROM catalog WHERE merchant_id=?').bind(acct).first<{ n: number }>(); if ((c?.n ?? 0) >= plan.max_products) return json({ error: `Seu plano permite ${plan.max_products} produtos. Faça upgrade para importar mais.` }, 403); }
          const token = await merchantToken(env, acct);
          const item = await mlGet<{ id: string; title: string; price: number; thumbnail: string; seller_id: number; pictures?: { secure_url: string }[] }>(`/items/${item_id}`, token);
          const desc = await mlGet<{ plain_text?: string }>(`/items/${item_id}/description`, token).catch(() => ({ plain_text: '' }));
          const markup = Math.min(300, Math.max(0, Number(markup_pct ?? 30)));
          const sale = Math.round(item.price * (1 + markup / 100) * 100) / 100; const id = crypto.randomUUID();
          await env.DB.prepare('INSERT INTO catalog (id,merchant_id,source_item_id,source_seller_id,title,source_price,sale_price,picture,description,pictures,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
            .bind(id, acct, item.id, String(item.seller_id), item.title, item.price, sale, item.pictures?.[0]?.secure_url ?? item.thumbnail, desc.plain_text ?? '', JSON.stringify((item.pictures ?? []).slice(0, 6).map((x) => x.secure_url)), 'imported', Date.now()).run();
          /* Conecta o fornecedor do anúncio à lista "Meus fornecedores" (uma vez por vendedor). */
          try {
            const u = await mlGet<{ nickname?: string }>(`/users/${item.seller_id}`, token).catch(() => ({ nickname: '' }));
            const nick = (u.nickname || `Vendedor ${item.seller_id}`).slice(0, 80);
            const has = await env.DB.prepare('SELECT 1 x FROM my_suppliers WHERE account_id=? AND name=?').bind(acct, nick).first();
            if (!has) await env.DB.prepare('INSERT INTO my_suppliers(id,account_id,name,contact,link,category,lead_days,note,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
              .bind(crypto.randomUUID(), acct, nick, '', u.nickname ? `https://www.mercadolivre.com.br/perfil/${encodeURIComponent(u.nickname)}` : '', 'Mercado Livre', null, 'Fornecedor adicionado ao montar um produto pela busca da Stark.', Date.now()).run();
          } catch { /* tabela ausente ou falha opcional: não bloqueia a importação */ }
          return json({ id, sale_price: sale });
        }
        /* Importa um produto de qualquer loja pela URL (ou pelos dados informados à mão). */
        if (p === '/api/import/url' && req.method === 'POST') {
          const b = (await req.json()) as { url?: string; markup_pct?: number; manual?: { title?: string; price?: number | string; image?: string; description?: string } };
          let url: URL; try { url = new URL(String(b.url ?? '').trim()); } catch { return json({ error: 'Cole o link completo do produto.' }, 400); }
          if (url.protocol !== 'https:' || url.username || url.password) return json({ error: 'Use um link https.' }, 400);
          const markup = Math.min(300, Math.max(0, Number(b.markup_pct ?? 30))); if (!Number.isFinite(markup)) return json({ error: 'Margem inválida' }, 400);
          const key = await extKey(url.href);
          const existing = await env.DB.prepare('SELECT id FROM catalog WHERE merchant_id=? AND source_item_id=?').bind(acct, key).first<{ id: string }>();
          if (existing) return json({ id: existing.id, already_imported: true });
          const sub = await getSub(env, acct); const plan = planById(sub!.plan);
          if (plan?.max_products) { const c = await env.DB.prepare('SELECT COUNT(*) n FROM catalog WHERE merchant_id=?').bind(acct).first<{ n: number }>(); if ((c?.n ?? 0) >= plan.max_products) return json({ error: `Seu plano permite ${plan.max_products} produtos. Faça upgrade para importar mais.` }, 403); }
          let prod: { title: string; price: number; images: string[]; description: string };
          if (b.manual) {
            const title = String(b.manual.title ?? '').trim().slice(0, 150), price = parsePrice(b.manual.price);
            if (title.length < 3 || !price) return json({ error: 'Informe o nome e o preço do produto.' }, 400);
            let img = ''; try { const i = new URL(String(b.manual.image ?? '').trim()); if (i.protocol === 'https:') img = i.href; } catch { /* sem foto */ }
            prod = { title, price, images: img ? [img] : [], description: String(b.manual.description ?? '').trim().slice(0, 2000) };
          } else {
            try { prod = await fetchProduct(url.href); } catch (e) { return json({ error: e instanceof Error ? e.message : 'Não foi possível ler esse link.', manual: true }, 422); }
          }
          const sale = Math.round(prod.price * (1 + markup / 100) * 100) / 100; const id = crypto.randomUUID(); const host = url.hostname.replace(/^www\./, '');
          await env.DB.prepare('INSERT INTO catalog (id,merchant_id,source_item_id,source_seller_id,title,source_price,sale_price,picture,description,pictures,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
            .bind(id, acct, key, host, prod.title, prod.price, sale, prod.images[0] ?? null, prod.description, JSON.stringify(prod.images), 'imported', Date.now()).run();
          try {
            const has = await env.DB.prepare('SELECT 1 x FROM my_suppliers WHERE account_id=? AND name=?').bind(acct, host).first();
            if (!has) await env.DB.prepare('INSERT INTO my_suppliers(id,account_id,name,contact,link,category,lead_days,note,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
              .bind(crypto.randomUUID(), acct, host, '', `https://${host}/`, 'Outra loja', null, 'Fornecedor adicionado ao importar um produto por link.', Date.now()).run();
          } catch { /* tabela ausente: não bloqueia */ }
          return json({ id, title: prod.title, cost: prod.price, sale_price: sale });
        }
        /* Anúncios que o lojista já tem no Mercado Livre e ainda não estão no painel. */
        if (p === '/api/store/items' && req.method === 'GET') {
          const conn = await mlConn(env, acct);
          if (!conn) return json({ error: 'Conecte sua conta do Mercado Livre para ver seus anúncios.' }, 400);
          const token = await merchantToken(env, acct);
          const ids: string[] = [];
          for (let off = 0; off < 100; off += 50) {
            const r = await mlGet<{ results?: string[]; paging?: { total?: number } }>(`/users/${conn.ml_user_id}/items/search?status=active&limit=50&offset=${off}`, token);
            ids.push(...(r.results ?? []));
            if ((r.results?.length ?? 0) < 50) break;
          }
          const have = new Set<string>();
          for (const r of (await env.DB.prepare('SELECT source_item_id, published_item_id FROM catalog WHERE merchant_id=?').bind(acct).all<{ source_item_id: string; published_item_id: string | null }>()).results) { have.add(r.source_item_id); if (r.published_item_id) have.add(r.published_item_id); }
          const items: { id: string; title: string; price: number; thumbnail: string; permalink: string; available_quantity: number; in_panel: boolean }[] = [];
          for (let i = 0; i < ids.length; i += 20) {
            const chunk = await mlGet<{ code: number; body: { id: string; title: string; price: number; thumbnail: string; permalink: string; available_quantity: number } }[]>(`/items?ids=${ids.slice(i, i + 20).join(',')}&attributes=id,title,price,thumbnail,permalink,available_quantity`, token);
            for (const c of chunk) if (c.code === 200 && c.body) items.push({ ...c.body, thumbnail: String(c.body.thumbnail || '').replace(/^http:/, 'https:'), in_panel: have.has(c.body.id) });
          }
          return json({ items, nickname: conn.nickname });
        }
        if (p === '/api/store/import' && req.method === 'POST') {
          const { item_ids } = (await req.json()) as { item_ids?: string[] };
          const list = Array.from(new Set((item_ids ?? []).filter((x) => /^MLB\d+$/.test(String(x))))).slice(0, 50);
          if (!list.length) return json({ error: 'Selecione ao menos um anúncio' }, 400);
          const conn = await mlConn(env, acct);
          if (!conn) return json({ error: 'Conecte sua conta do Mercado Livre' }, 400);
          const sub = await getSub(env, acct); const plan = planById(sub!.plan);
          const have = (await env.DB.prepare('SELECT COUNT(*) n FROM catalog WHERE merchant_id=?').bind(acct).first<{ n: number }>())?.n ?? 0;
          let room = plan?.max_products ? Math.max(0, plan.max_products - have) : 50;
          if (room <= 0) return json({ error: `Seu plano permite ${plan?.max_products} produtos. Faça upgrade para importar mais.` }, 403);
          const token = await merchantToken(env, acct);
          let imported = 0, skipped = 0, failed = 0;
          for (const item_id of list) {
            if (room <= 0) { skipped++; continue; }
            const dup = await env.DB.prepare('SELECT 1 x FROM catalog WHERE merchant_id=? AND (source_item_id=? OR published_item_id=?)').bind(acct, item_id, item_id).first();
            if (dup) { skipped++; continue; }
            try {
              const item = await mlGet<{ id: string; title: string; price: number; thumbnail: string; seller_id: number; pictures?: { secure_url: string }[] }>(`/items/${item_id}`, token);
              if (String(item.seller_id) !== String(conn.ml_user_id)) { failed++; continue; }
              const desc = await mlGet<{ plain_text?: string }>(`/items/${item_id}/description`, token).catch(() => ({ plain_text: '' }));
              await env.DB.prepare('INSERT INTO catalog (id,merchant_id,source_item_id,source_seller_id,title,source_price,sale_price,picture,description,pictures,status,published_item_id,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
                .bind(crypto.randomUUID(), acct, item.id, String(item.seller_id), item.title, item.price, item.price, item.pictures?.[0]?.secure_url ?? item.thumbnail, desc.plain_text ?? '', JSON.stringify((item.pictures ?? []).slice(0, 6).map((x) => x.secure_url)), 'published', item.id, Date.now()).run();
              imported++; room--;
            } catch (e) { failed++; console.error('[dropship] importar da loja', e instanceof Error ? e.message : e); }
          }
          return json({ imported, skipped, failed });
        }
        if (p === '/api/catalog' && req.method === 'GET') return json({ items: (await env.DB.prepare('SELECT id,source_item_id,title,description,source_price,sale_price,picture,status,published_item_id FROM catalog WHERE merchant_id=? ORDER BY created_at DESC LIMIT 200').bind(acct).all()).results });
        const edit = p.match(/^\/api\/catalog\/([\w-]+)$/);
        if (edit && req.method === 'PATCH') {
          const b = (await req.json()) as { title?: string; description?: string; sale_price?: number };
          const title = String(b.title ?? '').trim().slice(0, 60), price = Number(b.sale_price);
          if (title.length < 5 || !(price > 0)) return json({ error: 'Confira título e preço' }, 400);
          const r = await env.DB.prepare('UPDATE catalog SET title=?, description=?, sale_price=? WHERE id=? AND merchant_id=?').bind(title, String(b.description ?? '').slice(0, 5000), price, edit[1], acct).run();
          return r.meta.changes ? json({ ok: true }) : json({ error: 'Produto não encontrado' }, 404);
        }
        if (p === '/api/publish' && req.method === 'POST') {
          const { id } = (await req.json()) as { id?: string };
          const row = await env.DB.prepare('SELECT * FROM catalog WHERE id=? AND merchant_id=?').bind(id ?? '', acct).first<{ title: string; description: string; sale_price: number; source_item_id: string; status: string; pictures: string }>();
          if (!row) return json({ error: 'Produto não encontrado' }, 404);
          if (row.status === 'published') return json({ error: 'Já publicado' }, 409);
          const token = await merchantToken(env, acct);
          let src: { category_id: string };
          if (row.source_item_id.startsWith('ext:')) {
            const d = await mlGet<{ category_id?: string }[]>(`/sites/MLB/domain_discovery/search?limit=1&q=${encodeURIComponent(row.title)}`, token).catch(() => []);
            if (!d[0]?.category_id) return json({ error: 'Não foi possível descobrir a categoria deste produto no Mercado Livre. Ajuste o título e tente de novo.' }, 422);
            src = { category_id: d[0].category_id };
          } else src = await mlGet<{ category_id: string }>(`/items/${row.source_item_id}`, token);
          const pics = (JSON.parse(row.pictures || '[]') as string[]).map((s) => ({ source: s }));
          const created = await mlPost<{ id: string; permalink: string }>('/items', token, { title: row.title, category_id: src.category_id, price: row.sale_price, currency_id: 'BRL', available_quantity: 1, buying_mode: 'buy_it_now', listing_type_id: 'gold_special', condition: 'new', pictures: pics });
          if (row.description) await mlPost(`/items/${created.id}/description`, token, { plain_text: row.description }).catch((e) => console.error('[dropship] descrição', e instanceof Error ? e.message : e));
          await env.DB.prepare("UPDATE catalog SET status='published', published_item_id=? WHERE id=?").bind(created.id, id).run();
          return json({ published_item_id: created.id, permalink: created.permalink });
        }

        /* Piloto automático: o lojista só informa o nicho; a Stark importa os mais vendidos dos melhores fornecedores. */
        if (p === '/api/autopilot' && req.method === 'POST') {
          const { niche, count, markup_pct, publish } = (await req.json()) as { niche?: string; count?: number; markup_pct?: number; publish?: boolean };
          const q = String(niche ?? '').trim(); if (q.length < 2) return json({ error: 'Informe o nicho da loja' }, 400);
          const sub = await getSub(env, acct); const plan = planById(sub!.plan);
          const have = (await env.DB.prepare('SELECT COUNT(*) n FROM catalog WHERE merchant_id=?').bind(acct).first<{ n: number }>())?.n ?? 0;
          const room = plan?.max_products ? Math.max(0, plan.max_products - have) : 50;
          const want = Math.min(Number(count ?? 10) || 10, 20, room);
          if (want <= 0) return json({ error: 'Limite de produtos do plano atingido. Faça upgrade.' }, 403);
          const markup = Math.min(300, Math.max(0, Number(markup_pct ?? 30)));
          const token = await merchantToken(env, acct);
          const { items } = await buildRanking(env, q);
          const seen = new Set((await env.DB.prepare('SELECT source_item_id i FROM catalog WHERE merchant_id=?').bind(acct).all()).results.map((r) => (r as { i: string }).i));
          const done: { id: string; title: string; published?: string; error?: string }[] = [];
          for (const it of items) {
            if (done.length >= want) break; if (seen.has(it.id)) continue;
            try {
              const full = await mlGet<{ id: string; title: string; price: number; thumbnail: string; seller_id: number; category_id: string; pictures?: { secure_url: string }[] }>(`/items/${it.id}`, token);
              const desc = await mlGet<{ plain_text?: string }>(`/items/${it.id}/description`, token).catch(() => ({ plain_text: '' }));
              const sale = Math.round(full.price * (1 + markup / 100) * 100) / 100; const id = crypto.randomUUID(); const pics = (full.pictures ?? []).slice(0, 6).map((x) => x.secure_url);
              await env.DB.prepare('INSERT INTO catalog (id,merchant_id,source_item_id,source_seller_id,title,source_price,sale_price,picture,description,pictures,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
                .bind(id, acct, full.id, String(full.seller_id), full.title, full.price, sale, pics[0] ?? full.thumbnail, desc.plain_text ?? '', JSON.stringify(pics), 'imported', Date.now()).run();
              const row: { id: string; title: string; published?: string; error?: string } = { id, title: full.title };
              if (publish) {
                try {
                  const created = await mlPost<{ id: string }>('/items', token, { title: full.title.slice(0, 60), category_id: full.category_id, price: sale, currency_id: 'BRL', available_quantity: 1, buying_mode: 'buy_it_now', listing_type_id: 'gold_special', condition: 'new', pictures: pics.map((s) => ({ source: s })) });
                  if (desc.plain_text) await mlPost(`/items/${created.id}/description`, token, { plain_text: desc.plain_text }).catch(() => null);
                  await env.DB.prepare("UPDATE catalog SET status='published', published_item_id=? WHERE id=?").bind(created.id, id).run(); row.published = created.id;
                } catch (e) { row.error = e instanceof Error ? e.message.slice(0, 160) : 'falha ao publicar'; }
              }
              done.push(row);
            } catch (e) { console.error('[autopilot]', it.id, e instanceof Error ? e.message : e); }
          }
          return json({ imported: done.length, items: done });
        }

        /* Pedidos: encaminhamento ao fornecedor com os dados de entrega do comprador. */
        if (p === '/api/orders' && req.method === 'GET') {
          const ml = await mlConn(env, acct); if (!ml) return json({ items: [] });
          const token = await merchantToken(env, acct);
          const from = new Date(Date.now() - 30 * 86_400_000).toISOString();
          const o = await mlGet<{ results: { id: number; status: string; total_amount: number; date_created: string; shipping?: { id?: number }; pack_id?: number | null; buyer?: { nickname?: string }; payments?: { payment_method_id?: string; payment_type?: string }[]; order_items?: { item: { id: string; title: string }; quantity: number; unit_price?: number; sale_fee?: number }[] }[] }>(`/orders/search?seller=${ml.ml_user_id}&order.date_created.from=${encodeURIComponent(from)}&sort=date_desc&limit=30`, token);
          const flRows = (await env.DB.prepare('SELECT order_id,status,tracking FROM fulfillment WHERE account_id=?').bind(acct).all()).results as { order_id: string; status: string; tracking: string | null }[];
          const fl = new Map(flRows.map((r) => [r.order_id, r.status])); const trk = new Map(flRows.map((r) => [r.order_id, r.tracking]));
          const cat = (await env.DB.prepare('SELECT published_item_id pid, source_item_id sid, source_price cost, picture FROM catalog WHERE merchant_id=?').bind(acct).all()).results as { pid: string; sid: string; cost: number; picture: string | null }[];
          const items = [];
          const paid = o.results.filter((x) => x.status === 'paid').slice(0, 15);
          /* Foto real do anúncio no Mercado Livre (uma consulta por item distinto). */
          const pics = new Map<string, string>();
          await Promise.all([...new Set(paid.map((x) => x.order_items?.[0]?.item.id).filter(Boolean) as string[])].map(async (id) => {
            const it = await mlGet<{ pictures?: { secure_url?: string }[]; secure_thumbnail?: string; thumbnail?: string }>(`/items/${id}`, token).catch(() => null);
            const u = it?.pictures?.[0]?.secure_url ?? it?.secure_thumbnail ?? it?.thumbnail; if (u) pics.set(id, u);
          }));
          for (const r of paid) {
            const oi = r.order_items?.[0]; const c = cat.find((x) => x.pid === oi?.item.id);
            let ship: Record<string, string> | null = null;
            let track: { method: string | null; ship_id: number | null; ml_status: string | null; ml_substatus: string | null; code: string | null; eta: string | null; history: { status: string; at: string }[] } | null = null;
            if (r.shipping?.id) {
              const sh = await mlGet<{ status?: string; substatus?: string; tracking_number?: string; receiver_address?: Record<string, any>; shipping_option?: { name?: string; estimated_delivery_final?: { date?: string }; estimated_delivery_time?: { date?: string } } }>(`/shipments/${r.shipping.id}`, token).catch(() => null);
              const a = sh?.receiver_address;
              if (a) ship = { nome: String(a.receiver_name ?? ''), rua: `${a.street_name ?? ''}, ${a.street_number ?? ''}`, complemento: String(a.comment ?? ''), cidade: `${a.city?.name ?? ''} - ${a.state?.name ?? ''}`, cep: String(a.zip_code ?? ''), telefone: String(a.receiver_phone ?? '') };
              if (sh) {
                const hist = await mlGet<{ status?: string; date_created?: string }[] | { history?: { status?: string; date_created?: string }[] }>(`/shipments/${r.shipping.id}/history`, token).catch(() => null);
                const hl = Array.isArray(hist) ? hist : hist?.history ?? [];
                track = { method: sh.shipping_option?.name ?? null, ship_id: r.shipping.id ?? null, ml_status: sh.status ?? null, ml_substatus: sh.substatus ?? null, code: sh.tracking_number ?? null, eta: sh.shipping_option?.estimated_delivery_final?.date ?? sh.shipping_option?.estimated_delivery_time?.date ?? null, history: hl.filter((h) => h.status && h.date_created).map((h) => ({ status: String(h.status), at: String(h.date_created) })).slice(-12) };
              }
            }
            items.push({ id: String(r.id), pack: r.pack_id ? String(r.pack_id) : null, buyer: r.buyer?.nickname ?? null, pay: r.payments?.[0]?.payment_method_id ?? null, unit: oi?.unit_price ?? null, picture: (oi ? pics.get(oi.item.id) : null) ?? c?.picture ?? null, at: r.date_created, amount: r.total_amount, title: oi?.item.title ?? '', qty: oi?.quantity ?? 1, supplier_item: c ? `https://produto.mercadolivre.com.br/${c.sid.replace('MLB', 'MLB-')}` : null, cost: c ? c.cost * (oi?.quantity ?? 1) : null, fee: Math.round(Number(oi?.sale_fee ?? 0) * (oi?.quantity ?? 1) * 100) / 100, ship, track, supplier_tracking: trk.get(String(r.id)) ?? null, status: fl.get(String(r.id)) ?? 'new' });
          }
          return json({ items });
        }
        if (p === '/api/orders/nearest' && req.method === 'GET') {
          const orderId = (url.searchParams.get('order_id') ?? '').replace(/\D/g, '');
          if (!orderId) return json({ error: 'Pedido inválido' }, 400);
          const ml = await mlConn(env, acct); if (!ml) return json({ error: 'Conecte seu Mercado Livre' }, 400);
          const token = await merchantToken(env, acct);
          try {
            const ord = await mlGet<{ seller?: { id?: number }; shipping?: { id?: number }; order_items?: { item: { id: string } }[] }>(`/orders/${orderId}`, token);
            if (String(ord.seller?.id) !== String(ml.ml_user_id)) return json({ error: 'Pedido não encontrado' }, 404);
            const itemId = ord.order_items?.[0]?.item.id;
            const row = itemId ? await env.DB.prepare('SELECT source_item_id sid, title FROM catalog WHERE merchant_id=? AND (published_item_id=? OR source_item_id=?)').bind(acct, itemId, itemId).first<{ sid: string; title: string }>() : null;
            if (!row) return json({ error: 'Este pedido não veio de um produto do catálogo' }, 404);
            let buyer: { city: string | null; uf: string | null } = { city: null, uf: null };
            if (ord.shipping?.id) {
              const sh = await mlGet<{ receiver_address?: { city?: { name?: string }; state?: { id?: string; name?: string } } }>(`/shipments/${ord.shipping.id}`, token).catch(() => null);
              buyer = { city: sh?.receiver_address?.city?.name ?? null, uf: ufOf(sh?.receiver_address?.state?.id, sh?.receiver_address?.state?.name) };
            }
            if (!buyer.uf) return json({ error: 'Não foi possível saber o endereço do comprador deste pedido' }, 422);
            const app = (await appToken(env)).access_token;
            const src = await mlGet<{ title?: string; catalog_product_id?: string | null }>(`/items/${row.sid}?attributes=title,catalog_product_id`, app).catch(() => null);
            const title = src?.title ?? row.title;
            type Hit = { id: string; title: string; price: number; permalink: string; condition?: string; available_quantity?: number; catalog_product_id?: string | null; seller: { id: number; nickname?: string }; address?: { state_id?: string; state_name?: string; city_name?: string } };
            const found = await mlGet<{ results: Hit[] }>(`/sites/MLB/search?q=${encodeURIComponent(title.split(/\s+/).slice(0, 8).join(' '))}&limit=50`, app);
            const cands = found.results.filter((r) => (r.condition ?? 'new') === 'new' && (r.available_quantity ?? 1) > 0 && (src?.catalog_product_id && r.catalog_product_id ? r.catalog_product_id === src.catalog_product_id : titleMatch(title, r.title) >= 0.7));
            if (!cands.some((r) => r.id === row.sid)) { const me = found.results.find((r) => r.id === row.sid); if (me) cands.push(me); }
            const bySeller = new Map<number, Hit>();
            for (const r of cands) { const cur = bySeller.get(r.seller.id); if (!cur || r.price < cur.price) bySeller.set(r.seller.id, r); }
            const users = await Promise.all([...bySeller.keys()].slice(0, 15).map((id) => mlGet<MlUser>(`/users/${id}`, app).catch(() => null)));
            const options = [];
            for (const u of users) {
              const h = u ? bySeller.get(u.id) : null; const sc = u ? scoreSeller(u.seller_reputation) : null;
              if (!u || !h || !sc || !isEligible(sc)) continue;
              const uf = ufOf(h.address?.state_id, h.address?.state_name); const sameCity = samePlace(h.address?.city_name, buyer.city);
              options.push({ item_id: h.id, seller_id: String(u.id), nickname: u.nickname, level: sc.level, price: h.price, city: h.address?.city_name ?? null, uf, km: distanceKm(uf, buyer.uf, sameCity), same_city: sameCity, url: h.permalink, current: h.id === row.sid });
            }
            options.sort((a, b) => (a.km ?? 99999) - (b.km ?? 99999) || a.price - b.price);
            return json({ buyer, options: options.slice(0, 5) }, 200, { 'cache-control': 'no-store' });
          } catch (e) { console.error('[nearest]', e instanceof Error ? e.message : e); return json({ error: 'Não foi possível consultar fornecedores agora. Tente de novo.' }, 502); }
        }
        if (p === '/api/orders/tracking' && req.method === 'POST') {
          const { order_id, code } = (await req.json()) as { order_id?: string; code?: string };
          const c = String(code ?? '').trim().toUpperCase();
          if (!order_id || !/^[A-Z0-9\-]{5,40}$/.test(c)) return json({ error: 'Código de rastreio inválido' }, 400);
          await env.DB.prepare("INSERT INTO fulfillment (account_id,order_id,status,tracking,updated_at) VALUES (?,?,'forwarded',?,?) ON CONFLICT(account_id,order_id) DO UPDATE SET tracking=excluded.tracking, updated_at=excluded.updated_at").bind(acct, order_id, c, Date.now()).run();
          return json({ ok: true });
        }
        if (p === '/api/orders/status' && req.method === 'POST') {
          const { order_id, status } = (await req.json()) as { order_id?: string; status?: string };
          if (!order_id || !['forwarded', 'delivered'].includes(String(status))) return json({ error: 'Dados inválidos' }, 400);
          await env.DB.prepare('INSERT INTO fulfillment (account_id,order_id,status,updated_at) VALUES (?,?,?,?) ON CONFLICT(account_id,order_id) DO UPDATE SET status=excluded.status, updated_at=excluded.updated_at').bind(acct, order_id, status, Date.now()).run();
          if (status === 'delivered') await notify(env, acct, 'order_delivered', { ref: order_id, data: { id: order_id } });
          return json({ ok: true });
        }

        if (p === '/api/dashboard') {
          const ml = await mlConn(env, acct); if (!ml) return json({ connected: false });
          const token = await merchantToken(env, acct);
          const now = new Date(Date.now() - 3 * 3600_000); const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 3));
          const o = await mlGet<{ results: { id: number; status: string; total_amount: number; date_created: string; order_items?: { item: { title: string } }[] }[] }>(`/orders/search?seller=${ml.ml_user_id}&order.date_created.from=${encodeURIComponent(start.toISOString())}&sort=date_desc&limit=50`, token);
          const paid = o.results.filter((r) => r.status === 'paid');
          const hours = Array(24).fill(0); for (const r of paid) hours[(new Date(r.date_created).getUTCHours() + 21) % 24] += r.total_amount;
          return json({ connected: true, nickname: ml.nickname, today: paid.reduce((s, r) => s + r.total_amount, 0), orders: paid.length, hours, last: paid.slice(0, 8).map((r) => ({ id: r.id, amount: r.total_amount, at: r.date_created, title: r.order_items?.[0]?.item.title ?? '' })), at: Date.now() });
        }

        if ((p === '/api/auto' || p.startsWith('/api/reviews')) && !planAllows((await getSub(env, acct))?.plan, p === '/api/auto' ? 'auto_answer' : 'reviews')) return json({ error: 'Recurso disponível nos planos Pro e Escala. Faça upgrade para usar.' }, 403);
        if (p === '/api/questions' && req.method === 'GET') {
          const ml = await mlConn(env, acct); if (!ml) return json({ items: [] });
          const token = await merchantToken(env, acct);
          const q = await mlGet<{ questions: { id: number; text: string; item_id: string; date_created: string }[] }>(`/questions/search?seller_id=${ml.ml_user_id}&status=UNANSWERED&limit=20`, token);
          const ids = [...new Set(q.questions.map((x) => x.item_id))];
          const info = new Map<string, { title: string; thumbnail?: string; permalink?: string }>();
          for (let i = 0; i < ids.length; i += 20) {
            const r = await mlGet<{ code: number; body: { id: string; title: string; thumbnail?: string; permalink?: string } }[]>(`/items?ids=${ids.slice(i, i + 20).join(',')}&attributes=id,title,thumbnail,permalink`, token).catch(() => []);
            for (const x of r) if (x.code === 200 && x.body) info.set(x.body.id, x.body);
          }
          return json({ items: q.questions.map((x) => ({ ...x, item: info.get(x.item_id) ?? null })) });
        }
        if (p === '/api/questions/draft' && req.method === 'POST') {
          const { text, item_id } = (await req.json()) as { text?: string; item_id?: string };
          if (!item_id || !/^MLB\d+$/.test(item_id)) return json({ error: 'Anúncio inválido' }, 400);
          const { it, desc } = await itemForAnswer(await merchantToken(env, acct), item_id);
          const r = await answerQuestion(env, it, desc, String(text ?? ''), false);
          return json({ reply: r.reply, source: r.source });
        }
        if (p === '/api/questions/answer' && req.method === 'POST') {
          const { question_id, text } = (await req.json()) as { question_id?: number; text?: string };
          if (!question_id || String(text ?? '').trim().length < 2) return json({ error: 'Escreva a resposta' }, 400);
          await mlPost('/answers', await merchantToken(env, acct), { question_id, text: String(text).trim().slice(0, 2000) });
          return json({ ok: true });
        }
        if (p === '/api/auto' && req.method === 'POST') {
          const { on } = (await req.json()) as { on?: boolean };
          await env.DB.prepare('UPDATE accounts SET auto_answer=? WHERE id=?').bind(on ? 1 : 0, acct).run();
          return json({ ok: true, on: Boolean(on) });
        }
        if (p === '/api/reviews' && req.method === 'GET') {
          const rows = (await env.DB.prepare("SELECT published_item_id id, title FROM catalog WHERE merchant_id=? AND status='published' LIMIT 20").bind(acct).all()).results as { id: string; title: string }[];
          if (!rows.length) return json({ items: [] });
          const token = await merchantToken(env, acct); const out: unknown[] = [];
          for (const r of rows) {
            const rv = await mlGet<{ reviews?: { id: number; rate: number; content?: string; title?: string }[] }>(`/reviews/item/${r.id}?limit=5`, token);
            for (const x of rv?.reviews ?? []) if (x.content) out.push({ id: x.id, product: r.title, stars: x.rate, text: x.content });
          }
          return json({ items: out });
        }
        if (p === '/api/reviews/draft' && req.method === 'POST') {
          const b = (await req.json()) as { product?: string; text?: string; stars?: number };
          return json({ reply: await draft(env, 'review', { product: String(b.product ?? ''), text: String(b.text ?? ''), stars: Number(b.stars ?? 5) }) });
        }
        return json({ error: 'rota não encontrada' }, 404);
      }
    } catch (e) {
      console.error('[dropship]', e instanceof Error ? e.message : e);
      return json({ error: e instanceof Error ? e.message.slice(0, 300) : 'erro interno' }, 502);
    }
    return env.ASSETS.fetch(req);
  },

  /** Cron (a cada 5 min): responde perguntas das contas com atendimento automático ligado. */
  async scheduled(_e: ScheduledController, env: Env): Promise<void> {
    await cleanupLimits(env);
    if (new Date().getUTCMinutes() < 5) await runLifecycle(env);
    if (new Date().getUTCMinutes() % 15 < 5) await runOrderAlerts(env);
    try { await syncCatalog(env); }
    catch (e) { console.error('[catalog-sync]', e instanceof Error ? e.message : e); }
    const rows = (await env.DB.prepare('SELECT a.id FROM accounts a JOIN subscriptions s ON s.account_id=a.id JOIN ml_connections m ON m.account_id=a.id WHERE a.auto_answer=1 AND s.status=\'active\' LIMIT 50').all()).results as { id: string }[];
    for (const { id } of rows) {
      try {
        const ml = await mlConn(env, id); if (!ml) continue; const token = await merchantToken(env, id);
        const q = await mlGet<{ questions: { id: number; text: string; item_id: string }[] }>(`/questions/search?seller_id=${ml.ml_user_id}&status=UNANSWERED&limit=10`, token);
        for (const x of q.questions) {
          const { it, desc } = await itemForAnswer(token, x.item_id);
          const { reply } = await answerQuestion(env, it, desc, x.text, true);
          if (reply) await mlPost('/answers', token, { question_id: x.id, text: reply });
        }
      } catch (e) { console.error('[auto]', id, e instanceof Error ? e.message : e); }
    }
  },
} satisfies ExportedHandler<Env>;

const SEC: Record<string, string> = {
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
};

function quizDone(niche: string | null, quiz: string | null): boolean {
  if (!niche || niche.trim().length < 2) return false;
  try { const q = JSON.parse(quiz || '{}') as { goal?: unknown }; return !!q.goal; } catch { return false; }
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const blocked = await guard(req, env);
    const r = blocked ?? (await worker.fetch(req, env, ctx));
    const h = new Headers(r.headers);
    for (const [k, v] of Object.entries(SEC)) h.set(k, v);
    if (new URL(req.url).pathname.startsWith('/api/')) { h.set('cache-control', 'no-store'); h.set('content-security-policy', "default-src 'none'; frame-ancestors 'none'"); h.set('cross-origin-resource-policy', 'same-origin'); }
    return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
  },
  scheduled: worker.scheduled,
} satisfies ExportedHandler<Env>;
