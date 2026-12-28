# 0023. O financeiro: somar no banco, medir e só depois criar um índice

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

A dona precisa de três números em que possa confiar: recebido, a conferir e previsto. Eles aparecem no total, por semana, por passeio e por forma de pagamento, e todos precisam bater. E a tela precisa continuar rápida depois de anos de reservas.

## A regra

Todo valor conta pela data do passeio, não pelo dia do pagamento. Cada reserva cai em um grupo só:

| Grupo | Quando |
|---|---|
| Recebido | Tem um pagamento válido |
| A conferir | O passeio começou, e ninguém registrou pagamento nem falta |
| Previsto | O passeio ainda vai acontecer, e a reserva ocupa vaga |
| Nenhum | Faltou, cancelou ou ainda escolhe a data |

## Onde somar

| Opção | A favor | Contra |
|---|---|---|
| No servidor, em JavaScript | Fácil de escrever | Traz milhares de linhas pela rede para mostrar três números |
| Totais guardados em uma tabela | Leitura imediata | Uma cópia que pode desatualizar a cada pagamento desfeito |
| **No banco, em SQL** | Só o resultado viaja, e nada fica guardado | É SQL escrito à mão, sem o filtro automático das cópias |

A regra está em uma consulta só, em `src/lib/finance.ts`. O total, os passeios e as formas saem da mesma leitura (`GROUPING SETS`), e as semanas são lidas no mesmo instante. Um teste soma as reservas uma a uma, em JavaScript, e compara tudo com a resposta do banco.

## O que a medição mostrou

`npm run measure` enche um banco separado com 100 mil reservas inventadas, uns 11 anos de agência, e mede. PostgreSQL 18, no computador de desenvolvimento, tempo do meio de 21 vezes:

| Consulta | Antes | Depois |
|---|---|---|
| Financeiro de 60 dias, a resposta inteira | 13 ms | 13 ms, sem mudança |
| Contar as reservas a conferir, em toda visão geral | **51 ms** | **5,6 ms** |

**O financeiro não precisou de nada.** O `EXPLAIN ANALYZE` mostrou que os índices que já existiam levam direto às noites do período.

**A lentidão estava em outra tela.** Para achar 501 reservas a conferir, a visão geral lia as 100 mil reservas e os 89 mil pagamentos.

## A escolha

Um índice em `bookings` não resolvia sozinho: faltava saber quais têm pagamento, e isso mora em outra tabela. Um índice parcial, testado, deixou o tempo igual.

1. A reserva ganhou a coluna `paid`. Quem a muda é um gatilho do banco, junto com o pagamento.
2. O índice `bookings_unpaid` guarda só as reservas sem pagamento. Tem 96 kB, para uma tabela de 14 MB.

A primeira versão do índice tinha o estado da reserva na condição. Rápida no teste à mão (4 ms), ela não era usada pelo servidor (18 ms): o Prisma envia o estado como texto convertido, e o PostgreSQL não consegue provar que a condição é a mesma. Por isso o estado virou coluna do índice, e a medição usa a função verdadeira.

## O que perdemos

- `paid` repete algo que está em `payments`. O gatilho mantém as duas iguais, e há teste.
- Cada pagamento atualiza também a reserva.
- Os tempos são de um computador, sem a rede. Servem para comparar o antes e o depois, não para prometer um tempo no ar.
