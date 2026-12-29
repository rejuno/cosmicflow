# As regras

Cada regra está escrita de um jeito que dá para testar: **Dado** a situação, **quando** algo acontece, **então** o resultado.

As regras funcionam na [demonstração](https://trilha-celeste.vercel.app/#/bastidores), com duas exceções listadas no fim. Na versão com banco de dados, quem confere é o servidor.

## A nota do céu
Vai de 0 a 10 e serve de base para as regras 2, 6 e 9. O porquê da conta está na [decisão 0003](decisoes/0003-nota-do-ceu.md).

- **Dado** que o céu está todo coberto, **quando** a nota é calculada, **então** ela é zero, mesmo sem Lua.
- **Dado** que há 80% de nuvens e não há Lua, **quando** a nota é calculada, **então** ela é 2,8, "céu fechado".
- **Dado** que a nota é 7 ou mais, **então** o céu é "bom". De 4 até 6,9, é "médio". Abaixo de 4, é "fechado".
- **Dado** que são 2h da manhã, **quando** alguém pede a nota de hoje, **então** vale a noite que ainda está acontecendo.

## A lista de noites
- **Dado** que uma noite foi cancelada ou já começou, **quando** alguém vê a lista, **então** ela não aparece.
- **Dado** que a previsão do tempo está fora do ar, **quando** alguém vê a lista, **então** todas as noites aparecem, sem a nota.
- **Dado** que falta mais de 7 dias para a noite, **então** ela aparece com o aviso de que ainda não há previsão.
- **Dado** que qualquer pessoa pode ver a lista, **então** ela mostra só o nome do guia, nunca o e-mail ou o telefone.
- **Dado** que faltam noites de exemplo nos próximos 30 dias, **quando** chega o primeiro pedido do dia, **então** o servidor cria só as que faltam.
- **Dado** que uma noite de exemplo foi cancelada, **quando** as noites são renovadas, **então** ela não volta.
- **Dado** que a busca é para 5 pessoas, **quando** a noite tem 4 vagas, **então** ela não aparece.
- **Dado** que a busca é por fim de semana, **então** aparecem só as noites de sexta, sábado e domingo.
- **Dado** que a ordem é "melhor céu", **então** a maior nota vem primeiro, e as noites sem nota ficam no fim.
- **Dado** que todas as noites têm céu fechado, **então** nenhuma ganha o selo "Melhor céu".
- **Dado** que a pessoa abre um passeio, **então** já vem marcada a noite de maior nota em que o grupo cabe. Se ela veio de um link com a data, vale a data do link.
- **Dado** que o grupo aumentou e não cabe mais na noite marcada, **então** a página marca outra em que ele cabe.

## 1. Reservar
- **Dado** que resta 1 vaga, **quando** duas pessoas reservam ao mesmo tempo, **então** só uma consegue, e a outra recebe um aviso.
- **Dado** que a pessoa já reservou uma noite, **quando** tenta reservar a mesma noite de novo, **então** o sistema recusa.
- **Dado** que restam 2 vagas, **quando** alguém pede 3, **então** o sistema recusa o pedido inteiro e diz quantas restam.
- **Dado** que a pessoa clicou duas vezes no botão, **quando** os dois pedidos chegam, **então** existe uma reserva só.
- **Dado** que a noite foi cancelada ou já começou, **quando** alguém tenta reservar, **então** o sistema recusa.
- **Dado** que o pedido traz um preço ou o nome de outro cliente, **quando** a reserva é feita, **então** valem o preço do servidor e a pessoa que entrou.
- **Dado** que a pessoa não entrou, **quando** faz o login no meio da reserva, **então** volta para a mesma noite, com o mesmo grupo.
- **Dado** que a noite lotou antes de a pessoa confirmar, **então** a página avisa e mostra até 3 outras noites em que o grupo cabe.
- **Dado** que a resposta do servidor se perdeu, **quando** a pessoa clica de novo, **então** não sai uma segunda reserva.
- **Dado** que a pessoa volta para uma noite que já reservou, **então** ela vê o comprovante, e não o botão de reservar.
- **Dado** que a reserva é de outra pessoa, **quando** alguém tenta abrir pelo endereço, **então** o sistema responde que ela não existe.

## 2. Cancelar a reserva
- **Dado** que faltam 49 horas para o passeio, **quando** o cliente cancela, **então** a reserva é cancelada e as vagas ficam livres.
- **Dado** que faltam 47 horas e a previsão está boa, **quando** o cliente tenta cancelar, **então** o sistema recusa e orienta a falar com a agência. O prazo é de 48 horas.
- **Dado** que falta 1 hora e a nota do céu está abaixo de 4, **quando** o cliente cancela por causa do céu, **então** a reserva é cancelada, mesmo fora do prazo.
- **Dado** que faltam menos de 48 horas e a previsão está fora do ar, **quando** o cliente tenta cancelar, **então** o sistema recusa e pede para tentar de novo ou falar com a agência. Ele não adivinha a nota.
- **Dado** que o passeio já começou, **quando** o cliente tenta cancelar, **então** o sistema recusa, mesmo com céu fechado.
- **Dado** que o pedido diz que o céu está ruim, **quando** o servidor confere e a nota é boa, **então** vale a nota do servidor.
- **Dado** que a reserva já foi cancelada, **quando** o cliente cancela de novo, **então** nada muda, nem a data do cancelamento.
- **Dado** que a reserva é de outra pessoa, **quando** um cliente tenta cancelar, **então** o sistema responde que ela não existe.
- **Dado** que o cliente clicou em cancelar, **quando** a tela pede para confirmar, **então** nada é cancelado até ele dizer que sim.

## 3. Mudar o preço
- **Dado** que a Ana reservou por R$ 200 por pessoa, **quando** a dona muda o preço para R$ 250, **então** a Ana continua pagando R$ 200, e só as reservas novas custam R$ 250.
- **Dado** que a pessoa viu o total com o preço antigo, **quando** ela confirma depois da mudança, **então** o servidor recusa e a tela mostra o novo total antes de aceitar.
- **Dado** que quem tenta mudar o preço é um guia ou um cliente, **então** o servidor responde 403.
- **Dado** que a dona muda as vagas de costume de um passeio, **então** as noites já abertas continuam com as vagas que tinham.

## 4. Cancelar uma noite inteira
- **Dado** que o grupo tem 6 pessoas e a nova noite tem 5 vagas livres, **quando** a dona tenta mover o grupo, **então** o sistema recusa e nada muda.
- **Dado** que a nova noite tem lugar para todos, **quando** a dona move o grupo, **então** as vagas ficam guardadas e cada cliente recebe um link para confirmar.
- **Dado** que a dona cancela sem escolher outra noite, **quando** ela confirma, **então** cada cliente recebe um link para escolher a data.
- **Dado** que a noite é de outro guia, **quando** um guia tenta cancelar, **então** o sistema recusa.
- **Dado** que um cliente do grupo já tem reserva na nova noite, **quando** a dona tenta mover o grupo, **então** o sistema recusa e nada muda.
- **Dado** que alguém já tem presença marcada ou pagamento recebido, **quando** a dona tenta cancelar a noite, **então** o sistema recusa.
- **Dado** que a noite nova também foi cancelada, **quando** a dona move o grupo de novo, **então** o primeiro link deixa de valer e cada cliente recebe outro.
- **Dado** que o preço do passeio mudou, **quando** a reserva muda de noite, **então** o preço combinado continua o mesmo.
- **Dado** que o site não envia e-mails, **quando** a dona cancela a noite, **então** a tela avisa que ela precisa falar com cada cliente.

## 5. Responder à remarcação
- **Dado** que o cliente já respondeu pelo link, **quando** abre o mesmo link de novo, **então** o sistema recusa.
- **Dado** que o mesmo link é usado duas vezes ao mesmo tempo, **então** só uma resposta vale.
- **Dado** que o cliente respondeu pela conta, **quando** abre o link, **então** o sistema recusa. O contrário também.
- **Dado** que o cliente só abriu o link, **então** nada muda: a resposta é sempre um clique.
- **Dado** que o link foi enviado há 8 dias, **quando** o cliente tenta usar, **então** o sistema avisa que ele expirou. O prazo é de 7 dias ou até o passeio começar, o que vier primeiro.
- **Dado** que o cliente já tem reserva em uma noite, **quando** tenta remarcar outra reserva para essa mesma noite, **então** o sistema recusa e pede para escolher outra.
- **Dado** que a agência moveu o grupo e o cliente não respondeu no prazo, **quando** o link expira, **então** a vaga é liberada e o cliente recebe um aviso para falar com a agência.
- **Dado** que o prazo acabou, **quando** a dona envia outro link, **então** o cliente tem mais 7 dias para escolher.

## 6. Alerta de céu ruim
- **Dado** que uma noite dos próximos 7 dias tem reservas e nota abaixo do limite, **quando** a verificação roda, **então** a dona e o guia da noite recebem um alerta.
- **Dado** que o alerta já foi enviado e a nota não mudou, **quando** a verificação roda de novo, **então** nada é enviado.
- **Dado** que ninguém reservou a noite, **quando** a nota fica ruim, **então** nada é enviado.
- **Dado** que a verificação roda três vezes, ou duas ao mesmo tempo, **quando** termina, **então** saiu um alerta só.
- **Dado** que a previsão não respondeu, **quando** a verificação roda, **então** nada é enviado, e a noite espera a próxima.
- **Dado** que a dona mudou o limite, de 1 a 9, **quando** a verificação roda, **então** vale o novo. O cancelamento do cliente (regra 2) continua usando 4.
- **Dado** que alguém da equipe desligou os alertas, **quando** o céu fica ruim, **então** essa pessoa não recebe.
- **Dado** que o robô não confere o céu há mais de 30 horas, **quando** a dona abre a visão geral, **então** ela é avisada.

## 7. Quem vai na viagem
- **Dado** que a reserva é para 3 pessoas, **quando** o cliente informa só 2 nomes, **então** o sistema pede o nome de todas.
- **Dado** que o cliente já informou quem vai, **quando** envia de novo, **então** a lista nova substitui a antiga.
- **Dado** que o cliente mudou o contato de emergência, **então** ele muda em todas as viagens dessa pessoa.
- **Dado** que a reserva foi cancelada ou o passeio já começou, **quando** o cliente tenta mudar quem vai, **então** o sistema recusa.
- **Dado** que o cliente marcou o que já separou para levar, **quando** volta no mesmo navegador, **então** as marcas continuam lá. Essa lista não vai para o servidor.
- **Dado** que alguém abre o perfil de um guia, **então** vê só as próximas noites dele que ainda têm vaga.

## 8. Criar conta
- **Dado** que há três campos errados, **quando** a pessoa envia o cadastro, **então** os três erros aparecem juntos, cada um no seu campo.
- **Dado** que a pessoa tem 17 anos, **quando** tenta criar a conta, **então** o sistema recusa.
- **Dado** que o e-mail já tem conta, **quando** alguém tenta usá-lo de novo, **então** o sistema recusa.
- **Dado** que alguém envia o papel de dona no cadastro, **quando** a conta é criada, **então** ela é de cliente.

### Entrar e sair
- **Dado** que a senha está errada ou o e-mail não existe, **quando** a pessoa tenta entrar, **então** a mensagem é a mesma nos dois casos.
- **Dado** que houve 10 erros na mesma conta em 15 minutos, **quando** há mais uma tentativa, **então** o sistema pede para esperar.
- **Dado** que a pessoa saiu, **quando** alguém usa o cookie antigo, **então** o sistema recusa.
- **Dado** que ninguém entrou, **quando** chega um pedido com dado de alguém, **então** o servidor responde 401.
- **Dado** que quem pede é cliente ou guia, **quando** tenta ver a equipe, **então** o servidor responde 403.

### O código do celular
- **Dado** que a dona ainda não ativou o código, **quando** tenta usar o sistema, **então** o servidor responde 403.
- **Dado** que o código está ativo, **quando** a dona acerta só a senha, **então** ela ainda não entrou.
- **Dado** que outro aparelho entrou antes só com a senha, **quando** a dona ativa o código, **então** ele é desconectado.
- **Dado** que houve 5 códigos errados na mesma entrada, **quando** há mais uma tentativa, **então** é preciso digitar a senha de novo.
- **Dado** que houve 10 códigos errados seguidos na conta, **quando** há mais uma tentativa, **então** o sistema pede para esperar 15 minutos.
- **Dado** que um código reserva já foi usado, **quando** alguém o usa de novo, **então** o sistema recusa.
- **Dado** que a dona quer trocar de celular, **quando** faz o pedido, **então** precisa da senha e de um código.

### A demonstração
- **Dado** que alguém escolhe entrar como cliente, guia ou dona, **quando** clica, **então** entra sem cadastro em uma cópia só dele.
- **Dado** que dois visitantes estão na demonstração, **quando** um muda algo, **então** o outro não vê a mudança.
- **Dado** que as reservas de exemplo ocupam parte das vagas, **então** toda noite começa com pelo menos 2 livres: o grupo padrão do site sempre cabe.
- **Dado** que alguém sabe o id de algo de outra cópia, **quando** tenta ler, mudar ou apagar, **então** o sistema age como se aquilo não existisse.
- **Dado** que a pessoa troca de papel, **quando** entra de novo, **então** continua na mesma cópia.
- **Dado** que passaram 24 horas, **quando** alguém usa a cópia antiga, **então** o sistema recusa, e ela é apagada na próxima vez que alguém abrir uma nova.
- **Dado** que uma cópia acabou de nascer, **então** ela já tem reservas de exemplo, e nenhuma noite fica lotada por elas. Na agência principal, elas não existem.
- **Dado** que há 500 cópias abertas, **quando** chega mais um visitante, **então** o sistema pede para tentar mais tarde.

## 9. Avisar se o céu melhorar
- **Dado** que o cliente pediu o aviso, **quando** a nota chega a 4 ou mais e ainda há vaga, **então** ele recebe um e-mail, uma vez só.
- **Dado** que a noite está lotada e ele não tem reserva nela, **quando** o céu melhora, **então** nada é enviado até abrir uma vaga.
- **Dado** que a noite não está com céu fechado, **quando** o cliente pede o aviso, **então** o pedido é recusado.
- **Dado** que ele já foi avisado e o céu fechou de novo, **quando** ele pede outra vez, **então** o pedido vale.
- **Dado** que a noite foi cancelada ou já começou, **quando** o aviso ia sair, **então** ele não sai.

## 10. Pagamento no local
- **Dado** que o passeio é amanhã, **quando** a equipe tenta registrar o pagamento, **então** o sistema recusa.
- **Dado** que a reserva já está paga, **quando** alguém registra de novo, **então** o sistema recusa.
- **Dado** que há um pagamento errado, **quando** um guia tenta desfazer, **então** o sistema recusa. Só a dona desfaz.
- **Dado** que é o dia do passeio ou depois, **quando** a equipe recebe, **então** o valor é o combinado na reserva, e a chegada fica marcada. O pedido não escolhe o valor.
- **Dado** que duas pessoas tocam em Receber juntas, **então** só um pagamento é gravado.
- **Dado** que um guia tenta receber ou marcar presença na noite de outro, **então** o servidor responde 403.
- **Dado** que a dona desfaz um pagamento, **então** ele não é apagado: fica guardado com quem desfez e quando, e dá para receber de novo.
- **Dado** que alguém tenta apagar ou corrigir um pagamento direto no banco, **então** o banco recusa.
- **Dado** que a pessoa faltou, **quando** a equipe tenta receber, **então** o sistema recusa. É preciso marcar a chegada antes.
- **Dado** que a reserva está paga, **quando** alguém tenta marcar falta, **então** o sistema recusa.
- **Dado** que quem tenta apagar a marca de presença é um guia, **então** o sistema recusa. Só a dona apaga.
- **Dado** que a noite passou sem pagamento nem falta, **então** a reserva aparece como "A conferir".
- **Dado** que a chegada já foi marcada, **então** a reserva não pode mais ser cancelada.

## 11. Agenda
- **Dado** que quem pede a agenda inteira é um cliente ou um guia, **quando** o pedido chega, **então** o servidor responde 403, mesmo sem usar a tela.
- **Dado** que a dona abre um mês, **então** aparecem todas as noites dele, inclusive as que já passaram e as canceladas.
- **Dado** que uma reserva foi cancelada, **então** ela não conta nas vagas ocupadas nem no valor a receber.
- **Dado** que o preço do passeio mudou, **quando** o valor a receber é somado, **então** vale o preço combinado em cada reserva.
- **Dado** que uma noite tem céu fechado e gente reservada, **então** ela aparece em "Precisa de você", antes das outras.
- **Dado** que faltam 5 dias ou menos, o céu não está fechado e menos de 40% das vagas foram ocupadas, **então** ela aparece como "Poucas reservas".
- **Dado** que a dona repete uma noite por 4 semanas e o guia está ocupado em uma delas, **quando** ela confirma, **então** 3 noites são criadas e o sistema mostra qual foi pulada.
- **Dado** que todas as datas pedidas estão ocupadas, **quando** a dona confirma, **então** nada é criado e o sistema diz o motivo.
- **Dado** que quem tenta abrir uma noite é um guia ou um cliente, **quando** o pedido chega, **então** o servidor responde 403 e nada é gravado, mesmo sem usar a tela.
- **Dado** que o horário fica fora do intervalo das 17h às 5h, ou que a data já passou ou está a mais de 180 dias, **então** o sistema recusa e aponta o campo.
- **Dado** que o passeio começa depois da meia-noite, **então** ele pertence à noite do dia anterior.
- **Dado** que há 6 pessoas reservadas, **quando** a dona tenta baixar as vagas para 5, **então** o sistema recusa.
- **Dado** que clientes reservam no mesmo instante em que a dona baixa as vagas, **então** nunca sobra gente sem vaga.
- **Dado** que a dona muda o horário de uma noite, **então** cada cliente com reserva recebe um aviso. Se ela mudar de novo, o aviso novo substitui o anterior.
- **Dado** que a dona muda só as vagas ou o guia, **então** nenhum cliente recebe aviso.
- **Dado** que o guia escolhido já tem passeio na data, **então** o sistema recusa e nada muda.
- **Dado** que a noite já começou ou foi cancelada, **então** ela não pode mais ser mudada.
- **Dado** que a dona abre a página da noite, **então** ela vê quem vai e os contatos, sem as reservas canceladas.

## 12. Reserva feita pela equipe
- **Dado** que restam 2 vagas, **quando** a equipe tenta reservar para 3 pessoas, **então** o sistema recusa, como no site.
- **Dado** que a dona e um cliente pedem a última vaga ao mesmo tempo, **então** só um consegue.
- **Dado** que o cliente é novo, **quando** a dona reserva, **então** a ficha e a reserva nascem juntas. Se a reserva é recusada, a ficha também não fica.
- **Dado** que o e-mail já tem cadastro, **então** o sistema recusa e pede para escolher a pessoa na busca.
- **Dado** que o prazo de 48 horas já passou, **quando** a dona cancela a pedido do cliente, **então** o sistema aceita até o passeio começar, avisa o cliente e devolve as vagas.
- **Dado** que a dona busca por "conceicao" ou por um telefone só com números, **então** encontra "Conceição" e "(61) 99999-0001".
- **Dado** que um cliente se cadastrou com um nome que começa com `=`, `+`, `-` ou `@`, **quando** a dona baixa a planilha, **então** o nome sai como texto, e nunca como fórmula.
- **Dado** que a dona baixou uma planilha, **então** isso entra no registro, com o número de linhas.

## 13. Acesso da equipe
- **Dado** que a dona informa nome, e-mail e WhatsApp, **quando** convida um guia, **então** ele entra na equipe e recebe um link por e-mail para criar a própria senha.
- **Dado** que o e-mail já está cadastrado, **quando** a dona tenta convidar de novo, **então** o sistema recusa.
- **Dado** que o convite foi enviado, **então** o link vale por 7 dias e uma vez só, e a dona pode enviar outro enquanto a pessoa não criar a senha.
- **Dado** que o site não envia e-mails, **quando** a dona convida alguém, **então** o sistema recusa: o link não teria como chegar.
- **Dado** que é uma demonstração, **quando** a dona convida alguém, **então** nada é enviado, e o e-mail digitado vira um inventado.
- **Dado** que quem pede é um guia, **quando** tenta convidar outra pessoa, **então** o sistema recusa. Só a dona mexe na equipe.
- **Dado** que o guia ainda tem noites marcadas, **quando** a dona tenta retirar o acesso, **então** o sistema pede para trocar o guia antes. Isso vale mesmo que uma noite seja aberta para ele no mesmo instante.
- **Dado** que o acesso foi retirado, **então** a pessoa sai na hora de todos os aparelhos. Se o acesso voltar, ela precisa entrar de novo.
- **Dado** que o acesso foi retirado, **quando** o antigo guia tenta agir como equipe, **então** o sistema recusa, e o histórico dele continua.

### O registro de mudanças
- **Dado** que a dona abre ou muda uma noite, muda um passeio, convida alguém ou mexe em um acesso, **então** o registro ganha uma linha com quem fez, quando, e os valores de antes e de depois.
- **Dado** que gravar o registro falhou, **então** a mudança também não acontece.
- **Dado** que a pessoa salvou sem mudar nada, **então** nenhuma linha é criada.
- **Dado** que alguém tenta mudar ou apagar uma linha, **então** o banco recusa. Só some a cópia de demonstração vencida, inteira.

## 14. Preparo da noite
- **Dado** que a noite é de astrofotografia, **quando** o guia abre a lista de material, **então** aparecem o tripé reserva e as baterias extras.
- **Dado** que o passeio já começou, **quando** alguém marca um item, **então** o sistema recusa: a lista fica como estava.
- **Dado** que a noite é de outro guia, **quando** alguém marca o material ou faz o relatório, **então** o servidor responde 403.

## 15. Relatório da noite
- **Dado** que o passeio começa às 20h, **quando** o guia tenta fazer o relatório às 19h, **então** o sistema recusa.
- **Dado** que o relatório já foi enviado, **quando** o guia envia de novo, **então** a correção fica no lugar do anterior.
- **Dado** que o guia escreveu algo para a dona, **então** aparece na visão geral dela por 7 dias.

## 16. Folga e troca
- **Dado** que o guia tem um passeio no dia, **quando** tenta marcar folga, **então** o sistema recusa e sugere pedir a troca.
- **Dado** que o guia pediu a troca, **quando** a dona ainda não respondeu, **então** a noite continua com ele.
- **Dado** que a dona escolhe outro guia, **então** o pedido é aceito, e os dois guias são avisados. Se ela mantém o guia, ele é avisado da resposta.
- **Dado** que alguém marcou folga, **quando** a dona tenta dar uma noite a essa pessoa na data, **então** o sistema recusa. Isso vale mesmo que os dois aconteçam no mesmo instante.
- **Dado** que o guia marca uma folga, **então** a data vai de amanhã até 180 dias.
- **Dado** que há um motivo no pedido de troca, **então** só a dona e o guia leem: o registro de mudanças não o guarda.

## 17. Recado ao grupo
- **Dado** que a noite tem 4 reservas ativas e 1 cancelada, **quando** o guia prepara um recado, **então** ele vai para as 4.
- **Dado** que o guia toca em uma pessoa, **então** o WhatsApp abre com o texto pronto. O sistema não envia nada sozinho.
- **Dado** que é uma demonstração, **então** o WhatsApp abre sem número: os telefones são inventados.

## 18. E-mails da reserva
- **Dado** que o serviço de e-mail está fora do ar, **quando** o cliente reserva, **então** a reserva funciona, e a mensagem sai depois.
- **Dado** que a reserva não foi gravada, **então** nenhuma mensagem é enviada.
- **Dado** que o envio falhou, **então** o sistema tenta de novo, com esperas cada vez maiores, e desiste na sexta falha.
- **Dado** que o cliente clicou duas vezes para reservar ou cancelar, **então** ele recebe um e-mail só.
- **Dado** que o cliente cancelou antes de a confirmação sair, **então** ele recebe só o e-mail do cancelamento.
- **Dado** que a pessoa está na demonstração, **então** nada é enviado de verdade: a mensagem aparece na conta dela, com o aviso de que é simulada.
- **Dado** que o cliente abre as mensagens, **então** ele vê só as dele. A equipe não tem esta tela.
- **Dado** que uma mensagem perdeu o sentido e não foi enviada, **então** ela não aparece.

## 19. Esqueci minha senha e confirmar o e-mail
- **Dado** um e-mail com ou sem conta, **quando** alguém pede o link, **então** a resposta é a mesma.
- **Dado** que a pessoa abre o link em até 1 hora, **quando** cria outra senha, **então** a antiga para de valer, todos os navegadores saem da conta e um e-mail avisa a troca.
- **Dado** que o link já foi usado ou passou do prazo, **então** ele é recusado.
- **Dado** que a pessoa pediu dois links e usou um, **então** o outro também para de valer.
- **Dado** que a dona trocou a senha, **quando** ela entra, **então** o código do celular continua obrigatório.
- **Dado** que alguém pediu 5 links para o mesmo e-mail em uma hora, **então** o sexto pedido espera.
- **Dado** que a pessoa ainda não confirmou o e-mail, **então** ela pode reservar, e a tela Conta oferece outro link.
- **Dado** que o site não tem serviço de e-mail, **quando** alguém pede um link, **então** a tela diz isso.

## 20. O guia em campo
- **Dado** que o celular está sem sinal, **quando** o guia marca a chegada, **então** a marca aparece na hora, fica guardada no aparelho e é enviada quando a internet volta.
- **Dado** que a página foi fechada com marcas guardadas, **quando** o guia volta com internet, **então** elas são enviadas.
- **Dado** que a mesma marca chega duas vezes ao servidor, **então** nada muda na segunda.
- **Dado** que o servidor recusa uma marca guardada, **então** ela sai da fila, e o guia vê o motivo.
- **Dado** que o celular está sem sinal, **quando** o guia tenta receber, **então** a tela mostra o erro: um pagamento só conta quando o servidor confirma.
- **Dado** que passou o dia seguinte ao passeio, **então** o guia já não vê os telefones do grupo.
- **Dado** que a luz vermelha está ligada, **então** a tela inteira usa só vermelho e preto, até o guia desligar.

## 21. O financeiro
- **Dado** um pagamento, **então** ele conta no dia do passeio, não no dia em que foi pago.
- **Dado** que o passeio começou e não há pagamento nem falta, **então** a reserva está a conferir. Antes do início, ela é prevista.
- **Dado** que a pessoa faltou, cancelou ou ainda escolhe a data, **então** a reserva não entra em nenhum valor.
- **Dado** que um pagamento foi desfeito, **então** ele deixa de contar.
- **Dado** qualquer período, **então** a soma dos passeios e a soma das formas de pagamento dão o total recebido, igual a somar as reservas uma a uma.
- **Dado** que não há ninguém no período, **então** o valor médio não aparece, em vez de mostrar zero.
- **Dado** que quem pede é o guia ou o cliente, **então** o servidor recusa.
- **Dado** que a dona baixa a planilha, **então** o download entra no registro.

## 22. Português e inglês
- **Dado** um endereço do site público, **então** o idioma é o do endereço, e não o do navegador.
- **Dado** que a pessoa clica em PT ou EN, **então** ela vai para a mesma página no outro idioma.
- **Dado** que a página está em inglês, **então** os horários continuam no fuso de Brasília e os preços em reais.
- **Dado** que um passeio não tem tradução, **então** ele aparece com o nome em português, em vez de sumir.
- **Dado** que a página é de login, reserva ou do sistema, **então** ela só existe em português.

## 23. Explorar o céu
- **Dado** um planeta perto demais do Sol, **então** ele não aparece entre os que dá para ver hoje.
- **Dado** um planeta que só nasce depois das 2h, **então** ele também não entra nos destaques de hoje.
- **Dado** que a melhor nota da semana é de céu ruim, **então** a página não indica uma melhor noite.
- **Dado** uma noite sem previsão, **então** o calendário mostra só a Lua, sem inventar uma nota.
- **Dado** que a NASA ou a Wikimedia não responde, **então** só aquele quadro mostra o erro, e o resto da página funciona.
- **Dado** que a pessoa não clicou em usar a localização, **então** o site não a pede. Quando ela clica, a posição vai ao servidor arredondada para cerca de 1 km e não é guardada.

## 24. Os próprios dados
- **Dado** que o cliente corrige os dados, **então** o servidor confere cada campo como no cadastro, e o que ficou em branco é retirado.
- **Dado** que qualquer pessoa com conta baixa os dados, **então** o arquivo tem só os dela, sem a senha nem códigos secretos.
- **Dado** que o cliente quer apagar a conta, **então** ele confirma com a senha.
- **Dado** que ele tem uma viagem pela frente, **então** a conta não é apagada, e a tela diz para cancelar antes.
- **Dado** que a conta foi apagada, **então** ninguém entra mais nela, o e-mail fica livre para outra conta e o financeiro não muda.
- **Dado** que alguém reserva e apaga a conta no mesmo instante, **então** nunca sobra uma reserva futura de uma conta apagada.
- **Dado** que se passaram 180 dias do passeio, **então** os nomes do grupo e o recado ao guia são apagados. As mensagens, depois de 365 dias.
- **Dado** que a pessoa está na demonstração, **então** não há o que apagar: a cópia some em 24 horas.

## 25. Endereços
- **Dado** um endereço antigo, com `/trilha-celeste`, **então** ele leva à mesma página no endereço novo.
- **Dado** que a página é do site público, **então** ela pode aparecer no Google. Login, reserva, conta, página não encontrada e CosmicDay, não.
- **Dado** um endereço que não existe, **então** a pessoa vê a página 404, no idioma do endereço, com o caminho de volta.

## O que ainda não está na demonstração

Dois casos da regra 5 foram descobertos ao escrever este documento e entram na versão com banco de dados:

- recusar a remarcação para uma noite em que o cliente já tem reserva;
- liberar a vaga quando o link expira sem resposta, ou quando o passeio começa.
