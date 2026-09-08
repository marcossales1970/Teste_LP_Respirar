# CODEX — INCORPORAR O CALENDÁRIO DE 30 DIAS COMO FILA EDITORIAL OFICIAL DO MÉTODO 3R

Atue como engenheiro de software sênior, arquiteto de automação editorial e mantenedor do projeto Método 3R.

Seu objetivo agora é **incorporar o calendário editorial de lançamento de 30 dias como fonte operacional oficial da fila inicial de produção**, conectando essa fila à Base de Conteúdo Método 3R sem alterar a lógica de segurança, recuperação e separação entre ALCANCE, AUTORIDADE e PROMOCIONAL.

Este prompt complementa o prompt anterior de criação da biblioteca `conteudo-cassia/`.

Não reimplemente o projeto do zero.

Não invente pipeline, IDs ou integrações ausentes.

---

# 1. CONTEXTO

Já existe ou está sendo criada a biblioteca operacional:

`Avatar_videos\piloto-metodo3r\conteudo-cassia\`

com arquivos como:

- `01-identidade-e-tom-de-voz.md`
- `02-metodo-3r-e-diferenciais.md`
- `03-perguntas-do-publico.md`
- `04-dores-cenas-e-situacoes.md`
- `05-topicos-e-explicacoes-tecnicas.md`
- `06-servicos-jornada-e-cta.md`
- `07-limites-e-alegacoes.md`
- `08-roteiros-e-conteudos-aprovados.md`
- `09-conteudos-reprovados-e-motivos.md`
- `10-publicos-e-pautas.md`
- `11-contrato-alc-aut-pro.md`
- `12-regras-de-recuperacao.md`

Agora deve ser criado:

`13-calendario-lancamento-30-dias.md`

Esse arquivo será a **fila editorial inicial oficial do lançamento**.

---

# 2. FONTE DO CALENDÁRIO

Usar como fonte humana o documento:

`Calendario_Editorial_Lancamento_Metodo_3R_30_Dias.docx`

Se o arquivo não estiver disponível localmente:

- procurar no workspace;
- não reconstruir de memória;
- não inventar pautas;
- retornar `CALENDAR_SOURCE_REQUIRED`.

O documento contém:

- 30 dias;
- 2 vídeos por dia;
- 60 vídeos;
- targets;
- categorias ALC/AUT/PRO;
- pautas;
- ganchos sugeridos;
- CTAs;
- racional estratégico;
- checkpoints.

---

# 3. OBJETIVO DO ARQUIVO `13-calendario-lancamento-30-dias.md`

Esse arquivo deve funcionar como uma fila editorial estruturada.

Cada registro deve informar ao gerador:

- o que produzir;
- para qual target;
- em qual função editorial;
- qual pauta abordar;
- qual gancho-direção usar;
- qual CTA é permitido;
- qual etapa do lançamento aquele conteúdo ocupa;
- quais métricas serão observadas;
- quais regras da Base precisam ser recuperadas.

O calendário NÃO é o roteiro final.

É uma especificação editorial.

---

# 4. ESTRUTURA DO ARQUIVO

Criar o arquivo com esta estrutura:

```text
# Calendário de Lançamento — Método 3R

## Metadados

campanha:
periodo:
quantidade_dias:
videos_por_dia:
total_videos:
status:
base_version:
calendar_version:

## Regras de execução

...

## Fase 1 — Dias 1 a 10

### Dia 1 — Vídeo 1
...

### Dia 1 — Vídeo 2
...

## Fase 2 — Dias 11 a 20

...

## Fase 3 — Dias 21 a 30

...

## Checkpoints

...

## Métricas

...

## Regras de substituição de pauta

...
```

---

# 5. FORMATO OBRIGATÓRIO DE CADA REGISTRO

Cada vídeo deve possuir exatamente um bloco como:

```text
### Dia 1 — Vídeo 1

id:
day:
slot:
phase:
target:
type:
publico:
pauta:
gancho_direcao:
objetivo:
cta:
cta_policy:
source_base_files:
restricoes:
status:
priority:
```

Exemplo:

```text
### Dia 1 — Vídeo 1

id: launch-d01-v01
day: 1
slot: 1
phase: descoberta
target: autopercepcao-alc
type: alc
publico: autopercepcao
pauta: Você já observou sua respiração sem tentar mudá-la?
gancho_direcao: Por alguns segundos, não faça nada.
objetivo: gerar autopercepção e curiosidade sem venda
cta: observar
cta_policy: non_commercial
source_base_files:
  - 01-identidade-e-tom-de-voz.md
  - 04-dores-cenas-e-situacoes.md
  - 07-limites-e-alegacoes.md
  - 10-publicos-e-pautas.md
  - 11-contrato-alc-aut-pro.md
