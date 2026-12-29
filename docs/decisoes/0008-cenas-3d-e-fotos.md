# 0008. Cenas 3D e fotos no site

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

O visual aprovado no protótipo tem céu e telescópio em 3D, nuvens, vídeos e muitas fotos. Isso precisa entrar no site sem deixar a página lenta, sem travar quem não pode ver animação e sem quebrar a licença das fotos.

## As opções

**Para desenhar em 3D**

| Opção | A favor | Contra |
|---|---|---|
| **Three.js, carregado depois da página** | É o que o protótipo usa. As cenas já estavam aprovadas | Uma dependência grande, de cerca de 540 KB antes da compressão |
| React Three Fiber | Mais parecido com o resto do código React | Refazer cenas prontas e somar outra dependência |
| Trocar por vídeo ou imagem | Nenhuma dependência | O telescópio deixa de acompanhar a rolagem |

**Para as fotos do Freepik**, que podem aparecer no site com crédito, mas não ser distribuídas no Git

| Opção | A favor | Contra |
|---|---|---|
| **Copiar para o site na hora de publicar** | O site tem a cópia dele, e o Git não recebe nenhuma | A publicação precisa achar as fotos em algum lugar |
| Exibir a partir do endereço da demonstração | Nada a copiar | Se a demonstração sair do ar, essas fotos somem |
| Trocar por fotos livres | Nenhum cuidado com licença | Muda o visual aprovado e os guias |
| Guardar num serviço de imagens | Um lugar só para as fotos | Mais uma conta para cuidar |

## A escolha

**Three.js** para o 3D e **uma cópia feita na publicação** para as fotos do Freepik.

- As cenas ficam em `frontend/src/scenes`, fora dos componentes. Cada uma é uma função que liga a cena e devolve outra que a desliga.
- O texto da página chega primeiro. Só o telescópio usa o Three.js, e só no computador ([decisão 0027](0027-enfeite-depois-do-primeiro-gesto.md)).
- Os movimentos simples usam CSS, sem a biblioteca de animação do protótipo. A abertura também: só aparece na primeira visita e não atrasa a página que está por baixo.
- `frontend/scripts/licensed-photos.ts` roda antes do `dev` e do `build`. Ele baixa as fotos para `public/agency/licensed`, que o Git ignora.
- São dois lugares de onde baixar: a demonstração e o próprio site já publicado.
- Se faltar alguma na Vercel, a publicação para, e a versão anterior continua no ar com todas as fotos.

## Cuidados

- **Sem placa de vídeo ou com erro no 3D:** a página continua completa, com fundo escuro e textos no lugar.
- **Movimento calmo:** entrada de bloco leva pelo menos 1 segundo e anda pouco. Informação nunca abre só por passar o mouse: a pessoa clica.
- **"Menos movimento" ligado no sistema:** nada anda sozinho e nenhum vídeo toca.
- **Foto que não carrega:** vira um desenho da serra. Na foto de um guia, fica a constelação dele.
- **CSP:** nenhum endereço novo foi liberado, porque as fotos saem do próprio site.
- **Foto nova:** antes de colocar em `frontend/public`, confira se a licença deixa distribuir. Se não deixar, publique na demonstração e ponha o nome em `frontend/src/content/licensedPhotos.ts`.

## O que perdemos

- Quem baixa o projeto precisa de internet na primeira vez. Sem ela, essas fotos viram o desenho da serra.
- As cenas 3D não rodam no navegador simulado dos testes. A conferência delas é visual.
