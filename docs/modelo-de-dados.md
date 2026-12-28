# O modelo de dados

Este é o desenho do banco PostgreSQL. Ele nasceu das [regras](regras.md): cada regra importante precisa de um lugar que a garanta.

> **Situação:** `users`, `places`, `tours`, `nights`, `bookings`, `travelers`, `payments` e as tabelas do login já existem, em `backend/prisma`. As outras entram aos poucos, junto com a funcionalidade que precisa delas. A [API](api.md) e as páginas da Trilha Celeste já usam essas tabelas.

## A ideia principal

Cada noite é um **passeio** em uma **data**, com um **guia**. Cada reserva liga um **cliente** a uma **noite**.

O desenho mostra só as colunas principais.

```mermaid
erDiagram
    places ||--o{ tours : "recebe"
    tours ||--o{ nights : "acontece em"
    users ||--o{ nights : "guia"
    users ||--o{ bookings : "faz"
    nights ||--o{ bookings : "tem"
    bookings ||--o{ travelers : "leva"
    bookings ||--o{ payments : "recebe"
    bookings ||--o{ reschedule_links : "gera"

    users {
        uuid id PK
        text name
        text email UK
        text phone
        enum role "customer, guide, owner"
        boolean active
    }
    places {
        uuid id PK
        text name
        numeric latitude
        numeric longitude
    }
    tours {
        uuid id PK
        uuid place_id FK
        text name
        int price_cents "preço atual"
        int default_seats
    }
    nights {
        uuid id PK
        uuid tour_id FK
        uuid guide_id FK
        date night_date
        timestamptz starts_at
        int seats
        enum status "open, cancelled"
        enum cancel_reason "sky, rain, guide, road"
    }
    bookings {
        uuid id PK
        uuid night_id FK
        uuid customer_id FK
        int people
        int unit_price_cents "preço combinado"
        text status
        timestamptz cancelled_at
        enum cancel_reason "customer, sky"
        text guide_note "recado para o guia"
        text attendance "came, missed ou vazio"
        bool paid "mantido por um gatilho"
        uuid idempotency_key "única por cliente"
    }
    travelers {
        uuid id PK
        uuid booking_id FK
        int position "a ordem na lista"
        text name
    }
    payments {
        uuid id PK
        uuid booking_id FK
        int amount_cents
        text method "pix, card, cash"
        uuid received_by FK
        timestamptz undone_at
        uuid undone_by FK
    }
    reschedule_links {
        uuid id PK
        uuid booking_id FK
        uuid from_night_id FK "a noite cancelada"
        uuid to_night_id FK "vazio: o cliente escolhe"
        text token_hash UK
        timestamptz expires_at
        timestamptz closed_at
        enum outcome "accepted, chosen, cancelled, expired, replaced"
    }
```

## Tabelas de apoio

| Tabela | Para que serve | Entra na melhoria |
|---|---|---|
| `messages` | Caixa de saída dos e-mails. É gravada junto com a reserva e enviada depois ([decisão 0014](decisoes/0014-caixa-de-saida.md)). | 21 |
| `audit_log` | Quem da equipe fez o quê e quando. Só recebe linhas novas ([decisão 0018](decisoes/0018-registro-de-mudancas.md)). | 23 |
| `sky_watches` | Pedidos de "avise se o céu melhorar", com a nota do dia do pedido e a do aviso ([decisão 0021](decisoes/0021-vigia-do-ceu.md)). | 26 |
| `sky_alerts` | Alertas de céu ruim já enviados, para não repetir. | 26 |
| `night_reports` | O relatório do guia depois do passeio. | 27 |
| `night_prep_items` | O material já conferido em cada noite. | 27 |
| `days_off` | As folgas dos guias. | 27 |
| `swap_requests` | Pedidos de troca de guia. | 27 |

As principais entram antes: `users`, `places`, `tours` e `nights` na 15, `bookings` na 19, `travelers` na 20, `payments` na 24 e `reschedule_links` na 25.

O login usa mais quatro, no formato que o Better Auth pede ([decisão 0010](decisoes/0010-login.md)):

| Tabela | Para que serve |
|---|---|
| `accounts` | O hash da senha, separado dos dados da pessoa |
| `sessions` | Quem está conectado. Apagar a linha desconecta na hora. |
| `verifications` | Códigos com prazo, como o de criar outra senha |
| `two_factors` | O segredo do código do celular e os códigos reserva, criptografados ([decisão 0011](decisoes/0011-codigo-do-celular.md)) |

A demonstração usa mais uma ([decisão 0012](decisoes/0012-demonstracao-com-copia-particular.md)): `workspaces`, com uma linha para cada cópia dos dados e o prazo dela. `users`, `tours`, `nights`, `bookings`, `travelers`, `payments`, `reschedule_links`, `messages`, `sky_alerts`, `sky_watches`, `audit_log`, `night_reports`, `night_prep_items`, `days_off` e `swap_requests` têm a coluna `workspace_id`, que diz de qual cópia é a linha. As próximas tabelas da agência também terão.

## Os estados de uma reserva

