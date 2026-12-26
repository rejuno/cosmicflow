# 0010. Login com Better Auth, e só as nossas rotas

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

O sistema precisa saber **quem é** a pessoa e **o que ela pode**. Um erro aqui expõe dados de clientes.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| **Better Auth** | Código aberto, e as contas ficam no nosso banco | Mais uma dependência para manter atualizada |
| Escrever do zero | Controle total | Um erro pequeno vira falha de segurança |
| Clerk ou Auth0 | Rápido | Os dados ficam fora |

## A escolha

**Better Auth** para o que é perigoso escrever à mão: hash da senha, sessão e cookie. O resto é nosso:

- **Só existem as rotas que escrevemos.** A biblioteca traz dezenas de rotas prontas, e nenhuma é ligada. Assim, todo pedido passa pelo Zod, e todo erro sai no formato da API.
- **As permissões ficam em um arquivo só**, `backend/src/domain/permissions.ts`. O que não está escrito é negado.
- **A sessão é lida do banco a cada pedido.** Sair, mudar o papel ou retirar um acesso vale na hora.

## Um endereço só

O site está na Vercel e o servidor no Render. Navegadores bloqueiam cookie entre sites diferentes. Por isso, a Vercel repassa `/v1` para o Render, e o cookie passa a ser do próprio site. No computador, o Vite faz o mesmo.

O cookie não pode ser lido por JavaScript, então o site não sabe se há alguém conectado. Para não perguntar em toda visita, o navegador guarda um lembrete de que alguém entrou ali. O lembrete não dá acesso a nada: quem decide é o servidor.

As consultas públicas continuam indo direto ao Render.

Com isso, o servidor vê os pedidos chegando da Vercel, e não do visitante. O IP do visitante vem em um cabeçalho que alguém pode inventar ao chamar o Render direto. Então cada limite tem um par que não depende dele: o IP da conexão ou a conta que a pessoa tenta abrir.

## O que perdemos

- Uma consulta ao banco em cada pedido com login.
- Funções novas do Better Auth precisam de uma rota nossa.
- Quem erra 10 vezes a senha de alguém bloqueia as entradas naquela conta por até 15 minutos. Quem já entrou continua conectado.
- O cadastro diz que o e-mail já tem conta. Ajuda o cliente, mas revela que a conta existe. Há um limite de cadastros por endereço.
- Recuperar a senha e confirmar o e-mail dependem do envio de e-mails: veja a [decisão 0015](0015-links-por-e-mail.md).

## Quando rever

- Com domínio próprio, `site` e `api` podem ser subdomínios, sem o repasse.
- Com mais de um servidor, os limites precisam sair da memória.
