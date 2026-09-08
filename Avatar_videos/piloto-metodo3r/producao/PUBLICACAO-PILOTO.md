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
2. Revisar os arquivos em `aprovados/metodo3r-alc/`.
3. Usar `aprovados/manifest.json` como contrato da integracao.
4. Publicar manualmente no primeiro teste.
5. Registrar resultado antes de habilitar publicacao automatica.
