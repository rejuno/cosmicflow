# A API

O servidor entrega os passeios, as próximas noites e a nota do céu. Todas as respostas são em JSON.

- **Endereço:** `https://cosmicflow.onrender.com`. No seu computador, `http://localhost:3000`.
- **Descrição completa:** [`/v1/openapi.json`](https://cosmicflow.onrender.com/v1/openapi.json), no formato OpenAPI. Programas como o Postman e o Insomnia importam esse endereço.
- **Limite:** 60 pedidos por minuto para cada IP.

| Pedido | O que responde |
|---|---|
| [`GET /v1/tours`](https://cosmicflow.onrender.com/v1/tours) | Todos os passeios |
| [`GET /v1/tours/observacao`](https://cosmicflow.onrender.com/v1/tours/observacao) | Um passeio |
| [`GET /v1/nights`](https://cosmicflow.onrender.com/v1/nights) | As próximas noites, com a nota do céu |
| [`GET /v1/sky-score?lat=-14.13&lon=-47.51`](https://cosmicflow.onrender.com/v1/sky-score?lat=-14.13&lon=-47.51) | A nota do céu de um lugar qualquer |

### Contas

Estas rotas são usadas pelo próprio site, em `https://cosmicflow-eta.vercel.app/v1`. O login fica em um cookie que nenhum script consegue ler.

| Pedido | O que faz |
|---|---|
| `POST /v1/auth/sign-up` | Cria uma conta de cliente e já entra |
| `POST /v1/auth/sign-in` | Entra. Na conta com o código do celular, responde `{ "needsCode": true }` e ainda não entra. |
| `POST /v1/auth/two-factor/verify` | Termina de entrar, com o código do celular ou um código reserva |
| `POST /v1/auth/demo` | Entra na demonstração, sem cadastro. Envie `{ "role": "customer" }`, `guide` ou `owner`. |
| `POST /v1/auth/forgot-password` | Pede por e-mail o link de criar outra senha. Responde `{ "canSend": false }` se o site não envia e-mails. |
| `POST /v1/auth/reset-password` | Troca a senha, com o código do link. Não entra na conta. |
| `POST /v1/auth/confirm-email` | Confirma o e-mail, com o código do link |
| `POST /v1/me/confirmation` | Pede outro link de confirmação |
| `POST /v1/auth/sign-out` | Sai |
| `POST /v1/auth/two-factor/setup` | O QR Code e os códigos reserva. Esta e as duas seguintes são só para a dona. |
| `POST /v1/auth/two-factor/activate` | Ativa, com o primeiro código |
| `POST /v1/auth/two-factor/remove` | Desliga, para trocar de celular |
| `GET /v1/me` | Diz quem entrou |
| `GET /v1/me/profile` e `PUT /v1/me/profile` | Os dados do cadastro, para ver e corrigir. Só para clientes. |
| `GET /v1/me/data` | Um arquivo com tudo o que guardamos sobre quem pede |
| `POST /v1/me/erase` | Apaga a conta de um cliente. Pede a senha, e responde 409 se há viagem pela frente. |
| `GET /v1/me/tours` e `/v1/me/nights` | Os passeios e as noites que a pessoa consegue reservar. Na demonstração, são os da cópia dela. |
| `GET /v1/team` | A equipe, com contato, e o que cada papel pode. Só para a dona. |
| `POST /v1/team` | Convida um guia. Ele cria a própria senha por um link. Só para a dona. |
| `POST /v1/team/:id/invite` | Envia outro link a quem ainda não criou a senha. Só para a dona. |
| `PUT /v1/team/:id/access` | Retira ou devolve o acesso de um guia. Só para a dona. |
| `GET /v1/activities` | Quem mudou o quê, com `page` e `pageSize`. Só para a dona. |
| `GET /v1/agenda?month=2026-12` | Todas as noites do mês, com guia e vagas. Só para a dona. |
| `GET /v1/agenda/overview` | Os números, a próxima saída e o que pede uma decisão. Só para a dona. |
| `GET /v1/agenda/options` | O que o formulário de nova noite já traz preenchido. Só para a dona. |
| `POST /v1/agenda/nights` | Abre uma noite, ou uma por semana, e diz quais datas pulou. Só para a dona. |
| `GET /v1/agenda/nights/:id` | Uma noite, com quem reservou, os contatos e o trabalho do guia. Para a dona e para o guia da noite. |
| `PUT /v1/agenda/nights/:id/prep` | Marca ou desmarca um item do material. Só para quem guia a noite. |
| `PUT /v1/agenda/nights/:id/report` | Envia ou corrige o relatório, depois que o passeio começa. Só para quem guia a noite. |
| `POST /v1/agenda/nights/:id/swap` | O guia pede a troca, com o motivo. |
| `DELETE /v1/agenda/nights/:id/swap` | O guia desiste do pedido. |
| `POST /v1/agenda/nights/:id/swap/refuse` | A dona mantém o guia. Para aceitar, ela muda o guia da noite. |
| `GET /v1/guide` | As próximas noites do guia e os relatórios que faltam. Só para guias. |
| `GET /v1/guide/nights-done` | As noites que ele já guiou, com quem veio e o céu que fez. Só para guias. |
| `GET /v1/guide/days-off` | As folgas marcadas. Só para guias. |
| `PUT /v1/guide/days-off/:date` | Marca uma folga. Com passeio no dia, responde 409. Só para guias. |
| `DELETE /v1/guide/days-off/:date` | Tira a folga. Só para guias. |
| `PUT /v1/guide/bookings/:id/attendance` | Marca `came` ou `missed` em campo. Repetir não muda nada. Para quem guia a noite. |
| `POST /v1/guide/bookings/:id/payment` | Recebe no local, em campo. Para quem guia a noite. |
| `GET /v1/agenda/nights/:id/targets` | As noites que podem receber o grupo, com vagas e nota do céu. Para a dona e para o guia da noite. |
| `POST /v1/agenda/nights/:id/cancel` | Cancela a noite. Com `moveTo`, move o grupo; sem, cada cliente escolhe. Para a dona e para o guia da noite. |
| `GET /v1/agenda/bookings` | As reservas, com busca, filtros e páginas. Só para a dona. |
| `POST /v1/agenda/bookings` | Reserva por um cliente, já cadastrado ou novo, com as mesmas regras do site. Só para a dona. |
| `GET /v1/agenda/bookings/sheet` | A planilha (CSV) das reservas, com os mesmos filtros. Só para a dona. |
| `GET /v1/agenda/bookings/:id` | Uma reserva, com os pagamentos desfeitos. Só para a dona. |
| `POST /v1/agenda/bookings/:id/cancel` | Cancela a pedido do cliente, mesmo fora do prazo. Só para a dona. |
| `POST /v1/agenda/bookings/:id/link` | Envia outro link de remarcação, quando o prazo do anterior acabou. Só para a dona. |
| `POST /v1/agenda/bookings/:id/payment` | Recebe no local: `pix`, `card` ou `cash`. Só para a dona. |
| `POST /v1/agenda/bookings/:id/payment/undo` | Desfaz o pagamento, sem apagar. Só para a dona. |
| `PUT /v1/agenda/bookings/:id/attendance` | Marca `came` ou `missed`, ou apaga a marca com `null`. Só para a dona. |
| `GET /v1/agenda/finance` | Recebido, a conferir e previsto: total, passeios, formas de pagamento e semanas. `period`: `month`, `last_month`, `last_60_days` ou `next_30_days`. Só para a dona. |
| `GET /v1/agenda/finance/sheet` | A planilha (CSV) do período, com uma linha por noite aberta. Só para a dona. |
| `GET /v1/agenda/customers` | Os clientes, com busca e páginas. Só para a dona. |
| `GET /v1/agenda/customers/sheet` | A planilha (CSV) dos clientes. Só para a dona. |
| `GET /v1/agenda/customers/:id` | A ficha de um cliente, com todas as reservas. Só para a dona. |
| `PUT /v1/agenda/nights/:id` | Muda horário, guia e vagas. Se o horário mudar, avisa quem reservou. Só para a dona. |
| `GET /v1/agenda/sky` | A previsão de cada lugar, as noites em risco, o limite e quem recebe os alertas. Só para a dona. |
| `POST /v1/agenda/sky/check` | Confere o céu agora. Repetir não repete avisos. Só para a dona. |
| `PUT /v1/agenda/sky/limit` | Muda a nota que gera um alerta, de 1 a 9. Só para a dona. |
| `PUT /v1/agenda/sky/people/:id` | Liga ou desliga os alertas de alguém da equipe. Só para a dona. |
| `GET /v1/agenda/tours` | Os passeios, com o que a dona pode mudar. Só para a dona. |
| `PUT /v1/agenda/tours/:slug` | Muda preço, vagas de costume e resumo. O preço vale só para reservas novas. Só para a dona. |
| `POST /v1/bookings` | Reserva. Só para clientes. |
| `GET /v1/bookings` | As reservas de quem pede |
| `GET /v1/bookings/{id}` | Uma reserva de quem pede, com a nota do céu e se dá para cancelar |
| `POST /v1/bookings/{id}/cancel` | Cancela, se o prazo ou o céu deixar. Não precisa enviar nada. |
| `GET /v1/bookings/{id}/reschedule` | A proposta de nova data, quando a agência cancela a noite |
| `POST /v1/bookings/{id}/reschedule` | Responde: `accept`, `choose`, com `nightId`, ou `cancel` |
| `POST /v1/reschedule` | A mesma proposta, com o código do e-mail e sem login |
| `POST /v1/reschedule/answer` | A mesma resposta, com o código. Vale uma vez. |
| `GET /v1/messages` | Os e-mails da agência para quem pede, os 50 mais recentes. Só para clientes. |
| `GET /v1/watches` | As noites de céu fechado que a pessoa acompanha. Só para clientes. |
| `PUT /v1/watches/:id` | Avise se o céu desta noite melhorar. Só para clientes. |
| `DELETE /v1/watches/:id` | Não avise mais. Só para clientes. |
| `POST /v1/jobs/sky-watch` | A tarefa do robô: confere o céu e apaga as demonstrações vencidas. Só com o segredo dela ([decisão 0021](decisoes/0021-vigia-do-ceu.md)). |
| `PUT /v1/bookings/{id}/travelers` | Diz quem vai, o recado para o guia e o contato de emergência. Substitui o que havia antes. |

Para reservar, envie `{ "nightId": "...", "people": 2, "idempotencyKey": "..." }`. A chave é um UUID sorteado a cada tentativa. Se a resposta não chegar, repita o pedido com a mesma chave: o servidor devolve a reserva que já fez, com o código 200 em vez de 201.

## As noites

| Filtro | Para que serve |
|---|---|
| `tour` | Só as noites de um passeio, como `observacao` |
| `from` e `to` | Da primeira à última data, no formato `AAAA-MM-DD` |
| `page` e `pageSize` | A página e quantas noites ela tem: 20, se você não disser, e no máximo 50 |

Exemplo de uma noite em `/v1/nights?tour=observacao&pageSize=1`:

```json
{
  "id": "6e1ad756-0570-4755-9566-18eddc3cd819",
  "date": "2026-12-24",
  "startsAt": "2026-12-24T23:30:00.000Z",
  "seats": 10,
  "freeSeats": 8,
  "guide": { "name": "Caio Reis" },
  "tour": {
    "slug": "observacao",
    "name": "Observação guiada no cerrado",
    "priceCents": 18000
  },
  "sky": { "status": "available", "score": 4.3, "level": "fair" }
}
```

- O preço vem em centavos: `18000` é R$ 180,00.
- O horário vem em UTC: `23:30` é 20h30 em Brasília.
- `seats` é o total de vagas, e `freeSeats`, quantas estão livres agora.

### A nota do céu

| `sky.status` | O que significa |
|---|---|
| `available` | Há nota (`score`) e nível (`level`): `good`, `fair` ou `poor` |
| `too_early` | Falta mais de 7 dias, e ainda não há previsão |
| `unavailable` | O serviço de previsão não respondeu. O resto da noite continua certo. |

## Quando algo dá errado

Toda resposta traz o cabeçalho `X-Request-Id`, com o número do pedido. Em um erro 500, informe esse número: com ele, achamos o que aconteceu ([decisão 0017](decisoes/0017-numero-de-cada-pedido.md)).

```json
{ "error": "Parâmetros inválidos", "details": { "page": "A página deve ser 1 ou mais" } }
```

| Código | Quando |
|---|---|
| 400 | Um filtro ou campo está errado. `details` diz qual. |
| 401 | Falta entrar na conta, ou o e-mail, a senha ou o código não conferem |
| 403 | Sua conta não pode fazer isso, ou o pedido veio de outro site |
| 409 | O e-mail já tem conta, o código do celular já está ativo, ou a noite não aceita a reserva: lotou, já começou, foi cancelada, o preço mudou ou a pessoa já reservou. Também quando não dá mais para cancelar ou mudar a reserva |
| 404 | O passeio, a noite, a reserva ou o endereço não existe |
| 410 | O link de remarcação já foi usado, foi trocado por outro ou venceu |
| 429 | Pedidos demais em um minuto, ou senhas e códigos errados demais |
| 503 | A previsão não respondeu, e sem ela não dá para fazer o pedido |
| 500 | Um problema nosso. Os detalhes ficam só no registro do servidor. |
| 502 | Só em `/v1/sky-score`: a previsão não respondeu |
