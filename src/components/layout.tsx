import Link from 'next/link';
import Brand from './brand';
import Sidebar, { MenuMobile } from './sidebar';

export default function AppLayout({ children, campo = false }: { children: React.ReactNode; campo?: boolean }) {
  if (campo) {
    return (
      <div className="field-shell">
        <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
        <header className="field-header">
          <Link href="/movimentacoes" className="brand-link"><Brand /></Link>
          <nav className="field-account-nav" aria-label="Conta">
            <Link className="btn secondary" href="/perfil">Meu perfil</Link>
          </nav>
          <MenuMobile campo />
        </header>
        <main className="content" id="conteudo" tabIndex={-1}>{children}</main>
      </div>
    );
  }

  return (
    <div className="shell">
      <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
      <Sidebar />
      <header className="field-header mobile-header">
        <Link href="/dashboard" className="brand-link"><Brand /></Link>
        <MenuMobile />
      </header>
      <main className="main" id="conteudo" tabIndex={-1}>
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
