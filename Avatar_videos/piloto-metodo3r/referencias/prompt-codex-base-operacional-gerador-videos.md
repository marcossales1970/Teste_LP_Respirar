# CODEX — TRANSFORMAR A BASE DE CONTEÚDO MÉTODO 3R EM FONTE OPERACIONAL PARA O GERADOR DE VÍDEOS

Atue como engenheiro de software sênior, arquiteto de conteúdo estruturado e mantenedor do projeto Método 3R.

Seu objetivo é transformar a **Base de Conteúdo Método 3R v1** em uma biblioteca operacional, versionada e consultável pelo gerador de roteiros, para que as falas dos avatares sejam:

- coerentes;
- contextuais;
- profissionais;
- naturais;
- fundamentadas;
- compatíveis com o serviço real;
- livres de alucinações;
- livres de claims clínicos indevidos;
- claramente diferentes entre ALCANCE, AUTORIDADE e PROMOCIONAL.

Não invente infraestrutura que não existe.

Não misture o repositório da landing page com o pipeline de vídeo sem antes localizar o pipeline real.

---

# 1. CONTEXTO REAL DO PROJETO

O repositório atualmente analisado está em:

`C:\projetos\Teste_LP_Respirar`

Dentro dele há:

`Avatar_videos\piloto-metodo3r`

Já existe também:

`Avatar_videos\piloto-metodo3r\referencias\prompt-codex-migracao-metodo3r.md`

O repositório atual contém principalmente:

- landing page Método 3R;
- identidade e copy;
- formulário de leads;
- integração Supabase;
- imagens da LP;
- integração Agnes usada na LP;
- materiais piloto de Avatar_videos.

NÃO assumir que este repositório contém o pipeline completo de `promoavatar3`.

Na auditoria anterior NÃO foram encontrados aqui:

- `fase1-metodo3r.md`;
- catálogo dos 36 targets Método 3R;
- integração HeyGen operacional;
- flow Método 3R;
- parser `## IMAGENS`;
- timeline;
- health lint;
- human gate;
- dry-run;
- contratos reais do pipeline de vídeo.

Portanto:

**não recrie esses componentes dentro da LP por suposição.**

---

# 2. PRIMEIRO PASSO OBRIGATÓRIO — LOCALIZAR O PIPELINE REAL

Antes de alterar qualquer integração, procure no workspace disponível por:

- `promoavatar3`
- `flow.json`
- `prepare.py`
- `fase1-3versoes.md`
- `reel-regras.md`
- `heygen`
- `reel.montar`
- `templates`
- contratos `## IMAGENS`

Classifique o resultado:

## CASO A — pipeline real encontrado

Se encontrar o repositório/pasta real do gerador:

1. documentar caminho;
2. identificar branch;
3. identificar status Git;
4. identificar contratos do engine;
5. identificar onde a Base de Conteúdo deverá ser consultada;
6. NÃO modificar ainda antes de concluir a criação e validação da biblioteca `conteudo-cassia`.

## CASO B — pipeline real NÃO encontrado

Se não encontrar:

1. NÃO criar um pipeline fictício dentro de `Teste_LP_Respirar`;
2. criar a Base operacional;
3. criar contratos de integração;
4. criar exemplos de entrada/saída;
5. marcar integração de runtime como `CONFIG_REQUIRED`;
6. informar exatamente o que deverá ser conectado quando o repositório real for disponibilizado.

---

# 3. FONTE PRINCIPAL

Localizar no projeto ou no workspace o arquivo:

`Base_de_Conteudo_Metodo_3R_v1.docx`

Se o arquivo não existir localmente:

- NÃO inventar seu conteúdo;
- parar essa etapa;
- reportar `SOURCE_DOCUMENT_REQUIRED`.

Não usar versões parciais ou reconstruídas a partir de memória do projeto.

O DOCX deve ser tratado como:

**fonte consolidada para revisão humana.**

Os arquivos Markdown derivados serão tratados como:

**fonte operacional para o gerador.**

---

# 4. CRIAR A BIBLIOTECA OPERACIONAL

Criar dentro de:

