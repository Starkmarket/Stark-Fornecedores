/** Planos mensais. Preços definidos pelo dono; ajuste aqui (fonte única da landing, do cadastro e da cobrança). */
export type PlanId = 'start' | 'pro' | 'escala';
export type Cycle = 'month' | 'year';
/** Desconto do plano anual sobre 12 mensalidades. */
export const ANNUAL_DISCOUNT = 0.5;
export type Plan = { id: PlanId; name: string; tagline: string; price_cents: number; annual_price_cents?: number; max_products: number | null; max_stores: number; features: string[]; details?: string[]; highlight?: boolean };
export const PLANS: Plan[] = [
  { id: 'start', name: 'Start', tagline: 'Para começar a vender', price_cents: 4990, max_products: 30, max_stores: 1, features: ['Até 30 produtos publicados', 'Pesquisa por nicho', 'Atendimento manual com sugestões'] },
  { id: 'pro', name: 'Pro', tagline: 'O mais escolhido para crescer', price_cents: 9790, max_products: 150, max_stores: 3, highlight: true, features: ['Até 150 produtos publicados', 'Respostas a avaliações', 'Resposta automática a perguntas'] },
  { id: 'escala', name: 'Escala', tagline: 'Para operar em volume', price_cents: 19790, max_products: null, max_stores: 6, features: ['Produtos ilimitados', 'Tudo do Pro', 'Prioridade no suporte'] },
];
/** Recursos liberados por plano (aplicados no servidor). */
export const PRO_FEATURES = new Set(['reviews', 'auto_answer']);
export const planAllows = (planId: string | undefined, feature: string) => !PRO_FEATURES.has(feature) || planId === 'pro' || planId === 'escala';
const BASE = [
  'Pesquisa por nicho e importação em 1 clique',
  'Rastreamento dos pedidos do Mercado Livre',
  'Monitor de preços e estoque automático',
  'Sugestões de resposta para perguntas',
];
const PRO = ['Respostas sugeridas para avaliações', 'Resposta automática a perguntas', 'Faturamento e lucro em tempo real'];
// details[0] = capacidade; o restante é a lista exibida na landing, no cadastro e no painel.
const DETAILS: Record<PlanId, string[]> = {
  start: [...BASE],
  pro: ['Tudo do Start', ...PRO],
  escala: ['Tudo do Pro', 'Catálogo sem limite de produtos', 'Prioridade no suporte'],
};
for (const plan of PLANS) plan.details = [
  plan.max_products ? `Até ${plan.max_products} produtos no catálogo (inclui rascunhos)` : 'Catálogo sem limite de produtos no plano',
  `${plan.max_stores === 1 ? '1 loja' : `Até ${plan.max_stores} lojas`} na conta`,
  ...DETAILS[plan.id],
];
for (const plan of PLANS) plan.annual_price_cents = Math.round(plan.price_cents * 12 * (1 - ANNUAL_DISCOUNT));
export const cycleOf = (v: unknown): Cycle => (v === 'year' ? 'year' : 'month');
export const priceFor = (plan: Plan, cycle: Cycle) => (cycle === 'year' ? (plan.annual_price_cents ?? plan.price_cents * 6) : plan.price_cents);
export const cycleMs = (cycle: Cycle) => (cycle === 'year' ? 366 : 31) * 86_400_000;
export const storeLimit = (planId: string | undefined) => planById(planId ?? '')?.max_stores ?? 1;
export const planById = (id: string) => PLANS.find((p) => p.id === id);
