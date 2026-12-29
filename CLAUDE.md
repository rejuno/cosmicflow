# Instruções do projeto para a IA

## O que é

A **Trilha Celeste**: site e sistema de uma agência fictícia de passeios para ver estrelas. Nasceu do **CosmicDay**, um painel de astronomia que continua em `/cosmicday`.
Antes de mudar uma regra, leia:

- `docs/produto.md`: quem usa e o que não vamos fazer
- `docs/regras.md`: as regras, em frases testáveis
- `docs/modelo-de-dados.md`: o desenho do banco (as tabelas que já existem estão em `backend/prisma`)
- `docs/seguranca.md`: riscos, proteções e o que ainda falta
- `docs/decisoes/`: o que já foi decidido e por quê

## Pastas

| Pasta | O que é | Como vai para o ar |
|---|---|---|
| `backend/` | API em Node.js e Express 5, em TypeScript | Render, pela `main` |
| `frontend/` | React 19, TypeScript, Vite e Tailwind | Vercel, pela `main` |
| `demo/` | Demonstração da Trilha Celeste, sem dependências | Vercel, só pelo comando `npx vercel --cwd demo --prod` |

A demonstração é referência de tela e de regra. Não copie o código dela para o projeto real: nela tudo roda no navegador.

## Comandos

Rode dentro da pasta indicada.

| Pasta | Rodar | Conferir antes do PR |
|---|---|---|
| `backend` | `npm run dev` | `npm run lint`, `npm run typecheck`, `npm test`, `npm run format:check` |
| `frontend` | `npm run dev` | `npm run lint`, `npm run typecheck`, `npm test`, `npm run format:check`, `npm run build` |
| `demo` | `npm start` | `npm test` |

No Windows, o `format:check` pode reclamar só do fim de linha (CRLF). Para conferir de verdade, use `npx prettier --check . --end-of-line auto`.

## Camadas do backend

`routes` → `services` → `domain` e `lib`

- `routes`: recebe o pedido e valida a entrada com Zod.
- `schemas`: o formato dos pedidos e das respostas, em Zod. A documentação (`src/openapi.ts`) sai deles: rota nova na `/v1` entra lá e em `docs/api.md`.
- `services`: junta as partes e cuida do cache. Não conhece o Express.
- `domain`: regra pura, sem internet, sem banco e sem relógio.
- `lib`: conversa com serviços de fora e com o banco.

Registro ([decisão 0017](docs/decisoes/0017-numero-de-cada-pedido.md)): use `log`, de `src/lib/log.ts`, nunca `console`. Ele põe o número do pedido em cada linha. Trabalho que continua depois da resposta roda dentro de `outsideRequest`. No site, uma tela que não conseguiu buscar os dados usa `components/agency/LoadError.tsx`, que mostra o código do erro.

O Node 24 roda o TypeScript direto, sem build: os imports terminam em `.ts` e não dá para usar `enum`. O tipo do que chega numa rota sai do esquema do Zod. O servidor pega o banco com `getDb()`, que só conecta no primeiro uso.

Banco: `npm run db:up` liga o PostgreSQL e o Mailpit (Docker) e `npm run db:setup` cria as tabelas e os dados de exemplo. Mudou regra do banco, rode `npm run test:db`. Regra `CHECK` é escrita à mão na migração. Migração que já foi para a `main` não se edita: crie outra. No Render, `npm run build:render` aplica as migrações enquanto a versão antiga ainda atende: não apague nem renomeie, de uma vez, algo que ela usa. O `/health` não consulta o banco, de propósito. As noites de exemplo se renovam sozinhas no primeiro pedido do dia ([decisão 0009](docs/decisoes/0009-noites-que-se-renovam.md)). `npm run check` confere a configuração.

Demonstração ([decisão 0012](docs/decisoes/0012-demonstracao-com-copia-particular.md)): passeio, noite e pessoa pertencem a uma cópia (`workspace_id`). Rotas e serviços consultam com `workspaceDb(res.locals.workspaceId)`, de `src/lib/workspaces.ts`, nunca com `getDb()`. Tabela nova da agência ganha a coluna, a chave estrangeira junto com a cópia, um lugar em `WorkspaceDb` e um teste em `tests/db/demo.test.ts`. Pessoa de exemplo entra em `src/domain/sampleData.ts`, com e-mail `.example`.