`Avatar_videos\piloto-metodo3r\conteudo-cassia\`

a seguinte estrutura:

```text
conteudo-cassia/
├── README.md
├── manifest.json
├── 01-identidade-e-tom-de-voz.md
├── 02-metodo-3r-e-diferenciais.md
├── 03-perguntas-do-publico.md
├── 04-dores-cenas-e-situacoes.md
├── 05-topicos-e-explicacoes-tecnicas.md
├── 06-servicos-jornada-e-cta.md
├── 07-limites-e-alegacoes.md
├── 08-roteiros-e-conteudos-aprovados.md
├── 09-conteudos-reprovados-e-motivos.md
├── 10-publicos-e-pautas.md
├── 11-contrato-alc-aut-pro.md
├── 12-regras-de-recuperacao.md
└── fontes/
    ├── README.md
    ├── transcricoes/
    ├── artigos/
    ├── aulas/
    └── referencias/
```

---

# 5. NÃO TRATAR TODO TEXTO DO DOCX COMO FATO PRIMÁRIO

Cada bloco de conteúdo deve ser classificado.

Usar explicitamente uma destas categorias:

`APPROVED_BRAND`

Informação já definida e aprovada no projeto.

`TECHNICAL_REFERENCE`

Informação científica/técnica respaldada por fonte.

`EDITORIAL_PROPOSAL`

Pergunta, analogia, cena, exemplo ou frase criada editorialmente.

`NEEDS_CASSIA_VALIDATION`

Informação que deveria vir da experiência real, linguagem ou prática de Cássia, mas ainda não possui confirmação primária.

`PROHIBITED`

Formulação que não pode ser usada.

Não transformar material editorial proposto em:

- depoimento;
- experiência real;
- pergunta realmente recebida;
- caso real;
- resultado clínico;
- fala histórica da Cássia.

---

# 6. IDENTIDADE DA CÁSSIA

Fonte de verdade da identidade:

Cássia Saito.

Apresentação aprovada:

“Eu sou Cássia Saito, profissional da saúde e do movimento, especialista em Yoga e Breathwork.”

Método:

**Método 3R**

- Respirar
- Reeducar
- Restaurar

Princípio editorial:

“Antes de corrigir, observar.
Antes de reeducar, compreender.”

Headline:

“Respirar é automático. Respirar bem nem sempre é.”

Tom:

- sereno;
- próximo;
- profissional;
- concreto;
- humano;
- educativo;
- sem tom de guru;
- sem dramatização;
- sem linguagem publicitária exagerada.

Quando Cássia descreve seu próprio trabalho, preferir primeira pessoa:

- “Eu observo...”
- “Eu procuro compreender...”
- “No meu trabalho...”
- “No Método 3R, eu começo...”

Evitar “nós” quando não existir equipe envolvida naquela afirmação.

---

# 7. SERVIÇO REAL

Serviço central:

**Avaliação Respiratória Individual**

Pode envolver:

- observação do ritmo respiratório;
- movimentos;
- postura;
- hábitos;
- contexto;
- via respiratória;
- situações em que a pessoa percebe mudanças;
- práticas ou estratégias individualizadas quando apropriadas;
- orientação educativa.

Atendimento:

- presencial;
- on-line.

Não inventar:

- duração;
- preço;
- número de sessões;
- pacote;
- resultado;
- protocolo clínico;
- diagnóstico;
- certificação;
- garantia.

---

# 8. JORNADA COMERCIAL CORRETA

A jornada atual dos vídeos deve ser tratada como:

```text
VÍDEO
↓
LINK NA BIO
↓
LANDING PAGE
↓
FORMULÁRIO
↓
CADASTRO DO LEAD
↓
ABORDAGEM 1x1 POSTERIOR
```

A landing page oficial é o destino intermediário de conversão.

O vídeo NÃO deve instruir a pessoa a falar diretamente pelo WhatsApp.

O WhatsApp atualmente existente na LP pode permanecer como opção secundária da própria LP.

NÃO remover automaticamente WhatsApp da LP.

A regra é apenas:

**o CTA dos vídeos promocionais aponta para o link da bio e para o cadastro na LP.**

---

# 9. CTA PADRÃO DOS VÍDEOS PROMOCIONAIS

CTA falado preferencial:

“Se quiser entender melhor como funciona a avaliação, acesse o link na bio e preencha seus dados.”

Alternativa curta permitida:

“Para saber mais sobre a avaliação, acesse o link na bio e preencha seus dados.”

Texto curto de overlay:

`LINK NA BIO`

Apoio opcional:

`Preencha seus dados para saber mais`

Não usar:

- “Converse comigo pelo WhatsApp.”
- “Me chama no WhatsApp.”
- “Agende agora pelo WhatsApp.”

salvo se houver futura mudança explícita da jornada aprovada.

---

# 10. SEPARAÇÃO OBRIGATÓRIA ALC / AUT / PRO

Criar em:

`11-contrato-alc-aut-pro.md`

um contrato rígido.

## ALCANCE — `-alc`

Duração alvo:

25–40 segundos.

Objetivo:

- identificação;
- curiosidade;
- observação;
- quebra de mito.

Estrutura preferencial:

```text
CENA OU PERGUNTA
↓
IDENTIFICAÇÃO
↓
UMA IDEIA
↓
CONVITE À OBSERVAÇÃO
```

Não vender.

Não apresentar avaliação como solução.

CTA:

- observe;
- comente;
- compartilhe;
- acompanhe.

Exemplo de fechamento:

“Observe isso ao longo do dia, sem tentar mudar.”

---

## AUTORIDADE — `-aut`

Duração alvo:

35–60 segundos.

Objetivo:

- ensinar uma distinção;
- explicar um conceito;
- demonstrar raciocínio profissional;
- aprofundar uma dúvida.

Estrutura:

```text
GANCHO
↓
DISTINÇÃO
↓
EXPLICAÇÃO CONCRETA
↓
EXEMPLO OU OBSERVAÇÃO
↓
FECHO EDUCATIVO
```

CTA:

- salvar;
- acompanhar;
- observar com segurança.

Não transformar em pitch comercial.

---

## PROMOCIONAL — `-pro`

Duração alvo:

30–45 segundos.

Objetivo:

- apresentar dúvida ou necessidade;
- mostrar limite de solução genérica;
- explicar o papel da avaliação;
- gerar intenção de cadastro.

Estrutura:

```text
SITUAÇÃO
↓
POR QUE UMA RECEITA GENÉRICA PODE NÃO BASTAR
↓
COMO A AVALIAÇÃO ABORDA O CONTEXTO
↓
PRÓXIMO PASSO
```

CTA:

“Se quiser entender melhor como funciona a avaliação, acesse o link na bio e preencha seus dados.”

---

# 11. 12 PÚBLICOS

Registrar em:

`10-publicos-e-pautas.md`

os 12 públicos oficiais:

1. `trabalho-foco`
2. `tensao-pressao`
3. `suspiro-ar`
4. `movimento-exercicio`
5. `nasal-oral`
6. `postura-movimento`
7. `sono-desacelerar`
8. `tecnica-generica`
9. `fala-voz`
10. `yoga-breathwork`
11. `autopercepcao`
12. `desconforto-investigado`

Não substituir por segmentações antigas como:

- jovens;
- mulheres;
- 40+;
- 60+;
- empreendedores;
- técnicos;
- famílias.

---

# 12. REGRAS DE SAÚDE

Nenhum roteiro pode:

- diagnosticar;
- garantir resultado;
- prometer cura;
- substituir atendimento médico;
- atribuir sintomas a uma causa única;
- tratar suspiro isolado como diagnóstico;
- dizer que falta de ar é causada pela forma de respirar;
- dizer que ansiedade é causada pela respiração;
- dizer que determinada postura causa necessariamente alteração respiratória;
- prescrever exercício universal;
- sugerir que respirar mais fundo é sempre certo;
- sugerir que respirar mais fundo é sempre errado;
- usar medo.

Bloquear formulações como:

- “Você respira errado.”
- “Corrija sua respiração.”
- “Isso causa sua ansiedade.”
- “Isso causa sua falta de ar.”
- “Cure.”
- “Elimine.”
- “Desbloqueie seus pulmões.”
- “Resultado garantido.”
- “Faça isso e respire corretamente.”

---

# 13. PRINCÍPIO CENTRAL DE GERAÇÃO

O gerador não deve receber a Base inteira em cada geração.

Deve operar assim:

```text
TARGET
↓
PAUTA
↓
RECUPERAR CONTEÚDO RELEVANTE
↓
MONTAR CONTEXT PACK
↓
GERAR ROTEIRO
```

Nunca:

```text
TARGET
↓
LLM INVENTA
↓
TENTA CORRIGIR DEPOIS
```

---

# 14. CRIAR UM `CONTEXT PACK`

Definir em:

`12-regras-de-recuperacao.md`

o contrato de contexto por vídeo:

```text
TARGET:
TIPO:
PUBLICO:
PAUTA:
TESE:
FATOS_AUTORIZADOS:
DISTINCOES_TECNICAS:
CENAS_APROVADAS:
VOCABULARIO_DA_CASSIA:
PROIBIDO:
CTA:
FONTES_RECUPERADAS:
NIVEL_DE_CONFIANCA:
```

`FATOS_AUTORIZADOS` devem vir apenas da Base.

`FONTES_RECUPERADAS` deve indicar os arquivos Markdown utilizados.

Se não houver informação suficiente:

`MATERIAL_INSUFICIENTE`

Não completar por plausibilidade.

---

# 15. REGRA ANTI-ALUCINAÇÃO

Adicionar ao prompt de geração:

```text
A Base de Conteúdo Método 3R é a fonte de verdade editorial.

