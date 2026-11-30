/** Pontuação de fornecedor a partir da reputação pública do vendedor no Mercado Livre (campo seller_reputation de /users/{id}). */
export type SellerReputation = {
  power_seller_status?: string | null; // silver | gold | platinum
  transactions?: { completed?: number; canceled?: number; total?: number; ratings?: { positive?: number; negative?: number; neutral?: number } };
  metrics?: {
    claims?: { rate?: number };
    delayed_handling_time?: { rate?: number };
    cancellations?: { rate?: number };
  };
};

export type Scored = { level: string; score: number; completed: number; positive: number; claims: number; delayed: number; cancellations: number };

const LEVEL_POINTS: Record<string, number> = { platinum: 30, gold: 20, silver: 10 };

export function scoreSeller(rep: SellerReputation | null | undefined): Scored | null {
  if (!rep) return null;
  const completed = rep.transactions?.completed ?? 0;
  const positive = rep.transactions?.ratings?.positive ?? 0; // fração 0..1
  const claims = rep.metrics?.claims?.rate ?? 0;
  const delayed = rep.metrics?.delayed_handling_time?.rate ?? 0;
  const cancellations = rep.metrics?.cancellations?.rate ?? 0;
  const level = (rep.power_seller_status ?? 'none').toLowerCase();
  // volume em escala log: 1000 vendas ~ 18 pts, 100000 ~ 30 pts (teto)
  const volume = Math.min(30, (Math.log10(completed + 1) / 5) * 30);
  const quality = positive * 30; // até 30
  const penalties = Math.min(30, (claims * 100 + delayed * 100 + cancellations * 100) * 2.5);
  const score = Math.max(0, Math.min(100, (LEVEL_POINTS[level] ?? 0) + volume + quality + 10 - penalties));
  return { level, score: Math.round(score * 10) / 10, completed, positive, claims, delayed, cancellations };
}

/** Critério mínimo para entrar no ranking: nível Gold/Platinum, 500+ vendas, 95%+ positivas. */
export function isEligible(s: Scored): boolean {
  return (s.level === 'gold' || s.level === 'platinum') && s.completed >= 500 && s.positive >= 0.95;
}
