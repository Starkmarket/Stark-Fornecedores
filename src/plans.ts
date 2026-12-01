/** Planos mensais. Preços definidos pelo dono; ajuste aqui (fonte única da landing, do cadastro e da cobrança). */
export type PlanId = 'start' | 'pro' | 'escala';
export type Plan = { id: PlanId; name: string; tagline: string; price_cents: number; max_products: number | null; features: string[]; details?: string[]; highlight?: boolean };
export const PLANS: Plan[] = [
  { id: 'start', name: 'Start', tagline: 'Para começar a vender', price_cents: 4990, max_products: 30, features: ['Até 30 produtos publicados', 'Pesquisa por nicho', 'Atendimento manual com sugestões'] },
  { id: 'pro', name: 'Pro', tagline: 'O mais escolhido para crescer', price_cents: 9790, max_products: 150, highlight: true, features: ['Até 150 produtos publicados', 'Respostas a avaliações', 'Resposta automática a perguntas'] },
  { id: 'escala', name: 'Escala', tagline: 'Para operar em volume', price_cents: 19790, max_products: null, features: ['Produtos ilimitados', 'Tudo do Pro', 'Prioridade no suporte'] },
];
/** Recursos liberados por plano (aplicados no servidor). */
export const PRO_FEATURES = new Set(['reviews', 'auto_answer']);
export const planAllows = (planId: string | undefined, feature: string) => !PRO_FEATURES.has(feature) || planId === 'pro' || planId === 'escala';
const BASE = [
  'Pesquisa por nicho e importação em 1 clique',
  'Calculadora de preço, custos e margem',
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
  ...DETAILS[plan.id],
];
export const planById = (id: string) => PLANS.find((p) => p.id === id);
