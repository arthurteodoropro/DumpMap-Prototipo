create schema dumpmap;
revoke all on schema dumpmap from public;
grant usage on schema dumpmap to authenticated;

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (btrim(nome) <> '')
);
create table public.perfis (
  usuario uuid primary key references auth.users on delete cascade,
  empresa uuid not null references public.empresas,
  nome text not null,
  email text unique not null,
  perfil text not null check (perfil in ('admin','funcionario'))
);
create index equipe on public.perfis(empresa, perfil, nome);
create table public.cacambas (
  empresa uuid not null references public.empresas,
  id text not null check (id ~ '^[A-Z0-9][A-Z0-9-]{0,31}$'),
  status text not null default 'Disponível' check (status in ('Disponível','Locada','Em transporte','Manutenção')),
  endereco text not null check (length(endereco) between 1 and 200),
  bairro text not null default '',
  lat float8 check (lat between -90 and 90),
  lng float8 check (lng between -180 and 180),
  status_em timestamptz,
  "atualizadaEm" timestamptz,
  arquivada boolean not null default false,
  primary key (empresa,id)
);
create table public.locacoes (
  empresa uuid not null,
  id bigint generated always as identity,
  codigo text not null,
  cliente text not null check (length(cliente) between 1 and 120),
  "enderecoEntrega" text not null check (length("enderecoEntrega") between 1 and 200),
  encerrada_em timestamptz,
  primary key (empresa,id),
  foreign key (empresa,codigo) references public.cacambas on update cascade
);
create unique index locacao_ativa on public.locacoes(empresa,codigo) where encerrada_em is null;
create index locacoes_codigo on public.locacoes(empresa,codigo);
create table public.movimentacoes (
  empresa uuid not null,
  "locacaoId" bigint not null,
  etapa int check (etapa between 1 and 4),
  responsavel text not null,
  "registradaEm" timestamptz not null,
  primary key (empresa,"locacaoId",etapa),
  foreign key (empresa,"locacaoId") references public.locacoes
);
create table public.registros (
  empresa uuid not null,
  id bigint generated always as identity,
  codigo text not null,
  operador text not null,
  responsavel text not null,
  horario timestamptz not null,
  local text not null check (length(local) between 1 and 200),
  status text not null check (status in ('Disponível','Em transporte','Locada','Manutenção')),
  carga text check (carga in ('Carregado','Descarregado')),
  lat float8 check (lat between -90 and 90),
  lng float8 check (lng between -180 and 180),
  evento text check (evento in ('Saída','Chegada')),
  origem text,
  destino text,
  primary key (empresa,id),
  foreign key (empresa,codigo) references public.cacambas on update cascade
);
create index historico on public.registros(empresa,codigo,horario desc,id desc);
create index recentes on public.registros(empresa,horario desc,id desc);
create table public.deslocamentos (
  empresa uuid not null,
  id bigint generated always as identity,
  codigo text not null,
  origem text not null,
  destino text not null check (length(destino) between 1 and 200),
  sede boolean not null,
  "destinoLat" float8 check ("destinoLat" between -90 and 90),
  "destinoLng" float8 check ("destinoLng" between -180 and 180),
  saida bigint not null,
  chegada bigint,
  primary key (empresa,id),
  unique (empresa,saida), unique (empresa,chegada),
  foreign key (empresa,codigo) references public.cacambas on update cascade,
  foreign key (empresa,saida) references public.registros,
  foreign key (empresa,chegada) references public.registros
);
create unique index em_curso on public.deslocamentos(empresa,codigo) where chegada is null;
create index deslocamentos_codigo on public.deslocamentos(empresa,codigo);

create function dumpmap.empresa(admin boolean default false) returns uuid
language sql stable security definer set search_path = '' as $$
  select empresa from public.perfis where usuario = auth.uid() and (not admin or perfil='admin')
$$;

