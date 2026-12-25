# 0011. Código do celular, obrigatório para a dona

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

A dona vê os dados de todos os clientes e o dinheiro da agência. Se alguém descobrir a senha dela, descobre tudo.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| **Código de aplicativo (TOTP)** | De graça, funciona sem internet e em qualquer celular | Um site falso ainda pode pedir o código |
| Código por SMS | Todo mundo conhece | É pago, e o número pode ser clonado |
| Código por e-mail | Não pede aplicativo | Quem invade o e-mail entra. E o site ainda não envia e-mails |
| Chave de acesso (*passkey*) | Não cai em site falso | Mais uma peça para montar, e trocar de aparelho é mais difícil de explicar |

## A escolha

**Código de aplicativo**, com a parte pronta do Better Auth. As regras nossas:

- **É obrigatório, e quem cobra é o servidor.** A regra está em `can()`, junto das permissões: sem o código ativo, a dona não pode nada. Esconder a tela não bastaria.
- **Só vale depois do primeiro código certo.** Quem fecha a página no meio não fica trancado para fora.
- **Ativar desconecta os outros aparelhos.** Quem tinha entrado antes só com a senha não ganha os poderes da dona.
- **Trocar de celular pede a senha e um código**, mesmo para quem já entrou.
- **O segredo e os 10 códigos reserva ficam criptografados no banco.** A chave é `BETTER_AUTH_SECRET`, que está no painel do Render.

São 5 tentativas a cada entrada. Depois de 10 erros seguidos, o código da conta espera 15 minutos.

O QR Code é desenhado no navegador, com a `uqr`: uma dependência pequena, que não traz outras. Um serviço que gera a imagem receberia o segredo.

## O que perdemos

- Entrar leva um passo a mais.
- Se `BETTER_AUTH_SECRET` mudar, o segredo guardado não pode mais ser lido, e a dona precisa ativar de novo.
- Sem o celular **e** sem os códigos reserva, só quem cuida do banco devolve o acesso: apaga a linha de `two_factors` e volta `users.two_factor_enabled` para `false`.
- Entre a conta virar dona e o código ser ativado, quem tiver a senha pode ativar no próprio celular. Por isso, a dona ativa logo na primeira entrada.

## Quando rever

- Se os guias passarem a ver mais dados, `needsTwoFactor` pode incluir o papel deles.
- Uma chave de acesso protege também contra site falso.
