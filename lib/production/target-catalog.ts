export type EditorialFunction = "alc" | "aut" | "pro";

export type ProductionTarget = {
  id: string;
  publico: string;
  type: EditorialFunction;
  gatilho: string;
  fecho: string;
  canal: "CONFIG_REQUIRED";
  avatarId: string;
};

export const rotationOrder: EditorialFunction[] = ["alc", "aut", "pro"];

const defaultAvatarId = "5689347f2f7d4c1cb313ea37aae2b98c";
export const avatarRotation = [defaultAvatarId] as const;

export function isActiveAvatarId(avatarId: string): boolean {
  return avatarId === defaultAvatarId;
}

export function assertActiveAvatarId(avatarId: string): void {
  if (!isActiveAvatarId(avatarId)) throw new Error(`Avatar suspenso: ${avatarId}`);
}

export function selectRotatedAvatar(itemIndex: number): string {
  return avatarRotation[itemIndex % avatarRotation.length] ?? defaultAvatarId;
}

const targetThemes: Array<{ slug: string; gatilhos: Record<EditorialFunction, string> }> = [
  { slug: "trabalho-foco", gatilhos: { alc: "Observe se a respiracao muda quando voce tenta manter o foco no trabalho.", aut: "Explique como foco, tensao e padrao respiratorio podem ser observados sem concluir uma causa.", pro: "Mostre por que uma avaliacao individual ajuda a compreender mudancas respiratorias durante o trabalho." } },
  { slug: "tensao-pressao", gatilhos: { alc: "Tensao em pescoco, ombros ou torax e um convite a observacao, nao um diagnostico.", aut: "Diferencie sinal percebido, contexto de pressao e conclusao clinica.", pro: "Apresente a avaliacao como forma de observar respiracao, postura e contexto sem receita generica." } },
  { slug: "suspiro-ar", gatilhos: { alc: "A necessidade frequente de suspirar pode ser percebida sem presumir o motivo.", aut: "Explique por que suspirar ou buscar mais ar, isoladamente, nao revela uma causa.", pro: "Conecte a percepcao recorrente de suspiro a uma avaliacao individual, sem diagnostico ou promessa." } },
  { slug: "movimento-exercicio", gatilhos: { alc: "Observe como a respiracao e a recuperacao mudam com o movimento ou exercicio.", aut: "Ensine a distinguir esforco esperado de um sinal que merece investigacao profissional.", pro: "Mostre como a avaliacao observa resposta ao movimento e recuperacao no contexto individual." } },
  { slug: "nasal-oral", gatilhos: { alc: "Perceber quando o ar passa pelo nariz ou pela boca e observacao, nao correcao automatica.", aut: "Explique que via respiratoria, contexto e conforto precisam ser considerados juntos.", pro: "Apresente como a via respiratoria e observada numa avaliacao individual." } },
  { slug: "postura-movimento", gatilhos: { alc: "Postura e respiracao mudam juntas durante o dia, sem que uma imagem isolada explique tudo.", aut: "Demonstre movimentos de torax, abdomen e costelas sem inferir diagnostico.", pro: "Explique como biomecanica e postura entram no mapa respiratorio individual." } },
  { slug: "sono-desacelerar", gatilhos: { alc: "Perceba o padrao respiratorio ao desacelerar, sem prometer que uma tecnica resolvera o sono.", aut: "Diferencie uma observacao respiratoria segura de uma prescricao universal para dormir.", pro: "Mostre quando compreender o padrao individual pode orientar praticas, sem prometer tratar insonia." } },
  { slug: "tecnica-generica", gatilhos: { alc: "Antes de copiar uma tecnica respiratoria, observe o que seu corpo ja esta fazendo.", aut: "Explique por que observar o padrao vem antes de escolher uma tecnica.", pro: "Mostre por que avaliacao individual vem antes de recomendar uma pratica respiratoria." } },
  { slug: "fala-voz", gatilhos: { alc: "Observe como fala, pausas e respiracao se organizam, sem rotular o padrao.", aut: "Ensine uma observacao simples da coordenacao entre frase, pausa e entrada de ar.", pro: "Apresente como fala e voz podem integrar a conversa e a observacao do padrao respiratorio." } },
  { slug: "yoga-breathwork", gatilhos: { alc: "Nem toda pratica de Yoga ou Breathwork serve igualmente para toda pessoa e contexto.", aut: "Diferencie pratica guiada, auto-observacao e indicacao individual responsavel.", pro: "Conecte a experiencia em Yoga e Breathwork a avaliacao responsavel, sem prometer efeito clinico." } },
  { slug: "autopercepcao", gatilhos: { alc: "Voce nao precisa corrigir a respiracao para comecar a percebe-la.", aut: "Ensine a diferenca entre perceber um padrao e atribuir a ele um diagnostico.", pro: "Mostre como percepcoes da rotina ajudam a construir um mapa respiratorio individual." } },
  { slug: "desconforto-investigado", gatilhos: { alc: "Desconforto respiratorio merece contexto e, em sinais de alerta, atendimento de saude.", aut: "Explique limites entre conteudo educativo, avaliacao respiratoria e investigacao medica.", pro: "Apresente a avaliacao respiratoria apenas quando nao houver sinal de urgencia e sem substituir cuidado medico." } },
];

const fechamentos: Record<EditorialFunction, string> = {
  alc: "ALCANCE - nao comercial; convide apenas a observar, comentar ou compartilhar.",
  aut: "AUTORIDADE - educativo; convide a salvar, seguir ou fazer auto-observacao leve.",
  pro: "PROMOCIONAL - conversao; use exatamente: Se quiser entender melhor como funciona a avaliacao, acesse o link na bio e preencha seus dados.",
};

export const productionTargets: ProductionTarget[] = targetThemes.flatMap((theme) =>
  rotationOrder.map((type) => ({
    id: `${theme.slug}-${type}`,
    publico: theme.slug,
    type,
    gatilho: theme.gatilhos[type],
    fecho: fechamentos[type],
    canal: "CONFIG_REQUIRED",
    avatarId: defaultAvatarId,
  })),
);

export function getProductionTarget(id: string): ProductionTarget | undefined {
  return productionTargets.find((target) => target.id === id);
}

export function selectRotatedTarget(themeSlug: string, itemIndex: number): ProductionTarget | undefined {
  const type = rotationOrder[itemIndex % rotationOrder.length];
  return getProductionTarget(`${themeSlug}-${type}`);
}

