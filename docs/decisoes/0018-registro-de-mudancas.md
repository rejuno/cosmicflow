# 0018. O registro de mudanças

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

"Quem mudou esse preço?" Sem um registro, a resposta é um palpite. E um registro que às vezes falta, ou que alguém pode apagar, também não responde.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Escrever no log do servidor | Já existe | Some depois de um tempo, e a dona não vê |
| Gravar depois da mudança | Simples | Se o servidor cair no meio, a mudança fica sem dono |
| Gatilho do banco em cada tabela | Não dá para esquecer | O banco não sabe quem está usando o site, e o texto sai técnico |
| **Gravar na mesma transação** | Ou ficam as duas coisas, ou nenhuma | Cada ação nova precisa lembrar de chamar `record` |

## A escolha

**Gravar na mesma transação.** Cada função que muda algo chama `record` (`backend/src/lib/audit.ts`) com o banco da própria transação.

- **Guarda os valores, não a frase.** O texto é montado na leitura (`src/domain/audit.ts`). Os nomes são os do dia: renomear um passeio não reescreve o passado.
- **Só entra o que mudou.** Salvar sem mexer em nada não cria linha.
- **Só recebe linhas novas.** Um gatilho no banco recusa mudar e apagar, até para o nosso código. A exceção é a cópia de demonstração vencida, que some inteira.
- **Sem dados de clientes.** Entram passeios, datas, valores e nomes da equipe.

## O que perdemos

- A tabela só cresce. Com uma agência pequena, são poucas linhas por dia.
- Quem administra o banco ainda consegue desligar o gatilho. Ele protege contra erro e contra uma conta invadida no site, não contra quem tem a chave do banco.
- O que o cliente faz, como reservar e cancelar, não entra: a própria reserva já guarda isso.
