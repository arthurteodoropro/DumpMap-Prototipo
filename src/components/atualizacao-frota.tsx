'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function AtualizacaoFrota() {
  const router = useRouter();

  useEffect(() => {
    const atualizar = () => {
      if (document.visibilityState === 'visible') router.refresh();
    };
    const interval = window.setInterval(atualizar, 5000);
    document.addEventListener('visibilitychange', atualizar);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', atualizar);
    };
  }, [router]);

  return null;
}
