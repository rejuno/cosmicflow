# 0007. Páginas geradas na publicação

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

O site chegava vazio, e o conteúdo só aparecia depois do JavaScript. A agência precisa abrir rápido e ser encontrada no Google, que [recomenda entregar a página pronta](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

## As opções

| Opção | A favor | Contra |
|---|---|---|
| **React Router, gerando as páginas na publicação** | Já era usado aqui. Não precisa de outro servidor | O texto só muda com uma nova publicação |
| Next.js | Muito citado em vagas | Refazer as rotas e parte do que já está testado |
| Deixar como estava | Nenhum trabalho | A página continua chegando vazia |

## A escolha

**React Router**, no modo framework, com `ssr: false`: a publicação gera arquivos, e a Vercel só entrega.

- O que é igual para todos, como o texto de um passeio, vai pronto no HTML.
- O que muda a toda hora, como as vagas e a nota do céu, é buscado pelo navegador.
- O painel do CosmicDay depende do idioma, da data e do lugar de quem visita. Por isso, só a moldura dele vai pronta.

## Cuidados

- **CSP:** o React Router escreve scripts dentro do HTML, e a nossa CSP os recusa. Em vez de afrouxá-la, `frontend/scripts/static-pages.ts` move cada um para um arquivo no fim da publicação.
- **Estilo no HTML:** a CSP também recusa `style="..."` na página pronta. Se algum aparecer, a publicação falha e diz onde. Use uma classe do CSS.
- **Tema:** o tema salvo só existe no navegador. O `public/theme.js` o aplica antes de a página aparecer, para ela não piscar.
- **Página nova:** entra em `src/routes.ts` e também na lista `prerender`, em `react-router.config.ts`.
- **Endereço que não existe:** agora responde com o status 404. Antes, respondia 200, como se a página existisse.

## O que perdemos

- Mudou um texto que vai pronto na página, é preciso publicar de novo.
- O React Router no modo framework traz mais dependências, e há um passo nosso no fim da publicação para manter.
