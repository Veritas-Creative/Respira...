-- Contagem anônima do Respira. Nada sobre cigarro, recaída, humor ou diário entra aqui.
create schema if not exists respira;
revoke all on schema respira from public, anon, authenticated;

-- Um registro por aparelho: só o hash de um número sorteado no próprio aparelho.
create table respira.aparelhos (
  id_hash bytea primary key,
  primeiro_dia date not null,
  ultimo_dia date not null,
  plataforma text not null check (plataforma in ('android','ios','computador','outro')),
  instalado_em date
);
create index aparelhos_primeiro_dia on respira.aparelhos (primeiro_dia);

-- Totais por dia, sem ligação com aparelho: não existe histórico de uso de ninguém.
create table respira.dias (
  dia date not null,
  plataforma text not null check (plataforma in ('android','ios','computador','outro')),
  novos integer not null default 0,
  ativos integer not null default 0,
  instalacoes integer not null default 0,
  primary key (dia, plataforma)
);
alter table respira.aparelhos enable row level security;
alter table respira.dias enable row level security;
revoke all on all tables in schema respira from public, anon, authenticated;

create function public.respira_sinal(p_id uuid, p_plataforma text, p_instalado boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_hash bytea := extensions.digest(p_id::text, 'sha256');
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_plat text := case when p_plataforma in ('android','ios','computador') then p_plataforma else 'outro' end;
  v_inst boolean := coalesce(p_instalado, false);
  v_ap respira.aparelhos%rowtype;
  v_novo integer := 0; v_ativo integer := 0; v_instalou integer := 0;
begin
  if p_id is null then return false; end if;
  select * into v_ap from respira.aparelhos where id_hash = v_hash for update;
  if not found then
    -- Trava contra abuso: no máximo 3000 aparelhos novos por dia.
    if (select count(*) from respira.aparelhos where primeiro_dia = v_hoje) >= 3000 then return false; end if;
    insert into respira.aparelhos values (v_hash, v_hoje, v_hoje, v_plat, case when v_inst then v_hoje end)
      on conflict do nothing;
    if not found then return true; end if;
    v_novo := 1; v_ativo := 1; v_instalou := v_inst::int;
  else
    v_ativo := (v_ap.ultimo_dia < v_hoje)::int;
    v_instalou := (v_inst and v_ap.instalado_em is null)::int;
    if v_ativo + v_instalou = 0 then return true; end if;
    v_plat := v_ap.plataforma;
    update respira.aparelhos set ultimo_dia = v_hoje, instalado_em = coalesce(instalado_em, case when v_inst then v_hoje end)
      where id_hash = v_hash;
  end if;
  insert into respira.dias as d values (v_hoje, v_plat, v_novo, v_ativo, v_instalou)
    on conflict (dia, plataforma) do update
    set novos = d.novos + excluded.novos, ativos = d.ativos + excluded.ativos, instalacoes = d.instalacoes + excluded.instalacoes;
  return true;
end $$;

-- Consulta leve do robô que evita a pausa do banco.
create function public.respira_saude() returns boolean language sql stable set search_path = '' as $$ select true $$;

revoke all on function public.respira_sinal(uuid, text, boolean), public.respira_saude() from public, authenticated;
grant execute on function public.respira_sinal(uuid, text, boolean), public.respira_saude() to anon;
