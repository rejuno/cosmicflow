# 0027. O enfeite liga depois do primeiro gesto

Data: 29/12/2026

## O problema

A página inicial tirava 65 de 100 em desempenho no celular, no PageSpeed do Google. As outras três notas eram 100. Dois motivos pesavam mais:

- As nuvens, o céu e o telescópio em 3D eram preparados logo na chegada, e o processador ficava ocupado por 3,5 segundos. Nada disso aparece antes de a pessoa rolar a página.
- O celular baixava dois vídeos em 1080p, quase 10 MB.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Tirar todo o 3D | A página mais leve possível | Perde a cara do site |
| Ligar o 3D alguns segundos depois | Simples | A travada continua, só muda de hora |
| Ligar no primeiro gesto da pessoa | Quem chega já lê e clica. Quem não rola não gasta bateria | As cenas levam um instante para aparecer |

## A escolha

**Ligar no primeiro gesto**, com `onFirstMove` (`frontend/src/scenes/motion.ts`): rolar, tocar, mexer o mouse ou usar o teclado.

- **Céu:** até o gesto, fica um degradê parado com as mesmas cores. Ele foi reescrito em WebGL puro, sem o Three.js.
- **Telescópio:** só existe em telas a partir de 900 pixels. O celular não baixa o Three.js.
- **Nuvens:** a placa de vídeo prepara o desenho por conta própria, e a página só pergunta se já terminou.
- **Vídeos:** o primeiro começa depois que a página carregou. O celular recebe uma versão de 540p.
- **Fontes:** não seguram mais a primeira tela. As do CosmicDay saem só nele.
- **Abertura animada:** só no computador.

## O que perdemos

- Quem chega vê o texto por um instante em uma letra parecida, até a fonte do site chegar.
- O celular ficou sem o telescópio e sem a abertura.
- O planeta de Explorar o céu continua ligando na chegada, porque é o destaque daquela página. Em aparelho sem placa de vídeo, ela é mais lenta.
