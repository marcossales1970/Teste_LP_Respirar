# Geração de imagens com Agnes AI

A implementação segue a arquitetura validada no Nexus Wellness: API apihub.agnes-ai.com, autenticação Bearer via AGNES_API_KEY, modelo agnes-image-2.1-flash, resposta por URL ou Base64, download local e erros com status/detalhes. Imagens são síncronas nessa API; o polling encontrado no Nexus é exclusivo de vídeo.

## Uso

1. Execute npm install.
2. Copie .env.example para .env.local e defina a chave apenas localmente.
3. Revise sem chamar a API: npm run images:preview.
4. Gere tudo: npm run images:generate.
5. Gere um asset: npm run images:generate -- --only hero-desktop.
6. Para substituir, acrescente --overwrite explicitamente.
7. Para coerência, use --reference caminho/arquivo.webp ou AGNES_STYLE_REFERENCE.

O script gera antes do carregamento da LP, converte para WebP, impede sobrescrita por padrão e mantém public/images/breathing-lp/manifest.json. Falhas entram no manifesto e geram exit code não zero. O client lib/agnes.ts é server-side. A UI usa somente arquivos locais com components/EditorialImage.tsx; priority deve ficar restrito ao Hero.