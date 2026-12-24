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
| **Exibir a partir do endereço da demonstração** | Já estão lá. Nada novo para contratar ou publicar | Se a demonstração sair do ar, essas fotos somem |
| Trocar por fotos livres | Nenhum cuidado com licença | Muda o visual aprovado e os guias |
| Guardar num serviço de imagens | Não depende da demonstração | Mais uma conta para cuidar |

## A escolha

**Three.js** para o 3D e **o endereço da demonstração** para as fotos do Freepik.

- As cenas ficam em `frontend/src/scenes`, fora dos componentes. Cada uma é uma função que liga a cena e devolve outra que a desliga.
- O texto da página chega primeiro. O Three.js só é baixado depois.
- Os movimentos simples usam CSS, sem a biblioteca de animação do protótipo.

## Cuidados

- **Sem placa de vídeo ou com erro no 3D:** a página continua completa, com fundo escuro e textos no lugar.
- **"Menos movimento" ligado no sistema:** nada anda sozinho e nenhum vídeo toca.
- **Foto que não carrega:** vira um desenho da serra. Na foto de um guia, fica a constelação dele.
- **CSP:** só imagens foram liberadas, e só do endereço exato da demonstração.
- **Foto nova:** antes de colocar em `frontend/public`, confira se a licença deixa distribuir.

## O que perdemos

- O site passa a depender da demonstração para parte das fotos.
- As cenas 3D não rodam no navegador simulado dos testes. A conferência delas é visual.
