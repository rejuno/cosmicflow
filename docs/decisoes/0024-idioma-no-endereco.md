# 0024. Português e inglês, com o idioma no endereço

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

O CosmicDay tem quatro idiomas, escolhidos pelo navegador. A Trilha Celeste precisa receber quem vem de fora, sem dobrar o trabalho de cada tela do sistema.

## Quais páginas

Início, Passeios, o detalhe do passeio, Explorar o céu, Sobre e Privacidade existem em português e inglês. Login, reserva, comprovante, e-mails e as três áreas ficam em português. Quem reserva pela página em inglês é avisado disso antes de clicar.

## Onde guardar o idioma

| Opção | A favor | Contra |
|---|---|---|
| Seguir o navegador e lembrar a escolha | É o que o CosmicDay já faz | O mesmo link abre em idiomas diferentes, e a página pronta sai em um só |
| Uma biblioteca de tradução (i18next) | Conhecida, com plural e arquivos separados | Mais uma dependência, para dois idiomas e cinco páginas |
| **O idioma no endereço** (`/trilha-celeste/en/tours`) | Cada idioma tem um link e uma página pronta | As rotas dobram |

## Como funciona

- `src/lib/language.ts` tem a lista das páginas nos dois idiomas. As rotas, as páginas geradas, o botão PT/EN e as marcas para o Google (`hreflang`) saem dela.
- Os textos ficam em `src/content/texts`, em pares. `inTwoLanguages` faz o TypeScript recusar um texto sem par.
- As peças que o site divide com o sistema leem o idioma do endereço. Fora do site público, é sempre português.
- O servidor só conhece os nomes em português. Em inglês, o site troca o nome do passeio pelo endereço dele (`slug`). Um passeio novo, ainda sem tradução, aparece com o nome original.
- Horários continuam no fuso de Brasília e preços em reais, nos dois idiomas.

## Os planetas

As posições são calculadas no navegador, com as órbitas médias publicadas pela NASA/JPL. É uma conta pura, sem outro serviço que possa sair do ar. Os testes a comparam com oposições e conjunções já publicadas. O horário em que cada planeta nasce ou se põe é aproximado, e a tela diz "por volta das".

## O que perdemos

- Todo texto novo do site público precisa ser escrito duas vezes.
- Um passeio criado no futuro precisa de tradução no código, não na tela da dona.
- Espanhol e japonês não vêm para a Trilha Celeste.
