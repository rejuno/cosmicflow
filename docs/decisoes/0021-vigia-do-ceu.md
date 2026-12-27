# 0021. O vigia do céu, que pode rodar duas vezes

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

Todo dia alguém precisa olhar a previsão e avisar: a equipe, quando uma noite com reservas vai ter céu ruim; o cliente, quando a noite que ele acompanha melhora. Uma tarefa agendada pode atrasar, falhar ou rodar duas vezes. Ninguém pode receber o mesmo aviso de novo por causa disso.

## As opções

**Quem acorda a tarefa:**

| Opção | A favor | Contra |
|---|---|---|
| Relógio dentro do servidor | Nada a configurar | O servidor grátis dorme e reinicia: a hora pode passar sem ninguém ver |
| Tarefa agendada do Render | Fica junto do servidor | É paga |
| **Agenda do GitHub Actions, que chama uma rota** | Grátis, com histórico de cada execução | Pode atrasar, e desliga após 60 dias sem atividade no repositório |

**Como não repetir um aviso:**

| Opção | A favor | Contra |
|---|---|---|
| Anotar "já rodou hoje" | Simples | Se parar no meio, metade dos avisos se perde |
| Procurar antes de enviar | Fácil de ler | Duas execuções juntas não veem uma à outra |
| **Índice único no banco** | Quem decide é o banco, na hora de gravar | Uma tabela a mais |

## A escolha

**A repetição não importa.** Cada alerta é uma linha em `sky_alerts`, e o banco só aceita uma por noite e nota. A linha e as mensagens são gravadas na mesma transação: ou tudo, ou nada. O pedido do cliente (`sky_watches`) guarda quando foi avisado, com a noite trancada. O carteiro ([decisão 0014](0014-caixa-de-saida.md)) entrega depois.

**A porta do robô.** A rota `POST /v1/jobs/sky-watch` só abre com um segredo, que fica no Render e no GitHub. A comparação leva sempre o mesmo tempo, e há um limite de 10 pedidos por minuto. Sem segredo configurado, a porta fica fechada para todos.

**Previsão que não respondeu não é céu ruim.** A noite fica para a próxima verificação. Se nenhuma respondeu, a tarefa falha, tenta de novo e não anota que conferiu.

**Quem vigia o vigia.** O servidor guarda a hora da última verificação. Depois de 30 horas sem nenhuma, a visão geral da dona avisa. Ela pode conferir na hora, pelo botão.

**A mesma tarefa apaga as demonstrações vencidas.** Antes, isso só acontecia quando alguém abria outra.

## O que perdemos

- Entre uma verificação e outra passam 12 horas. Uma piora em cima da hora aparece na tela, mas o e-mail espera.
- Se a nota muda pouco, de 2,1 para 1,9, sai outro alerta. É o que a regra pede, e o limite e o e-mail podem ser mudados na tela.
- O robô não visita as demonstrações. Nelas, a verificação é pelo botão.
- O aviso por WhatsApp não existe: a tela só oferece e-mail.
