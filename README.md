# DumpMap — Protótipo SaaS

Interface demonstrativa de gestão de caçambas baseada no mockup de 5 telas.

## Rodar no Codespaces ou localmente

Requer Node.js 20.9 ou superior.

```bash
npm install
npm run dev
```

Abra a porta 3000 do Codespaces (ou http://localhost:3000).

## Páginas implementadas

- `/dashboard`: indicadores e alertas ilustrativos.
- `/cacambas`: filtros e listagem de 8 equipamentos fictícios.
- `/cacambas/CAC-001`: detalhes de um equipamento.
- `/mapa`: mapa interativo Leaflet com coordenadas aproximadas.
- `/cacambas/nova` e `/locacoes/nova`: formulários visuais ainda sem persistência.

## Atenção

**O projeto ainda é apenas um protótipo visual navegável.** Não possui banco, login nem controle de acesso. Os números agregados do dashboard (48 caçambas) replicam o PDF, mas apenas 8 registros de exemplo existem em memória; horários de dezembro de 2026 são fixos. As coordenadas não representam GPS real. Não utilizar com dados reais de clientes.

## Próximas etapas

1. Supabase Auth e rotas protegidas.
2. PostgreSQL: organizações, usuários, clientes, caçambas, locações, movimentações e histórico.
3. Isolamento entre empresas com `organization_id` e RLS.
4. CRUD persistente, regras de transição de status e agendamento de retirada.
5. Geocodificação dos endereços, testes automatizados e deploy.

Stack: Next.js App Router + TypeScript + Tailwind + Leaflet.

