# 0012. Demonstração com uma cópia para cada visitante

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

Quem abre o portfólio quer testar tudo, sem cadastro: reservar como cliente, atender como guia, mudar preço como dona. Com uma conta igual para todos, um visitante bagunçaria o que o outro vê.

## As opções

Cada visitante recebe uma cópia particular dos dados, que se apaga em 24 horas. Faltava escolher **como separar** uma cópia da outra:

| Opção | A favor | Contra |
|---|---|---|
| **Etiqueta em cada linha** (`workspace_id`) | Simples, rápida e fácil de testar | Na leitura, quem protege é o nosso código |
| Etiqueta e trava do PostgreSQL (RLS) | Protege até se o código errar | Consultas mais lentas e regras difíceis de testar |
| Um conjunto de tabelas por visitante | Separação bem clara | Cada mudança no banco se repete em todas as cópias |

## A escolha

**Etiqueta em cada linha**, com o filtro em um lugar só: `workspaceDb()`, em `backend/src/lib/workspaces.ts`.

- **Esquecer o filtro é difícil.** O lint recusa o banco sem filtro nas rotas e nos serviços, e uma operação que o filtro não conhece dá erro, em vez de passar.
- **O banco recusa misturar.** A noite aponta para o passeio e o guia **junto com a cópia**. Uma noite com o guia de outra cópia não é gravada.
- **A cópia nasce dos dados inventados do código**, nunca do banco principal. Um dado de pessoa real não chega nela.
- **Trocar de papel mantém a cópia.** O que a pessoa fez como cliente aparece quando ela entra como dona. Quem lembra a cópia é um cookie que nenhum script lê.
- **A dona da demonstração entra sem o código do celular**, porque ali não há nada a proteger.
- **A limpeza pega carona.** Cada cópia nova apaga as vencidas. Uma vencida já não abre, mesmo antes de ser apagada.

São no máximo 500 cópias ao mesmo tempo, com umas 35 linhas cada uma, e 30 entradas por hora para cada visitante.

Isto **não** muda a [decisão 0001](0001-uma-agencia-so.md): continua sendo uma agência só. As cópias servem para testar, não para vender o sistema a outras agências.

## O que perdemos

- Toda tabela nova da agência precisa da etiqueta e entra em `WorkspaceDb`.
- SQL escrito à mão não passa pelo filtro: precisa dizer a cópia.
- Alguém com paciência consegue encher as 500 cópias e fechar a demonstração por até 24 horas. O site e as contas de verdade continuam funcionando.
- As páginas públicas mostram os dados principais. Para quem está na demonstração, o navegador busca os da cópia, em `/v1/me/tours` e `/v1/me/nights`.

## Quando rever

Se os dados principais passarem a ter pessoas reais, a trava do PostgreSQL entra por cima da mesma etiqueta.