do $$
declare t text;
begin
  foreach t in array array['empresas','perfis','cacambas','locacoes','registros','deslocamentos','movimentacoes'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    if t not in ('empresas','perfis') then
      execute format('create policy painel on public.%I for select to authenticated using (empresa=(select dumpmap.empresa(true)))',t);
    end if;
  end loop;
end $$;
create policy minha_empresa on public.empresas for select to authenticated using (id=(select dumpmap.empresa()));
create policy equipe on public.perfis for select to authenticated
  using (usuario=(select auth.uid()) or empresa=(select dumpmap.empresa(true)));

-- Somente a API administrativa do Auth escreve app_metadata.
create function dumpmap.vincular() returns trigger language plpgsql security definer set search_path='' as $$
declare convite jsonb := new.raw_app_meta_data->'dumpmap';
begin
  if convite is not null then
    insert into public.perfis(usuario,empresa,nome,email,perfil)
    select new.id,p.empresa,convite->>'nome',lower(new.email),'funcionario'
    from public.perfis p where p.usuario=(convite->>'admin')::uuid
      and p.empresa=(convite->>'empresa')::uuid and p.perfil='admin';
    if not found then raise exception 'Administrador inválido'; end if;
  end if;
  return new;
end $$;
create trigger dumpmap_vincular after insert on auth.users for each row execute function dumpmap.vincular();

create view public.frota with (security_invoker=true) as
select c.*,coalesce(l.cliente,'') cliente,l."enderecoEntrega",
  l.id is null and d.id is null and c.status='Disponível' disponivel
from public.cacambas c
left join public.locacoes l on (l.empresa,l.codigo)=(c.empresa,c.id) and l.encerrada_em is null
left join public.deslocamentos d on (d.empresa,d.codigo)=(c.empresa,c.id) and d.chegada is null
where not c.arquivada;
revoke all on public.frota from public,anon,authenticated;
grant select on public.frota to authenticated;

-- Consulta pontual de campo, sem conceder acesso ao painel ou ao histórico.
create function dumpmap.consultar(cod text, numero boolean) returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(item),'[]') from (
    select to_jsonb(f) - 'empresa' - 'status_em' - 'arquivada' - 'disponivel'
      || jsonb_build_object('viagem',to_jsonb(d) - 'empresa' - 'saida' - 'chegada' - 'codigo') item
    from public.frota f left join public.deslocamentos d
      on (d.empresa,d.codigo)=(f.empresa,f.id) and d.chegada is null
    where f.empresa=dumpmap.empresa() and case when numero then
      cod ~ '^[0-9]{1,32}$' and ltrim(substring(f.id from '[0-9]+$'),'0')=ltrim(cod,'0')
      else f.id=cod end limit 2
  ) encontrados
$$;
create function public.consultar(cod text, numero boolean default false) returns jsonb
language sql stable set search_path='' as $$ select dumpmap.consultar(cod,numero) $$;

