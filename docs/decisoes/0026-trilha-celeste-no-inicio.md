# 0026. A Trilha Celeste no endereço principal

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

A Trilha Celeste cresceu em `/trilha-celeste`, escondida do Google, enquanto o CosmicDay continuava na entrada. Com todas as páginas prontas, a troca precisava acontecer sem quebrar nenhum link que já existia.

## O que fazer com o CosmicDay

| Opção | A favor | Contra |
|---|---|---|
| Apagar | Menos código | Ninguém mais consegue ver de onde o projeto veio |
| Um projeto separado | Cada um no seu lugar | Dois repositórios e duas publicações para manter |
| **Mudar para `/cosmicday`** | O antes e o depois ficam no ar, lado a lado | O código antigo continua no projeto |

## O que fazer com os endereços

| Opção | A favor | Contra |
|---|---|---|
| Trocar só o "/" | Quase nenhuma mudança | Todos os endereços continuariam com `/trilha-celeste/` no meio, sem motivo |
| **Endereços curtos, com redirecionamento** (`/passeios`) | Fáceis de ler e enviar. Os antigos levam aos novos. | Mexe em muitos arquivos de uma vez |

## Como funciona

- `frontend/vercel.json` leva cada endereço antigo ao novo, com o que vem depois do `?` e do `#`. Links de e-mails antigos continuam valendo.
- O `noindex` saiu do site público. Login, reserva, conta, a página 404 e o CosmicDay continuam fora do Google.
- A publicação gera `sitemap.xml` e `robots.txt` a partir da mesma lista das páginas públicas.
- A descrição do Início diz que é um projeto de portfólio com uma agência fictícia, para ninguém a achar no Google e pensar que é uma empresa.
- A página 404 passou a ter o visual da Trilha Celeste, nos dois idiomas.

## O que perdemos

- O redirecionamento é permanente, e os navegadores o guardam. Voltar atrás seria mais difícil.
- Quem tinha o CosmicDay salvo nos favoritos agora vê a Trilha Celeste.
- O CosmicDay continua precisando de cuidado quando uma biblioteca muda.
