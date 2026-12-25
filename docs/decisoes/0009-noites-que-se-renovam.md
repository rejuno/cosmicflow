# 0009. As noites de exemplo se renovam no primeiro pedido do dia

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

A agência é fictícia: ninguém cadastra noites novas. As de exemplo cobriam 30 dias, e depois disso o site ficaria sem datas.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| **O servidor, no primeiro pedido do dia** | O endereço do banco continua só no Render. Funciona mesmo se o servidor passou semanas dormindo | O primeiro pedido do dia demora um pouco mais |
| O servidor, com um relógio | O pedido não espera | Acorda o banco sem ninguém no site e para quando o servidor dorme |
| Uma tarefa agendada no GitHub | Roda em hora marcada | O endereço do banco ficaria guardado em mais um lugar |

## A escolha

**Ao pedir a lista de noites**, o servidor confere uma vez por dia se faltam noites nos próximos 30 dias e cria só essas.

- **Noite cancelada continua cancelada:** se já existe uma noite daquele passeio naquele dia, em qualquer situação, nada é criado.
- **Dois servidores ao mesmo tempo:** a regra única do banco impede a noite repetida.
- **Se a renovação falhar,** a lista sai com as noites que existem, e o próximo pedido tenta de novo.

## O que perdemos

- Um pedido de leitura pode gravar no banco. É aceitável porque repetir não muda o resultado.

## Quando rever

Se a agenda passar a ser da dona de verdade, a renovação sai. Ela só existe porque a agência é um exemplo.
