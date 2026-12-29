# Usar na sua empresa

O código é aberto, com [licença MIT](../LICENSE): você pode copiar, mudar e usar no seu negócio. Este guia mostra o que trocar.

**Para quem é:** uma agência pequena de passeios, com uma pessoa que programa por perto. Alguns textos e passeios ainda mudam no código.

## Antes de começar

- **Uma agência por instalação.** Duas empresas precisam de duas cópias, cada uma com o próprio banco ([decisão 0001](decisoes/0001-uma-agencia-so.md)).
- **O pagamento é no local.** O sistema registra o que entrou, mas não cobra pela internet.
- **O envio de e-mails precisa ser ligado.** Hoje eles só chegam a uma caixa de teste. Veja [o passo 6](#6-ligue-os-e-mails).

## 1. Copie e rode no seu computador

Faça um *fork* do projeto no GitHub e siga [o README](../README.md#️-rodar-no-seu-computador). Só passe para o próximo passo quando abrir no seu computador.

## 2. Troque o que é da Trilha Celeste

| O quê | Onde |
|---|---|
| Textos do site, em português e inglês | `frontend/src/content/texts` |
| Passeios do site: texto, roteiro e foto | `frontend/src/content/tours.ts` e `toursEnglish.ts` |
| Passeios do banco: preço, vagas e horário | `backend/src/domain/sampleData.ts`, com o mesmo `slug` dos do site |
| Lugares, com latitude e longitude para a previsão | `PLACES`, em `backend/src/domain/sampleData.ts`, e `frontend/src/content/places.ts` |
| Guias que aparecem no site | `frontend/src/content/guides.ts` |
| Fotos e autores | `frontend/public/agency` e `frontend/src/content/photos.ts` |
| Depoimentos: os que vêm no projeto são inventados. Troque por reais ou retire. | `frontend/src/content/testimonials.ts` |
| Cores e letras | O começo de `frontend/src/styles/agency.css` |
| Logotipo | `LogoMark`, em `frontend/src/components/agency` |
| Textos dos e-mails | `backend/src/domain/messages.ts` |
| Prazo de 48 horas, limite da nota e formas de pagamento | `backend/src/domain`. Os testes avisam o que mudou junto. |

Algumas fotos do projeto têm licença que não permite passar adiante, e por isso não estão no repositório. Use as suas.

O sistema supõe o fuso de Brasília e preços em reais.

O painel antigo, em `/cosmicday`, não faz parte da agência: tire a linha dele de `frontend/src/routes.ts` e de `react-router.config.ts`. A descrição do Início, em `frontend/src/content/texts/home.ts`, diz que a agência é fictícia: troque também.

## 3. Crie as suas contas

Nenhuma chave deste projeto vem junto. Cada serviço precisa de uma conta sua:

| Serviço | Para quê | Pode ser outro? |
|---|---|---|
| [Neon](https://neon.com) | Banco de dados | Qualquer PostgreSQL 18 |
| [Render](https://render.com) | Servidor | Qualquer lugar que rode Node.js 24 |
| [Vercel](https://vercel.com) | Site | Sim, mas os cabeçalhos de segurança ficam em `frontend/vercel.json` |
| [AstronomyAPI](https://astronomyapi.com) | Mapa do céu | Opcional. Sem ela, só o mapa não aparece. |

Os planos grátis servem para testar. O servidor grátis dorme sem uso, e a Vercel não permite uso comercial no plano grátis: para uma empresa, confira os planos pagos.

## 4. Configure sem mexer no código

**No servidor (Render)**, com `npm install && npm run build:render` para montar e `npm start` para ligar:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | O endereço do seu banco. No Neon, o direto, sem `-pooler`. |
| `BETTER_AUTH_SECRET` | Uma chave nova. O comando para criar está em `backend/.env.example`. |
| `JOB_SECRET` | Outra chave nova, para o robô |
| `ALLOWED_ORIGINS` | O endereço do seu site. Se houver mais de um, o principal vem primeiro. |
| `SAMPLE_DATA` | `off`: sem equipe inventada e sem noites de exemplo |
| `DEMO` | `off`: sem a entrada sem cadastro |

Ponha `SAMPLE_DATA=off` **antes** da primeira publicação. Depois, os exemplos já estarão no banco.

**No site (Vercel)**, com a pasta `frontend`:

| Variável | Valor |
|---|---|
| `VITE_BACKEND_URL` | O endereço do seu servidor |
| `VITE_DEMO` | `off`: esconde os botões da demonstração |

**No GitHub**, em *Settings → Secrets and variables → Actions*: `JOB_SECRET`, com o mesmo valor do servidor.

**Endereços que ficam no código:** procure por `cosmicflow` no projeto e troque pelos seus.

| Arquivo | O quê |
|---|---|
| `frontend/vercel.json` | O endereço do servidor, em dois lugares |
| `frontend/src/lib/language.ts` | O endereço do site, em `SITE` |
| `frontend/src/content/links.ts` | O link do código e o contato |
| `backend/src/middlewares/cors.ts` | Os endereços de teste da Vercel |
| `backend/src/lib/metNorway.ts` | Como o servidor se apresenta à previsão do tempo |
| `.github/workflows/sky-watch.yml` | O endereço do servidor e o nome do repositório |

## 5. Crie a primeira dona

Na pasta `backend`, com `DATABASE_URL`, `BETTER_AUTH_SECRET` e `ALLOWED_ORIGINS` iguais aos do servidor:

```bash
npm run create-owner -- "Nome Sobrenome" nome@empresa.com
```

O comando mostra um link que vale 7 dias e uma vez. Ela cria a senha, entra e liga o código do celular em **Conta**. Sem o código, o servidor não libera nenhuma tela da agência.

Depois, ela convida os guias pela tela **Equipe** (precisa do passo 6) e abre as noites pela **Agenda**.

## 6. Ligue os e-mails

Confirmação de reserva, "Esqueci minha senha", convite de guia e aviso de céu ruim dependem disto.

1. Tenha um domínio e uma conta em um serviço de envio, como o [Resend](https://resend.com).
2. Escreva uma função que envia, no formato `SendEmail` de `backend/src/services/courier.ts`. O exemplo é `backend/src/lib/mailpit.ts`, com 30 linhas.
3. Ligue essa função no lugar do Mailpit e guarde a chave no painel do servidor.

A fila, as novas tentativas e os textos já funcionam.

## 7. Cuide dos dados das pessoas

Com clientes reais, a LGPD vale para a sua empresa. O sistema ajuda, mas não resolve sozinho:

- [ ] Reescreva a página de privacidade (`frontend/src/content/texts/privacy.ts`) com o nome da empresa, um contato e os serviços que você usa. Peça a um advogado para conferir.
- [ ] Confira os prazos de `KEEP`, em `backend/src/domain/privacy.ts`. A sua contabilidade pode pedir outros.
- [ ] Confira se o robô está rodando: é ele que apaga os dados antigos. A tela **Céu e alertas** mostra a última vez.
- [ ] Defina quem responde se um cliente pedir ajuda com os dados. Quem foi cadastrado no balcão cria a senha em "Esqueci minha senha" e depois baixa ou apaga tudo sozinho.
- [ ] Não use dados de clientes para testar.

## 8. Tenha uma cópia de segurança

Siga [Se perdermos o banco](seguranca.md#se-perdermos-o-banco). No plano grátis do Neon, dá para voltar só 6 horas: para uma empresa, contrate um plano com mais dias. Ensaie a volta **antes** de precisar dela.

## 9. Confira antes de abrir

- [ ] `npm test` passa nas duas pastas.
- [ ] O site não mostra nenhum botão de demonstração, e a agenda só tem as suas noites.
- [ ] A dona entra com o código do celular.
- [ ] Uma reserva de teste chega por e-mail e aparece na agenda.
- [ ] Alguém de fora testou pelo celular.