restricoes:
  - não diagnosticar
  - não sugerir que existe algo errado
  - não prescrever técnica
status: planned
priority: high
```

---

# 6. O CALENDÁRIO É A FILA OFICIAL

O gerador deve considerar os 60 registros como:

`INITIAL_LAUNCH_QUEUE`

Não gerar pautas alternativas automaticamente enquanto houver registros ativos nessa fila.

O fluxo deve ser:

```text
INITIAL_LAUNCH_QUEUE
↓
SELECIONAR PRÓXIMO REGISTRO
↓
RECUPERAR BASE
↓
CRIAR CONTEXT PACK
↓
GERAR ROTEIRO
↓
VALIDAR
↓
REVISÃO HUMANA
↓
APROVAÇÃO
↓
HEYGEN / AGNES
```

Não pular a fila.

Não reordenar os 60 vídeos sem decisão humana ou regra de checkpoint.

---

# 7. NÃO TRATAR OS 60 COMO ROTEIROS FIXOS

A pauta e a categoria são fixas inicialmente.

Mas a fala final deve ser gerada apenas quando o vídeo entrar em produção.

Isso permite:

- atualizar a Base;
- incorporar aprendizados;
- melhorar linguagem;
- evitar repetir frases;
- adaptar a partir de dados reais.

Portanto:

`pauta` é estável.

`roteiro final` é gerado just-in-time.

---

# 8. DISTRIBUIÇÃO EDITORIAL OFICIAL

Registrar no arquivo:

```text
ALCANCE: 24
AUTORIDADE: 22
PROMOCIONAL: 14
TOTAL: 60
```

Fases:

```text
Dias 1–10:
predomínio de ALC

Dias 11–20:
ALC + AUT + início de PRO

