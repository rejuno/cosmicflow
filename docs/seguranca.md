# Segurança

A ideia é usar **camadas**: a tela orienta, o servidor decide e o banco recusa o impossível. Se uma falha, a outra segura.

> **Situação em dezembro de 2026:** a Trilha Celeste já tem contas, login e as telas de entrar e criar conta.
> As proteções marcadas como "Planejado" entram junto com a parte da Trilha Celeste que precisa delas.

## Riscos e proteções

| Risco | Proteção | Situação |
|---|---|---|
| Alguém ver uma chave de API | As chaves ficam só no servidor. O `.env` não vai para o Git. | ✅ Existe |
| Pedido com dado inválido | O servidor confere toda entrada com Zod e responde com erro 400 | ✅ Existe |
| A API mostrar o contato da equipe | Cada consulta escolhe as colunas que saem, e um teste procura e-mail e telefone na resposta | ✅ Existe |
| Uma pessoa sobrecarregar a API | Limite de 60 pedidos por minuto para cada IP | ✅ Existe |
| Outro site ler a API pelo navegador | CORS com lista de sites permitidos | ✅ Existe |
| Um erro revelar detalhes internos | O visitante recebe uma mensagem genérica, e o detalhe fica no log. O número do pedido liga os dois ([decisão 0017](decisoes/0017-numero-de-cada-pedido.md)) | ✅ Existe |
| A localização de alguém parar no log | O log não guarda o que vem depois do `?` no endereço. Há teste | ✅ Existe |
| Código estranho rodar na página | Política de conteúdo (CSP): só roda script do próprio site | ✅ Existe |
| Outro site abrir o nosso escondido | `frame-ancestors 'none'` | ✅ Existe |
| Biblioteca com falha conhecida | O Dependabot abre PRs de atualização todo mês, e os testes rodam em cada um | ✅ Existe |
| Alguém ver a senha do banco | O endereço do banco online fica só no painel do Render. No computador, cada pessoa usa o próprio banco | ✅ Existe |
| Dado impossível no banco | Chaves estrangeiras, índices únicos e restrições `CHECK`, com testes | ✅ Existe |
| Alguém descobrir uma senha | A senha é guardada como *hash*, e as tentativas são limitadas por conta e por visitante | ✅ Existe |
| Alguém roubar a sessão | Cookie `HttpOnly`, `Secure` e `SameSite`. Sair apaga a sessão no banco. | ✅ Existe |
| Outro site agir em nome de quem entrou | O servidor recusa um envio que não veio do nosso site | ✅ Existe |
| A senha parar no endereço da página, se o JavaScript não carregar | Os formulários usam `method="post"` | ✅ Existe |
| Uma resposta com dados de alguém ficar guardada no caminho | Cabeçalho `no-store` em todas as rotas de conta | ✅ Existe |
| Alguém escolher o próprio papel | O cadastro só cria cliente. O papel enviado é ignorado. | ✅ Existe |
| Alguém entrar na conta da dona | Código do celular, além da senha. Sem ele ativo, o servidor nega tudo ([decisão 0011](decisoes/0011-codigo-do-celular.md)) | ✅ Existe |
| Um visitante da demonstração ver ou mudar a cópia de outro | O filtro fica em um lugar só, o banco recusa misturar cópias, e testes tentam atravessar ([decisão 0012](decisoes/0012-demonstracao-com-copia-particular.md)) | ✅ Existe |
| Alguém inventar que o céu está ruim para cancelar fora do prazo | O pedido não leva motivo: o servidor busca a previsão, calcula a nota e confere o prazo no relógio dele | ✅ Existe |
| Um cliente ver, cancelar ou mudar a reserva de outro | A consulta sempre pede o cliente junto com o id, e a resposta é a mesma de uma reserva que não existe. Há teste | ✅ Existe |
| Alguém trocar a senha de outra pessoa | O link chega só no e-mail dela, vale 1 hora e uma vez. No banco fica só o hash dele ([decisão 0015](decisoes/0015-links-por-e-mail.md)). Há testes | ✅ Existe |
| Alguém remarcar ou cancelar a reserva de outra pessoa | O link tem um código impossível de adivinhar, vale 7 dias e uma vez. No banco fica só o hash dele, e a página não mostra nome, e-mail nem telefone ([decisão 0020](decisoes/0020-remarcar-por-link.md)). Há testes | ✅ Existe |
| Descobrir quem é cliente por "Esqueci minha senha" | A resposta e a consulta são as mesmas com ou sem conta. Há teste | ✅ Existe |
| Encher a caixa de e-mail de alguém | 5 pedidos por hora para cada endereço. Há teste | ✅ Existe |
| Um e-mail de verdade sair da demonstração | O carteiro marca as mensagens das cópias como simuladas, sem enviar. Há teste | ✅ Existe |
| O endereço de alguém parar no log de um e-mail que falhou | O log mostra só o número da mensagem. Há teste | ✅ Existe |
| Alguém da equipe negar uma mudança | Registro de quem mudou o quê, gravado junto com a mudança, em uma tabela que recusa mudar e apagar ([decisão 0018](decisoes/0018-registro-de-mudancas.md)). Há teste | ✅ Existe |
| Fórmula escondida no nome de um cliente, que rodaria na planilha da dona | Toda célula que começa com `=`, `+`, `-` ou `@` sai como texto (`backend/src/domain/csv.ts`). Há teste | ✅ Existe |
| Pagamento apagado ou alterado para esconder dinheiro | O banco só aceita desfazer, com autor e hora ([decisão 0019](decisoes/0019-pagamento-nao-se-apaga.md)). Há teste | ✅ Existe |
| A lista de clientes sair da agência sem ninguém saber | Só a dona baixa planilhas, e cada download entra no registro | ✅ Existe |
| Um guia que saiu continuar no sistema | Retirar o acesso apaga as sessões na hora. Há teste | ✅ Existe |
| A dona saber a senha de alguém da equipe | Ela só envia o convite: quem cria a senha é a pessoa, por um link que vale uma vez | ✅ Existe |
| Os dados de um grupo ficarem no celular do guia | O aparelho guarda só o número da reserva e a marca de chegada. Os telefones somem da tela depois do dia seguinte ao passeio ([decisão 0022](decisoes/0022-o-guia-em-campo.md)). Há testes | ✅ Existe |
| O motivo de uma troca, que pode ser de saúde, ficar à vista | Só a dona e o guia leem. O registro de mudanças diz que houve um pedido, sem o motivo | ✅ Existe |
| Alguém de fora acordar o robô do céu | A rota só abre com um segredo, comparado sempre no mesmo tempo, com limite de tentativas ([decisão 0021](decisoes/0021-vigia-do-ceu.md)). Há teste | ✅ Existe |
| Perder o banco | Cópia de segurança, com restauração testada | Planejado |

