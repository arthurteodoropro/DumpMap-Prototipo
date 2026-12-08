export const empresaPrincipal = 'principal';

type Empresa = { id: string; nome: string; email: string; senha: string };

export function empresasConfiguradas(): Empresa[] {
  const principal = {
    id: empresaPrincipal,
    nome: process.env.DUMPMAP_EMPRESA_NOME?.trim() || 'Operação São Paulo',
    email: process.env.DUMPMAP_ADMIN_EMAIL?.trim().toLowerCase() ?? '',
    senha: process.env.DUMPMAP_ADMIN_SENHA ?? '',
  };
  const configuracao: unknown = JSON.parse(process.env.DUMPMAP_EMPRESAS || '[]');
  if (!Array.isArray(configuracao)) throw new Error('DUMPMAP_EMPRESAS deve conter uma lista de empresas.');

  const empresas = [principal];
  for (const item of configuracao) {
    if (typeof item?.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(item.id) ||
        typeof item.nome !== 'string' || !item.nome.trim() ||
        typeof item.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.email.trim()) ||
        typeof item.senha !== 'string' || !item.senha || item.senha.length > 128) {
      throw new Error('Cada empresa precisa de um identificador, nome, e-mail e senha válidos.');
    }

    const email = item.email.trim().toLowerCase();
    if (empresas.some(empresa => empresa.id === item.id || empresa.email === email) ||
        email === process.env.DUMPMAP_OPERADOR?.trim().toLowerCase()) {
      throw new Error('Os identificadores e e-mails administrativos das empresas devem ser únicos.');
    }
    empresas.push({ id: item.id, nome: item.nome.trim(), email, senha: item.senha });
  }
  return empresas;
}