Dias 21–30:
AUT + PRO com ALC ainda presente
```

Não alterar essa distribuição automaticamente.

---

# 9. CTA DOS PROMOCIONAIS

Todos os registros `-pro` devem usar como jornada:

```text
vídeo
→ link na bio
→ landing page
→ formulário
→ abordagem 1x1 posterior
```

CTA falado preferencial:

“Se quiser entender melhor como funciona a avaliação, acesse o link na bio e preencha seus dados.”

Alternativa permitida:

“Para saber mais sobre a avaliação, acesse o link na bio e preencha seus dados.”

Não usar WhatsApp como CTA principal do vídeo.

A presença de WhatsApp na LP não altera essa regra.

---

# 10. REGRAS DOS `-alc`

Para todos os `-alc`:

`cta_policy: non_commercial`

Permitidos:

- observe;
- perceba;
- comente;
- compartilhe;
- acompanhe.

Proibidos:

- link na bio;
- avaliação;
- cadastro;
- WhatsApp;
- agendamento;
- “saiba mais” comercial.

---

# 11. REGRAS DOS `-aut`

Para todos os `-aut`:

`cta_policy: educational`

Permitidos:

- salve;
- acompanhe;
- observe;
- compartilhe quando coerente.

Evitar:

- pitch comercial;
- oferta;
- urgência;
- cadastro.

Pode mencionar o Método 3R de forma leve quando necessário para contextualizar raciocínio.

---

# 12. REGRAS DOS `-pro`

Para todos os `-pro`:

`cta_policy: conversion_lp`

O roteiro deve:

1. apresentar situação realista;
2. mostrar limite de resposta genérica;
3. apresentar a Avaliação Respiratória Individual;
4. explicar por que o contexto importa;
5. direcionar para o link da bio.

Não prometer resultado.

---

# 13. MAPEAMENTO DE FASE

Usar:

```text
phase: descoberta
```

para dias 1–10.

```text
phase: compreensao
```

para dias 11–20.

```text
phase: conversao
```

para dias 21–30.

A fase influencia:

- intensidade comercial;
- complexidade da explicação;
- expectativa de CTA;
- métricas principais.

---

# 14. CHECKPOINTS OFICIAIS

Criar checkpoints nos dias:

- 7;
- 14;
- 21.

Registrar em:

```text
## Checkpoints
```

Cada checkpoint deve permitir revisão humana baseada em métricas.

Não reescrever automaticamente o calendário.

Gerar apenas recomendação:

```text
KEEP
REFINE
PAUSE
REPLACE_PENDING_APPROVAL
```

Toda substituição de pauta exige aprovação humana.

---

# 15. MÉTRICAS POR CATEGORIA

Registrar:

## ALCANCE

- retenção inicial;
- percentual assistido;
- compartilhamentos;
- comentários relevantes;
- visitas ao perfil.

## AUTORIDADE

- retenção;
- conclusão;
- salvamentos;
- dúvidas nos comentários;
- novos seguidores.

## PROMOCIONAL

- conclusão;
- visitas ao perfil;
- clique no link da bio;
- sessões na LP;
- `form_start`;
- lead enviado;
- custo por lead quando houver mídia paga.

Não usar visualizações como única métrica de sucesso.

---

# 16. REGRAS DE ADAPTAÇÃO

Se um território performar acima da média:

não criar novos vídeos automaticamente.

Criar recomendação:

```text
SUGGEST_EXPANSION
```

e indicar:

- público;
- target;
- argumento;
- métrica observada;
- sugestão de nova pauta.

Se performar abaixo:

não remover automaticamente.

Criar:

```text
SUGGEST_REVIEW
```

indicando possível causa:

- hook;
- pauta;
- visual;
- retenção;
- falta de clareza;
- saturação;
- desalinhamento de público.

---

# 17. PROVENIÊNCIA

Cada vídeo da fila deve carregar:

```text
calendar_version:
base_version:
target:
day:
slot:
generated_at:
script_version:
approval_status:
```

O calendário inicial deve ser versionado:

`calendar_version: 1.0`

---

# 18. STATUS DOS REGISTROS

Usar apenas:

```text
planned
context_ready
script_generated
under_review
approved
rendering
rendered
published
paused
replaced
```

Não inventar estados adicionais sem necessidade.

Estado inicial dos 60:

`planned`

---

# 19. CONTEXT PACK POR REGISTRO

Quando um item entrar em produção:

usar `target`, `pauta`, `type` e `phase` para recuperar da Base.

Gerar:

```text
TARGET:
TYPE:
PHASE:
PUBLICO:
PAUTA:
TESE:
FATOS_AUTORIZADOS:
DISTINCOES_TECNICAS:
CENAS_APROVADAS:
GANCHO_DIRECAO:
VOCABULARIO_DA_CASSIA:
PROIBIDO:
CTA:
BASE_FILES:
MATERIAL_GAPS:
```

Se houver lacuna crítica:

`MATERIAL_INSUFICIENTE`

Não seguir para geração.

---

# 20. REGRAS DE FALA

A fala não deve copiar literalmente o título da pauta como roteiro inteiro.

A pauta é orientação.

O roteiro precisa conter:

- gancho;
- tese;
- desenvolvimento;
- uma ideia concreta;
- fechamento.

Evitar frases genéricas, corporativas ou vazias.

---

# 21. DIVERSIDADE ENTRE OS 60 VÍDEOS

Criar validação para detectar repetição excessiva.

Comparar cada novo roteiro com os últimos 10 aprovados.

Sinalizar se houver:

- mesmo gancho;
- mesma primeira frase;
- mesma metáfora;
- mesma sequência argumentativa;
- mesma conclusão;
- CTA duplicado fora dos `-pro`.

Retornar:

`REPETITION_RISK`

Não bloquear automaticamente se a repetição for necessária, mas exigir revisão humana.

---

# 22. PUBLICAÇÃO NO MESMO PERFIL

Os 60 vídeos pertencem ao mesmo ecossistema editorial.

Não criar:

- 12 contas;
- 12 canais;
- 12 perfis.

O público é segmentado pelo conteúdo.

Plataformas previstas:

- Instagram Reels;
- YouTube Shorts.

Perfis técnicos:

`CONFIG_REQUIRED`

---

# 23. INSTAGRAM E YOUTUBE

A pauta e a fala central podem ser compartilhadas.

Mas o sistema deve permitir adaptação de embalagem.

Instagram:

- priorizar identificação;
- compartilhamento;
- perfil;
- link na bio.

YouTube:

- permitir pergunta final;
- comentários;
- descoberta via Shorts;
- conexão com conteúdos futuros.

Não gerar dois roteiros completamente diferentes por padrão.

Usar:

`same_core_script: true`

com adaptação apenas se configurada.

---

# 24. NÃO PRODUZIR OS 60 DE UMA VEZ

A fila pode conter 60 itens.

Mas o render pago deve ocorrer em lotes.

Sugestão padrão:

```text
batch_size: 14
```

equivalente a aproximadamente 7 dias.

Fluxo:

```text
produzir 7 dias
→ publicar
→ medir
→ checkpoint
→ ajustar
→ próximo lote
```

Não gerar 60 vídeos HeyGen pagos automaticamente.

---

# 25. ARQUIVO OPCIONAL DE MÁQUINA

Além do Markdown, se ajudar o pipeline, criar:

`13-calendario-lancamento-30-dias.json`

desde que:

- o Markdown continue como referência humana;
- o JSON seja derivado do Markdown;
- ambos tenham a mesma versão;
- existam testes de consistência.

Estrutura sugerida:

```json
{
  "calendar_version": "1.0",
  "campaign": "lancamento-metodo3r-30-dias",
  "items": []
}
```

Não criar se não houver utilidade real para o pipeline.

---

# 26. VALIDAÇÃO DE CONSISTÊNCIA

Criar testes que garantam:

- exatamente 60 itens;
- exatamente 30 dias;
- exatamente 2 vídeos por dia;
- exatamente 24 `alc`;
- exatamente 22 `aut`;
- exatamente 14 `pro`;
- nenhum dia sem vídeo;
- nenhum ID duplicado;
- nenhum target inválido;
- todo `-pro` usa CTA LP;
- nenhum `-alc` usa CTA comercial;
- nenhum `-aut` usa CTA de conversão;
- todos os targets pertencem aos 12 públicos oficiais.

---

# 27. 12 PÚBLICOS OFICIAIS

Validar apenas:

```text
trabalho-foco
tensao-pressao
suspiro-ar
movimento-exercicio
nasal-oral
postura-movimento
sono-desacelerar
tecnica-generica
fala-voz
yoga-breathwork
autopercepcao
desconforto-investigado
```

Qualquer target fora desses deve falhar.

---

# 28. INTEGRAÇÃO COM O PROMPT DE GERAÇÃO

Se o pipeline real tiver sido localizado:

alterar o fluxo para que o gerador não receba apenas:

```text
assunto
```

e passe a receber:

```text
calendar_item
+
context_pack
```

A ordem correta é:

```text
calendar_item
↓
retrieve_context
↓
build_context_pack
↓
prompt_fase1_metodo3r
↓
roteiro
```

Não alterar os contratos HeyGen/Agnes nessa etapa além do necessário para passar o roteiro aprovado.

---

# 29. HUMAN GATE CONTINUA OBRIGATÓRIO

O calendário oficial não significa publicação automática.

Cada item precisa passar por:

```text
script_generated
↓
under_review
↓
approved
```

Somente depois:

```text
rendering
```

Não liberar HeyGen antes de `approved`.

---

# 30. RELATÓRIO FINAL

Ao concluir, entregar:

## A. Arquivos encontrados

- Base;
- calendário DOCX;
- biblioteca Markdown;
- pipeline, se localizado.

## B. Arquivos criados

Especialmente:

`13-calendario-lancamento-30-dias.md`

e, se aplicável:

`13-calendario-lancamento-30-dias.json`

## C. Validação dos 60 registros

Mostrar:

```text
days: 30
videos: 60
alc: 24
aut: 22
pro: 14
invalid_targets: 0
duplicate_ids: 0
```

## D. Exemplos

Mostrar context pack de:

- Dia 1 / vídeo 1;
- Dia 12 / vídeo 2;
- Dia 29 / vídeo 2.

Isso deve representar:

- ALC;
- PRO;
- PRO sensível em saúde.

## E. Integração

Explicar como o próximo item da fila será passado ao gerador.

## F. Pendências

Marcar como `CONFIG_REQUIRED` o que ainda não estiver operacional.

## G. Git

Mostrar:

- branch;
- arquivos alterados;
- commits;
- status final.

---

# 31. CRITÉRIO DE ACEITAÇÃO

A tarefa só está concluída se:

- `13-calendario-lancamento-30-dias.md` existir;
- contiver os 60 vídeos oficiais;
- os 60 estiverem associados aos targets corretos;
- ALC/AUT/PRO estiverem corretamente separados;
- o CTA promocional apontar para link da bio → LP → formulário;
- nenhum vídeo usar WhatsApp como CTA principal;
- o calendário estiver conectado conceitualmente à Base;
- o gerador recuperar contexto antes de escrever;
- houver checkpoints;
- houver métricas;
- houver status;
- houver versionamento;
- houver human gate;
- não houver render automático dos 60;
- não houver nova infraestrutura inventada;
- o pipeline real esteja localizado ou marcado `CONFIG_REQUIRED`.

---

# PRINCÍPIO FINAL

O calendário é a **fila editorial oficial**.

A Base é a **fonte de verdade**.

O gerador é o **redator assistido**.

HeyGen e Agnes são **executores**.

Nenhum desses componentes deve assumir a função do outro.

Fluxo final esperado:

```text
CALENDÁRIO
↓
BASE
↓
CONTEXT PACK
↓
ROTEIRO
↓
VALIDAÇÃO
↓
APROVAÇÃO HUMANA
↓
HEYGEN + AGNES
↓
PUBLICAÇÃO
↓
MÉTRICAS
↓
CHECKPOINT
↓
PRÓXIMO LOTE
```

Não escalar antes de aprender com os primeiros lotes.