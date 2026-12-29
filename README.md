# 🔭 Trilha Celeste

Site e sistema de uma agência **fictícia** de passeios para ver estrelas. A pessoa vê a nota do céu de cada noite, reserva e acompanha a viagem.

O projeto começou como o **CosmicDay**, um painel de astronomia, e virou um produto completo: site, servidor e banco de dados.

**[Abrir a Trilha Celeste](https://cosmicflow-eta.vercel.app)** · [Ver como era o CosmicDay](https://cosmicflow-eta.vercel.app/cosmicday) · [Falar comigo](https://www.linkedin.com/in/renatajnovais/)

## ✨ Antes e depois

| Antes: CosmicDay, fevereiro de 2026 | Depois: Trilha Celeste, dezembro de 2026 |
|---|---|
| ![Painel do CosmicDay, com a imagem do dia, o calendário, a Lua e o mapa das estrelas](docs/imagens/antes-cosmicday.webp) | ![Início da Trilha Celeste: céu roxo sobre montanhas, com o título Acima das nuvens, o céu inteiro](docs/imagens/depois-trilha-celeste.webp) |
| Um painel que mostra dados de astronomia | Um sistema com contas, reservas e regras de negócio |

**Vídeo do antes: CosmicDay** (24 segundos, sem som)

https://github.com/user-attachments/assets/d4ec456b-26d7-431b-89b3-0368293723f9

**Vídeo do depois: Trilha Celeste** (2 minutos e 20 segundos, sem som)

https://github.com/user-attachments/assets/b32f233e-a166-4ce4-a898-34d6accd8703

O vídeo do depois foi gravado na [demonstração](https://trilha-celeste.vercel.app), com dados de exemplo. Ela mostra o sistema inteiro planejado: site, cliente, dona e guia. A versão com banco de dados já tem as três áreas.

## 🌙 O problema

Um passeio para ver estrelas depende do céu, e o céu muda. Quem reserva não sabe se a noite vai estar aberta, e a agência só descobre o problema em cima da hora.

A Trilha Celeste dá uma **nota de 0 a 10** para cada noite, com base nas nuvens e na Lua durante as horas escuras. Ela aparece a partir de 7 dias antes, na hora de escolher, e continua na área do cliente até o passeio.

## 📸 As telas

| Escolher pela nota do céu | Montar a reserva |
|---|---|
| ![Lista das próximas saídas, com data, nota do céu, fase da Lua, preço e vagas](docs/imagens/proximas-saidas.webp) | ![Página de um passeio, com a escolha do grupo e da noite, e o total](docs/imagens/escolher-a-noite.webp) |
| **Acompanhar a viagem** | **Ler os e-mails da agência** |
| ![Área do cliente, com a próxima viagem, a nota do céu, o calendário e o que falta preparar](docs/imagens/area-do-cliente.webp) | ![Tela Mensagens, com o e-mail de confirmação da reserva](docs/imagens/mensagens.webp) |

**No celular**

<p>
  <img src="docs/imagens/celular-escolher-a-noite.webp" width="30%" alt="Escolha da noite no celular">
  <img src="docs/imagens/celular-comprovante.webp" width="30%" alt="Comprovante da reserva no celular, com o código">
  <img src="docs/imagens/celular-viagem.webp" width="30%" alt="Página da viagem no celular">
</p>

Os nomes, as reservas e as notas destas telas são de exemplo.

## 🧭 O que já funciona

| Parte | Situação |
|---|---|
| Site: início, passeios e reserva | ✅ Pronto, com servidor e banco |
| Conta: cadastro, entrada, troca de senha e código do celular | ✅ Pronto |
| Privacidade: ver, corrigir, baixar e apagar os próprios dados | ✅ Pronto |
| Área do cliente: viagens, previsão, cancelamento e mensagens | ✅ Pronta |
| E-mails | ✅ Chegam a uma caixa de teste, no computador. No site no ar, o envio ainda não está ligado |
| Área do guia: grupo, roteiro, material, relatório, folgas e trocas | ✅ Pronta. A chegada funciona sem sinal, e a tela tem luz vermelha |
| Área da dona | ✅ Pronta. Ela tem a visão geral e a agenda, abre, muda e cancela noites, remarca um grupo inteiro, cuida das reservas e dos clientes, registra pagamento e presença, reserva por alguém, baixa planilhas, muda preços, cuida da equipe, recebe alertas de céu ruim, acompanha o financeiro e consulta quem mudou o quê |

A [demonstração](https://trilha-celeste.vercel.app) mostra **todas** as telas planejadas, mas roda só no navegador, com dados de exemplo. Entre como cliente, dona ou guia: a cópia é só sua. A versão com servidor e banco é a deste repositório, e dá para [rodar no seu computador](#1-instale).

## 🏗️ Como as partes conversam

```mermaid
flowchart LR
  pessoa(["Pessoa<br>no navegador"])
  site["Site<br>React, na Vercel"]
  api["Servidor<br>Node.js e Express, no Render"]
  banco[("Banco<br>PostgreSQL, no Neon")]
  previsao["Previsão de nuvens<br>MET Norway"]
  ceu["Dados do céu<br>NASA, Wikidata, AstronomyAPI"]
  email["Caixa de e-mails de teste<br>Mailpit, só no computador"]

  pessoa --> site
  site -->|"pedidos"| api
  api -->|"contas, noites e reservas"| banco
  api -->|"nota do céu"| previsao
  api -->|"CosmicDay"| ceu
  api -.->|"depois da resposta"| email
```

- **O navegador nunca usa uma chave.** Só o servidor fala com os serviços que pedem uma.
- **As regras ficam no servidor.** A tela orienta, o servidor decide, e o banco recusa o impossível.
- **Um serviço de fora pode falhar.** Sem a previsão, a reserva continua funcionando, só que sem a nota.
- **O e-mail não atrasa a reserva.** Ele é gravado junto com ela e enviado depois.

Dentro do servidor, cada pedido passa por camadas:

```mermaid
flowchart LR
  rota["routes<br>recebe e valida"] --> servico["services<br>junta as partes"]
  servico --> dominio["domain<br>regras puras"]
  servico --> lib["lib<br>banco e serviços de fora"]
```

## 🔎 Para quem está avaliando

| O que procurar | Como foi feito | Onde ver |
|---|---|---|
| **Back-end estruturado** | Quatro camadas: a rota recebe o pedido, o serviço junta as partes, o domínio guarda as regras puras, e a `lib` fala com o banco e com os serviços de fora. | [`backend/src`](backend/src) · uma reserva: [rota](backend/src/routes/bookings.ts), [serviço](backend/src/services/bookings.ts), [regra](backend/src/domain/bookings.ts), [banco](backend/src/lib/bookings.ts) |
| **Migrations** | Cada mudança do banco é um arquivo SQL no histórico, aplicado na publicação. O CI falha se o esquema mudar sem a migração. | [`migrations`](backend/prisma/migrations) · [`schema.prisma`](backend/prisma/schema.prisma) |
| **Documentação da API** | O OpenAPI sai dos mesmos esquemas que conferem os pedidos, para não ficar diferente do código. | [A API](docs/api.md) · [`openapi.ts`](backend/src/openapi.ts) |
| **Validação dos dados** | O servidor confere cada pedido com Zod, e o banco recusa valores impossíveis com restrições `CHECK` e chaves estrangeiras. | [`schemas`](backend/src/schemas) · [regras do banco, com testes](backend/tests/db/rules.test.ts) |
| **Testes** | De unidade, da API, das telas e com PostgreSQL de verdade. Um deles faz 20 pedidos ao mesmo tempo para a última vaga: só 1 consegue. Um robô reserva e cancela no Chrome, no computador e no celular, e confere a acessibilidade. | [Unidade](backend/tests/unit) · [API](backend/tests/integration) · [banco](backend/tests/db) · [a última vaga](backend/tests/db/bookings.test.ts) · [ponta a ponta](frontend/e2e) · [CI](.github/workflows/ci.yml) |
| **Segurança** | Permissões em um lugar só, código do celular para a dona e uma lista do que ainda falta. | [Segurança](docs/seguranca.md) · [`permissions.ts`](backend/src/domain/permissions.ts) |

### Documentos do projeto

| Documento | O que responde |
|---|---|
| [O produto](docs/produto.md) | Quem usa, qual problema resolve e o que não vamos fazer |
| [As regras](docs/regras.md) | As 25 regras, em frases que dá para testar |
| [O modelo de dados](docs/modelo-de-dados.md) | As tabelas e o que o banco garante |
| [A API](docs/api.md) | Como pedir os passeios, as noites, as reservas e a nota do céu |
| [Segurança](docs/seguranca.md) | Os riscos, os 10 itens do OWASP, como recuperar o banco e o que ainda falta |
| [Usar na sua empresa](docs/usar-na-sua-empresa.md) | O que trocar para o sistema virar o da sua agência |

<details>
<summary><b>As 26 decisões técnicas</b>, com o problema, as opções e o que se perde</summary>

| Decisão | O que explica |
|---|---|
| [Uma agência só](docs/decisoes/0001-uma-agencia-so.md) | Por que o sistema não atende várias agências |
| [TypeScript direto no Node](docs/decisoes/0002-typescript-direto-no-node.md) | Por que o backend não tem etapa de build |
| [A nota do céu](docs/decisoes/0003-nota-do-ceu.md) | Como a nota é calculada e o que fica de fora |
| [PostgreSQL com Prisma](docs/decisoes/0004-postgresql-com-prisma.md) | Por que as regras importantes ficam também no banco |
| [Banco no Neon](docs/decisoes/0005-banco-no-neon.md) | Onde o banco fica na internet e como ele é atualizado |
| [A previsão é um extra](docs/decisoes/0006-previsao-e-um-extra.md) | Por que a lista de noites funciona mesmo sem a previsão |
| [Páginas geradas na publicação](docs/decisoes/0007-paginas-geradas-na-publicacao.md) | Por que o site público chega pronto, sem esperar o JavaScript |
| [Cenas 3D e fotos](docs/decisoes/0008-cenas-3d-e-fotos.md) | Como o 3D entra sem travar a página, e de onde vêm as fotos |
| [Noites que se renovam](docs/decisoes/0009-noites-que-se-renovam.md) | Como a agenda de exemplo nunca fica vazia |
| [Login](docs/decisoes/0010-login.md) | Por que usar o Better Auth, e só com as nossas rotas |
| [Código do celular](docs/decisoes/0011-codigo-do-celular.md) | Por que a senha da dona não basta |
| [Cópia particular](docs/decisoes/0012-demonstracao-com-copia-particular.md) | Como cada visitante da demonstração tem os próprios dados |
| [A última vaga](docs/decisoes/0013-a-ultima-vaga.md) | O que acontece quando duas pessoas reservam ao mesmo tempo |
| [Caixa de saída](docs/decisoes/0014-caixa-de-saida.md) | Por que um e-mail que falha não atrapalha a reserva |
| [Links por e-mail](docs/decisoes/0015-links-por-e-mail.md) | Como trocar a senha sem guardar o link secreto |
| [Testes de ponta a ponta](docs/decisoes/0016-testes-de-ponta-a-ponta.md) | Como um robô confere a reserva inteira a cada mudança |
| [Número de cada pedido](docs/decisoes/0017-numero-de-cada-pedido.md) | Como achar, no registro, o erro que alguém viu na tela |
| [Registro de mudanças](docs/decisoes/0018-registro-de-mudancas.md) | Como saber quem mudou o quê, sem ninguém poder apagar |
| [Pagamento não se apaga](docs/decisoes/0019-pagamento-nao-se-apaga.md) | Como corrigir um pagamento errado sem o dinheiro sumir da história |
| [Remarcar por link](docs/decisoes/0020-remarcar-por-link.md) | Como mover um grupo inteiro sem deixar ninguém no meio do caminho |
| [O vigia do céu](docs/decisoes/0021-vigia-do-ceu.md) | Como uma tarefa agendada pode rodar duas vezes sem repetir avisos |
| [O guia em campo](docs/decisoes/0022-o-guia-em-campo.md) | Como marcar uma chegada sem internet, sem perder nem repetir nada |
| [Medir antes de otimizar](docs/decisoes/0023-medir-antes-de-otimizar.md) | O que 100 mil reservas mostraram: a tela lenta era outra. De 51 ms para 5,6 ms |
| [Idioma no endereço](docs/decisoes/0024-idioma-no-endereco.md) | Como o site tem português e inglês sem uma biblioteca de tradução |
| [Apagar sem perder o caixa](docs/decisoes/0025-apagar-sem-perder-o-caixa.md) | Como apagar os dados de alguém sem mudar o financeiro |
| [A Trilha Celeste no início](docs/decisoes/0026-trilha-celeste-no-inicio.md) | Como trocar a página inicial sem quebrar nenhum link |
| [Enfeite depois do primeiro gesto](docs/decisoes/0027-enfeite-depois-do-primeiro-gesto.md) | Como manter o 3D sem travar a chegada no celular |

</details>

## 🛠️ Tecnologias

| Parte | O que usa |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router e TanStack Query |
| Backend | Node.js 24, TypeScript, Express 5, Zod, Helmet e limite de pedidos por IP |
| Banco | PostgreSQL 18 e Prisma 7, a base da Trilha Celeste |
| Testes | Vitest, Testing Library, MSW, Supertest, Playwright e axe |
| Publicação | Vercel (frontend), Render (backend), Neon (banco) e GitHub Actions (testes a cada PR) |

### De onde vêm os dados

| Fonte | Para que serve | Precisa de chave? |
|---|---|:---:|
| [NASA](https://science.nasa.gov) | Imagem do dia | Não |
| [AstronomyAPI](https://astronomyapi.com) | Mapa das estrelas | Sim |
| [MET Norway](https://docs.api.met.no/) | Previsão de nuvens | Não |
| [Wikidata](https://www.wikidata.org) | Astronautas | Não |
| Google Apps Script | Tradução dos textos | Sim |
| [SunCalc](https://github.com/mourner/suncalc) | Lua e horário da noite, calculados no servidor | Não |

## ⚙️ Rodar no seu computador

Tudo roda com o **seu** banco e as **suas** chaves. Nada se conecta ao site no ar.

### 1. Instale

- [Node.js](https://nodejs.org/) 24
- [Git](https://git-scm.com/downloads)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), para o banco de dados e os e-mails de teste. Abra-o e espere ele terminar de ligar.

> Não quer usar o Docker? Veja [Banco sem Docker](#banco-sem-docker).

### 2. Backend e banco

```bash
git clone https://github.com/rejuno/cosmicflow.git
cd cosmicflow/backend
npm install
cp .env.example .env
npm run db:up
npm run db:setup
npm run dev
```

O `db:up` liga o PostgreSQL e o Mailpit, e o `db:setup` cria as tabelas com dados de exemplo.

A API abre em `http://localhost:3000`. Para conferir, acesse `http://localhost:3000/health`: deve aparecer `{"status":"ok"}`.

### 3. Frontend

Em outro terminal, na pasta `cosmicflow`:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

O site abre em `http://localhost:5173`.

### 4. Confira

Em outro terminal, na pasta `backend`:

```bash
npm run check
```

Ele diz o que falta e como resolver, **sem mostrar suas chaves**.

### 5. Veja os e-mails

Crie uma conta no site, reserve um passeio e abra `http://localhost:8025`. O e-mail de confirmação estará lá.

Quem guarda os e-mails é o [Mailpit](https://mailpit.axllent.org), uma caixa de entrada de teste. Ele é gratuito, já vem ligado pelo `db:up` e não pede conta nem senha. **Nenhum e-mail sai do seu computador**, então qualquer endereço serve.

Na demonstração do site, os e-mails aparecem só na tela **Mensagens** da conta.

### 6. O arquivo `.env`

O `backend/.env` fica só no seu computador e não vai para o Git. Os dois primeiros campos já vêm prontos.

| Variável | Para que serve | Obrigatória? |
|---|---|---|
| `DATABASE_URL` | Endereço do seu banco. | Sim, para a Trilha Celeste. O CosmicDay ainda abre sem ela. |
| `ALLOWED_ORIGINS` | Sites que podem usar a API. | Sim. Sem ela, o navegador bloqueia as respostas. |
| `BETTER_AUTH_SECRET` | Chave que assina o login. O `.env.example` mostra como criar a sua. | Sim, para entrar em uma conta. O resto abre sem ela. |
| `MAILPIT_URL` | Endereço do Mailpit. Já vem preenchido. | Não. Sem ela, os e-mails só aparecem em Mensagens, na conta. |
| `JOB_SECRET` | Segredo do robô que confere o céu todo dia. | Não. Sem ela, a dona confere pela tela Céu e alertas. |
| `ASTRONOMY_API_KEY` | Mapa das estrelas. Crie em [astronomyapi.com](https://astronomyapi.com). | Não. O mapa mostra um aviso de erro. |
| `TRANSLATE_SCRIPT_URL` | Tradução, com um script seu no [Google Apps Script](https://script.google.com). | Não. O texto aparece em inglês. |

Depois de mudar o `.env`, pare o backend com `Ctrl + C` e inicie de novo.

### Banco sem Docker

Crie um projeto grátis no [Neon](https://neon.com), com PostgreSQL 18. Copie o endereço com a opção **Connection pooling** desligada e cole em `DATABASE_URL`. Depois rode `npm run db:setup`. O `db:up` não é necessário. Deixe `MAILPIT_URL` vazio: os e-mails aparecem em Mensagens, na conta.

### Testes

O `npm test` funciona dentro de `backend`, `frontend` e `demo`, sem banco. Os testes do banco usam o Docker: na pasta `backend`, rode `npm run test:db`.

Para ver o robô usar o site inteiro, com o Docker ligado e o Chrome instalado, rode na pasta `frontend`:

```bash
npm run test:e2e
```

Ele cria um banco só para isso. Para assistir passo a passo, use `npm run test:e2e -- --ui`.

Para apagar o banco do Docker e recriar tudo, use `npm run db:reset`.

### Se algo der errado

Comece por `npm run check`. Se não resolver:

| O que aparece | O que fazer |
|---|---|
| `EADDRINUSE` | A porta 3000 ou 5173 já está em uso. Feche o outro programa ou terminal que a ocupa. |
| `port is already allocated` no `db:up` | Outro programa usa a porta 5432 (banco) ou 8025 (e-mails). Feche-o e tente de novo. |
| `failed to connect to the docker API` | O Docker Desktop está fechado ou ainda ligando. |
| `Virtual Machine Platform` ou erro de virtualização, no Windows | Em **Ativar ou desativar recursos do Windows**, marque **Plataforma de Máquina Virtual** e reinicie. |
| O site abre, mas os dados não carregam | Veja se o backend está rodando e se `frontend/.env` aponta para `http://localhost:3000`. |

## 🌌 O CosmicDay

O painel de onde tudo começou continua [no ar](https://cosmicflow-eta.vercel.app/cosmicday). O servidor usa um plano gratuito e pode demorar um pouco na primeira visita.

- **Imagem do dia:** a imagem astronômica do dia da NASA, com a explicação.
- **Calendário:** a imagem de uma data especial, desde 1995.
- **Céu local:** o mapa das estrelas do lugar onde você está, se você permitir o acesso à localização.
- **Lua:** a fase e a parte iluminada, calculadas pelo próprio servidor.
- **Astronauta do dia:** uma mulher astronauta diferente a cada dia, a mesma para todos os visitantes.
- **Quatro idiomas:** a explicação da imagem aparece em português, inglês, espanhol ou japonês, conforme o navegador.
- **Nota do céu:** a API dá uma nota de 0 a 10 para cada noite, com base nas nuvens e na Lua. É a mesma da Trilha Celeste.

**Visual:** tema claro e escuro, com as fontes Cinzel e Cormorant.

| Cor | Código |
|---|---|
| Roxo principal | `#332062` |
| Cinza claro | `#F4F4F4` |
| Destaque no tema claro | `#A8DCEC` |
| Destaque no tema escuro | `#C6D5F2` |

## 🤖 Uso de IA

O projeto usa IA (Claude Code) como apoio. As instruções que ela segue estão em [CLAUDE.md](CLAUDE.md), e as decisões ficam registradas em `docs/`.

## 📝 Licença

O código está sob a [licença MIT](LICENSE): pode usar e mudar, mantendo o aviso de autoria. Ela não vale para as fotos, que têm licenças próprias, listadas nos [créditos da demonstração](https://trilha-celeste.vercel.app/#/bastidores#creditos). Algumas aparecem nos prints.
