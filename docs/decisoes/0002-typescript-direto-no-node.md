# 0002. TypeScript direto no Node

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

O banco e os papéis (cliente, dona e guia) vão multiplicar os formatos de dados no backend. Em JavaScript, trocar um texto por um número só dá erro com o servidor no ar.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| Continuar em JavaScript | Nenhum trabalho agora | Os erros aparecem tarde, e converter depois do banco custa mais |
| Converter para JavaScript antes de rodar | É o jeito mais tradicional e aceita todo o TypeScript | Mais uma etapa e uma pasta gerada para cuidar |
| **O Node roda o TypeScript direto** | Sem etapa de montagem: o que está no Git é o que roda | Só aceita a parte do TypeScript que some ao rodar |

## A escolha

O **Node 24** roda os arquivos `.ts`. Ele ignora os tipos, sem conferir. Quem confere é o `npm run typecheck`, no computador e no CI.

O TypeScript **não substitui o Zod**: os tipos somem quando o programa roda, e o Zod confere o que chega de fora. Nas rotas, o tipo sai do próprio esquema do Zod, para não escrever a mesma regra duas vezes.

## O que perdemos

- Não dá para usar `enum` nem outros recursos que precisam virar JavaScript. O `erasableSyntaxOnly` avisa.
- Os imports precisam terminar em `.ts`.
- Os testes viraram `.ts` sem mudar o conteúdo, para provar que o comportamento é o mesmo. Por isso, eles ainda ficam fora da conferência de tipos.
- As respostas dos serviços de fora têm tipo, mas ainda não passam pelo Zod. Se um serviço mudar o formato, o tipo não avisa.

## Quando rever

Se uma biblioteca exigir um recurso que o Node não roda direto.
