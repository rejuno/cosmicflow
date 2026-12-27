# 0022. O guia em campo: no escuro, com uma mão e pouco sinal

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

O guia recebe o grupo à noite, na estrada, com uma mão ocupada. O sinal some. A luz branca do celular estraga a visão noturna de todos, que leva uns 20 minutos para voltar. Uma chegada marcada não pode se perder nem contar duas vezes.

## As opções

| Opção para a falta de sinal | A favor | Contra |
|---|---|---|
| Pedir para tentar de novo | Nada a fazer | O guia volta ao papel |
| Site que abre sem internet (service worker) | Abre até sem sinal nenhum | Uma versão antiga pode ficar presa no celular, e a lista com nomes e telefones ficaria guardada nele |
| **Fila das marcas no celular** | Pequena, fácil de testar, e guarda quase nada | A página precisa ter sido aberta com sinal |

## A escolha

**Guardar antes, enviar depois.** Cada marca entra em uma fila no `localStorage` e só sai quando o servidor responde. Ela tenta de novo ao abrir a página, quando o sinal volta e a cada 20 segundos (`src/lib/arrivals.ts`). Uma recusa do servidor tira a marca da fila e mostra o motivo.

**Repetir não muda nada.** A resposta pode se perder depois de o servidor gravar. Por isso a rota aceita a mesma marca duas vezes (`PUT /v1/guide/bookings/:id/attendance`).

**O celular guarda pouco.** Só o número da reserva e a marca, em uma fila para cada pessoa. O nome e o telefone ficam na memória da página aberta.

**Dinheiro espera o sinal.** Um pagamento só aparece como recebido quando o servidor confirma.

**Luz vermelha na tela inteira.** Uma camada deixa passar só o vermelho de cada cor, sem mudar tela por tela. Ela fica ligada até o guia desligar.

**A troca é uma mudança de guia.** A dona aceita escolhendo outra pessoa, com as mesmas regras de sempre. Marcar folga e receber uma noite trancam a mesma pessoa no banco: os dois não passam juntos.

**O recado só abre o WhatsApp.** Quem envia é o guia, uma conversa de cada vez. Um robô de envio custa por mensagem e pede o cadastro da agência na Meta.

## O que perdemos

- Sem sinal, a página não abre do zero. O guia precisa abrir a noite antes de sair, e não recarregar.
- Se ele limpar os dados do navegador antes de o sinal voltar, as marcas guardadas somem.
- O teclado e as listas do celular são do aparelho: a luz vermelha não muda a cor deles.
- Em um grupo grande, são vários toques para mandar o mesmo recado.
