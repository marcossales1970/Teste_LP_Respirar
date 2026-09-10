# Producao do piloto Metodo 3R

Fluxo operacional para preparar videos curtos do Metodo 3R com revisao humana antes de qualquer publicacao.

## Estados

- `fila`: itens em preparo ou aguardando render.
- `aprovados`: pacotes prontos para publicacao manual ou integracao futura.
- `reprovados`: materiais retirados do fluxo, com motivo registrado.

## Comandos

- `npm run video:package -- --dry-run`: valida o manifesto sem copiar arquivos.
- `npm run video:package`: valida e empacota os itens com `status` igual a `approved_for_packaging`.
- `npm run video:package -- --only metodo3r-alc`: empacota apenas um item.
- `npm run video:package -- --include-drafts`: inclui tambem itens em `draft`, util para revisao.
- `npm run video:package -- --clean`: recria o pacote de saida antes de copiar.
- `npm run video:validate-publication`: valida o contrato e a existencia dos arquivos do pacote final.

O script de empacotamento nao publica, nao chama API externa e nao sobrescreve a fonte. Antes de qualquer publicacao ou integracao, execute `npm run video:validate-publication` e revise `producao/aprovados/manifest.json`. A automacao de publicacao deve ler apenas esse manifesto.

## Fluxo editorial HeyGen

O calendario editorial e a fonte central. O dashboard gera o Context Pack e o roteiro; os comandos HeyGen usam esses roteiros aprovados.

- `npm run heygen:preflight -- --only launch-d01-v02`: valida avatar, carteira e contrato antes do custo.
- `npm run heygen:submit -- --only launch-d01-v02`: envia o roteiro aprovado uma unica vez.
- `npm run heygen:sync -- --only launch-d01-v02`: consulta o status, baixa o MP4 completo e valida duracao de 25 a 40 segundos.
- `npm run video:package-editorial -- --only launch-d01-v02 --qa-note "Revisado apos assistir ao video completo."`: cria o pacote final depois da revisao humana.

O manifesto antigo `metodo3r-alc` nao e mais fonte de producao. Um arquivo de video existente nao e considerado publicavel apenas por existir: o contrato exige avatar, render HeyGen, dimensoes, duracao e revisao humana.
Modo atual de operacao: somente o avatar `5689347f2f7d4c1cb313ea37aae2b98c` esta ativo. Os demais IDs permanecem suspensos ate nova aprovacao visual.