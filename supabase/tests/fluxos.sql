begin;
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  u uuid := gen_random_uuid();
  v uuid := gen_random_uuid();
  f uuid := gen_random_uuid();
  viagem bigint;
begin
  insert into public.empresas values(a,'A'),(b,'B');
  insert into auth.users(id) values(u),(v);
  insert into public.perfis values(u,a,'Admin A',u||'@example.org','admin'),(v,b,'Admin B',v||'@example.org','admin');
  insert into auth.users(id,email,raw_app_meta_data) values(f,f||'@example.org',
    jsonb_build_object('dumpmap',jsonb_build_object('admin',u,'empresa',a,'nome','Equipe')));
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',u::text,true);
  assert (select count(*) from public.empresas)=1;
  assert (select count(*) from public.perfis)=2;
  assert public.operar('cadastrar','C-001','{"local":"A"}')='ok';
  assert public.operar('cadastrar','C-001','{"local":"A"}')='duplicado';
  begin
    perform public.operar('locar','C-001','{"cliente":"X"}');
    raise exception 'locação inválida aceita';
  exception when not_null_violation then null;
  end;
  assert (select disponivel from public.frota where id='C-001');
  assert public.operar('locar','C-001','{"cliente":"X","enderecoEntrega":"D"}')='ok';
  assert public.operar('locar','C-001')='ocupada';
  assert public.operar('arquivar','C-001')='ocupada';
  perform set_config('request.jwt.claim.sub',v::text,true);
  assert not exists(select from public.frota);
  assert public.consultar('C-001')='[]';
  assert public.operar('cadastrar','C-001','{"local":"B"}')='ok';
  perform set_config('request.jwt.claim.sub',f::text,true);
  assert (select count(*) from public.perfis)=1;
  assert not exists(select from public.locacoes);
  assert public.consultar('1',true)->0->>'endereco'='A';
  begin
    perform public.operar('arquivar','C-001');
    raise exception 'funcionário autorizado';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.operar('saida','C-001','{"origem":"A","destino":"D","sede":false,"lat":100}');
    raise exception 'latitude inválida aceita';
  exception when check_violation then null;
  end;
  assert public.operar('saida','C-001','{"origem":"A","destino":"D","sede":false,"lat":1,"lng":2}')='ok';
  assert public.operar('saida','C-001')='ocupada';
  viagem := (public.consultar('C-001')->0->'viagem'->>'id')::bigint;
  assert public.operar('chegada','C-001',jsonb_build_object('id',viagem,'status','Disponível'))='ok';
  assert public.operar('chegada','C-001',jsonb_build_object('id',viagem))='inexistente';
  assert public.consultar('C-001')->0->>'status'='Locada';
  assert public.consultar('C-001')->0->>'lat'='1';
  assert public.operar('saida','C-001','{"origem":"D","destino":"A","sede":true}')='ok';
  viagem := (public.consultar('C-001')->0->'viagem'->>'id')::bigint;
  assert public.operar('chegada','C-001',jsonb_build_object('id',viagem))='ok';
  assert not exists(select from public.registros);
  perform set_config('request.jwt.claim.sub',u::text,true);
  assert (select count(*) from public.registros)=4;
  assert (select disponivel from public.frota where id='C-001');
  assert public.operar('alterar','C-001','{"novo":"C-002"}')='ok';
  assert (select count(*) from public.registros where codigo='C-002')=4;
  assert public.operar('campo','C-002','{"horario":"2020-01-01","local":"Z","status":"Manutenção"}')='ok';
  assert public.consultar('C-002')->0->>'endereco'='A';
  assert public.operar('arquivar','C-002')='ok';
  assert not exists(select from public.frota);
  reset role;
  delete from auth.users where id=f;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',f::text,true);
  assert not exists(select from public.perfis);
  reset role;
end $$;
select 'ok' as fluxos;
rollback;
