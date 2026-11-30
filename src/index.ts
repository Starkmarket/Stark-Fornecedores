import { appToken, authUrl, exchangeCode, merchantToken, mlGet, mlPost, type Env } from './ml.ts';
import { getCookie, makeCookie, readCookie } from './session.ts';
import { isEligible, scoreSeller, type SellerReputation } from './score.ts';

const json = (data: unknown, status = 200, headers: HeadersInit = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...headers } });
const cookieAttrs = 'Path=/; HttpOnly; Secure; SameSite=Lax';

async function session(req: Request, env: Env): Promise<string | null> {
  return readCookie(env.SESSION_SECRET, getCookie(req, 'sd_session'));
}

type SearchResult = { results: { id: string; title: string; price: number; thumbnail: string; seller: { id: number; nickname?: string }; category_id: string }[] };
type MlUser = { id: number; nickname: string; seller_reputation?: SellerReputation };

/** Monta o ranking: busca anúncios da categoria/termo, agrupa por vendedor, lê reputação e pontua. */
async function buildRanking(env: Env, q: string) {
  const token = (await appToken(env)).access_token;
  const found = await mlGet<SearchResult>(`/sites/MLB/search?q=${encodeURIComponent(q)}&limit=50&sort=sold_quantity_desc`, token);
  const ids = [...new Set(found.results.map((r) => r.seller.id))].slice(0, 20);
  const out: ({ seller_id: string; nickname: string } & ReturnType<typeof scoreSeller> & object)[] = [];
  for (const id of ids) {
    const u = await mlGet<MlUser>(`/users/${id}`, token).catch(() => null);
    const s = scoreSeller(u?.seller_reputation);
    if (!u || !s || !isEligible(s)) continue;
    await env.DB.prepare(`INSERT INTO suppliers (ml_seller_id,nickname,level,score,completed,positive,claims,delayed,cancellations,category,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(ml_seller_id) DO UPDATE SET nickname=excluded.nickname, level=excluded.level, score=excluded.score, completed=excluded.completed, positive=excluded.positive, claims=excluded.claims, delayed=excluded.delayed, cancellations=excluded.cancellations, category=excluded.category, updated_at=excluded.updated_at`)
      .bind(String(id), u.nickname, s.level, s.score, s.completed, s.positive, s.claims, s.delayed, s.cancellations, q, Date.now()).run();
    out.push({ seller_id: String(id), nickname: u.nickname, ...s });
  }
  out.sort((a, b) => b.score - a.score);
  return { suppliers: out, items: found.results.filter((r) => out.some((o) => o.seller_id === String(r.seller.id))).slice(0, 24) };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const p = url.pathname;
    try {
      if (p === '/api/ml/auth') {
        const state = crypto.randomUUID();
        return new Response(null, { status: 302, headers: { location: authUrl(env, state), 'set-cookie': `sd_state=${state}; ${cookieAttrs}; Max-Age=600` } });
      }
      if (p === '/api/ml/callback') {
        const code = url.searchParams.get('code'); const state = url.searchParams.get('state');
        if (!code || !state || state !== getCookie(req, 'sd_state')) return json({ error: 'estado inválido' }, 400);
        const t = await exchangeCode(env, code);
        const me = await mlGet<{ id: number; nickname: string }>('/users/me', t.access_token);
        const id = `m_${me.id}`;
        await env.DB.prepare(`INSERT INTO merchants (id,ml_user_id,nickname,access_token,refresh_token,token_expires_at,created_at) VALUES (?,?,?,?,?,?,?)
          ON CONFLICT(id) DO UPDATE SET nickname=excluded.nickname, access_token=excluded.access_token, refresh_token=excluded.refresh_token, token_expires_at=excluded.token_expires_at`)
          .bind(id, String(me.id), me.nickname, t.access_token, t.refresh_token ?? null, Date.now() + t.expires_in * 1000, Date.now()).run();
        return new Response(null, { status: 302, headers: { location: '/painel', 'set-cookie': `sd_session=${await makeCookie(env.SESSION_SECRET, id)}; ${cookieAttrs}; Max-Age=2592000` } });
      }
      if (p === '/api/me') {
        const mid = await session(req, env);
        if (!mid) return json({ connected: false });
        const m = await env.DB.prepare('SELECT nickname FROM merchants WHERE id=?').bind(mid).first<{ nickname: string }>();
        return json({ connected: Boolean(m), nickname: m?.nickname });
      }
      if (p.startsWith('/api/')) {
        const mid = await session(req, env);
        if (!mid) return json({ error: 'conecte sua conta do Mercado Livre' }, 401);

        if (p === '/api/suppliers' && req.method === 'GET') {
          const q = (url.searchParams.get('q') ?? '').trim();
          if (q.length < 2) return json({ error: 'informe o termo ou categoria' }, 400);
          return json(await buildRanking(env, q));
        }
        if (p === '/api/import' && req.method === 'POST') {
          const { item_id, markup_pct } = (await req.json()) as { item_id?: string; markup_pct?: number };
          if (!item_id || !/^MLB\d+$/.test(item_id)) return json({ error: 'item_id inválido' }, 400);
          const markup = Math.min(300, Math.max(0, Number(markup_pct ?? 30)));
          const item = await mlGet<{ id: string; title: string; price: number; thumbnail: string; seller_id: number }>(`/items/${item_id}`, await merchantToken(env, mid));
          const sale = Math.round(item.price * (1 + markup / 100) * 100) / 100;
          const id = crypto.randomUUID();
          await env.DB.prepare('INSERT INTO catalog (id,merchant_id,source_item_id,source_seller_id,title,source_price,sale_price,picture,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
            .bind(id, mid, item.id, String(item.seller_id), item.title, item.price, sale, item.thumbnail, 'imported', Date.now()).run();
          return json({ id, sale_price: sale });
        }
        if (p === '/api/catalog' && req.method === 'GET') {
          const rows = await env.DB.prepare('SELECT * FROM catalog WHERE merchant_id=? ORDER BY created_at DESC LIMIT 100').bind(mid).all();
          return json({ items: rows.results });
        }
        if (p === '/api/publish' && req.method === 'POST') {
          const { id } = (await req.json()) as { id?: string };
          const row = await env.DB.prepare('SELECT * FROM catalog WHERE id=? AND merchant_id=?').bind(id ?? '', mid).first<{ title: string; sale_price: number; source_item_id: string; status: string }>();
          if (!row) return json({ error: 'produto não encontrado' }, 404);
          if (row.status === 'published') return json({ error: 'já publicado' }, 409);
          const token = await merchantToken(env, mid);
          const src = await mlGet<{ category_id: string; pictures: { secure_url: string }[] }>(`/items/${row.source_item_id}`, token);
          const created = await mlPost<{ id: string; permalink: string }>('/items', token, {
            title: row.title.slice(0, 60), category_id: src.category_id, price: row.sale_price, currency_id: 'BRL',
            available_quantity: 1, buying_mode: 'buy_it_now', listing_type_id: 'gold_special', condition: 'new',
            pictures: src.pictures.slice(0, 6).map((x) => ({ source: x.secure_url })),
          });
          await env.DB.prepare("UPDATE catalog SET status='published', published_item_id=? WHERE id=?").bind(created.id, id).run();
          return json({ published_item_id: created.id, permalink: created.permalink });
        }
        return json({ error: 'rota não encontrada' }, 404);
      }
    } catch (e) {
      console.error('[dropship]', e instanceof Error ? e.message : e);
      return json({ error: e instanceof Error ? e.message.slice(0, 300) : 'erro interno' }, 502);
    }
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
