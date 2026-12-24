# 0005. Banco online no Neon

- **Data:** dezembro de 2026
- **Situação:** aceita

## O problema

O banco precisa estar na internet, de graça e sem cartão, e continuar funcionando meses depois, mesmo com poucas visitas.

## As opções

| Opção | A favor | Contra |
|---|---|---|
| **Neon** | [Grátis, sem prazo e com 1 GB](https://neon.com/pricing) | Dorme após 5 minutos sem uso |
| Supabase | Já traz login e arquivos | [Pausa após 1 semana sem uso](https://supabase.com/pricing) |
| Render | Fica junto do servidor | [Expira em 30 dias](https://render.com/docs/free) |

## A escolha

**Neon.** Ele acorda sozinho, em geral em [menos de um segundo](https://neon.com/docs/connect/connection-latency). Os outros param até alguém agir.

O Render prepara o banco a cada publicação, com `npm run build:render`:

1. gera o código do Prisma;
2. aplica as migrações que faltam;
3. coloca os dados de exemplo, **só se o banco estiver vazio**.

Se um passo falha, o Render não publica, e a versão anterior continua no ar.

## Cuidados

- O banco online, o do Docker e o dos testes usam a mesma versão, o **PostgreSQL 18**. Começamos na 17 e mudamos porque o Neon cria projetos na 18.
- O banco fica na mesma região do servidor, para cada consulta ser rápida. A região não muda depois.
- O endereço do banco contém a senha. O do site no ar fica **só** no painel do Render.
- Usamos o endereço **direto** do Neon, e não o que tem `-pooler`, porque as migrações precisam dele. Para um servidor só, ele basta.
- A migração roda enquanto a versão antiga ainda atende. Por isso, ela não pode apagar nem renomear algo que essa versão usa: isso se faz em duas publicações.
- Quem verifica se o servidor está de pé usa `/health`, que **não** consulta o banco. Assim ele pode dormir e não gasta o limite grátis do mês.

## O que perdemos

- A primeira consulta depois de uma pausa demora um pouco mais.
- As noites de exemplo cobrem 30 dias a partir da primeira publicação. Será preciso renová-las quando o site passar a mostrá-las.
- O plano grátis só permite voltar o banco [até 6 horas](https://neon.com/docs/introduction/plans). A cópia de segurança continua planejada.

## Quando rever

Se o limite grátis não bastar, ou se o servidor sair do Render.