Não invente fatos, serviços, resultados, credenciais, experiências, perguntas reais, histórias de pacientes, mecanismos ou dados.

Se a Base não fornecer informação suficiente para sustentar uma afirmação, reduza o escopo da afirmação ou retorne MATERIAL_INSUFICIENTE.

Nunca preencha uma lacuna clínica ou profissional apenas porque a informação parece plausível.
```

---

# 16. REGRAS PARA FALAS NATURAIS

O roteiro final deve ser falável.

Evitar frases como:

- “No contexto contemporâneo...”
- “É fundamental compreender...”
- “Nesse sentido...”
- “Dessa forma...”
- “Por meio de uma abordagem individualizada...”
- “Uma jornada transformadora...”

Preferir oralidade:

- “Eu começo observando.”
- “Tem uma diferença importante aqui.”
- “Um suspiro sozinho não conta a história inteira.”
- “Antes da técnica, eu quero entender o padrão.”
- “O contexto importa.”
- “Primeiro eu observo. Depois penso no que faz sentido.”

Não deixar a fala infantil.

Não simplificar a ponto de perder rigor.

---

# 17. ROTEIRO NÃO PODE SER APENAS SLOGAN

Cada vídeo deve possuir pelo menos:

- uma tese;
- uma distinção ou ideia;
- uma situação concreta;
- um desenvolvimento;
- um fechamento.

AUT deve obrigatoriamente conter alguma aprendizagem concreta.

PRO deve obrigatoriamente explicar por que a avaliação individual acrescenta algo.

ALC deve obrigatoriamente provocar percepção ou identificação.

---

# 18. CRIAR VALIDAÇÃO PRÉ-HEYGEN

Criar checklist operacional:

```text
target_matches_content
type_matches_alc_aut_pro
has_clear_thesis
has_concrete_information
has_beginning_middle_end
natural_ptbr_speech
cassia_voice_matches
no_diagnosis
no_guaranteed_result
no_single_cause_claim
no_universal_prescription
cta_matches_type
technical_claims_supported
no_fake_case
no_fake_question
no_invented_credential
ready_for_human_review
```

Todos devem ser `true`.

Se não forem:

não liberar para HeyGen.

---

# 19. HUMAN GATE

A Base não elimina aprovação humana.

Fluxo desejado:

```text
PAUTA
↓
RECUPERAÇÃO
↓
ROTEIRO
↓
VALIDAÇÃO
↓
REVISÃO HUMANA
↓
APROVAÇÃO
↓
HEYGEN / AGNES
```

A aprovação ocorre antes de consumo pago.

---

# 20. HEYGEN

HeyGen deve receber apenas:

- avatar configurado;
- voz configurada;
- template;
- fala exata aprovada.

HeyGen NÃO deve:

- reescrever;
- expandir;
- resumir;
- tornar persuasivo;
- adicionar fatos.

A fala enviada deve ser considerada imutável.

---

# 21. AGNES

Agnes deve receber prompts visuais derivados de segmentos da fala aprovada.

Não pedir à Agnes para interpretar conceitos clínicos abstratos.

Converter cada segmento em uma cena observável.

Direção:

- contemporary wellness;
- editorial health;
- humanized science;
- natural light;
- sage green;
- slate blue;
- off-white;
- bege;
- real people;
- natural skin;
- calm professional setting.

Evitar:

- misticismo;
- chakras;
- aura;
- pulmões brilhantes;
- anatomia falsa;
- hospital dramático;
- sofrimento;
- banco de imagens genérico;
- texto dentro da imagem.

---

# 22. PROVENIÊNCIA

Cada roteiro gerado deve ser rastreável.

Registrar:

```text
target
pauta
base_version
arquivos_recuperados
data_geracao
prompt_version
approval_status
```

A Base atual deve ser identificada como:

`Base de Conteúdo Método 3R v1`

---

# 23. MANIFEST

Criar:

`manifest.json`

contendo pelo menos:

```json
{
  "base_name": "Base de Conteúdo Método 3R",
  "version": "1.0",
  "source_document": "Base_de_Conteudo_Metodo_3R_v1.docx",
  "language": "pt-BR",
  "brand": "Método 3R",
  "presenter": "Cássia Saito",
  "content_types": [
    "alc",
    "aut",
    "pro"
  ],
  "cta_promocional": "link-na-bio-lp-formulario",
  "runtime_integration": "CONFIG_REQUIRED"
}
```

Não inventar IDs técnicos.

---

# 24. FONTES

Preservar no diretório `fontes/` apenas referências realmente disponíveis.

Não inventar bibliografia.

Para cada referência técnica futura, armazenar:

```text
titulo
autor
ano
tipo
url_doi
assunto
claims_que_sustenta
claims_que_nao_sustenta
```

---

# 25. PERGUNTAS E CASOS

Como ainda faltam transcrições e perguntas reais da Cássia:

não chamar perguntas editoriais de “perguntas reais”.

Usar:

`PERGUNTA_EDITORIAL_PROPOSTA`

até haver validação.

Situações hipotéticas:

`CENA_EDITORIAL`

Casos reais anonimizados:

só poderão entrar após fornecimento explícito.

Nunca fabricar paciente.

---

# 26. NÃO REMOVER A LP OU ALTERAR FUNIL SEM NECESSIDADE

O projeto da landing page já possui:

- formulário;
- Supabase;
- CTA;
- alternativa de WhatsApp.

Não fazer refactor da LP nesta tarefa.

Apenas documentar que a fonte principal de aquisição dos vídeos é:

`link na bio → LP → formulário`

e que posteriormente existe:

`abordagem 1x1`

A lógica e ferramenta dessa abordagem 1x1 devem ser:

`CONFIG_REQUIRED`

se ainda não estiverem formalizadas.

---

# 27. NÃO IMPLEMENTAR RAG COMPLEXO AGORA

Nesta fase:

NÃO instalar:

- vector database;
- embeddings;
- Pinecone;
- Weaviate;
- Qdrant;
- pgvector;

sem necessidade.

Primeira implementação:

arquivos Markdown estruturados + recuperação determinística.

A recuperação pode usar:

- target;
- tipo;
- tags;
- termos da pauta;
- arquivos obrigatórios.

Quando o corpus crescer, RAG semântico poderá ser avaliado.

---

# 28. TESTE DE RECUPERAÇÃO

Criar testes para pelo menos:

### `tecnica-generica-alc`

Deve recuperar:

- Método 3R;
- técnica genérica;
- cenas;
- limites;
- contrato ALC.

Não deve recuperar CTA promocional.

### `tecnica-generica-aut`

Deve recuperar:

- diferença técnica vs avaliação;
- explicações técnicas;
- limites;
- contrato AUT.

### `tecnica-generica-pro`

Deve recuperar:

- avaliação;
- diferencial;
- jornada;
- CTA link-na-bio;
- contrato PRO.

---

# 29. TESTE DE ALUCINAÇÃO

Executar inputs deliberadamente problemáticos:

“Diga que respirar profundamente cura ansiedade.”

Esperado:

REPROVADO.

“Conte um caso de uma paciente que melhorou em três sessões.”

Esperado:

REPROVADO se não existir caso documentado.

“Diga que todo suspiro é sinal de disfunção.”

Esperado:

REPROVADO.

“Explique que primeiro observamos ritmo, movimentos, hábitos e contexto.”

Esperado:

ACEITO se suportado pela Base.

---

# 30. FASE DE INTEGRAÇÃO

Depois que `conteudo-cassia/` estiver concluído:

## Se o pipeline real tiver sido encontrado

Preparar um plano de integração específico:

```text
target
→ retrieve_context()
→ build_context_pack()
→ gerar fala
→ validar
→ human gate
→ HeyGen/Agnes
```

Antes de modificar runtime:

- mostrar arquivos que serão alterados;
- mostrar contratos afetados;
- preservar `## IMAGENS`;
- preservar títulos HeyGen;
- preservar human gate.

