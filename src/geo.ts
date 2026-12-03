/** Distância aproximada entre estados brasileiros, usando a capital de cada um como referência. */
const UF: Record<string, [number, number]> = {
  AC: [-9.97, -67.81], AL: [-9.67, -35.74], AP: [0.03, -51.07], AM: [-3.12, -60.02], BA: [-12.97, -38.51], CE: [-3.73, -38.52],
  DF: [-15.78, -47.93], ES: [-20.32, -40.34], GO: [-16.68, -49.25], MA: [-2.53, -44.3], MT: [-15.6, -56.1], MS: [-20.47, -54.62],
  MG: [-19.92, -43.94], PA: [-1.46, -48.5], PB: [-7.12, -34.86], PR: [-25.43, -49.27], PE: [-8.05, -34.88], PI: [-5.09, -42.8],
  RJ: [-22.91, -43.17], RN: [-5.79, -35.21], RS: [-30.03, -51.23], RO: [-8.76, -63.9], RR: [2.82, -60.67], SC: [-27.59, -48.55],
  SP: [-23.55, -46.63], SE: [-10.91, -37.07], TO: [-10.18, -48.33],
};

const NAMES: Record<string, string> = {};
for (const [k, n] of Object.entries({
  AC: 'acre', AL: 'alagoas', AP: 'amapa', AM: 'amazonas', BA: 'bahia', CE: 'ceara', DF: 'distrito federal', ES: 'espirito santo', GO: 'goias',
  MA: 'maranhao', MT: 'mato grosso', MS: 'mato grosso do sul', MG: 'minas gerais', PA: 'para', PB: 'paraiba', PR: 'parana', PE: 'pernambuco',
  PI: 'piaui', RJ: 'rio de janeiro', RN: 'rio grande do norte', RS: 'rio grande do sul', RO: 'rondonia', RR: 'roraima', SC: 'santa catarina',
  SP: 'sao paulo', SE: 'sergipe', TO: 'tocantins',
})) NAMES[n] = k;

const plain = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Aceita "BR-SP", "SP" ou o nome do estado ("São Paulo"). */
export function ufOf(id?: string | null, name?: string | null): string | null {
  const a = String(id ?? '').toUpperCase().replace(/^BR-/, '');
  if (UF[a]) return a;
  return NAMES[plain(name)] ?? null;
}

export function distanceKm(a: string | null, b: string | null, sameCity = false): number | null {
  if (!a || !b) return null;
  if (a === b) return sameCity ? 0 : 150;
  const [la1, lo1] = UF[a], [la2, lo2] = UF[b], r = Math.PI / 180;
  const h = Math.sin(((la2 - la1) * r) / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(((lo2 - lo1) * r) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}

export const samePlace = (a?: string | null, b?: string | null) => !!a && !!b && plain(a) === plain(b);

/** Parecença entre dois títulos (0 a 1), pelas palavras em comum. */
export function titleMatch(a: string, b: string): number {
  const w = (s: string) => new Set(plain(s).split(/[^a-z0-9]+/).filter((x) => x.length > 2));
  const A = w(a), B = w(b); if (!A.size || !B.size) return 0;
  let n = 0; for (const x of A) if (B.has(x)) n++;
  return n / Math.min(A.size, B.size);
}
