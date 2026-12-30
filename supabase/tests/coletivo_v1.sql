-- Execute as database administrator in the Respira project. All fixtures and changes roll back.
begin;
set local role anon;
do $$
declare
  m date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  r uuid := gen_random_uuid();
begin
  if public.respira_contribuir_v1(m,r,'["gatilho:cafe"]',0) <> 'dados_invalidos' then raise exception 'consentimento'; end if;
  if public.respira_contribuir_v1(m,r,'["gatilho:texto_ficticio"]',1) <> 'dados_invalidos' then raise exception 'lista'; end if;
  if public.respira_contribuir_v1(m,r,'["gatilho:cafe","gatilho:cafe"]',1) <> 'dados_invalidos' then raise exception 'duplicados'; end if;
  if public.respira_contribuir_v1((m-interval '1 month')::date,r,'["gatilho:cafe"]',1) <> 'periodo_invalido' then raise exception 'periodo'; end if;
  if public.respira_contribuir_v1(m,r,'["gatilho:cafe","ajudou:agua"]',1) <> 'ok' then raise exception 'insercao'; end if;
  if public.respira_contribuir_v1(m,r,'["gatilho:cafe"]',1) <> 'ja_recebido' then raise exception 'idempotencia'; end if;
  if has_table_privilege('anon','respira_coletivo.contadores','select') or has_table_privilege('anon','respira_coletivo.contadores','insert') or has_table_privilege('anon','respira_coletivo.recibos','select') or has_table_privilege('anon','respira_coletivo.painel','select') then raise exception 'acesso indevido'; end if;
  begin
    perform 1 from respira_coletivo.contadores;
    raise exception 'publico leu';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  if exists (select 1 from respira_coletivo.painel where mes >= date_trunc('month',now() at time zone 'America/Sao_Paulo')::date or contribuicoes<10) then raise exception 'amostra suprimida visivel'; end if;
  if has_table_privilege('authenticated','respira_coletivo.painel','select') or has_function_privilege('authenticated','public.respira_contribuir_v1(date,uuid,jsonb,integer)','execute') then raise exception 'privilegio indevido'; end if;
end $$;
rollback;
select 'testes passaram; transacao revertida' as resultado;