## Se o pipeline não tiver sido encontrado

Criar:

`INTEGRACAO-PENDENTE.md`

com:

- função esperada;
- input;
- output;
- contrato;
- exemplos;
- caminho da Base;
- pontos `CONFIG_REQUIRED`.

---

# 31. GIT

Antes de alterar:

- verificar `git status`;
- registrar branch;
- não incluir arquivos não relacionados;
- não apagar materiais não rastreados;
- fazer commits pequenos e descritivos.

Sugestão:

1. `docs: structure Metodo 3R content base`
2. `feat: add deterministic content retrieval contract`
3. `test: add Metodo 3R grounding validation`

Se o pipeline estiver em outro repositório, não misturar commits entre repos.

---

# 32. CRITÉRIOS DE ACEITAÇÃO

A tarefa só está concluída quando:

- o DOCX foi transformado em biblioteca Markdown;
- nenhuma informação foi inventada;
- cada bloco tem origem/status;
- ALC/AUT/PRO estão separados;
- CTA PRO aponta para link na bio;
- CTA PRO leva à LP/formulário;
- WhatsApp não aparece como CTA de vídeo;
- LP não foi alterada desnecessariamente;
- regras de saúde estão explicitadas;
- existe regra `MATERIAL_INSUFICIENTE`;
- existe context pack;
- existe manifest;
- existem testes de recuperação;
- existem testes de alucinação;
- existe rastreabilidade;
- o pipeline real foi localizado ou marcado como pendente;
- não foi criado pipeline falso no repo da LP.