Vagas ([decisão 0013](docs/decisoes/0013-a-ultima-vaga.md)): o que ocupa ou libera vaga, ou muda o total de vagas, usa `inTransaction` e chama `lockNight` antes de qualquer leitura. Vagas livres são sempre calculadas, nunca guardadas. Previsão se busca antes da transação, nunca com a noite trancada. Quem diz se dá para cancelar é `cancelAnswer` (`src/domain/bookings.ts`): a tela só mostra a resposta. No site, `useToursQuery` e `useNextNightsQuery` já escolhem a cópia certa. A noite escolhida viaja no endereço pela data (`src/lib/bookingChoice.ts`), nunca pelo id: na demonstração, a mesma noite tem outro id.

Área de quem entrou: as telas ficam dentro de `src/layouts/AccountLayout.tsx`, que cuida do menu, do login e da faixa da demonstração, e recebem a pessoa por `useAccount`. As peças comuns (tela, foto, abas, cartões) estão em `src/styles/system.css`: use-as também nas telas da dona e do guia. O botão de cancelar aparece conforme `cancellation`, que vem do servidor. As telas da agência ficam em `src/pages/Office`, com `OfficePage`; quem pode vê-las sai de `runsAgency` (`src/hooks/agenda.ts`), e o menu (`OFFICE`) só ganha a tela que já funciona. Janela com formulário usa `OfficeDialog`, que devolve o foco ao botão. Conflito de data quem decide é o índice único do banco, na hora de gravar (`openNights`, em `src/lib/agenda.ts`): não confira antes na tela. A página de uma noite (`LINKS.night`) recebe o id pelo endereço, e o servidor só acha a da mesma cópia. Mudança feita pela dona usa `useOfficeAction` (`src/hooks/agenda.ts`), que atualiza as telas dela e as do site. A reserva manda o preço que a pessoa viu (`seenPriceCents`), e o servidor recusa se ele mudou. O perfil do guia sai de `useGuideProfile` (`src/hooks`), em qualquer tela.

Equipe e registro ([decisão 0018](docs/decisoes/0018-registro-de-mudancas.md)): toda mudança feita pela equipe chama `record` (`src/lib/audit.ts`) com o `db` da mesma transação, e o tipo novo entra em `AuditKind` e em `describeEvent`. Dar uma noite a alguém chama `lockPerson` antes de conferir o acesso; quem também tranca a noite tranca a noite primeiro. A tabela de permissões da tela sai de `listPermissions`: não a copie no site. Convite usa o mesmo link de criar senha, com prazo de 7 dias.

Balcão ([decisão 0019](docs/decisoes/0019-pagamento-nao-se-apaga.md)): reservar tem uma função só, `createBooking` (`src/lib/bookings.ts`), para o site e para a equipe (`staff`). Pagamento não se apaga: desfazer preenche `undone_at`, e toda consulta usa `VALID_PAYMENT`. Em teste, use `clearBookings` (`tests/db/testDb.ts`). Rota que o guia usa só nas noites dele tem `requireNightPermission`, e o serviço confere com `can()` e a noite trancada. No registro, o cliente aparece só pelo código da reserva. Planilha sai sempre de `toCsv` (`src/domain/csv.ts`), que barra fórmulas. Busca de cliente usa `users.search_text`, que o banco preenche. Só a cópia da demonstração tem noites passadas.

Remarcação ([decisão 0020](docs/decisoes/0020-remarcar-por-link.md)): o estado de uma reserva só muda por `nextStatus` (`src/domain/reschedule.ts`). O que mexe em duas noites usa `lockNights`, que as tranca sempre na mesma ordem. Quem cancela uma reserva chama `closeLink` na mesma transação. O código do link sai de `src/lib/linkCode.ts`, na hora do envio: o banco só tem o hash. `night` de uma reserva `choose_date` é a noite cancelada: a tela mostra "a escolher", nunca a data dela. A resposta do cliente é uma peça só, `AnswerOffer`, para a conta e para o link.

