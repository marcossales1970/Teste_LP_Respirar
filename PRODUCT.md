# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Operadores do fluxo Método 3R que precisam transformar o calendário editorial e a base de conteúdo em vídeos curtos aprovados para Instagram Reels e YouTube Shorts.

## Product Purpose

O produto organiza a produção de conteúdos do Método 3R: escolha de pauta, recuperação da base, montagem de Context Pack, revisão humana, produção com ferramentas externas, empacotamento e publicação.

## Positioning

O fluxo começa por calendário e base de conteúdo, não por ferramentas de geração. A automação só avança para consumo pago ou publicação depois de gates humanos explícitos.

## Operating Context

As fontes operacionais estão em `Avatar_videos/piloto-metodo3r/conteudo-cassia/`. O calendário oficial é `13-calendario-lancamento-30-dias.json`. O pacote aprovado para integração fica em `Avatar_videos/piloto-metodo3r/producao/aprovados/manifest.json`.

## Capabilities and Constraints

O dashboard local deve permitir escolher uma pauta, entender o estado do item, visualizar os insumos do Context Pack e saber qual próximo sistema deve agir. Social Content AI/System deve consumir apenas manifestos aprovados, nunca arquivos brutos de trabalho.

Integrações externas com promoavatar3, HeyGen, Agnes AI e Social Content AI ainda não estão implementadas neste repositório.

## Brand Commitments

Marca: Método 3R. Linguagem: educativa, responsável, clara e sem promessas clínicas. Categorias editoriais: ALC, AUT e PRO, cada uma com CTA e limites próprios.

## Evidence on Hand

- Landing page e formulário neste app Next.js.
- Base editorial em `Avatar_videos/piloto-metodo3r/conteudo-cassia/`.
- Manual operacional em `C:\Users\Acer\Downloads\Manual_Operacional_Producao_Conteudos_Metodo_3R.docx`.
- Primeiro pacote piloto em `Avatar_videos/piloto-metodo3r/producao/aprovados/`.

## Product Principles

- Começar pelo calendário e pela base.
- Separar fonte de trabalho, pacote aprovado e manifesto de publicação.
- Não gastar créditos de render antes de revisão humana.
- Não publicar sem revisão final.
- Registrar status e ressalvas em arquivos versionados.
