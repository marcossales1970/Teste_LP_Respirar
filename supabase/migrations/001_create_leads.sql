-- Método 3R: armazenamento mínimo de leads comerciais.
-- Execute este arquivo no Supabase SQL Editor antes de publicar a API.
create extension if not exists pgcrypto;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  whatsapp text not null,
  consent boolean not null check (consent = true),
  consent_at timestamptz not null,
  source text not null default 'landing_page',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  landing_page text,
  status text not null default 'new'
    constraint leads_status_check check (status in ('new', 'contacted', 'qualified', 'scheduled', 'converted', 'lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.leads is 'Submissões comerciais da landing page do Método 3R.';
comment on column public.leads.consent_at is 'Instante, gerado no servidor, em que o consentimento foi recebido.';
comment on column public.leads.landing_page is 'Origem da landing page sem dados pessoais do navegador.';

create index if not exists leads_email_idx on public.leads (email);
create index if not exists leads_whatsapp_idx on public.leads (whatsapp);
create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_status_idx on public.leads (status);
create index if not exists leads_utm_campaign_idx on public.leads (utm_campaign);

create or replace function public.set_leads_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists leads_set_updated_at on public.leads;
create trigger leads_set_updated_at before update on public.leads
for each row execute function public.set_leads_updated_at();

alter table public.leads enable row level security;

-- Sem policies públicas: o browser não pode ler, inserir, alterar ou excluir leads.
revoke all on table public.leads from anon, authenticated;
grant all on table public.leads to service_role;