## Quem pode fazer o quê

A tabela de permissões está em [O produto](produto.md#o-que-cada-um-pode-fazer). O servidor segue três regras, com as permissões em um arquivo só (`backend/src/domain/permissions.ts`):

1. Sem login, responde **401**.
2. Com login, mas sem permissão, responde **403**.
3. Ninguém escolhe o próprio papel. A dona convida os guias.

Esconder um botão ajuda a pessoa a não se perder, mas **não é segurança**.

## A demonstração

Na [demonstração](https://trilha-celeste.vercel.app), o login é simulado e as regras rodam no navegador. Ela mostra **como** as permissões funcionam, mas pode ser burlada por quem abre o console. Por isso ela só usa dados inventados, e cada visitante mexe só na própria cópia.

## Dados pessoais

- Pedir só o necessário para o passeio.
- Não guardar dados de cartão: o pagamento é no local.
- Não escrever dados pessoais nos logs. Há um teste para isso.
- Não guardar o IP de ninguém no banco.
- Permitir que a pessoa baixe e apague os próprios dados (planejado).

O mapa do céu usa a localização só se a pessoa permitir. O servidor a envia à AstronomyAPI para gerar o mapa e não a guarda em banco.

## Escolhas e o que se perde

| Escolha | Por quê | O que se perde |
|---|---|---|
| Scripts das páginas prontas em arquivos separados | A CSP continua sem aceitar script escrito dentro do HTML | Um passo a mais no fim da publicação |
| Rotas próprias, em vez das prontas do Better Auth ([decisão 0010](decisoes/0010-login.md)) | Menos portas abertas | Cada função nova precisa de uma rota |
| CSP com lista de endereços | Um script de fora não roda, mesmo que alguém consiga colocá-lo na página | Um serviço novo só funciona depois de entrar na lista, em `frontend/vercel.json` |
| Limite de pedidos na memória | Simples e suficiente para um servidor só | O contador zera quando o servidor reinicia |
| Atualizações uma vez por mês | Menos interrupções | Uma versão nova pode esperar algumas semanas. Falha grave deve ser tratada na hora. |

## Se uma chave vazar

1. **Revogar a chave** no serviço que a criou. Apagar do código não basta, porque ela continua no histórico.
2. Criar outra e atualizar o `.env` e o painel do Render.
3. Conferir se houve uso estranho.
4. Só então limpar o histórico do Git, se for preciso.

## Encontrou um problema?

Avise em particular pelo [LinkedIn](https://www.linkedin.com/in/renatajnovais/), sem publicar os detalhes.
