// Teste do build de produção com respostas locais do Auth e do PostgREST.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';

const origin = 'http://127.0.0.1:3310';
const user = { id: '00000000-0000-4000-8000-000000000001', email: 'teste@example.org' };
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const exp = Math.floor(Date.now() / 1000) + 3600;
const token = [encode({ alg: 'HS256', typ: 'JWT' }), encode({ sub: user.id, exp }), encode('teste')].join('.');
let perfil = 'admin';
const api = createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');
  const path = req.url.split('?')[0];
  if (path === '/auth/v1/token') {
    res.end(JSON.stringify({ access_token: token, refresh_token: 'teste', expires_in: 3600, token_type: 'bearer', user }));
  } else if (path === '/auth/v1/user') {
    res.end(JSON.stringify(user));
  } else if (path === '/rest/v1/perfis' && req.url.includes('usuario=eq.')) {
    assert.equal(req.headers.authorization, 'Bearer ' + token);
    const conta = { usuario: user.id, email: user.email, perfil, empresa: 'a', empresas: { nome: 'Empresa A' } };
    res.end(JSON.stringify(req.headers.accept.includes('object') ? conta : [conta]));
  } else {
    res.end('[]');
  }
});
api.listen(3311, '127.0.0.1');
await once(api, 'listening');
const app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3310'], {
  env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:3311', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'teste' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
try {
  for await (const chunk of app.stdout.iterator({ destroyOnReturn: false })) {
    if (chunk.toString().includes('Ready')) break;
  }
  const get = (path, cookie = '') => fetch(origin + path, { headers: { cookie }, redirect: 'manual' });
  for (const path of ['/dashboard', '/funcionarios', '/mapa', '/cacambas', '/movimentacoes', '/perfil', '/locacoes/nova']) {
    assert.equal((await get(path)).headers.get('location'), '/login');
  }
  const html = await (await get('/login')).text();
  for (perfil of ['admin', 'funcionario']) {
    const body = new FormData();
    for (const [, name, value] of html.matchAll(/<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/g)) {
      body.set(name, (value ?? '').replaceAll('&quot;', '"'));
    }
    body.set('email', user.email);
    body.set('senha', 'senha-ficticia');
    if (perfil === 'admin') body.set('lembrar', 'on');
    const response = await fetch(origin + '/login', { method: 'POST', headers: { origin }, body, redirect: 'manual' });
    const destino = perfil === 'admin' ? '/dashboard' : '/movimentacoes';
    assert.equal(response.headers.get('location'), destino);
    const cookies = response.headers.getSetCookie();
    const sessao = cookies.find(item => item.includes('auth-token='));
    assert.match(sessao, /HttpOnly/i);
    assert.equal(sessao.includes('Max-Age=604800'), perfil === 'admin');
    const cookie = cookies.map(item => item.split(';')[0]).join('; ');
    assert.equal((await get(destino, cookie)).status, 200);
    assert.match(await (await get('/perfil', cookie)).text(), /Empresa A/);
    if (perfil === 'funcionario') {
      assert.equal((await get('/funcionarios', cookie)).headers.get('location'), '/movimentacoes');
    }
  }
  console.log('Login, cookies e permissões validados.');
} finally {
  app.kill();
  api.close();
}
