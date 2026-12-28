# 0025. Apagar a pessoa sem perder o caixa

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

A pessoa tem o direito de apagar os próprios dados (LGPD). Mas a reserva dela está ligada a um pagamento, e pagamento não se apaga ([decisão 0019](0019-pagamento-nao-se-apaga.md)). Se tudo sumisse, o financeiro de um mês já fechado mudaria.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Apagar tudo, com as reservas | Não sobra nada | Muda o caixa e as vagas de meses passados |
| Só desativar a conta | Simples, e dá para voltar atrás | Os dados continuam lá: não é apagar |
| Alguém da agência apaga quando pedirem | Nenhuma tela nova | Demora, depende de alguém e deixa espaço para erro |
| **Esvaziar a pessoa, na hora** | Os dados somem, e as contas continuam certas | Sobra uma linha vazia, que precisa ser protegida |

## A escolha

A linha da pessoa fica, sem nada que diga quem ela era.

- **Some na hora:** nome, e-mail, telefone, nascimento, cidade, contato de emergência, senha, sessões, mensagens, pedidos de aviso, nomes de quem foi e recados ao guia.
- **Fica:** a data, o número de pessoas, o valor e a presença de cada reserva.
- **O banco confere.** Uma regra `CHECK` recusa uma conta apagada que ainda tenha algum dado. Uma coluna esquecida no código daria erro, e não um vazamento.
- **Pede a senha.** Um celular esquecido aberto não basta.
- **Com viagem pela frente, não apaga.** O guia estaria esperando alguém sem nome. A pessoa cancela antes.
- **Reservar e apagar ao mesmo tempo:** os dois trancam a pessoa. Há um teste com os dois juntos.

Também entraram a correção dos dados, um arquivo com tudo o que temos sobre a pessoa e os prazos: nomes do grupo e recados somem 180 dias depois do passeio, e mensagens, depois de 1 ano. O robô que já confere o céu faz a limpeza.

## O que perdemos

- Não dá para desfazer.
- A linha vazia não é anonimato perfeito: quem lembra que "a Lia foi no dia 12" ainda acha a reserva daquele dia.
- Se o robô parar, os prazos também param.
- Uma cópia antiga do banco ainda tem os dados. Ao restaurar, é preciso apagar de novo quem já tinha pedido ([como fazer](../seguranca.md#se-perdermos-o-banco)).
- Quem trabalha na agência baixa os dados, mas não apaga a conta sozinho.
