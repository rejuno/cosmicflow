# 🌌 CosmicDay

Um painel sobre o céu: a imagem do dia da NASA, o mapa das estrelas do seu lugar, a fase da Lua e a astronauta do dia.

**[Abrir o CosmicDay](https://cosmicflow-eta.vercel.app)** · [Reportar um problema](https://www.linkedin.com/in/renatajnovais/)

> O servidor usa um plano gratuito e pode demorar um pouco para responder na primeira visita.

## 🌠 Próxima fase: Trilha Celeste

O CosmicDay está virando a **Trilha Celeste**, o site e o sistema de uma agência **fictícia** de passeios para ver estrelas.

- **[Abrir a demonstração](https://trilha-celeste.vercel.app)**: entre como cliente, dona ou guia. A cópia é só sua, então mexa à vontade.
- **[Como foi feito](https://trilha-celeste.vercel.app/#/bastidores)**: as decisões técnicas e as regras com testes.
- **[Testar no seu computador](demo/README.md)**: sem instalar dependências.

Na demonstração, tudo roda no navegador, com dados de exemplo. A versão com banco de dados está em construção.

### Documentos do projeto

| Documento | O que responde |
|---|---|
| [O produto](docs/produto.md) | Quem usa, qual problema resolve e o que não vamos fazer |
| [As regras](docs/regras.md) | As 17 regras, em frases que dá para testar |
| [O modelo de dados](docs/modelo-de-dados.md) | As tabelas e o que o banco garante |
| [Segurança](docs/seguranca.md) | Os riscos, as proteções que existem e as planejadas |
| [Decisão: uma agência só](docs/decisoes/0001-uma-agencia-so.md) | Por que o sistema não atende várias agências |
| [Decisão: TypeScript direto no Node](docs/decisoes/0002-typescript-direto-no-node.md) | Por que o backend não tem etapa de build |
| [Decisão: a nota do céu](docs/decisoes/0003-nota-do-ceu.md) | Como a nota é calculada e o que fica de fora |
| [Decisão: PostgreSQL com Prisma](docs/decisoes/0004-postgresql-com-prisma.md) | Por que as regras importantes ficam também no banco |

## 🚀 O que o CosmicDay faz

- **Imagem do dia:** a imagem astronômica do dia da NASA, com a explicação.
- **Calendário:** a imagem de uma data especial, desde 1995.
- **Céu local:** o mapa das estrelas do lugar onde você está, se você permitir o acesso à localização.
- **Lua:** a fase e a parte iluminada, calculadas pelo próprio servidor.
- **Astronauta do dia:** uma mulher astronauta diferente a cada dia, a mesma para todos os visitantes.
- **Quatro idiomas:** a explicação da imagem aparece em português, inglês, espanhol ou japonês, conforme o navegador.
- **Nota do céu:** a API dá uma nota de 0 a 10 para cada noite, com base nas nuvens e na Lua. Será usada na Trilha Celeste.

## 🛠️ Tecnologias

| Parte | O que usa |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router e TanStack Query |
| Backend | Node.js 24, TypeScript, Express 5, Zod, Helmet e limite de pedidos por IP |
| Testes | Vitest, Testing Library, MSW e Supertest |
| Publicação | Vercel (frontend), Render (backend) e GitHub Actions (testes a cada PR) |

### De onde vêm os dados

| Fonte | Para que serve | Precisa de chave? |
|---|---|:---:|
| [NASA](https://science.nasa.gov) | Imagem do dia | Não |
| [AstronomyAPI](https://astronomyapi.com) | Mapa das estrelas | Sim |
| [MET Norway](https://docs.api.met.no/) | Previsão de nuvens | Não |
| [Wikidata](https://www.wikidata.org) | Astronautas | Não |
| Google Apps Script | Tradução dos textos | Sim |
| [SunCalc](https://github.com/mourner/suncalc) | Lua e horário da noite, calculados no servidor | Não |

### Como o código se organiza

```text
navegador → frontend → backend → serviços de fora
```

O navegador nunca fala direto com um serviço que usa chave. O backend faz isso, valida cada pedido e guarda respostas em cache. Se um serviço falha, o site tenta uma alternativa ou mostra um aviso.

## ⚙️ Rodar no seu computador

Você precisa do [Node.js](https://nodejs.org/) 24 e de dois terminais.

### 1. Backend

```bash
git clone https://github.com/rejuno/cosmicflow.git
cd cosmicflow/backend
npm install
cp .env.example .env
npm run dev
```

Ele abre em `http://localhost:3000`. Para conferir, acesse `http://localhost:3000/health`: deve aparecer `{"status":"ok"}`.

### 2. Frontend

Em outro terminal, na pasta `cosmicflow`:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

O site abre em `http://localhost:5173`.

### 3. Suas chaves

As chaves são **suas** e ficam só no arquivo `backend/.env`, que não vai para o Git. **As duas são opcionais:** sem elas, o resto do site funciona.

| Variável | Para que serve | Sem ela |
|---|---|---|
| `ASTRONOMY_API_KEY` | Mapa das estrelas. Crie em [astronomyapi.com](https://astronomyapi.com). | O mapa mostra um aviso de erro |
| `TRANSLATE_SCRIPT_URL` | Tradução, com um script seu no [Google Apps Script](https://script.google.com). | O texto aparece em inglês |
| `ALLOWED_ORIGINS` | Sites que podem usar a API. Já vem preenchida. | O navegador bloqueia as respostas |

Depois de mudar o `.env`, pare o backend com `Ctrl + C` e inicie de novo.

### 4. Testes

```bash
npm test
```

O comando funciona dentro de `backend`, `frontend` e `demo`.

### 5. Banco de dados (opcional por enquanto)

O site ainda não usa o banco: ele é a base da Trilha Celeste. Para experimentar, abra o [Docker Desktop](https://www.docker.com/products/docker-desktop/) e rode na pasta `backend`:

```bash
npm run db:up
npm run db:setup
npm run test:db
```

O primeiro comando liga o PostgreSQL, o segundo cria as tabelas com dados de exemplo, e o terceiro prova que o banco recusa o que é impossível. Para apagar e recriar tudo, use `npm run db:reset`.

### Se algo der errado

| O que aparece | O que fazer |
|---|---|
| `EADDRINUSE` | A porta já está em uso. Feche o outro programa ou terminal que a ocupa. |
| O site abre, mas os dados não carregam | Veja se o backend está rodando e se `frontend/.env` aponta para `http://localhost:3000`. |
| Só o mapa das estrelas falha | Confira a `ASTRONOMY_API_KEY`. Ela começa com `Basic `. |

## 🎨 Visual

Tema claro e escuro, com as fontes Cinzel e Cormorant.

| Cor | Código |
|---|---|
| Roxo principal | `#332062` |
| Cinza claro | `#F4F4F4` |
| Destaque no tema claro | `#A8DCEC` |
| Destaque no tema escuro | `#C6D5F2` |

## 🤖 Uso de IA

O projeto usa IA (Claude Code) como apoio. As instruções que ela segue estão em [CLAUDE.md](CLAUDE.md), e as decisões ficam registradas em `docs/`.

## 📝 Licença

O código está sob a licença MIT. As fotos têm licenças próprias, listadas nos [créditos da demonstração](https://trilha-celeste.vercel.app/#/bastidores#creditos).