-- Todas as mudanças do mesmo equipamento disputam a mesma trava.
create function dumpmap.operar(acao text,cod text,dados jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  p public.perfis;
  c public.cacambas;
  d public.deslocamentos;
  instante timestamptz;
  situacao text := dados->>'status';
  v_endereco text := dados->>'local';
  latitude float8 := (dados->>'lat')::float8;
  longitude float8 := (dados->>'lng')::float8;
  evento text;
  registro bigint;
begin
  select * into strict p from public.perfis where usuario=auth.uid() for share;
  if acao is null or (p.perfil <> 'admin' and acao not in ('saida','chegada')) then
    raise insufficient_privilege;
  end if;
  if acao='cadastrar' then
    insert into public.cacambas(empresa,id,endereco,lat,lng)
      values(p.empresa,cod,v_endereco,latitude,longitude) on conflict do nothing;
    return case when found then 'ok' else 'duplicado' end;
  end if;
  select * into c from public.cacambas where empresa=p.empresa and id=cod and not arquivada for update;
  if not found then return 'inexistente'; end if;
  instante := clock_timestamp();
  if acao='alterar' then
    begin
      update public.cacambas set id=dados->>'novo' where empresa=p.empresa and id=cod;
      return 'ok';
    exception when unique_violation then return 'duplicado';
    end;
  end if;
  select * into d from public.deslocamentos where empresa=p.empresa and codigo=cod and chegada is null;
  if d.id is not null and acao <> 'chegada' then return 'ocupada'; end if;
  if acao in ('arquivar','locar') then
    if exists(select from public.locacoes where empresa=p.empresa and codigo=cod and encerrada_em is null)
      then return 'ocupada'; end if;
    if acao='arquivar' then
      update public.cacambas set arquivada=true where empresa=p.empresa and id=cod;
    else
      if c.status <> 'Disponível' then return 'ocupada'; end if;
      insert into public.locacoes(empresa,codigo,cliente,"enderecoEntrega")
        values(p.empresa,cod,dados->>'cliente',dados->>'enderecoEntrega');
      update public.cacambas set status='Locada',status_em=instante where empresa=p.empresa and id=cod;
    end if;
    return 'ok';
  elsif acao='saida' then
    if c.endereco is distinct from dados->>'origem' then return 'origem'; end if;
    evento := 'Saída';
    situacao := 'Em transporte';
    v_endereco := c.endereco;
    latitude := c.lat;
    longitude := c.lng;
    d.origem := v_endereco;
    d.destino := dados->>'destino';
  elsif acao='chegada' then
    if d.id is null or d.id is distinct from (dados->>'id')::bigint then return 'inexistente'; end if;
    evento := 'Chegada';
    v_endereco := d.destino;
    latitude := coalesce(latitude,d."destinoLat");
    longitude := coalesce(longitude,d."destinoLng");
    if d.sede then
      situacao := 'Disponível';
      update public.locacoes set encerrada_em=instante where empresa=p.empresa and codigo=cod and encerrada_em is null;
    elsif p.perfil='funcionario' then situacao := 'Locada';
    elsif situacao='Em transporte' then return 'invalido';
    end if;
  elsif acao='campo' then
    instante := (dados->>'horario')::timestamptz;
    if instante > clock_timestamp() then return 'invalido'; end if;
  else raise exception 'Operação inválida';
  end if;
  insert into public.registros(empresa,codigo,operador,responsavel,horario,local,status,lat,lng,evento,origem,destino)
    values(p.empresa,cod,p.email,coalesce(nullif(p.nome,''),p.email),instante,v_endereco,situacao,latitude,longitude,evento,d.origem,d.destino)
    returning id into registro;
  if acao='saida' then
    insert into public.deslocamentos(empresa,codigo,origem,destino,sede,saida,"destinoLat","destinoLng")
      values(p.empresa,cod,d.origem,d.destino,(dados->>'sede')::boolean,registro,(dados->>'lat')::float8,(dados->>'lng')::float8);
  elsif acao='chegada' then
    update public.deslocamentos set chegada=registro where empresa=p.empresa and id=d.id;
  end if;
  update public.cacambas set status=situacao,status_em=instante
    where empresa=p.empresa and id=cod and (status_em is null or date_trunc('minute',status_em)<=instante);
  update public.cacambas set endereco=v_endereco,lat=latitude,lng=longitude,"atualizadaEm"=instante
    where empresa=p.empresa and id=cod and ("atualizadaEm" is null or "atualizadaEm"<=instante);
  return 'ok';
end $$;
create function public.operar(acao text,cod text,dados jsonb default '{}') returns text
language sql set search_path='' as $$ select dumpmap.operar(acao,cod,dados) $$;
revoke execute on all functions in schema dumpmap from public,anon,authenticated;
grant execute on function dumpmap.empresa(boolean),dumpmap.consultar(text,boolean),dumpmap.operar(text,text,jsonb) to authenticated;
revoke execute on function public.consultar(text,boolean),public.operar(text,text,jsonb) from public,anon;
grant execute on function public.consultar(text,boolean),public.operar(text,text,jsonb) to authenticated;
