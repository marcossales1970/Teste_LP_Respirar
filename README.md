# Forja System

Estúdio de conteúdo multi-cliente. O motor de produção (fila editorial, roteiros, gates humanos, render, publicação e medição de esforço × resultado) é dirigido por um perfil por projeto em `brands/`. O primeiro projeto é o **Método 3R**, em `brands/metodo3r/`.

## Método 3R — Landing Page

Landing page em Next.js 15 (App Router) para captação de interessados em avaliação e reeducação respiratória. Os leads são validados no servidor e persistidos em PostgreSQL pelo Supabase.

## Desenvolvimento

```bash
npm install
npm run dev
```

A aplicação local fica em `http://localhost:3000` por padrão.

Verificações disponíveis:

```bash
npm test
npm run typecheck
npm run build
```

## Aplicativo desktop

O dashboard de producao tambem pode ser executado como aplicativo Windows com Tauri.
O pacote inclui o runtime Node necessario e grava os dados operacionais na pasta de dados
do usuario, sem exigir terminal ou navegador depois da instalacao.

Durante o desenvolvimento:

```bash
npm run desktop:dev
```

Para gerar os instaladores:

```bash
npm run desktop:build
```

Os pacotes `.exe` (NSIS) e `.msi` ficam em `src-tauri/target/release/bundle/`.
O primeiro inicio pode levar alguns segundos enquanto o runtime local e preparado.

## Configurar o Supabase

1. Crie um projeto no Supabase.
2. No painel do projeto, abra **SQL Editor**.
3. Copie todo o conteúdo de `supabase/migrations/001_create_leads.sql`.
4. Execute o SQL uma vez.
5. Confirme em **Table Editor** que a tabela `public.leads` foi criada.
6. Em **Project Settings → API**, copie a URL do projeto e a chave `service_role`.

A migration cria a tabela, os índices, a restrição de status, o gatilho de `updated_at` e ativa Row Level Security. Nenhuma policy pública é criada; `anon` e `authenticated` não possuem acesso à tabela.

## Variáveis de ambiente

Crie `.env.local` a partir de `.env.example` e informe:

```dotenv
SUPABASE_URL=https://SEU-PROJETO.supabase.co
SUPABASE_SERVICE_ROLE_KEY=SUA_CHAVE_SERVICE_ROLE
```

Essas variáveis são exclusivamente server-side. Nunca use o prefixo `NEXT_PUBLIC_` para a chave `service_role` e nunca versione `.env.local`.

## Configurar no Vercel

1. Abra o projeto no Vercel.
2. Acesse **Settings → Environment Variables**.
3. Cadastre `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
4. Marque pelo menos o ambiente **Production**; adicione também **Preview** se desejar testar branches.
5. Faça um novo deployment após salvar as variáveis.

## Testar o endpoint localmente

Com o servidor e `.env.local` configurados:

```bash
curl -X POST http://localhost:3000/api/leads \
  -H "Content-Type: application/json" \
  -d '{"name":"Teste Método 3R","email":"teste@example.com","whatsapp":"5511984390516","consent":true,"honeypot":"","utm_source":"manual","utm_medium":null,"utm_campaign":"teste","utm_content":null,"utm_term":null,"landing_page":"http://localhost:3000/"}'
```

Resposta esperada:

```json
{"success":true}
```

Payload inválido retorna HTTP 400. Falha de configuração ou persistência retorna HTTP 500 sem detalhes internos do banco.

## Testar o formulário

1. Abra a landing page com UTMs, por exemplo: `/?utm_source=google&utm_medium=cpc&utm_campaign=teste`.
2. Role até o formulário.
3. Preencha nome, WhatsApp, e-mail e aceite o consentimento.
4. Envie e confirme a mensagem de sucesso.
5. No Supabase, abra **Table Editor → leads** e localize o registro mais recente.
6. Confirme a normalização do nome, e-mail em minúsculas, WhatsApp apenas numérico, `consent_at`, UTMs e `landing_page`.

Para consultar via SQL Editor:

```sql
select * from public.leads order by created_at desc limit 20;
```

## Segurança e privacidade

- O frontend chama somente `POST /api/leads`; ele não acessa o Supabase diretamente.
- A chave `SUPABASE_SERVICE_ROLE_KEY` é importada apenas por código server-side.
- A tabela usa RLS e não possui policies públicas.
- O formulário não coleta histórico médico, sintomas, CPF, endereço, data de nascimento ou IP completo.
- O consentimento e seu horário são armazenados.
- Um honeypot invisível rejeita bots silenciosamente.
- Analytics recebe apenas nomes de eventos, nunca nome, e-mail ou WhatsApp.

## Imagens editoriais

As imagens são geradas previamente e consumidas como arquivos locais. Com as variáveis Agnes configuradas, os comandos disponíveis são:

```bash
npm run images:references
npm run images:preview
npm run images:generate
```
