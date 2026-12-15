# DumpMap

Gestão de caçambas com Next.js, Supabase Auth e PostgreSQL. A instalação começa vazia, sem importar dados locais.

## Configuração e deploy

1. Use Node.js 22 e execute `npm ci`. Copie `.env.example` para `.env.local` e preencha as chaves do projeto. Mantenha `SUPABASE_SECRET_KEY` exclusivamente no servidor. Ela permite criar e excluir usuários no Auth. A aplicação usa a chave publicável e a sessão do usuário para as consultas e operações de frota.
2. A migration em `supabase/migrations` já foi aplicada a `elptkmgnupulddgvpcrh`. Em outro projeto vazio, use `supabase link --project-ref <ref>` e `supabase db push`. Mantenha o schema `dumpmap` fora dos schemas expostos pela Data API.
3. Habilite login por e-mail e senha. Desative o cadastro público no Supabase Auth para reservar o provisionamento à administração. Usuários sem perfil não têm acesso aos dados.
4. Na Vercel, configure as variáveis do exemplo em **dumpmap-prototipo → Settings → Environment Variables** para Preview e Production. Marque a chave secreta como Sensitive. Use o preset Next.js, diretório raiz e `npm run build`. Publique apenas previews de código confiável com acesso a segredos. Prefira um projeto separado para testes com dados persistentes.
5. Execute `npm run dev` e abra http://localhost:3000. O contato de suporte é opcional.

## Primeira empresa

No painel Authentication, crie e confirme o usuário administrador. Substitua o UUID e os nomes abaixo e execute no SQL Editor do projeto. O comando cria a empresa somente se o usuário existir. Repita para cada empresa com uma conta diferente.

```sql
with conta as (
  select id,email from auth.users where id = '<UUID_DO_USUARIO>'::uuid
), nova as (
  insert into public.empresas(nome) select 'Nome da empresa' from conta returning id
)
insert into public.perfis(usuario,empresa,nome,email,perfil)
select conta.id,nova.id,'Nome do administrador',conta.email,'admin'
from conta cross join nova returning usuario,empresa;
```

O administrador mantém a equipe em **Funcionários**. O Auth cria a conta e o trigger valida o administrador e vincula o perfil na mesma transação. Remover um funcionário exclui a conta do Auth e seu perfil. O histórico mantém o nome e o e-mail registrados. Cada conta pertence a uma única empresa.

As políticas RLS liberam o painel e o histórico para administradores da empresa. Funcionários consultam equipamentos por código ou número e registram saídas e chegadas. As funções internas usam `auth.uid()` para resolver empresa e permissões. Cada alteração bloqueia a linha da caçamba até o fim da transação.

## Verificação

Para testar login e permissões com Auth e PostgREST simulados, gere um build local sem variáveis NEXT_PUBLIC_SUPABASE_* definidas no ambiente ou em arquivos .env e execute `node tests/auth.mjs`. O teste usa as portas locais 3310 e 3311.

Execute `npm run lint`, `npx tsc --noEmit` e `npm run build`. Execute `supabase/tests/fluxos.sql` como postgres no SQL Editor em uma única chamada. O teste cria identidades temporárias, alterna para o papel authenticated e termina com rollback. Verifica isolamento entre empresas, permissões, renomeação, arquivamento, locação, deslocamento e reversão de falhas.

## Cadastro de caçambas

Em **Caçambas → Cadastrar caçamba**, digite o código ou use **Ler código pela câmera** para preencher o campo. Informe o endereço atual ou selecione **Usar minha localização** para registrar a posição do dispositivo no mapa. O código é único e salvo em maiúsculas. A caçamba começa como **Disponível** na localização informada.

## Locações

Em **Painel geral → Transportar**, selecione uma caçamba disponível e informe o cliente e o endereço de entrega. Ao salvar, a caçamba passa para **Locada** e o endereço de entrega aparece nos detalhes da locação.

## Movimentações

Em **Movimentações**, digite o código da caçamba ou selecione **Ler número pela câmera**. Enquadre apenas os dígitos, como `001` para `CAC-001`. Se mais de uma caçamba terminar com o mesmo número, digite o código completo. O sistema usa a última localização registrada como saída. Informe o próximo endereço, use **Escolher destino no mapa** para marcar o ponto exato ou combine as duas opções. Se for a sede, marque **O destino é a sede**. Ao registrar a saída, a caçamba passa para **Em transporte**. Na confirmação de chegada, o destino se torna a localização atual e usa o GPS anexado à chegada ou, na ausência dele, o ponto marcado na saída.

Quando o destino é a sede, a chegada encerra a locação ativa, se houver, e libera a caçamba como **Disponível**. Nos demais endereços, a chegada registrada pelo funcionário marca a caçamba como **Locada**. A administração pode selecionar outro status quando confirma a chegada. O próximo deslocamento começa no endereço em que a caçamba chegou.

A leitura dos números requer HTTPS ou localhost e permissão de câmera. O reconhecimento é executado no navegador, que baixa os arquivos do Tesseract.js ao abrir o leitor. Para administradores, a opção **Editar informações** permite registrar somente status e localização, com data, hora e GPS opcional. Somente administradores consultam o histórico, que identifica o responsável de cada saída e chegada.

## Mapa de localização

O mapa de ruas usa o [OpenFreeMap](https://openfreemap.org/quick_start/) com MapLibre, sem chave de API. Quando a camada de ruas fica indisponível, o mapa mantém os marcadores, os endereços e os limites geográficos locais do [Natural Earth](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson). Selecione uma caçamba para abrir suas coordenadas no Google Maps.
