-- Contribuições do Respira, voluntárias e separadas de cofres e contagem técnica.
-- A API aceita somente presença de categorias enumeradas. Nunca grava um resumo
-- individual, código de acesso, perfil, ID de aparelho, textos ou horários exatos.
create schema respira_coletivo;
revoke all on schema respira_coletivo from public, anon, authenticated, service_role;

create table respira_coletivo.contadores (
  mes date not null check (extract(day from mes)=1),
  categoria text not null check (length(categoria) <= 48),
  contribuicoes bigint not null default 0 check (contribuicoes >= 0),
  primary key (mes, categoria)
);
-- Recibo aleatório por contribuição, sem relação com categorias, cofre ou aparelho.
-- Só o hash é gravado; recibos de meses encerrados são removidos na próxima contribuição.
create table respira_coletivo.recibos (
  mes date not null,
  hash bytea not null check (octet_length(hash)=32),
  primary key (mes, hash)
);
alter table respira_coletivo.contadores enable row level security;
alter table respira_coletivo.recibos enable row level security;
revoke all on all tables in schema respira_coletivo from public, anon, authenticated, service_role;

-- Validação por lista fechada, sem SQL dinâmico. A única concessão a anon é a
-- função de escrita limitada. Nenhum SELECT nem acesso aos cofres.
create function respira_coletivo.contribuir_v1(p_mes date, p_recibo uuid, p_categorias jsonb, p_consentimento integer)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_mes date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  v_hash bytea;
  v_categoria text;
  v_permitidas constant text[] := array[
    'gatilho:cafe','gatilho:apos-refeicao','gatilho:estresse','gatilho:ansiedade','gatilho:tedio','gatilho:trabalho','gatilho:discussao','gatilho:alcool','gatilho:antes-dormir','gatilho:acordar','gatilho:social','gatilho:dirigindo','gatilho:outro',
    'horario:madrugada','horario:manha','horario:tarde','horario:noite',
    'sentimento:ansioso','sentimento:estressado','sentimento:entediado','sentimento:triste','sentimento:com-raiva','sentimento:feliz','sentimento:cansado','sentimento:normal','sentimento:outro',
    'ambiente:casa','ambiente:trabalho','ambiente:social','ambiente:sozinho','ambiente:bar','ambiente:carro','ambiente:outro',
    'tecnica:respirar','tecnica:agua','tecnica:ambiente','tecnica:andar','tecnica:apoio','tecnica:outra',
    'ajudou:respirar','ajudou:agua','ajudou:ambiente','ajudou:andar','ajudou:apoio','ajudou:outra',
    'naoajudou:respirar','naoajudou:agua','naoajudou:ambiente','naoajudou:andar','naoajudou:apoio','naoajudou:outra',
    'apoio:medicamento','apoio:reposicao','apoio:outro'
  ];
begin
  if p_consentimento is distinct from 1 or p_recibo is null or
     p_recibo::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then return 'dados_invalidos'; end if;
  if p_mes is distinct from v_mes then return 'periodo_invalido'; end if;
  if p_categorias is null or jsonb_typeof(p_categorias) <> 'array' or octet_length(p_categorias::text) > 2500 then return 'dados_invalidos'; end if;
  if jsonb_array_length(p_categorias) not between 1 and cardinality(v_permitidas) then return 'dados_invalidos'; end if;
  if exists (select 1 from jsonb_array_elements(p_categorias) as item where jsonb_typeof(item) <> 'string') then return 'dados_invalidos'; end if;
  if exists (select 1 from jsonb_array_elements_text(p_categorias) as item where not (item = any(v_permitidas))) then return 'dados_invalidos'; end if;
  if (select count(distinct item) from jsonb_array_elements_text(p_categorias) as item) <> jsonb_array_length(p_categorias) then return 'dados_invalidos'; end if;

  v_hash := sha256(convert_to(p_recibo::text, 'UTF8'));
  -- Serializa apenas este fluxo mensal: permite limite global e idempotência atômica.
  perform pg_advisory_xact_lock(hashtextextended('respira_coletivo_v1:' || p_mes::text, 0));
  if exists (select 1 from respira_coletivo.recibos where mes=p_mes and hash=v_hash) then return 'ja_recebido'; end if;
  -- Limite de armazenamento/abuso, não prova de usuário único.
  if coalesce((select contribuicoes from respira_coletivo.contadores where mes=p_mes and categoria='total:envios'),0) >= 30000 then return 'limite'; end if;

  delete from respira_coletivo.recibos where mes < v_mes;
  insert into respira_coletivo.recibos(mes,hash) values (p_mes,v_hash);
  for v_categoria in select item from jsonb_array_elements_text(p_categorias) as item
    union all select 'total:envios'
  loop
    insert into respira_coletivo.contadores as c(mes,categoria,contribuicoes) values (p_mes,v_categoria,1)
      on conflict (mes,categoria) do update set contribuicoes=c.contribuicoes+1;
  end loop;
  return 'ok';
end;
$$;

revoke all on function respira_coletivo.contribuir_v1(date,uuid,jsonb,integer) from public, anon, authenticated, service_role;
grant usage on schema respira_coletivo to anon;
grant execute on function respira_coletivo.contribuir_v1(date,uuid,jsonb,integer) to anon;

-- A API pública é apenas um invoker, sem privilégios sobre tabelas.
create function public.respira_contribuir_v1(p_mes date, p_recibo uuid, p_categorias jsonb, p_consentimento integer)
returns text language sql security invoker set search_path = '' as $$
  select respira_coletivo.contribuir_v1(p_mes,p_recibo,p_categorias,p_consentimento);
$$;
revoke all on function public.respira_contribuir_v1(date,uuid,jsonb,integer) from public, anon, authenticated, service_role;
grant execute on function public.respira_contribuir_v1(date,uuid,jsonb,integer) to anon;

-- Painel permitido apenas a administradores do projeto pelo SQL Editor/Notebook.
-- Amostras pequenas e meses em andamento não aparecem na visualização.
create view respira_coletivo.painel with (security_invoker=true) as
select mes, split_part(categoria,':',1) as grupo, split_part(categoria,':',2) as categoria, contribuicoes
from respira_coletivo.contadores
where mes < date_trunc('month', now() at time zone 'America/Sao_Paulo')::date and contribuicoes >= 10;
revoke all on respira_coletivo.painel from public, anon, authenticated, service_role;
