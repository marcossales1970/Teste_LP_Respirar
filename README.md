# Teste LP Respirar

Camada de geraÃ§Ã£o prÃ©via de imagens editoriais com Agnes AI, baseada na integraÃ§Ã£o do Nexus Wellness. A landing nunca chama a API durante uma visita: os arquivos sÃ£o gerados no servidor/build, otimizados em WebP e consumidos localmente.

## Estrutura

- Client Agnes: lib/agnes.ts
- Prompts e alt texts: content/image-prompts.ts
- Gerador: scripts/generate-lp-images.ts
- PreparaÃ§Ã£o das referÃªncias: scripts/prepare-style-references.ts
- ReferÃªncias fornecidas: Imagens/
- ReferÃªncias individuais derivadas: Imagens/derived/
- Assets finais: public/images/breathing-lp/
- Manifesto: public/images/breathing-lp/manifest.json
- Componente de UI: components/EditorialImage.tsx

## VariÃ¡veis de ambiente

Copie .env.example para .env.local e configure:

- AGNES_API_KEY: obrigatÃ³ria e exclusivamente server-side.
- AGNES_API_URL: opcional; padrÃ£o https://apihub.agnes-ai.com.
- AGNES_IMAGE_MODEL: opcional; padrÃ£o agnes-image-2.1-flash.
- AGNES_OUTPUT_DIR: opcional; padrÃ£o public/images/breathing-lp.
- AGNES_STYLE_REFERENCE: fallback opcional quando nÃ£o existir referÃªncia por seÃ§Ã£o.

Nunca versione a chave. A geraÃ§Ã£o realizada neste projeto reutilizou a credencial do Nexus somente como variÃ¡vel do processo, sem copiÃ¡-la.

## Gerar novamente

Prepare ou atualize os recortes das referÃªncias:

    npm run images:references

Revise a fila sem chamar a API:

    npm run images:preview

Gere todos os assets:

    npm run images:generate

Arquivos existentes nÃ£o sÃ£o substituÃ­dos. Para regenerar tudo deliberadamente:

    npm run images:generate -- --overwrite

## Gerar ou substituir uma seÃ§Ã£o

Use o id definido em content/image-prompts.ts:

    npm run images:generate -- --only faq
    npm run images:generate -- --only hero-desktop --overwrite

Para indicar uma referÃªncia especÃ­fica:

    npm run images:generate -- --only contrast-after --reference public/images/breathing-lp/contrast-before.webp --overwrite

## Alterar o estilo mantendo consistÃªncia

1. Ajuste visualStyle em content/image-prompts.ts para regras globais de luz, paleta, textura e casting.
2. Preserve os constraints especÃ­ficos de cada cena.
3. Atualize as duas imagens em Imagens/ e rode npm run images:references.
4. Use uma referÃªncia individual por seÃ§Ã£o; evite passar o contact sheet inteiro, pois modelos podem reproduzir grids e texto.
5. FaÃ§a dry-run, gere apenas uma seÃ§Ã£o piloto e revise visualmente antes do lote.
6. Use a mesma referÃªncia para pares que precisam preservar casting, como Antes/Depois.

## Uso na interface

EditorialImage usa Next/Image, dimensÃµes responsivas, lazy loading por padrÃ£o, crop consistente e animaÃ§Ã£o respeitando prefers-reduced-motion. Defina priority somente no Hero. Imagens decorativas usam alt vazio; as demais tÃªm alt natural no manifesto.

Este repositÃ³rio ainda nÃ£o possui app/page.tsx, pages/index.tsx ou outra pÃ¡gina inicial. Portanto, os assets e o componente estÃ£o prontos, mas nÃ£o hÃ¡ uma landing executÃ¡vel para abrir no navegador.