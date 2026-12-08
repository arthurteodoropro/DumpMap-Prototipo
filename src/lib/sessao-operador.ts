import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { empresaPrincipal, empresasConfiguradas } from './empresas';
import { getDatabase } from './frota';

type Perfil = 'admin' | 'funcionario';
type Origem = 'admin' | 'operador' | 'equipe';
type Conta = {
  email: string; nome?: string; perfil: Perfil; empresa: string; empresaNome: string;
};
const nomeCookie = 'dumpmap_sessao';
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const prova = (credencial: string, token: string) => createHmac('sha256', token).update(credencial).digest('hex');
const emailOperador = () => process.env.DUMPMAP_OPERADOR?.trim().toLowerCase();

function verificarSenha(senha: string, registro: string) {
  const [salt, hash] = registro.split(':');
  return timingSafeEqual(scryptSync(senha, salt, 64), Buffer.from(hash, 'hex'));
}

function funcionario(email: string) {
  return getDatabase(empresaPrincipal).prepare('SELECT nome, senha, empresa_id AS empresa FROM funcionarios WHERE email = ?')
    .get(email) as { nome: string; senha: string; empresa: string } | undefined;
}

export function cadastrarFuncionario(empresa: string, email: string, nome: string, senha: string) {
  if (email === emailOperador() || empresasConfiguradas().some(item => item.email === email)) return false;
  const salt = randomBytes(16).toString('hex');
  const registro = salt + ':' + scryptSync(senha, salt, 64).toString('hex');
  return !!getDatabase(empresaPrincipal).prepare(`
    INSERT INTO funcionarios (email, nome, senha, empresa_id) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING
  `).run(email, nome, registro, empresa).changes;
}

export function listarFuncionarios(empresa: string) {
  return getDatabase(empresaPrincipal).prepare('SELECT nome, email FROM funcionarios WHERE empresa_id = ? ORDER BY nome, email')
    .all(empresa) as { nome: string; email: string }[];
}

export function removerFuncionario(empresa: string, email: string) {
  return !!getDatabase(empresaPrincipal).prepare('DELETE FROM funcionarios WHERE empresa_id = ? AND email = ?')
    .run(empresa, email).changes;
}

export async function iniciarSessao(email: string, senha: string, lembrar: boolean) {
  if (!email || email.length > 254 || !senha || senha.length > 128) return;
  const empresas = empresasConfiguradas();
  const admin = empresas.find(empresa => empresa.email === email);
  const legado = email === emailOperador();
  const equipe = admin || legado ? undefined : funcionario(email);
  const origem: Origem = admin ? 'admin' : legado ? 'operador' : 'equipe';
  const empresa = admin?.id ?? equipe?.empresa ?? empresaPrincipal;
  if (!empresas.some(item => item.id === empresa)) return;

  const credencial = admin ? admin.senha : legado ? process.env.DUMPMAP_SENHA : equipe?.senha;
  if (!credencial || !(equipe
    ? verificarSenha(senha, credencial)
    : timingSafeEqual(Buffer.from(digest(senha)), Buffer.from(digest(credencial))))) return;

  const token = randomBytes(32).toString('hex');
  const agora = Math.floor(Date.now() / 1000);
  const duracao = lembrar ? 7 * 86400 : 8 * 3600;
  const db = getDatabase(empresaPrincipal);
  db.prepare('DELETE FROM sessoes WHERE expira_em <= ?').run(agora);
  db.prepare(`
    INSERT INTO sessoes (token_hash, email, origem, credencial, expira_em, empresa_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(digest(token), email, origem, prova(credencial, token), agora + duracao, empresa);
  (await cookies()).set(nomeCookie, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    path: '/', ...(lembrar ? { maxAge: duracao } : {}),
  });
  return origem === 'admin' ? '/dashboard' : '/movimentacoes';
}

export async function contaLogada(): Promise<Conta | undefined> {
  const token = (await cookies()).get(nomeCookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return;
  const sessao = getDatabase(empresaPrincipal).prepare(`
    SELECT email, origem, credencial, empresa_id AS empresa FROM sessoes WHERE token_hash = ? AND expira_em > ?
  `).get(digest(token), Math.floor(Date.now() / 1000)) as
    { email: string; origem: Origem; credencial: string; empresa: string } | undefined;
  if (!sessao) return;

  const { email, origem, empresa } = sessao;
  const configurada = empresasConfiguradas().find(item => item.id === empresa);
  if (!configurada) return;
  const cadastro = origem === 'equipe' ? funcionario(email) : undefined;
  const credencial = origem === 'admin' ? (email === configurada.email && configurada.senha)
    : origem === 'operador' ? (empresa === empresaPrincipal && email === emailOperador() && process.env.DUMPMAP_SENHA)
    : (cadastro?.empresa === empresa && cadastro.senha);
  if (credencial && prova(credencial, token) === sessao.credencial) {
    return { email, nome: cadastro?.nome, empresa, empresaNome: configurada.nome, perfil: origem === 'admin' ? 'admin' : 'funcionario' };
  }
}

export async function exigirConta(perfil?: Perfil) {
  const conta = await contaLogada();
  if (!conta) redirect('/login');
  if (perfil === 'admin' && conta.perfil !== 'admin') redirect('/movimentacoes');
  return conta;
}

export async function encerrarSessao() {
  const store = await cookies();
  const token = store.get(nomeCookie)?.value;
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    getDatabase(empresaPrincipal).prepare('DELETE FROM sessoes WHERE token_hash = ?').run(digest(token));
  }
  store.delete(nomeCookie);
}
