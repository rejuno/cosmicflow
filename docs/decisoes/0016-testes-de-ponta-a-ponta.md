# 0016. Testes de ponta a ponta

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

Temos muitos testes, mas cada um olha uma parte. O site e o servidor podem estar certos sozinhos e não se entender juntos. Falta alguém que use o site como uma pessoa usaria.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Conferir à mão antes de publicar | Não precisa de nada novo | Cansa, e um dia alguém esquece |
| Cypress | Conhecido e fácil de começar | Não simula um celular de verdade, só o tamanho da tela |
| **Playwright** | Um código só para computador e celular, e grava o que deu errado | Mais uma ferramenta para manter |

## A escolha

**Playwright**, com o **axe** para a acessibilidade. As duas são gratuitas e ficam só nos testes: nada delas vai para o site.

O robô abre o Chrome e:

1. escolhe a noite, cria uma conta, reserva, encontra a viagem e cancela;
2. reserva na demonstração, sem cadastro, e abre a previsão da noite;
3. confere a acessibilidade de cada tela por onde passa e das outras telas públicas da Trilha Celeste.

Ele também falha se aparecer um erro no console, um bloqueio da CSP ou uma tela mais larga que o celular.

### Como ele não falha por acaso

- **Banco próprio** (`trilha_e2e`), separado do banco de desenvolvimento.
- **Previsão fixa.** O servidor do robô recebe sempre um céu limpo, em vez de perguntar ao MET Norway.
- **Site pronto, com a CSP da Vercel.** É o mesmo resultado do `npm run build`, e não a versão de desenvolvimento.

### Poucos, de propósito

Estes testes são os mais lentos. Eles cobrem o caminho principal. As regras continuam nos testes rápidos, e as disputas pela última vaga, nos testes do banco.

## O que perdemos

- Cada Pull Request ganha mais uma verificação, que leva alguns minutos.
- O robô usa só o Chrome. Um problema que só exista no Safari ou no Firefox passa.
- O axe acha só uma parte dos problemas de acessibilidade. Usar o site com o teclado e com um leitor de tela continua sendo tarefa de gente.
- Ele pede ao sistema para reduzir as animações, então as cenas em movimento não são conferidas aqui.
