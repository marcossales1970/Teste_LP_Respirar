# Publicacao piloto

Fluxo inicial: apenas `metodo3r-alc`.

## Entrada

O fluxo de publicacao deve consumir somente:

- `aprovados/manifest.json`
- arquivos dentro de `aprovados/metodo3r-alc/`

## Regra de seguranca

Nenhuma publicacao automatica deve ler diretamente `../imagens`, `../roteiros.md`, `../prompts-agnes.txt` ou arquivos em `fila`. Esses arquivos sao fontes de trabalho, nao pacote final.

## Sequencia

1. Rodar `npm run video:package -- --only metodo3r-alc --clean`.
2. Rodar `npm run video:validate-publication`.
3. Revisar os arquivos em `aprovados/metodo3r-alc/` e o `aprovados/manifest.json`.
4. Usar somente `aprovados/manifest.json` como contrato da integracao.
5. Publicar manualmente no primeiro teste.
6. Registrar resultado antes de habilitar publicacao automatica.

Se a validacao falhar, interromper o fluxo, corrigir o pacote e repetir desde o empacotamento. A publicacao manual e o primeiro teste de integracao; ela nao autoriza a publicacao automatica.
