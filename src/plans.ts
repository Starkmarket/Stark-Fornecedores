/** Planos mensais. Preços definidos pelo dono; ajuste aqui (fonte única da landing, do cadastro e da cobrança). */
export type PlanId = 'start' | 'pro' | 'escala';
export type Plan = { id: PlanId; name: string; tagline: string; price_cents: number; max_products: number | null; features: string[]; highlight?: boolean };
export const PLANS: Plan[] = [
  { id: 'start', name: 'Start', tagline: 'Para começar a vender', price_cents: 4990, max_products: 30, features: ['Até 30 produtos publicados', 'Pesquisa por nicho', 'Atendimento automático'] },
  { id: 'pro', name: 'Pro', tagline: 'Para escalar a loja', price_cents: 9790, max_products: 150, highlight: true, features: ['Até 150 produtos publicados', 'Respostas a avaliações', 'Faturamento em tempo real'] },
  { id: 'escala', name: 'Escala', tagline: 'Para operar em volume', price_cents: 19790, max_products: null, features: ['Produtos ilimitados', 'Tudo do Pro', 'Prioridade no suporte'] },
];
export const planById = (id: string) => PLANS.find((p) => p.id === id);
