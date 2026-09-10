# Auditoria documental dos sistemas originais

Data: 2026-09-10
Projeto receptor auditado: Metodo 3R (C:/projetos/metodo3r)
Projetos fonte auditados: C:/projetos/promoavatar3 e C:/projetos/inemaccbot

## Escopo

Esta auditoria compara a documentacao original dos sistemas fonte com as importacoes ja feitas no Metodo 3R:

- health lint antes de render pago;
- chave de idempotencia e costGate no job HeyGen;
- publicacao consumindo somente pacote aprovado em producao/aprovados/;
- dashboard Metodo 3R como cockpit operacional unico.

Nenhum arquivo dos projetos fonte foi alterado nesta auditoria.

## Sumario executivo

A documentacao dos dois projetos fonte ja contem muitos controles corretos: portao humano, modo sombra, rotas pagas opcionais, manifestos versionados, filas duraveis, tarefas fechadas e preocupacao explicita com custo. O desalinhamento principal agora e de propriedade operacional: promoavatar3 ainda se descreve como dominio ativo do Metodo 3R, enquanto o Metodo 3R passou a internalizar catalogo, lint, preflight, render e pacote aprovado.

Recomendacao: atualizar os documentos originais para declarar que, no novo desenho, promoavatar3 e fonte de regras/templates/montagem, inemaccbot e fonte de padroes de fila/manifesto/idempotencia, e o dashboard Metodo 3R e o dono do fluxo operacional.

## Achados

| Severidade | Projeto | Documento | Achado | Mudanca recomendada |
|---|---|---|---|---|
| Alta | promoavatar3 | README.md, CLAUDE.md, docs/operacao-metodo3r.md | Os docs ainda apresentam promoavatar3 como operacao ativa do Metodo 3R, com comando /promoavatar3, fluxo C# e aprovacao pelo bot. | Inserir aviso de sucessao: para o Metodo 3R atual, o cockpit e C:/projetos/metodo3r; promoavatar3 fica como referencia/importador de regras, prompts, templates e montagem. |
| Alta | promoavatar3 | docs/operacao-metodo3r.md | A publicacao documentada passa por scripts/publicar-instagram.py e --confirm-publish, mas nao cita o novo contrato producao/aprovados/manifest.json. | Acrescentar regra: qualquer publicador Metodo 3R deve consumir somente o manifesto aprovado do repo Metodo 3R e arquivos sob producao/aprovados/. |
| Alta | inemaccbot | docs/plugar-por-manifesto.md, docs/plugar-fluxo.md | A documentacao de manifesto e fluxo e generica; nao alerta que Metodo 3R nao deve expor fila, roteiros, context-packs ou conteudo-cassia como entrada publicavel. | Adicionar secao especifica: integracao Metodo 3R deve ler apenas producao/aprovados/manifest.json; fontes de trabalho sao proibidas para publicacao. |
| Alta | inemaccbot | docs/rotas-de-avatar.md | As rotas de avatar discutem bolso/custo, mas o novo job Metodo 3R registra idempotencyKey e costGate; isso ainda nao aparece como contrato esperado. | Atualizar rotas pagas para exigir recibo com idempotencia, gate de custo, provedor, video id e preflight recente. |
| Media | promoavatar3 | docs/auditoria-custos-e-desenho-2026-08-28.md | A auditoria antiga recomenda TEMPLATE-AVATAR-ALC/AUT/PRO; o Metodo 3R atual usa rotacao de avatars e submissao HeyGen registrada no proprio dashboard. | Marcar como historico ou adicionar adendo com a decisao nova: Metodo 3R nao depende de rota runtime do promoavatar3 para render. |
| Media | promoavatar3 | README.md | A frase  Uma pauta gera um video continua boa, mas o texto diz que o bot escreve e para. Hoje o dashboard local tambem gera roteiro, aprova, preflighta e submete HeyGen. | Trocar para: no legado promoavatar3, o bot escreve e para; no Metodo 3R atual, o dashboard governa as etapas ate pacote aprovado. |
| Media | inemaccbot | README.md, docs/arquitetura.md | Telegram aparece como gateway central do sistema. Para Metodo 3R, Telegram deve ser opcional, subordinado ao dashboard e aos gates. | Adicionar nota de integracao: comandos remotos nao podem aprovar publicacao ou render pago sem respeitar manifesto/gates do Metodo 3R. |
| Media | inemaccbot | docs/plugar-fluxo.md | O documento diz que repo de dominio e dono da definicao. Para Metodo 3R, isso continua verdadeiro, mas o dominio agora e metodo3r, nao promoavatar3. | Incluir exemplo de migracao: quando um dominio novo absorve partes de outro, o repo receptor passa a ser a fonte e o antigo vira referencia historica. |
| Baixa | promoavatar3 | HELP.md | Ajuda operacional ainda ensina /promoavatar3 como rota principal do Metodo 3R. | Acrescentar banner de legado ou apontar para o dashboard Metodo 3R antes dos comandos. |
| Baixa | promoavatar3 | docs/editorial-metodo3r.md | Continua util como referencia editorial, mas mistura configuracao HeyGen/CTA com dominio fonte. | Separar regras editoriais reutilizaveis de operacao runtime do promoavatar3. |

## Documentos que devem mudar primeiro

1. C:/projetos/promoavatar3/README.md
   - Declarar que o fluxo operacional atual do Metodo 3R foi absorvido pelo dashboard em C:/projetos/metodo3r.
   - Manter promoavatar3 como legado operacional e biblioteca de referencia.

2. C:/projetos/promoavatar3/docs/operacao-metodo3r.md
   - Adicionar secao Status apos importacao para Metodo 3R.
   - Dizer que comandos /promoavatar3 sao historicos/alternativos, nao caminho principal.
   - Redirecionar publicacao para manifesto aprovado do Metodo 3R.

3. C:/projetos/inemaccbot/docs/plugar-por-manifesto.md
   - Acrescentar regra Metodo 3R: manifesto publicavel e somente producao/aprovados/manifest.json.
   - Proibir uso de fontes brutas como entrada de publicacao.

4. C:/projetos/inemaccbot/docs/rotas-de-avatar.md
   - Adicionar requisitos para tarefas pagas: idempotencyKey, costGate, preflight de saldo e recibo externo.

5. C:/projetos/inemaccbot/docs/plugar-fluxo.md
   - Documentar caso de sucessao de dominio: repo receptor vira dono; repo antigo nao deve ser dependencia runtime.

## Mudancas que nao recomendo

- Nao recomendo transformar promoavatar3 em dependencia runtime do Metodo 3R.
- Nao recomendo publicar automaticamente a partir de promoavatar3 ou inemaccbot sem validar o manifesto aprovado do Metodo 3R.
- Nao recomendo ligar Telegram como aprovador principal de render/publicacao neste momento.
- Nao recomendo importar fila duravel completa agora; primeiro estabilizar contrato, status e recibos no dashboard.

## Parecer

A importacao correta nao e plugar tudo. E absorver controles de alto valor e aposentar ambiguidades. O melhor proximo passo e atualizar os docs originais com um adendo de sucessao: promoavatar3 fornece conhecimento editorial e montagem; inemaccbot fornece padroes de orquestracao; metodo3r e o sistema operacional do piloto.

Depois disso, vale implementar uma validacao de manifesto publicavel reutilizavel tambem no lado do inemaccbot, para que qualquer executor externo recuse automaticamente caminhos fora de aprovados/.