import type { Env } from './ml.ts';

/** Gera resposta curta e educada. Sem chave configurada, devolve null e o item fica para resposta manual. */
export async function draft(env: Env, kind: 'question' | 'review', context: { product: string; description?: string; text: string; stars?: number }): Promise<string | null> {
  if (!env.ANTHROPIC_API_KEY) return null;
  const system = kind === 'question'
    ? 'Você responde perguntas de compradores no Mercado Livre pelo vendedor. Responda em português do Brasil, em no máximo 3 frases, cordial e objetivo. Use só o que consta na descrição do produto. Se a informação não estiver na descrição, diga que vai verificar e retornar. Nunca invente prazo, estoque, garantia ou especificação. Não passe contato externo.'
    : 'Você escreve respostas de vendedor a avaliações de compradores. Português do Brasil, no máximo 3 frases, cordial. Agradeça avaliações boas; em avaliações ruins, peça desculpas sem se justificar e ofereça ajuda pela mensagem da compra. Nunca invente fatos.';
  const user = `Produto: ${context.product}\nDescrição: ${(context.description ?? '').slice(0, 1500)}\n${kind === 'review' ? `Nota: ${context.stars}/5\n` : ''}${kind === 'question' ? 'Pergunta' : 'Avaliação'} do comprador: ${context.text.slice(0, 600)}\n\nEscreva só a resposta.`;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: env.ANTHROPIC_MODEL ?? 'claude-haiku-5-5', max_tokens: 300, system, messages: [{ role: 'user', content: user }] }),
  });
  if (!res.ok) { console.error('[ai]', res.status); return null; }
  const d = (await res.json()) as { content?: { type: string; text?: string }[] };
  const t = d.content?.find((c) => c.type === 'text')?.text?.trim();
  return t ? t.slice(0, 500) : null;
}
