# Trilha Celeste

Site e sistema de uma agência **fictícia** de passeios para ver estrelas na Chapada dos Veadeiros.
O cliente escolhe a noite pela previsão do céu, a dona cuida da agência e o guia trabalha em campo.

> 🌠 **Veja no ar:** [trilha-celeste.vercel.app](https://trilha-celeste.vercel.app) · [Como foi feito](https://trilha-celeste.vercel.app/#/bastidores)
>
> Esta é a **demonstração navegável**: telas e regras funcionam, mas os dados ficam só no seu navegador.
> O projeto real, com React, TypeScript e servidor em Node.js, está em construção neste mesmo repositório, nas pastas [`frontend`](../frontend) e [`backend`](../backend). O banco de dados dele, em PostgreSQL, já está no ar.

## Rodar no seu computador

**Jeito rápido:** na [página inicial do repositório](https://github.com/rejuno/cosmicflow), clique em **Code** e em **Download ZIP**. Extraia, entre na pasta `demo` e abra `site/index.html` com dois cliques.

**Com Node.js 22 ou mais novo**, sem instalar dependências:

```bash
cd demo
npm start   # abre em http://localhost:4321
npm test    # roda as provas das regras
```

As fontes, as animações e o 3D vêm da internet. Algumas fotos aparecem só na versão online: a licença delas não permite distribuir os arquivos aqui.

**Banco de dados e chaves:** esta demonstração não usa nenhum dos dois, então não há nada para configurar. No projeto real, você usa o seu próprio banco e as suas próprias chaves: siga o [guia passo a passo](../README.md#1-instale).

## O que experimentar

Use a barra no alto do site para trocar de pessoa. A cópia é só sua: mexa à vontade e clique em **Recomeçar** para voltar ao início.

| Entre como | Experimente |
|---|---|
| **Cliente Ana** | Reservar uma noite, cancelar por causa do céu, pedir aviso se a previsão melhorar |
| **Dona Marina** | Repetir noites na agenda, mudar um preço, cancelar uma noite e remarcar o grupo |
| **Guia Caio** | Conferir o material, pedir troca de guia, ligar a luz vermelha |

## Decisões técnicas

A página **Como foi feito** (`#/bastidores`) explica cada decisão com o problema, a escolha e o que se perde. Em resumo:

- **Uma cópia particular por visitante**, guardada no navegador. Dá para testar tudo sem afetar outras pessoas.
- **Regras separadas das telas.** Cada regra é uma função que recebe os dados e devolve `{ ok }` ou `{ ok: false, erro }`.
- **O horário entra como parâmetro**, então dá para testar "até 48 horas antes" sem esperar.
- **Permissão dentro da regra**, e não só no botão escondido.
- **Preço guardado na reserva**, para uma mudança de tabela não alterar o que foi combinado.
- **Avisos idempotentes:** rodar a tarefa duas vezes não manda dois e-mails.

## Limites conhecidos

- As regras rodam no navegador, então **podem ser burladas**. No projeto real elas ficam no servidor.
- O login é simulado, e nenhum e-mail ou WhatsApp é enviado.
- As nuvens da previsão são de exemplo. A fase da Lua é calculada.
- Duas pessoas não disputam a mesma vaga, porque cada visitante tem a própria cópia dos dados.

## Onde está cada coisa

| Caminho | O que tem |
|---|---|
| `site/js/regras.js` | Reserva, cancelamento, remarcação, avisos e cadastro |
| `site/js/regras-gestao.js` | Agenda, pagamento, equipe e trabalho do guia |
| `site/js/provas.js` | As provas das 17 regras, usadas no site e no terminal |
| `site/js/dados.js` | Dados de exemplo |
| `site/js/cliente.js`, `gestao.js`, `campo.js` | Telas do cliente, da dona e do guia |
| `servidor.mjs` | Servidor local, com os mesmos cabeçalhos de segurança do site no ar |

## Uso de IA

O projeto foi construído com ajuda de IA (Claude Code). A definição do produto e a aprovação de cada tela foram minhas.
As regras têm prova automática, e os limites estão escritos acima.

## Créditos

Fotos: Pexels, Freepik e Wikimedia Commons ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br)). A lista com os autores está em `#/bastidores#creditos`.
Vídeos: Pexels. Bibliotecas: [Three.js](https://threejs.org) e [Motion](https://motion.dev).
