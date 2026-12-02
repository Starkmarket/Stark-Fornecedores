const UF: Record<string, string> = { Acre: 'AC', Alagoas: 'AL', Amapá: 'AP', Amazonas: 'AM', Bahia: 'BA', Ceará: 'CE', 'Distrito Federal': 'DF', 'Espírito Santo': 'ES', Goiás: 'GO', Maranhão: 'MA', 'Mato Grosso': 'MT', 'Mato Grosso do Sul': 'MS', 'Minas Gerais': 'MG', Pará: 'PA', Paraíba: 'PB', Paraná: 'PR', Pernambuco: 'PE', Piauí: 'PI', 'Rio de Janeiro': 'RJ', 'Rio Grande do Norte': 'RN', 'Rio Grande do Sul': 'RS', Rondônia: 'RO', Roraima: 'RR', 'Santa Catarina': 'SC', 'São Paulo': 'SP', Sergipe: 'SE', Tocantins: 'TO' };

export type AddrItem = { main: string; sub: string; street: string; number: string; district: string; city: string; uf: string; cep: string };

/** Sugestões de endereço no Brasil (consulta feita pelo servidor, o navegador não chama sites externos). */
export async function searchAddress(q: string): Promise<AddrItem[]> {
  const url = `https://photon.komoot.io/api/?limit=6&bbox=-74.2,-33.9,-34.5,5.4&q=${encodeURIComponent(q.slice(0, 120))}`;
  const r = await fetch(url, { headers: { 'user-agent': 'StarkFornecedores/1.0 (starkdrop.online)' }, cf: { cacheTtl: 3600, cacheEverything: true } } as RequestInit);
  if (!r.ok) return [];
  const j = (await r.json()) as { features?: { properties?: Record<string, string> }[] };
  const out: AddrItem[] = [], seen = new Set<string>();
  for (const f of j.features ?? []) {
    const p = f.properties ?? {};
    if (p.countrycode && p.countrycode !== 'BR') continue;
    const street = p.street || (p.type === 'street' ? p.name : '');
    if (!street) continue;
    const number = p.housenumber ?? '', district = p.district || p.locality || '', city = p.city || p.county || '', uf = UF[p.state ?? ''] ?? '';
    const main = number ? `${street}, ${number}` : street;
    const sub = [district, [city, uf].filter(Boolean).join(' - '), 'Brasil'].filter(Boolean).join(', ');
    const key = main + sub; if (seen.has(key)) continue; seen.add(key);
    out.push({ main, sub, street, number, district, city, uf, cep: String(p.postcode ?? '').replace(/\D/g, '').slice(0, 8) });
  }
  return out.slice(0, 5);
}

export async function lookupCep(cep: string): Promise<Partial<AddrItem> | null> {
  const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { cf: { cacheTtl: 86400, cacheEverything: true } } as RequestInit);
  if (!r.ok) return null;
  const d = (await r.json()) as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
  return d.erro ? null : { street: d.logradouro ?? '', district: d.bairro ?? '', city: d.localidade ?? '', uf: d.uf ?? '' };
}
