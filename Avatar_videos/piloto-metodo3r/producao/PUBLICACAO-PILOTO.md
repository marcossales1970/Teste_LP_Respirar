# Publicacao piloto

O calendario editorial e o nucleo central do fluxo. O piloto usa os itens `launch-d01-v01`, `launch-d01-v02` e `launch-d02-v01`, todos usando o avatar operacional `5689347f2f7d4c1cb313ea37aae2b98c` durante este ciclo.

## Sequencia

1. Gerar ou revisar o Context Pack no dashboard.
2. Gerar e aprovar o roteiro no dashboard.
3. Rodar `npm run heygen:preflight -- --only <itemId>`.
4. Rodar `npm run heygen:submit -- --only <itemId>`.
5. Repetir `npm run heygen:sync -- --only <itemId>` ate o render ser concluido.
6. Assistir ao MP4 completo. O video deve ter entre 25 e 40 segundos, usar o avatar correto e conter o roteiro inteiro.
7. Rodar `npm run video:package-editorial -- --only <itemId> --qa-note "<registro da revisao humana>"`.
8. Rodar `npm run video:validate-publication`.
9. Publicar manualmente usando somente `producao/aprovados/manifest.json`.

O pacote legado `metodo3r-alc` foi retirado do manifesto publicavel porque continha somente um encerramento de 5 segundos. Arquivos antigos sem referencia no manifesto nao entram na publicacao.