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