Vigia do céu ([decisão 0021](docs/decisoes/0021-vigia-do-ceu.md)): `checkSky` (`src/services/skyWatch.ts`) pode rodar quantas vezes for. Quem barra o aviso repetido é o índice único do banco: tarefa agendada nova segue o mesmo desenho. A rota do robô fica em `/v1/jobs` e usa `requireJobSecret`. Previsão que não respondeu nunca conta como céu ruim. O limite do alerta (`alert_below`) é da equipe; para o cliente vale `isBadSky`. No teste ponta a ponta, toda sexta é nublada (`e2e/fixedForecast.ts`).

Guia em campo ([decisão 0022](docs/decisoes/0022-o-guia-em-campo.md)): as telas ficam em `src/pages/Guide`; a noite usa o mesmo endereço da dona, e `Office/Night.tsx` escolhe a tela pelo papel. A chegada passa sempre por `useArrivals`, que guarda no celular antes de enviar: só o número da reserva e a marca, nunca nome ou telefone. A rota que ela chama precisa aceitar repetição. Pagamento não entra nessa fila. Dar uma noite a alguém confere a folga com a pessoa trancada (`isDayOff`). O motivo da troca nunca vai para o registro. Botão usado durante o passeio tem `big-button`. Cor nova nessas telas precisa funcionar com `.system--red`.

Financeiro ([decisão 0023](docs/decisoes/0023-medir-antes-de-otimizar.md)): as somas são SQL, em `src/lib/finance.ts`, e a regra de cada reserva fica só em `linesSql`. SQL escrito à mão não passa pelo filtro das cópias: ponha `workspace_id` no `WHERE` e em cada `JOIN`. `bookings.paid` é do gatilho do banco: o código só lê. Antes de criar um índice, meça com `npm run measure`, pela função verdadeira. As cores do gráfico (`finance.css`) passaram no teste de daltonismo: cor nova passa também.

Privacidade ([decisão 0025](docs/decisoes/0025-apagar-sem-perder-o-caixa.md)): coluna nova com dado pessoal em `users` entra em `erasedPerson` (`src/domain/privacy.ts`), na regra `CHECK` `users_erased_is_empty` e no arquivo de `downloadData`. Tabela nova com dado pessoal entra em `erasePerson` e, se tiver prazo, em `deleteOldData`. Mudou o que guardamos, quem recebe ou o prazo (`KEEP`), mude a página (`frontend/src/content/texts/privacy.ts`) e a data dela. Botão da demonstração aparece só com `HAS_DEMO`. O que `SAMPLE_DATA` e `DEMO` desligam está em `src/lib/options.ts`. Mudou algo que uma empresa precisaria trocar, atualize `docs/usar-na-sua-empresa.md`. Ação do GitHub usa o código exato da versão, nunca só o nome.

E-mails ([decisão 0014](docs/decisoes/0014-caixa-de-saida.md)): nunca envie dentro de um pedido. Grave a linha em `messages` com o `db` da mesma transação e, depois dela, chame `wakeCourier()`. O texto fica em `src/domain/messages.ts`. Tipo novo de mensagem entra em `MessageKind`, em `stillMakesSense` e nos testes. Nada é enviado para a demonstração: a pessoa lê em `/conta/mensagens` (`GET /v1/messages`). No computador, os e-mails chegam ao Mailpit (`MAILPIT_URL`), em `http://localhost:8025`. Link secreto ([decisão 0015](docs/decisoes/0015-links-por-e-mail.md)) nasce em `writeEmail`, na hora do envio: nunca o grave em `messages`, no log ou em resposta da API, nem mostre nessa tela. Sem serviço de e-mail, `canSendEmail()` é falso e o pedido não é guardado.

Login ([decisão 0010](docs/decisoes/0010-login.md)): as rotas prontas do Better Auth não são ligadas; função nova dele ganha uma rota nossa. Rota com dado de alguém usa `requireUser` ou `requirePermission` (`src/middlewares/auth.ts`), entra na lista das rotas de conta em `src/app.ts` e tem teste com 401 e 403. As permissões ficam só em `src/domain/permissions.ts`. A dona sem o código do celular ativo não pode nada ([decisão 0011](docs/decisoes/0011-codigo-do-celular.md)): no teste, crie-a com `twoFactorEnabled: true`. No site, chame essas rotas pelo próprio endereço (`/v1/...`), nunca pelo do Render: senão o cookie não vai. Quem entrou sai de `useMe` (`src/hooks/session.ts`). Campo de formulário usa `components/agency/Field.tsx`, e todo formulário tem `method="post"`.

