# Auditoria do render HeyGen launch-d01-v02

Data: 2026-09-12

## Veredito

O render `d3bac6b2fb2440348d19e275e57a8205` foi reprovado. O roteiro enviado ao HeyGen estava com mojibake, o que quebrou acentuacao, portugues do Brasil e naturalidade da fala.

## Causa raiz

1. O arquivo `producao/roteiros/launch-d01-v02.json` foi salvo com encoding corrompido antes da submissao.
2. O fluxo `heygen:submit` nao tinha gate para bloquear padroes como exemplos de C[mojibake]ssia, M[mojibake]todo ou Voc[mojibake] antes de render pago.
3. O render job nao registrava snapshot/hash do texto efetivamente enviado.
4. `HEYGEN_DEFAULT_TEMPLATE_ID` era exigido pela configuracao, mas o renderer usava geracao direta e nao aplicava `templateId`.
5. O roteiro alterado permaneceu com aprovacao humana antiga, em vez de voltar para revisao.

## Correcoes aplicadas

- `launch-d01-v02` voltou para `changes_requested`, revisao `2`, sem `approval` ativa.
- O calendario voltou o item para `blocked`.
- O render ruim foi marcado como `failed`, com `failureReason`, `rejectedAt`, `rejectedBy`, `scriptTextSha256` e `scriptTextSnapshot`.
- `heygen:submit` agora bloqueia texto com mojibake antes de render pago.
- Novos render jobs passam a gravar `scriptTextSha256` e `scriptTextSnapshot`.
- `heygen:submit` agora bloqueia quando ha `HEYGEN_DEFAULT_TEMPLATE_ID` configurado mas o renderer direto nao aplica template, salvo permissao explicita `HEYGEN_ALLOW_DIRECT_RENDER=true`.

## Comandos de verificacao

- `npm test`
- `npm run typecheck`
- `npm run video:validate-publication`
- `npm run heygen:submit -- --only launch-d01-v02` deve falhar antes de API enquanto o contrato de template estiver ambiguo.

## Proximo render permitido

Antes de novo render pago:

1. Revisar e aprovar novamente `launch-d01-v02`.
2. Decidir se o fluxo usara template HeyGen real ou render direto explicitamente aprovado.
3. Se for render direto, definir `HEYGEN_ALLOW_DIRECT_RENDER=true` conscientemente.
4. Rodar preflight novamente para a revisao atual.

## Fluxo de template implementado`n`nO renderer local agora usa POST /v2/template/{template_id}/generate e envia variaveis configuraveis para roteiro, voz e avatar. A voz inclui locale pt-BR. Os nomes padrao dos placeholders sao script, voice e avatar, configuraveis por HEYGEN_TEMPLATE_SCRIPT_VARIABLE, HEYGEN_TEMPLATE_VOICE_VARIABLE e HEYGEN_TEMPLATE_CHARACTER_VARIABLE.`n