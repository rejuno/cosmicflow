# 0017. Número de cada pedido

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

Quando algo falha, a pessoa vê uma mensagem genérica, de propósito. O detalhe fica no registro do servidor, misturado com o de todos os outros pedidos. Não havia como ligar uma coisa à outra.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Só o horário do erro | Não precisa de nada novo | Vários pedidos acontecem no mesmo segundo |
| Uma biblioteca de registro, como o Pino | Rápida e pronta para ferramentas de busca | Mais uma dependência, e nenhuma ferramenta lê esse formato aqui |
| Um serviço de monitoramento, como o Sentry | Avisa sozinho e agrupa os erros | Dados dos visitantes iriam para outra empresa |
| **Um número por pedido, com o que o Node já tem** | Poucas linhas e nenhuma dependência | A busca é por texto, no painel do Render |

## A escolha

Cada pedido ganha um número de 12 letras e algarismos. Ele aparece em três lugares:

1. no cabeçalho `X-Request-Id` da resposta;
2. no começo de cada linha que o servidor escreve durante aquele pedido;
3. na tela, como "Código do erro", quando a falha é do servidor.

```text
[04b0476dd607] Erro interno: Can't reach database server
[04b0476dd607] GET /v1/nights 500 7 ms
```

- **Ninguém passa o número adiante.** O `AsyncLocalStorage`, do próprio Node, lembra a qual pedido o código pertence, mesmo com vários ao mesmo tempo.
- **Um lugar só escreve no console** (`src/lib/log.ts`). O lint recusa `console.log` no resto do servidor.
- **O número é sempre nosso.** Se o pedido trouxer um, ele é ignorado: ninguém de fora escreve no nosso registro.
- **Sem dados pessoais.** O que vem depois do `?` no endereço não é registrado, porque ali pode estar a localização.
- **O carteiro não leva número.** Ele entrega mensagens de várias pessoas, depois da resposta.
- **O `/health` só aparece quando falha.** Ele é chamado a cada 5 minutos.

## O que perdemos

- Ninguém é avisado sozinho: alguém precisa contar o código ou olhar o registro.
- O registro fica no Render por tempo limitado. Um código antigo pode não ser mais encontrado.
- Se o servidor nem responder, não há código para mostrar.
