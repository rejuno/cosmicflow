# 0019. Um pagamento não se apaga

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

O cliente paga no local, e alguém da equipe registra. Às vezes o registro sai errado: Pix no lugar de cartão, ou na reserva de outra pessoa. É preciso corrigir sem abrir uma porta para o dinheiro sumir.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Uma coluna "paga" na reserva | Simples | Não diz quem recebeu, quando nem como. Desmarcar não deixa rastro |
| Apagar o pagamento errado | A tabela fica limpa | O dinheiro some da história |
| Uma linha negativa para estornar | É o que a contabilidade faz | Toda conta precisa somar as duas linhas, e é fácil esquecer |
| **Marcar o pagamento como desfeito** | A linha continua, com autor e hora | Toda consulta precisa ignorar os desfeitos |

## A escolha

**Marcar como desfeito.** A tabela `payments` guarda valor, forma, quem recebeu e quando. Desfazer preenche `undone_at` e `undone_by`.

- **O banco garante.** Um gatilho recusa apagar e mudar um pagamento. Só aceita desfazer, uma vez. A exceção é a cópia de demonstração vencida, que some inteira.
- **Um pagamento valendo por reserva.** Um índice único cuida disso, mesmo com dois toques juntos.
- **O valor não vem no pedido.** É o combinado na reserva: ninguém digita outro.
- **Só a dona desfaz.** O guia recebe, mas não volta atrás sozinho.
- **Receber e marcar falta trancam a noite,** como a reserva ([decisão 0013](0013-a-ultima-vaga.md)): nunca ficam os dois.

## O que perdemos

- Não há pagamento parcial nem desconto na hora. Se a agência precisar, `payments` já aceita várias linhas, mas a regra e o índice mudam.
- Quem consulta `payments` precisa lembrar do filtro. Ele fica em um lugar só, `VALID_PAYMENT` (`backend/src/lib/agenda.ts`).
