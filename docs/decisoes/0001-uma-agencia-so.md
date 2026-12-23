# 0001. Uma agência só

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

A primeira ideia era um sistema para **várias** agências de astroturismo, cada uma com a sua conta. Isso traria muito trabalho que o cliente nunca vê: separar os dados de cada agência, cobrar assinaturas e criar configurações para cada caso.

O problema mais interessante é outro: **o passeio depende do céu, e o céu muda.**

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Várias agências | Mostra como separar dados de empresas diferentes | Muito mais regras, telas e testes antes da primeira reserva funcionar |
| **Uma agência só** | Dá para fazer o caminho inteiro: cliente, dona e guia | Não serve para outra agência sem mudanças |
| Só o site público | Rápido de terminar | Não mostra reserva, permissões nem remarcação |

## A escolha

O sistema atende **uma agência fictícia**, a Trilha Celeste. O site público, a área do cliente e o sistema da equipe ficam no mesmo produto.

## O que perdemos

- Outra agência não consegue usar o sistema como ele está.
- Se um dia isso mudar, será preciso ligar cada passeio, noite e reserva a uma agência e revisar todas as permissões.

## Quando rever

Se aparecer uma segunda agência de verdade querendo usar o sistema.
