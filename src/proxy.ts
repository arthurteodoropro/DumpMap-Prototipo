import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { chave, opcoes, prazo, url } from './lib/supabase';

export async function proxy(request: NextRequest) {
  const limite = Number(request.cookies.get(prazo)?.value);
  if (!(limite > Date.now())) return NextResponse.next();
  let resposta = NextResponse.next({ request });
  const db = createServerClient(url, chave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items, headers) {
        for (const { name, value } of items) request.cookies.set(name, value);
        resposta = NextResponse.next({ request });
        for (const { name, value, options } of items) {
          resposta.cookies.set(name, value, opcoes(options, request.cookies.get('dumpmap_lembrar')?.value === '1'));
        }
        for (const [key, value] of Object.entries(headers)) resposta.headers.set(key, value);
      },
    },
  });
  await db.auth.getClaims();
  return resposta;
}

export const config = { matcher: ['/((?!_next/|.*\\..*).*)'] };
