# 0013. A última vaga

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

Resta uma vaga, e várias pessoas clicam em "Reservar" no mesmo segundo. Cada pedido conta as vagas, vê que há uma e grava. Como todos contam **antes** de alguém gravar, a mesma vaga é vendida várias vezes.

Isso não é só teoria. Escrevi primeiro o teste, com 20 pedidos ao mesmo tempo para 1 vaga, e a versão simples já dentro de uma transação. O resultado:

```text
AssertionError: expected 4 to be 1
AssertionError: expected 10 to be 1
AssertionError: expected 7 to be 1
```

Em uma das vezes, a mesma vaga foi vendida **10 vezes**. A transação sozinha não resolve: no modo padrão do PostgreSQL, uma não vê o que a outra ainda não terminou de gravar.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| **Trancar a linha da noite** (`SELECT ... FOR UPDATE`) | Simples de entender, e só faz esperar quem quer a mesma noite | Quem esquecer a trava em um código novo reabre o problema |
| Nível `Serializable` | O banco percebe o conflito sozinho, até em casos que não previmos | É preciso repetir os pedidos recusados, e com muita gente junto isso acontece bastante |
| Um contador de vagas livres | O mais rápido | Mais um número para manter certo ao cancelar, mover o grupo ou mudar as vagas |

## A escolha

**Trancar a linha da noite.** Quem chega primeiro tranca, conta, grava e solta. Os outros esperam alguns milésimos e já contam com a reserva nova.

- A trava é a **primeira** coisa da transação. O que é lido antes dela pode estar velho.
- Ela fica em `inTransaction()`, de `backend/src/lib/workspaces.ts`, e quem usa é `createBooking()`.
- Se o servidor cair no meio, o banco desfaz tudo e solta a trava.

### O clique duplo

O navegador sorteia uma chave (`idempotencyKey`) para cada tentativa. Se a resposta não chegar, ele repete o pedido com a **mesma** chave, e o servidor devolve a reserva que já fez. Um índice único garante isso também no banco.

### O preço

A reserva guarda o preço por pessoa daquele momento. O valor vem do banco, nunca do pedido.

## Como sabemos que funciona

O teste dos 20 pedidos roda 5 vezes a cada mudança, com um PostgreSQL de verdade, e passou 50 vezes seguidas. Sem a linha da trava, ele falha.

Para repetir as 50 vezes, no Git Bash: `REPEATS=49 npm run test:db`.

## O que perdemos

- Reservas da **mesma** noite acontecem uma de cada vez. Para uma agência com até 30 vagas por noite, não faz diferença.
- Todo código novo que ocupa ou libera vagas, ou muda o total de vagas da noite, precisa trancar a noite antes.
