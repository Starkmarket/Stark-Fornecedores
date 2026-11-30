/** Planos mensais. Preços definidos pelo dono; ajuste aqui (fonte única da landing, do cadastro e da cobrança). */
export type PlanId = 'start' | 'pro' | 'escala';
export type Plan = { id: PlanId; name: string; tagline: string; price_cents: number; max_products: number | null; features: string[]; details?: string[]; highlight?: boolean };
export const PLANS: Plan[] = [
  { id: 'start', name: 'Start', tagline: 'Para começar a vender', price_cents: 4990, max_products: 30, features: ['Até 30 produtos publicados', 'Pesquisa por nicho', 'Atendimento automático'] },
  { id: 'pro', name: 'Pro', tagline: 'Para escalar a loja', price_cents: 9790, max_products: 150, highlight: true, features: ['Até 150 produtos publicados', 'Respostas a avaliações', 'Faturamento em tempo real'] },
  { id: 'escala', name: 'Escala', tagline: 'Para operar em volume', price_cents: 19790, max_products: null, features: ['Produtos ilimitados', 'Tudo do Pro', 'Prioridade no suporte'] },
];
// Keep the landing's presentation intact; detailed, accurate comparison for onboarding and panel.
for (const plan of PLANS) plan.details = [
  plan.max_products ? `Até ${plan.max_products} produtos no catálogo (inclui rascunhos)` : 'Catálogo sem limite de produtos no plano',
  'Importação em 1 clique e fotos originais',
  'Calculadora de preço, custos e margem',
  'Monitor de preços e estoque automático por produto',
  'Rastreamento dos pedidos do Mercado Livre',
  'Avaliações dos produtos e notas privadas de fornecedores',
  'Anotações e atendimento com sugestões de resposta',
];
export const planById = (id: string) => PLANS.find((p) => p.id === id);
