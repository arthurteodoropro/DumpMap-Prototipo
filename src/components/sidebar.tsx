'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef } from 'react';
import { LayoutDashboard, Container, MapPinned, Menu, Truck, UserRound, Users, X } from 'lucide-react';

const movimentacoes = { href: '/movimentacoes', label: 'Movimentações', Icon: Truck };
const perfil = { href: '/perfil', label: 'Meu perfil', Icon: UserRound };
const adminItems = [
  { href: '/dashboard', label: 'Painel geral', Icon: LayoutDashboard },
  { href: '/cacambas', label: 'Caçambas', Icon: Container },
  movimentacoes,
  { href: '/mapa', label: 'Mapa de localização', Icon: MapPinned },
  { href: '/funcionarios', label: 'Funcionários', Icon: Users },
  perfil,
];
const fieldItems = [
  movimentacoes,
  perfil,
];

function Navegacao({ campo = false, fechar }: { campo?: boolean; fechar?: () => void }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Navegação principal">
      {(campo ? fieldItems : adminItems).map(({ href, label, Icon }) => {
        const ativo = path === href || path.startsWith(href + '/');
        return (
          <Link key={href} href={href} onNavigate={fechar} className={ativo ? 'active' : undefined}
            aria-current={ativo ? 'page' : undefined}>
            <Icon size={16} aria-hidden="true" />{label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MenuMobile({ campo = false }: { campo?: boolean }) {
  const painel = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const desktop = window.matchMedia('(width > 750px)');
    const fecharNoDesktop = () => { if (desktop.matches) painel.current?.close(); };
    desktop.addEventListener('change', fecharNoDesktop);
    return () => desktop.removeEventListener('change', fecharNoDesktop);
  }, []);

  const fechar = () => painel.current?.close();

  return (
    <div className="mobile-menu">
      <button type="button" className="menu-toggle" aria-label="Abrir menu"
        aria-haspopup="dialog" aria-controls={id} onClick={() => painel.current?.showModal()}>
        <Menu size={24} aria-hidden="true" />
      </button>
      <dialog id={id} ref={painel} className="menu-drawer" aria-label="Menu de navegação"
        onClick={event => { if (event.target === event.currentTarget) fechar(); }}>
        <div className="menu-drawer-content">
          <div className="menu-drawer-header">
            <span className="brand">DUMPMAP<span>.</span></span>
            <button type="button" className="menu-toggle" aria-label="Fechar menu" autoFocus onClick={fechar}>
              <X size={24} aria-hidden="true" />
            </button>
          </div>
          <Navegacao campo={campo} fechar={fechar} />
        </div>
      </dialog>
    </div>
  );
}

export default function Sidebar({ empresaNome }: { empresaNome: string }) {
  return (
    <aside className="sidebar">
      <Link href="/dashboard" className="brand">DUMPMAP<span>.</span></Link>
      <div className="workspace">ESPAÇO DE TRABALHO<br /><strong>{empresaNome}</strong></div>
      <Navegacao />
      <div className="workspace sidebar-account">
        <p style={{ color: 'inherit', marginBottom: 8 }}>Administrador</p>
      </div>
    </aside>
  );
}
