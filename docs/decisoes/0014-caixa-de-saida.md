# 0014. A caixa de saída dos e-mails

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

Quem reserva espera um e-mail de confirmação. Só que o serviço de e-mail é de outra empresa, e ele pode cair. Se o envio fizer parte da reserva, há dois jeitos de dar errado:

- o e-mail falha, e a pessoa perde uma reserva que estava certa;
- a reserva é salva, o servidor cai antes do envio, e ninguém fica sabendo que faltou avisar.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Enviar durante a reserva | O mais simples | A reserva fica lenta e depende de outra empresa |
| Enviar logo depois, sem guardar nada | A reserva fica rápida | Se o servidor cair ou o envio falhar, a mensagem se perde |
| **Caixa de saída no banco** (*outbox*) | A mensagem nunca se perde, e não há serviço novo para manter | Uma tabela a mais, e alguém precisa entregar |
| Uma fila pronta (Redis, RabbitMQ) | Aguenta muito mais mensagens | Mais um serviço para pagar e cuidar, e continua faltando gravar a reserva e a mensagem juntas |

## A escolha

**Caixa de saída no banco.** A reserva e a linha em `messages` são gravadas na mesma transação: ou ficam as duas, ou nenhuma. Depois que a pessoa já recebeu a resposta, o **carteiro** (`backend/src/services/courier.ts`) entrega.

- **Se falhar**, ele tenta de novo depois de 1 minuto, 5 minutos, 30 minutos, 2 horas e 12 horas. Na sexta falha, desiste e marca como `failed`.
- **Se o servidor cair no meio**, a mensagem volta para a fila em 5 minutos.
- **Com dois servidores no ar**, como durante uma publicação, um não pega a mensagem do outro (`FOR UPDATE SKIP LOCKED`).
- **Se a pessoa cancelar antes de a confirmação sair**, só o cancelamento é enviado.

### O carteiro também dorme

Olhar o banco a cada minuto gastaria o limite grátis do Neon sem ninguém no site. Por isso o carteiro só acorda em três momentos: quando chega uma mensagem, quando é hora de tentar outra vez e quando o servidor liga.

### O que fica guardado

A linha diz **para quem** e **sobre qual reserva**. O nome, o e-mail e o texto não são copiados: o carteiro lê tudo na hora do envio. Assim há menos dados pessoais espalhados, e vale sempre o que está certo naquele momento.

### Para onde o e-mail vai

| Onde | O que acontece |
|---|---|
| Demonstração | Nada é enviado. A mensagem termina como `simulated` e aparece na tela **Mensagens** da conta. |
| Computador de quem baixou o projeto | Vai para o [Mailpit](https://mailpit.axllent.org), uma caixa de entrada de teste que o `npm run db:up` liga. Não pede conta. |
| Conta de verdade no site no ar | Por enquanto, igual à demonstração. |

Pensamos em pedir o e-mail do visitante da demonstração e enviar de verdade. Ficou para depois: é preciso ter um domínio próprio, e alguém poderia digitar o endereço de outra pessoa e usar o site para mandar spam. Se entrar, terá código de confirmação e limite de envios.

O carteiro fala com o Mailpit por HTTP, sem biblioteca nova. O CI confere o envio em um Mailpit de verdade.

As mensagens com link secreto não aparecem na tela e seguem regras próprias: veja a [decisão 0015](0015-links-por-e-mail.md).

## O que perdemos

- Se o servidor cair exatamente entre enviar e anotar que enviou, a mensagem sai duas vezes. Para evitar isso, todas as tentativas levam o mesmo id, e o serviço de e-mail pode ignorar a repetida.
- O e-mail pode atrasar. Por isso o comprovante aparece no site na hora, sem depender dele.
- Uma mensagem que falhou seis vezes só aparece no log. A tela da dona vai mostrar isso mais para a frente.
