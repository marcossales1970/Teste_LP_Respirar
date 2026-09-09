# Auditoria e Curadoria - Branding e Avatar Padrao

Data: 2026-09-09

## Escopo auditado

- `Avatar_videos/piloto-metodo3r/imagens/`
- `Avatar_videos/piloto-metodo3r/producao/aprovados/`
- `Avatar_videos/piloto-metodo3r/producao/referencias-aprovadas/`
- `Avatar_videos/piloto-metodo3r/producao/reprovados/`
- `Avatar_videos/piloto-metodo3r/producao/assets/`
- `public/images/metodo3r-production/`
- `public/images/breathing-lp/`
- `Imagens/`
- `.local-icons/`

Inventario tecnico gerado em:

- `Avatar_videos/piloto-metodo3r/producao/image-audit-inventory.json`
- `Avatar_videos/piloto-metodo3r/producao/image-audit-contact-sheet.png`

## Resposta sobre rotacao

A rotacao automatica de avatares nao esta habilitada.

O que existe hoje e a rotacao editorial `alc -> aut -> pro` no catalogo de targets. O `avatarId` operacional e unico e fixo para todos os targets: `5689347f2f7d4c1cb313ea37aae2b98c`.

## Curadoria executiva

Nao prosseguir com montagem final usando os assets Agnes atuais como identidade visual do avatar padrao.

Motivos:

- As imagens atuais da Agnes nao preservam uma pessoa consistente entre cenas.
- Algumas cenas violam a regra visual explicita de nao cobrir boca ou nariz.
- Ha diferenca forte entre os candidatos de avatar antigos, as referencias aprovadas e os assets recem-gerados.
- O pacote aprovado antigo usa `metodo3r-alc-v2.png`, que e uma imagem vertical consistente, mas nao e a mesma pessoa das cenas atuais.

## Fonte mais confiavel para avatar padrao

Usar como referencia primaria:

- `Avatar_videos/piloto-metodo3r/imagens/metodo3r-alc-v2.png`
- `Avatar_videos/piloto-metodo3r/producao/aprovados/metodo3r-alc/metodo3r-alc-v2.png`

Esses dois arquivos sao duplicados por hash e representam o material humano-aprovado existente.

## Assets atuais Agnes

Manifesto:

- `Avatar_videos/piloto-metodo3r/producao/assets/launch-d01-v01.json`

Imagens:

- `public/images/metodo3r-production/launch-d01-v01/scene-01.png`
- `public/images/metodo3r-production/launch-d01-v01/scene-02.png`
- `public/images/metodo3r-production/launch-d01-v01/scene-03.png`
- `public/images/metodo3r-production/launch-d01-v01/scene-04.png`
- `public/images/metodo3r-production/launch-d01-v01/scene-05.png`

Status de curadoria:

- `scene-01.png`: reprovada para avatar padrao. Pessoa diferente da referencia aprovada; maos levantadas perto do rosto.
- `scene-02.png`: reprovada. Maos cobrem boca/nariz, contrariando a restricao do prompt.
- `scene-03.png`: reprovada. Pessoa diferente e gesto de mao na boca; pode sugerir desconforto/ansiedade.
- `scene-04.png`: uso possivel como asset editorial, mas nao como avatar padrao. Pessoa diferente da referencia aprovada.
- `scene-05.png`: reprovada para padrao. Mao sobre boca/nariz e identidade facial diferente.

## Branding

Logo principal:

- `public/images/brand-method-3r.png`

Status: aproveitavel como referencia de marca, mas nao deve ser usado como fonte visual de avatar. Ele define simbolo, nome e cores institucionais. A grafia visual aparece como `METODO 3R` com acento; muitos arquivos operacionais usam `Metodo 3R` sem acento por compatibilidade ASCII.

Icone local:

- `.local-icons/metodo3r-respirar.ico`

Status: adequado para atalho/uso local; nao entra como asset editorial de video.

## Landing page

As imagens em `public/images/breathing-lp/` e `Imagens/derived/` sao assets de landing page, majoritariamente abstratos/editoriais ou derivados otimizados. Elas ajudam a manter paleta e clima visual, mas nao devem ser misturadas como referencia de identidade facial para avatar.

Risco: usar esses arquivos como referencia direta para Agnes pode produzir pessoas genericas ou cenas conceituais, nao um avatar consistente.

## Reprovados

Pasta:

- `Avatar_videos/piloto-metodo3r/producao/reprovados/assets/`

Inconsistencia encontrada:

- `reprovados/README.md` documenta apenas `metodo3r-alc-01.png` e `metodo3r-alc-02.png`.
- A pasta contem tambem reprovados de cenas `launch-d01-v01`, mas sem motivo individual documentado.

Duplicidade confirmada:

- `Avatar_videos/piloto-metodo3r/imagens/metodo3r-alc-02.png`
- `Avatar_videos/piloto-metodo3r/producao/reprovados/assets/metodo3r-alc-02.png`

## Inconsistencias que podem atrapalhar o avatar padrao

1. Identidade facial variavel entre grupos de imagem.
2. Mistura de formatos: candidatos antigos em 9:16; assets atuais Agnes em 16:9; landing em varios formatos.
3. Prompt de Agnes pede "Do not show hands covering the mouth or nose", mas a geracao atual viola essa regra.
4. Arquivos reprovados sem razao documentada deixam risco de reutilizacao acidental.
5. Manifesto antigo de pacote aprovado usa `metodo3r-alc`; fluxo novo usa `launch-d01-v01`, entao ainda ha dois contratos coexistindo.
6. `Social Content AI` deve consumir apenas `producao/aprovados/manifest.json`; os assets atuais ainda nao chegaram nesse pacote final.

## Decisao de curadoria

Congelar `metodo3r-alc-v2.png` como referencia visual humana-aprovada do avatar padrao ate termos um retrato real ou um conjunto sinteticamente consistente aprovado pela Cassia.

Nao usar automaticamente:

- imagens de `producao/reprovados/`
- assets Agnes atuais de `launch-d01-v01`
- imagens abstratas da landing como referencia facial
- imagens de origem em `Imagens/` sem promocao explicita para `referencias-aprovadas/`

## Proximo passo recomendado

Criar uma etapa de "avatar reference lock" antes de novas geracoes:

1. Copiar a referencia aprovada para uma pasta canonica, por exemplo `producao/avatar-padrao/`.
2. Registrar manifesto com fonte, status, motivo de aprovacao e restricoes.
3. Alterar o prompt de Agnes para exigir a mesma pessoa da referencia e proibir gesto de mao no rosto.
4. Regenerar somente as cenas reprovadas.
5. Atualizar `reprovados/README.md` com motivo de cada cena reprovada.
