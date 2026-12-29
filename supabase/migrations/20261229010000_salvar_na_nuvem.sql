-- Respira na nuvem (código de acesso, sem login). Modelo: jamesystem-development-standards/templates/codigo-acesso.
-- Separação: cada app tem o SEU schema e as SUAS funções (prefixo do app). Um app nunca lê o outro.
-- O schema não é exposto na API. O site só chama as funções respira_* abaixo.
-- Não há login: quem tem o código acessa. O código nunca chega aqui; chega só uma chave derivada dele,
-- guardada como hash. O conteúdo (dados) chega criptografado e o banco não consegue abrir.
create schema if not exists respira;
revoke all on schema respira from public, anon, authenticated;

create table respira.cofres (
  id bytea primary key,                       -- sha256 da chave de acesso
  criado_em timestamptz not null default now(),
  usado_em timestamptz not null default now()
);
create sequence respira.revisao;
create table respira.itens (
  cofre bytea not null references respira.cofres(id) on delete cascade,
  id text not null check (id ~ '^[0-9a-f]{32}$'),
  rev bigint not null,
  dados text check (length(dados) <= 300000), -- criptografado; nulo = excluído
  atualizado_em timestamptz not null default now(),
  primary key (cofre, id)
);
create index itens_cofre_rev on respira.itens (cofre, rev);

alter table respira.cofres enable row level security;
alter table respira.itens enable row level security;
create policy sem_acesso_direto on respira.cofres for all to public using (false) with check (false);
create policy sem_acesso_direto on respira.itens for all to public using (false) with check (false);
revoke all on all tables in schema respira from public, anon, authenticated;
revoke all on all sequences in schema respira from public, anon, authenticated;

create function respira.id_do_cofre(p_acesso text) returns bytea
language plpgsql immutable set search_path = '' as $$
begin
  if p_acesso is null or p_acesso !~ '^[0-9a-f]{64}$' then
    raise exception 'acesso_invalido' using errcode = '22023';
  end if;
  return sha256(convert_to(p_acesso, 'UTF8'));
end $$;

create function public.respira_criar(p_acesso text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- freio contra abuso: o banco gratuito é pequeno e a função é pública
  perform pg_advisory_xact_lock(hashtext('respira_criar'));
  if (select count(*) from respira.cofres where criado_em > now() - interval '1 day') >= 100
     or (select count(*) from respira.cofres) >= 5000 then
    raise exception 'limite_de_cofres' using errcode = '54000';
  end if;
  insert into respira.cofres (id) values (respira.id_do_cofre(p_acesso)) on conflict do nothing;
end $$;

-- Envia mudanças e recebe o que mudou desde p_desde, na mesma transação.
-- p_itens: [{ "id", "base": revisão conhecida, "dados": texto ou null }]
-- Item cuja revisão no banco é diferente da "base" não é gravado: volta em "conflitos" e o site junta.
create function public.respira_sincronizar(p_acesso text, p_desde bigint default 0, p_itens jsonb default '[]')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_cofre bytea := respira.id_do_cofre(p_acesso);
  v_item jsonb; v_id text; v_dados text; v_base bigint; v_atual bigint; v_rev bigint;
  v_total int; v_gravados jsonb := '{}'; v_conflitos jsonb := '[]'; v_mudancas jsonb;
begin
  update respira.cofres set usado_em = now() where id = v_cofre; -- também tranca o cofre até o fim
  if not found then raise exception 'codigo_nao_encontrado' using errcode = 'P0002'; end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) > 100 then
    raise exception 'itens_invalidos' using errcode = '22023';
  end if;
  select count(*) into v_total from respira.itens where cofre = v_cofre;
  for v_item in select value from jsonb_array_elements(p_itens) loop
    v_id := v_item->>'id'; v_dados := v_item->>'dados'; v_base := coalesce((v_item->>'base')::bigint, 0);
    select rev into v_atual from respira.itens where cofre = v_cofre and id = v_id;
    if coalesce(v_atual, 0) <> v_base then
      v_conflitos := v_conflitos || to_jsonb(v_id);
      continue;
    end if;
    if v_atual is null then
      v_total := v_total + 1;
      if v_total > 20000 then raise exception 'limite_de_itens' using errcode = '54000'; end if;
    end if;
    v_rev := nextval('respira.revisao');
    insert into respira.itens (cofre, id, rev, dados) values (v_cofre, v_id, v_rev, v_dados)
      on conflict (cofre, id) do update set rev = excluded.rev, dados = excluded.dados, atualizado_em = now();
    v_gravados := v_gravados || jsonb_build_object(v_id, v_rev);
  end loop;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'rev', x.rev, 'dados', x.dados) order by x.rev), '[]') into v_mudancas
  from (select id, rev, dados from respira.itens
        where cofre = v_cofre and rev > greatest(coalesce(p_desde, 0), 0) and not v_gravados ? id
        order by rev limit 200) x;
  return jsonb_build_object('gravados', v_gravados, 'conflitos', v_conflitos, 'mudancas', v_mudancas,
                            'continua', jsonb_array_length(v_mudancas) = 200);
end $$;

create function public.respira_apagar(p_acesso text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from respira.cofres where id = respira.id_do_cofre(p_acesso);
  return found;
end $$;

revoke all on function respira.id_do_cofre(text) from public, anon, authenticated;
revoke all on function public.respira_criar(text), public.respira_sincronizar(text, bigint, jsonb),
  public.respira_apagar(text) from public, authenticated;
grant execute on function public.respira_criar(text), public.respira_sincronizar(text, bigint, jsonb),
  public.respira_apagar(text) to anon;
