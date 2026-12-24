# 0004. PostgreSQL com Prisma 7

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

Uma reserva precisa sobreviver quando o servidor reinicia. E há regras que não podem falhar, mesmo com dois pedidos ao mesmo tempo ou com um erro no código.

## As opções para conversar com o banco

| Opção | A favor | Contra |
|---|---|---|
| **Prisma 7** | Fácil de ler, gera os tipos e organiza as migrações | Traz muitas dependências e esconde parte do SQL |
| Drizzle | Mais leve e mais perto do SQL | Menos material em português |
| SQL puro | Controle total | Mais trabalho repetitivo |

## A escolha

**PostgreSQL 18** com **Prisma 7**. A versão 8 já existe, mas o login planejado (Better Auth) ainda não aceita.

O que não pode falhar fica **no próprio banco**: chaves estrangeiras, índices únicos e restrições `CHECK`. As `CHECK` são escritas à mão, no SQL da migração, porque o Prisma não as descreve.

Os testes do banco usam um PostgreSQL de verdade. Um banco de mentira aceitaria o que o verdadeiro recusa.

## O que descobrimos no caminho

O Prisma envia os horários em UTC, mas sem dizer o fuso. Num banco configurado com o fuso de Brasília, um passeio das 20h30 era guardado como 23h30. Ler pelo Prisma escondia o erro, porque ele errava igual na volta. A migração agora fixa o banco em UTC, e um teste confere o horário em SQL.

## O que perdemos

- Para mexer no banco, é preciso ter o Docker ou um PostgreSQL próprio.
- Depois de baixar o projeto, é preciso gerar o código do Prisma. Os comandos `db:setup`, `typecheck` e `test:db` já fazem isso.
- Os índices com condição usam um recurso do Prisma ainda em prévia (`partialIndexes`).
- Duas dependências do Prisma tinham falhas conhecidas. O `overrides` do `package.json` pede as versões corrigidas e deve sair quando o Prisma atualizar.

## Quando rever

Quando o Better Auth aceitar o Prisma 8, ou se o Prisma atrapalhar uma consulta importante.