Ponta a ponta ([decisão 0016](docs/decisoes/0016-testes-de-ponta-a-ponta.md)): `npm run test:e2e`, em `frontend`, liga o servidor (3100) e o site pronto (4273) com o banco `trilha_e2e`. Outro banco: `E2E_DATABASE_URL`. Tela nova da Trilha Celeste entra em `e2e/accessibility.test.ts` ou no caminho da reserva, com `checkScreen`. Importe `test` de `e2e/visitor.ts`, nunca direto do Playwright. Serviço de fora novo precisa de resposta fixa em `e2e/fixedForecast.ts`.

README: os prints ficam em `docs/imagens` e saem do projeto rodando no computador, com dados de exemplo. Mudou uma tela que aparece neles, tire outro.

No frontend, as chamadas à API ficam em `src/services`, e os dados do servidor passam pelo TanStack Query.

As páginas públicas são geradas na publicação ([decisão 0007](docs/decisoes/0007-paginas-geradas-na-publicacao.md)). Página nova entra em `src/routes.ts` e na lista `prerender` de `react-router.config.ts`. O que só existe no navegador (`localStorage`, `navigator`, data de hoje) não pode ser lido direto na primeira montagem: veja `useLanguage`. Não use `style={{ }}` em página pronta: a CSP recusa, e o build falha.

Idiomas ([decisão 0024](docs/decisoes/0024-idioma-no-endereco.md)): as páginas públicas da Trilha Celeste existem em português e inglês, e o idioma sai do endereço. Página pública nova entra em `PUBLIC_PAGES` (`src/lib/language.ts`). Texto delas nunca fica no componente: vai para `src/content/texts`, em par, com `inTwoLanguages`. Links, datas e preços saem de `useLinks` e `useFormat` (`src/hooks/useSite.ts`), nunca de `LINKS` ou `lib/format`. Passeio novo ganha tradução em `src/content/toursEnglish.ts`. O que depende de hoje usa `useToday`.

A Trilha Celeste é a página inicial ([decisão 0026](docs/decisoes/0026-trilha-celeste-no-inicio.md)). Endereço que já esteve no ar não some: mudou, ponha o antigo em `redirects`, de `frontend/vercel.json`. Só o que está em `PUBLIC_PAGES` aparece no Google e no `sitemap.xml`; o resto ganha `noindex` sozinho (`src/lib/meta.ts`). O estilo dela começa sempre com `.trilha` (`src/styles/agency.css`), os textos ficam em `src/content` e as cenas em `src/scenes`: cada cena devolve a função que a desliga ([decisão 0008](docs/decisoes/0008-cenas-3d-e-fotos.md)). Enfeite que aparece só ao rolar liga dentro de `onFirstMove` ([decisão 0027](docs/decisoes/0027-enfeite-depois-do-primeiro-gesto.md)), e vídeo do banner tem uma versão menor em `video/mini`. Foto do Freepik não entra no Git: `npm run photos` copia cada uma para `frontend/public/agency/licensed`, que é ignorada, e a lista fica em `src/content/licensedPhotos.ts`.

## Nunca

- Colocar chave ou segredo no código, em log ou em variável com prefixo `VITE_`. Segredo fica no `.env` do computador e no painel do Render.
- Confiar em regra conferida só na tela. O servidor confere de novo.
- Enviar direto para a `main`. Toda mudança passa por branch e Pull Request.
- Conectar o projeto da demonstração ao Git na Vercel, nem forçar a entrada das fotos ignoradas em `demo/.gitignore`: a licença não permite distribuir.
- Usar dados de pessoas reais em exemplos ou testes.
- Adicionar uma dependência sem explicar o motivo.
- Afrouxar a CSP de `frontend/vercel.json` para "fazer funcionar". Serviço novo entra na lista pelo endereço exato.

## Como trabalhar

- Explique a mudança antes de fazer. Se houver mais de um caminho, mostre os prós e contras.
- Regra nova ou alterada precisa de teste e de atualização em `docs/regras.md`.
- Decisão importante vira um arquivo curto em `docs/decisoes/`: problema, opções, escolha e o que se perde.
- Interface e documentos em português. Código e nomes de tabelas em inglês.
- Commits no formato Conventional Commits, como `feat(backend): add tours route`.
