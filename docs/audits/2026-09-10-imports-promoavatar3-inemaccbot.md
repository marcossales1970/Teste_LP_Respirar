# Auditoria de importacoes: promoavatar3 e inemaccbot

Data: 2026-09-10
Projeto receptor: Metodo 3R

## Importacoes realizadas

1. Health lint inspirado no promoavatar3.
   - Novo modulo: lib/production/health-lint.ts.
   - Bloqueia promessas clinicas, diagnostico, prescricao direta e garantia de resultado.
   - Foi conectado ao scripts/submit-heygen-render.ts antes do preflight/render HeyGen.

2. Idempotencia e gate de custo inspirados no inemaccbot.
   - lib/production/render-job.ts agora registra idempotencyKey e costGate.
   - O envio HeyGen usa chave estavel por item, revisao e avatar.
   - Mantem a regra: chamada paga apenas depois de roteiro aprovado, lint aprovado e preflight.

3. Contrato de manifesto aprovado inspirado no fluxo de manifesto do inemaccbot.
   - scripts/package-video-production.ts valida que arquivos de publicacao fiquem dentro de aprovados/.
   - O pacote exige qaNotes, preservando o gate humano antes de publicacao.

## Mudancas recomendadas no promoavatar3

- Documentar que, para Metodo 3R, o promoavatar3 deixa de ser dono operacional do catalogo e passa a ser fonte de regras, templates e montagem.
- Atualizar docs que sugerem fluxo direto promoavatar3 -> publicacao para explicitar o contrato: Metodo3R dashboard -> pacote aprovado -> executor externo.
- Marcar scripts/health-lint.py como referencia conceitual para o Metodo 3R, nao como dependencia runtime obrigatoria.
- Separar exemplos antigos do INEMA dos contratos Metodo 3R para evitar mistura de avatar, CTA e linguagem clinica.
- Adicionar nota de custo: nenhum render pago deve ser disparado por lote sem chave de idempotencia e preflight recente.

## Mudancas recomendadas no inemaccbot

- Documentar que o Metodo 3R importou apenas padroes de fila/idempotencia/manifesto, nao o gateway Telegram como interface principal.
- Atualizar docs/plugar-por-manifesto.md e docs de fluxo para deixar claro que o manifesto consumivel deve vir de producao/aprovados/manifest.json.
- Adicionar regra para integracoes Metodo 3R: nunca ler fila, roteiros, context-packs, conteudo-cassia ou assets brutos para publicacao.
- Registrar que Telegram/notificacoes sao camada opcional de comando remoto, sempre subordinada ao dashboard e aos gates humanos.
- Incluir compatibilidade com idempotencyKey e costGate ao plugar tarefas pagas como HeyGen, Agnes ou publicacao.

## Riscos restantes

- Os manifests HeyGen antigos nao possuem idempotencyKey e costGate; podem ser migrados sem reenviar render.
- O health lint atual e propositalmente conservador e textual; ainda falta ligar severidades e excecoes a regras editoriais versionadas.
- O contrato de publicacao esta no empacotador; uma futura automacao externa ainda deve validar o manifesto antes de publicar.
