# 0015. Links secretos por e-mail

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

Quem esquece a senha precisa provar que é dono da conta. A prova é abrir um link que só chega no e-mail dela. Quem conseguir esse link consegue a conta, então ele não pode ficar largado em lugar nenhum.

A [caixa de saída](0014-caixa-de-saida.md) complica: a mensagem espera no banco até o carteiro passar.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Guardar o link junto com a mensagem | O mais simples | Quem ler o banco troca a senha de qualquer pessoa |
| Enviar na hora, fora da caixa de saída | O link não espera em lugar nenhum | Se o serviço de e-mail cair, o pedido se perde |
| **Criar o link só na hora de enviar** | O pedido não se perde, e o segredo nunca fica guardado | O carteiro precisa conhecer o login |

## A escolha

**Criar o link só na hora de enviar.** A caixa de saída guarda apenas "a pessoa X pediu para trocar a senha". Quando o carteiro vai enviar, ele cria o código, coloca no e-mail e guarda no banco só o **hash**, que não serve para abrir o link.

De quebra, o prazo começa a contar no envio, e não no pedido.

### As proteções

- **Vale pouco e uma vez só:** 1 hora para a senha, 24 horas para confirmar o e-mail. Trocar a senha cancela os outros links.
- **A resposta é a mesma com ou sem conta**, e o servidor faz a mesma consulta nos dois casos. Ninguém descobre por ali quem é cliente.
- **Trocar a senha desconecta todos os navegadores**, e um e-mail avisa a pessoa.
- **O código do celular continua valendo.** Trocar a senha não deixa ninguém entrar: a dona ainda precisa do celular.
- **O código vai depois do `#`.** O navegador não manda essa parte a servidor nenhum, então ela não aparece em registros de acesso.
- **Há limite de pedidos:** 5 por hora para cada e-mail, para ninguém encher a caixa de outra pessoa.
- **Confirmar o e-mail pede um clique.** Alguns programas de e-mail abrem os links sozinhos, para procurar vírus, e gastariam o código.

### Sem serviço de e-mail

No site no ar ainda não há envio, porque falta um domínio. O servidor diz isso, a tela explica e nenhum pedido é guardado. O link nunca aparece na tela: seria entregar a conta a quem digitasse o e-mail.

## O que perdemos

- Alguém pode gastar os 5 pedidos de uma pessoa, e ela espera até uma hora. É melhor do que receber centenas de e-mails.
- Se o servidor cair entre enviar e anotar que enviou, a pessoa recebe dois links. Os dois funcionam, até ela usar um.
- Confirmar o e-mail ainda não é obrigatório para nada. Quando o envio de verdade for ligado, é preciso decidir se as mensagens de reserva saem só para e-mails confirmados.
