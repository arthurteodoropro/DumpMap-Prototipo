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

Em **Caçambas → Cadastrar caçamba**, digite o código ou use **Ler código pela câmera** para preencher o campo. Informe o endereço atual ou selecione **Usar minha localização** para registrar a posição do dispositivo no mapa. O código é único e salvo em maiúsculas. A caçamba começa como **Disponível** na localização informada.

O servidor salva os registros no SQLite em `.dumpmap/frota.sqlite`. Use `DUMPMAP_DB_PATH` para definir outro caminho. Um banco novo começa com a frota vazia. O arquivo fica fora do Git e mantém os cadastros entre reinicializações do servidor.

## Locações

Em **Painel geral → Transportar**, selecione uma caçamba disponível e informe o cliente e o endereço de entrega. Ao salvar, a caçamba passa para **Locada** e o endereço de entrega aparece nos detalhes da locação.

## Acesso e perfis

Copie `.env.example` para `.env.local`, preencha `DUMPMAP_ADMIN_EMAIL` e `DUMPMAP_ADMIN_SENHA` e reinicie o servidor. Use o e-mail e a senha na tela inicial.

- **Administrador** acompanha a frota no painel e no mapa, administra caçambas e funcionários, cria locações e registra movimentações. O painel, a listagem, os detalhes e o mapa atualizam a cada cinco segundos enquanto a aba está visível.
- **Funcionário** entra com o e-mail e a senha inicial cadastrados em **Funcionários**. Em **Meu perfil**, o funcionário consulta seu nome, e-mail e tipo de acesso. Remover o acesso invalida as sessões do funcionário. A conta legada continua disponível para operação quando `DUMPMAP_OPERADOR` contém um e-mail e `DUMPMAP_SENHA` está preenchida.

Para renovar o acesso de um funcionário, remova a conta e cadastre o mesmo e-mail com a nova senha. O login pode exibir um contato de suporte configurado em `DUMPMAP_SUPORTE_EMAIL`.

## Empresas e isolamento dos dados

A conta em `DUMPMAP_ADMIN_EMAIL` é administradora da empresa principal. Defina seu nome em `DUMPMAP_EMPRESA_NOME`. A frota, as locações, o histórico e os funcionários já cadastrados pertencem a essa empresa.

Para cadastrar outra empresa, acrescente uma entrada a `DUMPMAP_EMPRESAS` em `.env.local` e reinicie o servidor:

```dotenv
DUMPMAP_EMPRESAS='[{"id":"empresa-b","nome":"Empresa B","email":"gestora@empresa-b.example","senha":"substitua-esta-senha"}]'
```

Use um e-mail exclusivo para cada conta e mantenha o `id` da empresa estável mesmo se o e-mail administrativo mudar. A nova empresa começa com a frota vazia. Seu administrador cadastra as próprias caçambas e os próprios funcionários pelo painel. Ao entrar, cada funcionário acessa a frota da empresa que o cadastrou.

As contas e sessões ficam no banco principal. A frota, as locações e o histórico de cada empresa adicional ficam em um banco SQLite próprio, no diretório `<caminho-do-banco-principal>.empresas/`. Ao mover ou copiar os dados do ambiente, inclua o banco principal e esse diretório.

## Movimentações

Em **Movimentações**, digite o código da caçamba ou selecione **Ler número pela câmera**. Enquadre apenas os dígitos, como `001` para `CAC-001`. Se mais de uma caçamba terminar com o mesmo número, digite o código completo. O sistema usa a última localização registrada como saída. Informe o próximo endereço, use **Escolher destino no mapa** para marcar o ponto exato ou combine as duas opções. Se for a sede, marque **O destino é a sede**. Ao registrar a saída, a caçamba passa para **Em transporte**. Na confirmação de chegada, o destino se torna a localização atual e usa o GPS anexado à chegada ou, na ausência dele, o ponto marcado na saída.

Quando o destino é a sede, a chegada encerra a locação ativa, se houver, e libera a caçamba como **Disponível**. Nos demais endereços, a chegada registrada pelo funcionário marca a caçamba como **Locada**. A administração pode selecionar outro status quando confirma a chegada. O próximo deslocamento começa no endereço em que a caçamba chegou.

A leitura dos números requer HTTPS ou localhost e permissão de câmera. O reconhecimento é executado no navegador, que baixa os arquivos do Tesseract.js ao abrir o leitor. Para administradores, a opção **Editar informações** permite registrar somente status e localização, com data, hora e GPS opcional. Somente administradores consultam o histórico, que identifica o responsável de cada saída e chegada.

Stack: Next.js App Router, TypeScript, Tailwind, Leaflet e SQLite.

## Mapa de localização

O mapa de ruas usa o [OpenFreeMap](https://openfreemap.org/quick_start/) com MapLibre, sem chave de API. Quando a camada de ruas fica indisponível, o mapa mantém os marcadores, os endereços e os limites geográficos locais do [Natural Earth](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson). Selecione uma caçamba para abrir suas coordenadas no Google Maps.
