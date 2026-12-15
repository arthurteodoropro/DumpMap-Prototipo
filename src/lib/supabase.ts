import 'server-only';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { cache } from 'react';

export const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
export const prazo = 'dumpmap_prazo';

export function opcoes(options: CookieOptions, lembrar: boolean) {
  return {
    ...options, httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const, path: '/',
    maxAge: options.maxAge === 0 ? 0 : lembrar ? 7 * 86400 : undefined,
  };
}

export const banco = cache(async (lembrar = false) => {
  const jar = await cookies();
  return createServerClient(url, chave, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(items) {
        // O proxy renova a sessão antes da renderização dos Server Components.
        for (const { name, value, options } of items) {
          jar.set(name, value, opcoes(options, lembrar));
        }
      },
    },
  });
});
