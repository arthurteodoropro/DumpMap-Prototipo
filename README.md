# DumpMap — Protótipo SaaS

O DumpMap é um protótipo de gestão de caçambas. O cadastro de equipamentos e a criação de locações já salvam dados no SQLite.

## Rodar no Codespaces ou localmente

Requer Node.js 22.13 ou superior.

```bash
npm install
npm run dev
```

Abra a porta 3000 do Codespaces ou acesse http://localhost:3000.

## Cadastro de caçambas

Em **Caçambas → Cadastrar caçamba**, informe o código, a capacidade, o status inicial e o endereço. Para adicionar um marcador ao mapa, preencha a latitude e a longitude. Após salvar, o cadastro aparece nos detalhes, na listagem e nos totais do painel. O código é único e salvo em maiúsculas.

O servidor salva os registros no SQLite em `.dumpmap/frota.sqlite`. Use `DUMPMAP_DB_PATH` para definir outro caminho. O banco inclui oito equipamentos de exemplo para explorar a interface. O arquivo fica fora do Git e mantém os cadastros entre reinicializações do servidor.

## Locações e agenda

Em **Painel geral → Nova locação**, selecione uma caçamba disponível e informe o cliente, o endereço de entrega e a data prevista de retirada. Ao salvar, a caçamba passa para **Locada** e a retirada aparece no painel. O painel considera a data em São Paulo para identificar atrasos. O endereço de entrega aparece nos detalhes da locação e a posição da caçamba no mapa continua sendo a localização cadastrada do equipamento.

## Escopo atual

O encerramento da locação e a confirmação de entrega e retirada ainda não estão disponíveis. O banco local e a ausência de autenticação limitam esta versão a testes com dados fictícios em um ambiente privado. A evolução para uso compartilhado prevê Supabase Auth, PostgreSQL com isolamento entre empresas e gerenciamento do ciclo completo da locação.

Stack: Next.js App Router, TypeScript, Tailwind, Leaflet e SQLite.
