# O produto

A Trilha Celeste é o site e o sistema de uma agência **fictícia** de passeios para ver estrelas na Chapada dos Veadeiros.

O problema central é simples: **o passeio depende do céu, e o céu muda.** O sistema ajuda o cliente a escolher uma boa noite e ajuda a agência a agir quando a previsão piora.

> **Situação:** as telas e as regras já funcionam na [demonstração](https://trilha-celeste.vercel.app), com dados de exemplo.
> A versão com servidor e banco de dados está em construção. Este documento descreve aonde ela deve chegar.

## Quem usa

### Cliente
- **Problema:** marca o passeio sem saber se o céu vai estar aberto e pode perder a viagem.
- **O que o sistema faz:** mostra a nota do céu de cada noite, avisa se a previsão estiver ruim e permite cancelar ou escolher outra data.
- **Precisa conseguir:**
  - comparar as noites antes de reservar;
  - ver em um só lugar a data, o guia, o ponto de encontro e o que levar;
  - pedir um aviso se o céu melhorar.

### Dona da agência
- **Problema:** precisa mudar o valor dos passeios e saber o que está acontecendo em cada um. Quando o tempo fecha, tem um grupo inteiro para avisar e remarcar.
- **O que o sistema faz:** reúne preços, agenda, vagas e andamento dos passeios. Quando uma noite é cancelada, ajuda a mover o grupo.
- **Precisa conseguir:**
  - mudar um preço sem alterar o que já foi reservado;
  - ver quantas pessoas vão em cada noite;
  - cancelar ou remarcar uma noite inteira de uma vez;
  - registrar os pagamentos feitos no local;
  - convidar novos guias e retirar o acesso de quem sai.

### Guia
- **Problema:** recebe muitos chamados e tem dificuldade para organizar a agenda. Durante o passeio, trabalha no escuro e pelo celular.
- **O que o sistema faz:** mostra as noites dele em ordem, impede dois passeios na mesma noite e reúne o que ele precisa em campo.
- **Precisa conseguir:**
  - marcar folga e pedir troca à dona;
  - conferir o material e a lista de pessoas;
  - usar a tela no escuro, com luz vermelha;
  - registrar como foi a noite.

## O caminho principal

1. A cliente compara as notas do céu e reserva uma noite.
2. O guia vê o grupo na agenda e prepara o material.
3. Se a previsão piora, a dona e o guia recebem um alerta.
4. A dona mantém, cancela ou remarca a noite.
5. No dia, o cliente paga no local, e o guia registra a presença e o relatório.

## O que cada um pode fazer

| Ação | Cliente | Guia | Dona |
|---|:---:|:---:|:---:|
| Reservar e cancelar a própria reserva | ✅ | | |
| Ver a lista de pessoas de uma noite | | Só das noites dele | ✅ |
| Abrir noites e mudar horário, vagas e guia | | | ✅ |
| Cancelar ou remarcar uma noite | | Só as noites dele | ✅ |
| Registrar presença e pagamento no local | | Só nas noites dele | ✅ |
| Conferir o material e fazer o relatório | | Só nas noites dele | Só nas que ela guia |
| Marcar folga e pedir troca | | ✅ | |
| Responder a um pedido de troca | | | ✅ |
| Desfazer um pagamento | | | ✅ |
| Ver todas as reservas e clientes, e reservar por alguém | | | ✅ |
| Mudar o preço de um passeio | | | ✅ |
| Convidar guias e retirar acessos | | | ✅ |
| Pedir um aviso se o céu melhorar | ✅ | | |
| Mudar o limite do alerta de céu e quem recebe | | | ✅ |
| Ver quem mudou o quê | | | ✅ |
| Ver o financeiro completo | | | ✅ |

## O que não vamos fazer

- **Pagamento online:** o cliente paga no local. Evita guardar dados de cartão.
- **Várias agências:** o sistema atende uma só. Assim as regras ficam mais simples.
- **WhatsApp automático:** a mensagem abre pronta, e a pessoa envia com um botão.
- **Aplicativo para baixar:** o site funciona no celular e evita manter dois produtos.
- **Prometer céu aberto:** a nota é uma estimativa. O sistema informa, e a pessoa decide.

## Como saber se deu certo

- A última vaga nunca é vendida duas vezes, mesmo com pedidos ao mesmo tempo.
- Ninguém vê nem altera o que não é seu.
- O mesmo alerta nunca é enviado duas vezes.
- Mudar um preço não altera nenhuma reserva antiga.

Cada item desta lista vai ter um teste automático.