```mermaid
stateDiagram-v2
    [*] --> confirmed: cliente reserva
    confirmed --> awaiting_customer: agência move o grupo
    confirmed --> choose_date: agência cancela a noite
    awaiting_customer --> confirmed: cliente aceita ou escolhe outra data
    awaiting_customer --> awaiting_customer: a nova noite também cai
    awaiting_customer --> choose_date: link expira ou a nova noite é cancelada
    choose_date --> confirmed: cliente escolhe uma data
    confirmed --> cancelled: cliente ou agência cancela
    awaiting_customer --> cancelled: cliente ou agência cancela
    choose_date --> cancelled: cliente ou agência cancela
    cancelled --> [*]
```

Só `confirmed` e `awaiting_customer` ocupam vaga. Uma passagem que não está no desenho é recusada (`backend/src/domain/reschedule.ts`, [decisão 0020](decisoes/0020-remarcar-por-link.md)).

## O que o próprio banco garante

Mesmo que o código tenha um erro, o banco recusa estes casos:

| Regra | Como o banco garante |
|---|---|
| Um guia tem só um passeio por noite | Índice único em `guide_id` e `night_date`, só para noites abertas |
| O mesmo passeio não se repete na mesma data | Índice único em `tour_id` e `night_date`, só para noites abertas |
| A pessoa não reserva a mesma noite duas vezes | Índice único em `customer_id` e `night_id`, só para reservas que ocupam vaga |
| Clique duplo não cria duas reservas | Índice único em `customer_id` e `idempotency_key` |
| Cada reserva tem só um pagamento válido | Índice único em `booking_id`, só onde `undone_at` está vazio |
| A reserva diz se está paga, e combina com os pagamentos | Gatilho em `payments`, que atualiza `paid` ([decisão 0023](decisoes/0023-medir-antes-de-otimizar.md)) |
| O link de remarcação não se repete | `token_hash` único. O código original nunca é guardado. |
| Cada reserva tem só um link aberto | Índice único em `booking_id`, só onde `closed_at` está vazio |
| O mesmo alerta não sai duas vezes | Índice único em `night_id` e na nota do céu |
| Cada noite tem um relatório e um pedido de troca aberto, no máximo | `night_id` único em `night_reports`, e em `swap_requests` só onde `closed_at` está vazio |
| Um cliente só tem um pedido de aviso esperando por noite | Índice único em `user_id` e `night_id`, só para os que ainda não foram avisados |
| Vagas de 1 a 30, reserva de 1 a 8 pessoas, preço maior que zero | Restrições `CHECK` |
| Não existe reserva sem cliente ou sem noite | Chaves estrangeiras |
| A data da noite combina com o horário | `CHECK`: a noite vai do meio-dia ao meio-dia seguinte, no fuso de Brasília |
| O contato de emergência tem nome **e** telefone, ou nenhum dos dois | `CHECK` em `users` |
| Uma conta apagada não guarda nada de quem era | `CHECK` em `users`, com `erased_at` ([decisão 0025](decisoes/0025-apagar-sem-perder-o-caixa.md)) |
| Reserva cancelada tem data, e as outras não | `CHECK` em `bookings` |
| Um e-mail não vira duas contas por causa de maiúscula | `CHECK`: o e-mail é guardado em minúsculas |

## O que o servidor garante

Estas regras dependem de contas, do horário ou de quem pede. O servidor confere cada uma dentro de uma transação:

- **A última vaga:** soma as vagas ocupadas com a noite travada, para dois pedidos não passarem juntos ([decisão 0013](decisoes/0013-a-ultima-vaga.md)).
- **O prazo de 48 horas** e a exceção por causa do céu.
- **As permissões:** o guia só mexe nas noites dele.
- **Quem guia é da equipe:** o banco garante que a pessoa existe, e o servidor confere se é guia ou dona.
- **Um nome para cada vaga** da reserva.
- **Folga em dia com passeio:** o guia precisa pedir a troca. Marcar folga e receber uma noite trancam a mesma pessoa, para não passarem juntas ([decisão 0022](decisoes/0022-o-guia-em-campo.md)).

## Decisões

| Decisão | Por quê | O que se perde |
|---|---|---|
| O preço fica no passeio **e** na reserva | São coisas diferentes: o preço de hoje e o preço combinado. Mudar um não altera o outro. | Parece repetido para quem vê pela primeira vez |
| Dinheiro em centavos, com número inteiro | Número com vírgula pode errar no arredondamento | É preciso converter para mostrar na tela |
| Cancelar muda o estado, não apaga | O histórico e o financeiro continuam certos | As consultas precisam filtrar os cancelados |
| Vagas livres são calculadas, não guardadas | Um contador separado pode ficar errado | A conta é feita a cada consulta |
| `night_date` separada de `starts_at` | Um passeio que passa da meia-noite continua sendo da mesma noite | Dois campos que precisam combinar |
| Desfazer pagamento preenche `undone_at` | Fica registrado que o pagamento existiu | Mais um filtro nas consultas |

## Dados pessoais

- Guardamos só o necessário para o passeio: nome, contato, data de nascimento e contato de emergência.
- Dados de cartão não são guardados, porque o pagamento é no local.
- Na demonstração, todos os dados são inventados.

## Ainda em aberto

- **Por quanto tempo guardar os dados pessoais:** decidir na melhoria 34.
