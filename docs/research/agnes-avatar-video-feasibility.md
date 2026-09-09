# Viabilidade: Agnes para vídeos com avatar do HeyGen

## Conclusão

É tecnicamente plausível testar o Agnes como gerador de vídeo, mas não há evidência suficiente na documentação pública consultada para substituir o HeyGen na função de avatar falante com identidade preservada e lip-sync controlado.

Recomendação: manter o HeyGen como executor do avatar e usar o Agnes, por enquanto, para imagens, cenas e possíveis clipes image-to-video. Só migrar a fala do avatar depois de um teste controlado confirmar simultaneamente identidade, sincronização labial, pronúncia em português, duração e exportação vertical.

## O que a documentação confirma

- O Agnes declara suporte a geração de vídeo, image-to-video, animação de personagem e geração de áudio-vídeo sincronizado.
- A API é OpenAI-compatible e usa `https://apihub.agnes-ai.com/v1`, autenticação `Authorization: Bearer ...` e seleção explícita de modelo.
- A documentação consultada não apresenta endpoint, parâmetros ou exemplo para: upload de avatar do HeyGen; avatar falante; face/lip-sync driven by text or audio; controle de voz, idioma ou pronúncia; preservação de identidade entre cenas.
- A própria página direciona os detalhes para documentação específica de cada modelo, portanto as capacidades gerais não comprovam o contrato necessário para produção.

Fonte primária: https://www.agnes-ai.com/en/docs/overview

## Compatibilidade com o projeto

O módulo atual [lib/agnes.ts](../../lib/agnes.ts) chama apenas `POST /v1/images/generations` e persiste imagens. Não existe cliente Agnes para vídeo, áudio, upload de arquivo ou consulta de job de vídeo.

O fluxo atual do HeyGen envia texto diretamente em `voice.input_text`, junto do `avatar_id` e `voice_id`. Um arquivo baixado do HeyGen pode ser uma imagem de referência ou um vídeo renderizado, mas isso não equivale necessariamente a um avatar reutilizável no Agnes.

## Cenários possíveis

### Agnes image-to-video

Pode animar uma imagem do avatar ou uma cena, mas provavelmente não entrega fala sincronizada com os movimentos da boca. Serve para b-roll, transições e movimento sutil; não substitui o vídeo falado sem confirmação do modelo.

### Agnes com áudio pré-gerado

Se houver endpoint documentado para receber imagem de referência + áudio e produzir lip-sync, o avatar exportado do HeyGen poderia ser testado como referência. Essa capacidade não foi comprovada na documentação consultada e precisa de contrato técnico, limites de uso e teste real.

### Agnes com texto

A documentação confirma texto e vídeo em nível geral, mas não confirma que texto para vídeo significa avatar falante. Pode significar geração de cenas, animação ou vídeo multimodal sem apresentação humana sincronizada.

## Riscos

- Baixar um vídeo/avatar do HeyGen pode não fornecer os dados necessários para reutilização como identidade de avatar em outro provedor.
- Image-to-video pode alterar rosto, voz, mãos, enquadramento e identidade ao longo do clipe.
- A documentação não informa controles de português brasileiro, pronúncia, pausas ou SSML para o fluxo de vídeo.
- Há risco de trocar um problema conhecido de acentuação por um problema maior de identidade e sincronização.
- A chave Agnes deve permanecer exclusivamente no servidor; a própria documentação alerta contra exposição em frontend, repositórios e capturas.

## Gate para um piloto

Antes de alterar o executor de produção, exigir um endpoint e modelo Agnes específicos, com:

1. Entrada documentada de imagem ou vídeo de referência e texto ou áudio.
2. Saída documentada de vídeo falante com lip-sync.
3. Preservação visual do avatar Cássia em um clipe de 10 a 15 segundos.
4. Teste com texto acentuado em português: `Cássia`, `saúde`, `começo`, `observação`, `respiração`, `você` e `também`.
5. Comparação cega contra HeyGen em naturalidade, identidade, pronúncia e estabilidade facial.
6. Verificação de licença/termos para reutilizar assets exportados do HeyGen no Agnes.

Até esse gate passar, a decisão operacional é: Agnes para assets visuais; HeyGen para avatar e voz.
