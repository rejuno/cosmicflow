# 0020. Remarcar uma noite inteira, por link

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

O céu fecha, e há um grupo inteiro para avisar. A dona precisa mover todos ou pedir que cada um escolha outra data. O cliente quer responder pelo celular, sem lembrar a senha. E a resposta não pode valer duas vezes, nem deixar alguém sem vaga no meio do caminho.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Mudar a data de todos, sem perguntar | Simples | Decide a vida do cliente por ele |
| Pedir para entrar na conta | Já existe | Quem esqueceu a senha não responde |
| Guardar o código do link no banco | Fácil de reenviar | Quem lê o banco responde por qualquer cliente |
| **Um link que vale uma vez, e só o hash no banco** | Responde sem senha, e o banco vazado não serve | Reenviar um e-mail exige refazer o código |

## A escolha

**Estados com passagens fixas.** `confirmed`, `awaiting_customer`, `choose_date` e `cancelled`. As passagens permitidas estão em uma tabela só, em `backend/src/domain/reschedule.ts`. O que não está nela é recusado.

**Tudo ou nada.** Cancelar a noite, mover as reservas, criar os links e gravar os avisos acontecem na mesma transação, com as duas noites trancadas ([decisão 0013](0013-a-ultima-vaga.md)). Se uma pessoa não couber, nada muda.

**O link:**

- **Vale 7 dias, ou até o novo passeio começar.** O que vier primeiro.
- **Vale uma vez.** A resposta tranca as noites, lê o link de novo e o fecha junto com a mudança. O banco também só aceita um link aberto por reserva.
- **O código não é guardado.** Ele é calculado com o segredo do servidor e o número do link (HMAC-SHA256). O banco só tem o hash. Se o envio falhar, o carteiro refaz o mesmo código, e o primeiro e-mail continua valendo.
- **Fica depois do `#` do endereço**, que o navegador não manda a servidor nenhum ([decisão 0015](0015-links-por-e-mail.md)).
- **Abrir não responde.** Alguns programas de e-mail abrem links sozinhos.

**Dois caminhos, uma proposta.** O cliente responde pelo link ou entrando na conta. Usar um fecha o outro. Por isso a demonstração, que não envia e-mails, funciona igual.

**Sem resposta,** o carteiro ([decisão 0014](0014-caixa-de-saida.md)) fecha o link, libera a vaga e avisa. Mesmo se ele atrasar, uma resposta fora do prazo é recusada. A dona pode enviar outro link.

## O que perdemos

- Trocar o `BETTER_AUTH_SECRET` invalida os links já enviados. A dona pode mandar outro quando o prazo acabar, e o cliente ainda responde pela conta.
- Quem recebe o e-mail encaminhado pode responder no lugar do cliente. O link só mexe naquela reserva, e não mostra nome, e-mail nem telefone.
- Só dá para mudar para outra noite do mesmo passeio: o preço combinado não muda.
- Noite com presença marcada ou pagamento recebido não se cancela inteira. A dona resolve reserva por reserva.
