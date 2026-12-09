import Link from 'next/link';
import Sidebar, { MenuMobile } from './sidebar';

export default function AppLayout({ children, empresaNome, campo = false }: { children: React.ReactNode; empresaNome: string; campo?: boolean }) {
  if (campo) {
    return (
      <div className="field-shell">
        <header className="field-header">
          <Link href="/movimentacoes" className="brand">DUMPMAP<span>.</span></Link>
          <nav className="field-account-nav" aria-label="Conta">
            <Link className="btn secondary" href="/perfil">Meu perfil</Link>
          </nav>
          <MenuMobile campo />
        </header>
        <main className="content">{children}</main>
      </div>
    );
  }

  return (
    <div className="shell">
      <Sidebar empresaNome={empresaNome} />
      <header className="field-header mobile-header">
        <Link href="/dashboard" className="brand">DUMPMAP<span>.</span></Link>
        <MenuMobile />
      </header>
      <main className="main">
        <header className="topbar">{empresaNome} / DumpMap</header>
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
