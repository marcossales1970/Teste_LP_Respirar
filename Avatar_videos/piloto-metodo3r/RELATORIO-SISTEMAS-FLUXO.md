# Relatorio de Sistemas e Fluxo - Metodo 3R

Data: 2026-09-08

## Visao geral

```text
Calendario e Base
        |
        v
Dashboard Metodo 3R
        |
        v
Context Pack -> Roteiro -> Revisao humana
        |
        v
HeyGen + Agnes AI
        |
        v
Pacote aprovado
        |
        v
Social Content AI -> Publicacao -> Metricas
```

## Sistemas

### Calendario editorial

Define pauta, publico, tipo de conteudo, CTA, fase e restricoes. E a entrada oficial do fluxo.

### Base `conteudo-cassia`

Fonte editorial do Metodo 3R: identidade, tom de voz, limites, referencias e regras de recuperacao.

### Dashboard Metodo 3R

Projeto `Teste_LP_Respirar`, rota `/producao`.

Responsabilidades atuais:

- selecionar pauta;
- gerar Context Pack;
- registrar aprovacao;
- gerar e revisar roteiros;
- solicitar ajustes e gerar nova versao;
- aprovar roteiro;
- enviar roteiro aprovado ao HeyGen;
- registrar `video_id` e status do render.

### promoavatar3

Sistema planejado para gerar roteiros estruturados, cenas, overlays, contratos visuais e montagem.

Ainda nao esta conectado ao dashboard. No piloto atual, o dashboard gera o roteiro local e envia diretamente ao HeyGen.

Fluxo futuro:

```text
Dashboard -> Context Pack -> promoavatar3 -> Roteiro -> Revisao humana
```

### HeyGen API

Responsavel pela geracao do avatar com voz e texto.

Estado atual: integrado. O roteiro `launch-d01-v01`, versao 2, foi enviado para renderizacao.

Estado registrado: `processing`.

### Agnes AI

Deve gerar imagens, fundos, cenas e outros assets visuais para acompanhar o avatar e a montagem.

Estado atual: integrada ao dashboard como etapa server-side apos aprovacao do roteiro. A execucao real exige `AGNES_API_KEY` em `.env.local`. Os manifestos da etapa ficam em `producao/assets/<item>.json` e as imagens geradas ficam em `public/images/metodo3r-production/`.

### Pacote de producao

Deve reunir:

- Context Pack aprovado;
- roteiro aprovado;
- imagens da Agnes;
- video do HeyGen;
- montagem vertical final;
- legendas e overlays;
- thumbnail;
- QA;
- manifesto com caminhos dos arquivos;
- status final de aprovacao.

Estado atual: parcialmente operacional. A estrutura existe, o job HeyGen foi registrado e o dashboard ja possui chamada controlada para Agnes. Ainda faltam video final, execucao real dos assets da Agnes com chave configurada, montagem, QA e manifesto final do novo item.

### Social Content AI

Responsavel pelo agendamento, distribuicao e publicacao nas redes.

Para integrar, precisamos descobrir a interface de entrada: API, webhook, CLI ou pasta monitorada. Tambem serao necessarios autenticacao, upload de midia, legenda, hashtags, plataformas, horario, timezone, status e tratamento de erros.

Ele deve consumir somente manifestos aprovados.

### Telegram / Yoga_Cassia-Bot / `inemaccbot`

Pode funcionar como interface de comando remoto e notificacao, mas nao e o caminho principal do piloto atual.

### Obsidian - prototipo futuro

Camada editorial para notas, decisoes, revisoes, aprendizados e links entre pautas, fontes e roteiros.

Nao precisa ser outro repositorio. Pode abrir a pasta do projeto como vault e usar os mesmos arquivos Markdown. O GitHub pode fornecer versionamento e backup, mas nao e requisito para o Obsidian funcionar.

Arquitetura recomendada:

```text
Obsidian = conhecimento e revisao
Dashboard = operacao e gates
promoavatar3 = geracao tecnica
HeyGen = avatar e voz
Agnes = assets visuais
Social Content AI = publicacao
```

Nao colocar chaves de API no vault.

## Estado do primeiro piloto

```text
Pauta D1/V1                 concluida
Context Pack                aprovado
Roteiro v2                  aprovado
HeyGen                      processing
Agnes AI                    integrada; aguardando AGNES_API_KEY para execucao real
Montagem final              pendente
QA final                    pendente
Social Content AI           pendente
```

## Proximos marcos

1. Acompanhar o render do HeyGen e salvar o video final.
2. Integrar a geracao ou selecao de assets da Agnes.
3. Criar montagem final vertical com legendas e overlays.
4. Fechar QA e manifesto do pacote de producao.
5. Conectar o `promoavatar3` ao dashboard.
6. Descobrir e integrar a API do Social Content AI.
7. Adicionar o Obsidian como camada editorial opcional.

## Regra de custo

Context Pack, roteiro e revisao nao consomem creditos do HeyGen. Cada renderizacao real aprovada consome saldo da API. Uma nova versao enviada ao HeyGen gera nova cobranca.
