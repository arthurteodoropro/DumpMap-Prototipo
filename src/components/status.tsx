import type { Status } from '@/lib/data';

const variants = {
  Locada: 'locada',
  Disponível: 'disponivel',
  'Em transporte': 'transporte',
  Manutenção: 'manutencao',
} satisfies Record<Status, string>;

export default function StatusPill({ status }: { status: Status | 'Carregado' | 'Descarregado' | null }) {
  if (!status) return null;

  const variant = status === 'Carregado' || status === 'Descarregado' ? '' : variants[status];
  return <span className={`pill ${variant}`}>{status}</span>;
}
