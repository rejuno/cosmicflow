# 0006. Na lista de noites, a previsão é um extra

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

A lista de noites junta duas fontes: o nosso banco e um serviço de previsão de fora. Se esse serviço cair ou demorar, o cliente não pode ficar sem ver os passeios.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| **A lista sai sem a nota** | A venda continua | Quem usa a API precisa tratar três situações |
| A lista responde erro | Simples | Um serviço de fora derruba o nosso |
| O site busca a nota de cada noite | A lista sai na hora | Um pedido para a lista e mais um para cada noite |

## A escolha

**A lista sempre sai**, e cada noite diz a situação da nota: `available`, `too_early` ou `unavailable`.

- **Espera curta:** no máximo 3 segundos pela previsão. A busca continua e fica guardada para o próximo pedido.
- **Uma busca por lugar:** noites do mesmo lugar dividem a mesma busca, mesmo quando pedidas ao mesmo tempo. Com 20 noites em 3 lugares, são 3 buscas, e não 20.
- **Respeito ao serviço:** a previsão fica guardada até a hora que o MET Norway pede, no cabeçalho `Expires`.

A documentação da API sai dos mesmos esquemas do Zod que conferem os pedidos. O próprio Zod gera o formato, então não foi preciso adicionar uma biblioteca.

## O que perdemos

- O primeiro pedido depois de um tempo parado pode vir sem nota.
- A paginação por número é simples, mas uma noite pode mudar de página se outra for criada no meio da navegação. Para uma agência pequena, isso é aceitável.

## Quando rever

Se houver muitos lugares, vale buscar as previsões antes, em uma tarefa agendada.