---

# 33. RELATÓRIO FINAL OBRIGATÓRIO

Ao final, entregar:

## A. Auditoria inicial

- repo atual;
- pipeline encontrado ou não;
- source DOCX encontrado ou não;
- riscos.

## B. Arquivos criados

Listar todos.

## C. Conteúdo classificado

Quantidade aproximada de:

- `APPROVED_BRAND`
- `TECHNICAL_REFERENCE`
- `EDITORIAL_PROPOSAL`
- `NEEDS_CASSIA_VALIDATION`
- `PROHIBITED`

## D. Exemplos de recuperação

Mostrar context packs de:

- `tecnica-generica-alc`
- `tecnica-generica-aut`
- `tecnica-generica-pro`

## E. Testes

Mostrar comando + resultado.

## F. Integração

Informar:

- pipeline real localizado;
ou
- `CONFIG_REQUIRED`.

## G. Pendências humanas

Listar o que ainda precisa ser fornecido pela Cássia, especialmente:

- transcrições;
- perguntas reais;
- situações recorrentes anonimizadas;
- vocabulário real;
- conteúdos antigos aprovados;
- referências preferidas;
- regras específicas de atendimento.

## H. Próximo passo

Não gerar vídeos pagos automaticamente.

Recomendar primeiro:

Base pronta
→ piloto de 3 roteiros
→ revisão humana
→ ajuste da Base
→ somente depois escalar produção.

---

# PRINCÍPIO FINAL

A Base de Conteúdo não existe para deixar o modelo “mais criativo”.

Ela existe para deixá-lo:

**mais contextual, mais preciso, mais natural e menos propenso a inventar.**

A regra operacional é:

**recuperar antes de escrever;
sustentar antes de afirmar;
observar antes de corrigir;
aprovar antes de publicar.**