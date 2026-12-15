import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { banco, opcoes, prazo, url } from './supabase';

type Perfil = 'admin' | 'funcionario';
type Conta = {
  usuario: string; email: string; nome: string; perfil: Perfil; empresa: string; empresaNome: string;
};

function administracao() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error('SUPABASE_SECRET_KEY ausente no servidor.');
  return createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  }).auth.admin;
}

export async function cadastrarFuncionario(email: string, nome: string, senha: string) {
  const { usuario, empresa } = await exigirConta('admin');
  const { error } = await administracao().createUser({
    email, password: senha, email_confirm: true,
    app_metadata: { dumpmap: { admin: usuario, empresa, nome } },
  });
  if (error && !['email_exists', 'user_already_exists'].includes(error.code ?? '')) {
    throw new Error('Falha no cadastro pelo Auth.');
  }
  return !error;
}

export async function listarFuncionarios() {
  const { empresa } = await exigirConta('admin');
  const { data } = await (await banco()).from('perfis').select('nome,email')
    .eq('empresa', empresa).eq('perfil', 'funcionario').order('nome').order('email').throwOnError();
  return data as { nome: string; email: string }[];
}

export async function removerFuncionario(email: string) {
  const { empresa } = await exigirConta('admin');
  const { data } = await (await banco()).from('perfis').select('usuario')
    .eq('empresa', empresa).eq('perfil', 'funcionario').eq('email', email).maybeSingle().throwOnError();
  if (!data) return false;
  const { error } = await administracao().deleteUser(data.usuario);
  return !error;
}

async function perfilAtual(db: Awaited<ReturnType<typeof banco>>, usuario: string): Promise<Conta | undefined> {
  const { data } = await db.from('perfis').select('usuario,email,nome,perfil,empresa,empresas(nome)')
    .eq('usuario', usuario).maybeSingle<{ empresas: { nome: string } } & Omit<Conta, 'empresaNome'>>().throwOnError();
  if (data) {
    const { empresas, ...perfil } = data;
    return { ...perfil, empresaNome: empresas.nome };
  }
}

export async function iniciarSessao(email: string, senha: string, lembrar: boolean) {
  if (!email || email.length > 254 || !senha || senha.length > 128) return;
  const db = await banco(lembrar);
  const { data, error } = await db.auth.signInWithPassword({ email, password: senha });
  if (error || !data.user) return;
  const conta = await perfilAtual(db, data.user.id);
  if (!conta) {
    await db.auth.signOut({ scope: 'local' });
    return;
  }
  const jar = await cookies();
  const limite = Date.now() + (lembrar ? 168 : 8) * 3600000;
  jar.set(prazo, String(limite), opcoes({}, lembrar));
  jar.set('dumpmap_lembrar', lembrar ? '1' : '0', opcoes({}, lembrar));
  return conta.perfil === 'admin' ? '/dashboard' : '/movimentacoes';
}

export const contaLogada = cache(async () => {
  if (!(Number((await cookies()).get(prazo)?.value) > Date.now())) return;
  const db = await banco();
  const { data: { user } } = await db.auth.getUser();
  if (user) return perfilAtual(db, user.id);
});

export async function exigirConta(perfil?: Perfil) {
  const conta = await contaLogada();
  if (!conta) redirect('/login');
  if (perfil === 'admin' && conta.perfil !== 'admin') redirect('/movimentacoes');
  return conta;
}

export async function encerrarSessao() {
  const jar = await cookies();
  await (await banco()).auth.signOut({ scope: 'local' });
  jar.delete(prazo);
  jar.delete('dumpmap_lembrar');
}
