# Mossi Performance

Ficha de musculação em português do Brasil com treinos A, B e C, cronômetros, histórico e backup. O app roda no navegador sem dependências externas. Os registros ficam no armazenamento local do dispositivo e, a partir da versão 1.6, podem ter uma cópia sincronizada na nuvem (Supabase) com login do dono.

## Rodar no computador

Na pasta do projeto, sirva os arquivos estáticos com Python 3.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Abra [http://localhost:3000](http://localhost:3000). O endereço local é aceito para testar o modo offline no computador. Para usar no iPhone, disponibilize os mesmos arquivos em um endereço **HTTPS**. Um endereço HTTP de rede local pode exibir a página, mas deixa o service worker indisponível no iPhone.

## Instalar no iPhone

1. Abra o endereço HTTPS no Safari com conexão e aguarde o carregamento.
2. Toque em **Compartilhar** → **Adicionar à Tela de Início**. Se aparecer **Abrir como App da Web**, mantenha a opção ativa. Toque em **Adicionar**.
3. Abra o ícone **Mossi Performance** uma vez com conexão para preparar o cache no app instalado.
4. Para conferir, encerre o app, ative o modo avião e abra o ícone novamente.

Comece a sessão antes do aquecimento. O primeiro toque para marcar uma série também inicia a contagem quando ela ainda não começou. Cada aba tem um rascunho próprio. Para exercícios por lado, registre e marque cada lado separadamente. Use **Concluir sessão** para enviar os registros ao histórico e preencha a dor na manhã seguinte abrindo a sessão correspondente.

## Fazer e restaurar backup

Em **Backup**, toque em **Exportar backup JSON** e guarde o arquivo no app Arquivos ou em outro local de sua preferência. No dispositivo de destino, abra **Backup** → **Escolher arquivo JSON**, selecione o arquivo e confirme a substituição dos registros locais. A cópia inclui histórico e rascunhos. Limpar os dados do site pode remover o histórico e o cache offline. Exporte antes de trocar de aparelho ou endereço.

## Publicar no GitHub Pages

1. Extraia o ZIP e coloque seu conteúdo na raiz da branch `main` de [douglasmossi/mossi-performance](https://github.com/douglasmossi/mossi-performance), incluindo o arquivo oculto `.nojekyll`.
2. No GitHub, abra **Settings → Pages**. Em **Build and deployment**, selecione **Deploy from a branch**, escolha **main** e **/ (root)** e salve.
3. Quando o deploy terminar, acesse [https://douglasmossi.github.io/mossi-performance/](https://douglasmossi.github.io/mossi-performance/). Abra o app uma vez com conexão antes do teste offline.

O manifest, o service worker e os recursos usam caminhos relativos à pasta do app. Em atualizações dos arquivos publicados, incremente a versão do cache em `sw.js` e feche as abas antigas para o navegador ativar a nova versão do service worker.

Para transferir os registros da versão anterior para o endereço do GitHub Pages, exporte um JSON no endereço antigo e restaure-o no novo. Guarde o JSON separadamente dos arquivos do repositório. O ZIP de publicação contém apenas o código e os recursos do app.

## Versão 1.1

Em **Histórico → Sessões anteriores**, abra uma sessão e toque em **Editar sessão** para corrigir data, duração, dor, cargas, repetições ou segundos e marcações de séries. Use **Excluir sessão** e confirme para remover apenas aquela sessão.

A constância mostra o total de sessões e quantas ocorreram nos últimos sete dias. O volume soma carga × repetições das séries marcadas e preenchidas, incluindo cada lado registrado. Para cada exercício, a evolução mostra as séries e os recordes de maior carga e maior número de repetições ou segundos. Todos os valores são calculados a partir do histórico salvo. Os backups anteriores continuam compatíveis.

## Versão 1.2

Esta atualização inclui a edição e a exclusão de sessões da versão 1.1 e atualiza o cache offline para 1.2. Os dados locais e o formato do backup permanecem compatíveis.

Para atualizar uma instalação existente, abra o mesmo endereço com conexão e feche todas as abas e janelas do app. Na próxima abertura, confira o histórico. Após carregar a versão nova, o app pode ser reaberto offline.

## Versão 1.3

O ABC de máquinas e polias complementa o CrossFit. Faça CrossFit na segunda, quarta e sexta, treine A na terça, B na quinta e C no sábado. Reserve o domingo para descanso. Inclua 5 minutos de aquecimento nos 60 minutos de sessão e escolha intervalos de 60, 90 ou 120 segundos. Registre a carga e as repetições realizadas. A ficha mostra a última carga, o grupo muscular e a finalidade de cada exercício padrão.

Confirme a liberação profissional na ficha antes de registrar exercícios de membros inferiores. Se sentir instabilidade, interrompa o treino e use **Registrar instabilidade**. Você pode concluir a sessão com as séries já realizadas. Continue registrando a dor no treino e na manhã seguinte.

Use **Substituir aparelho** antes de registrar séries do exercício. Você pode alterar só a sessão em curso ou também a ficha das próximas sessões. Exercícios criados em **Cadastrar exercício** ficam disponíveis para substituição. Se você tiver fichas personalizadas, **Migrar para o ABC 1.3** ativa o modelo padrão para as próximas sessões e guarda suas fichas em **Backup**, onde elas podem ser baixadas ou restauradas. Os backups completos incluem fichas, exercícios cadastrados, rascunhos e histórico. Os backups 1.2 continuam compatíveis.

## Versão 1.4

Cada treino ABC começa com aquecimento e mobilidade dinâmica, passa pela musculação e termina com alongamento e recuperação. O limite de 60 minutos inclui as três etapas. **Ajustar séries ao tempo restante** propõe cortar séries ainda sem registro nesta sessão e reserva tempo para os alongamentos da ficha. O ajuste exige confirmação e mantém as cargas.

Use **Iniciar etapa** antes de começar para contabilizar o tempo de mobilidade. Em alongamentos, **Cronometrar** conta uma série por vez e indica o lado quando necessário. É possível concluir manualmente, pular só nesta sessão ou suspender o exercício nas opções da rotina. Nessa mesma área, edite séries, repetições e duração, reordene, substitua ou exclua movimentos. **Como fazer** exibe instruções e ilustrações originais disponíveis offline.

Em **Mobilidade**, salve uma sessão independente e consulte a biblioteca por região. Os gráficos mostram os dias com mobilidade, o tempo das etapas e o percentual de exercícios concluídos por semana. Exercícios pulados entram no percentual, enquanto os suspensos ficam fora do cálculo. Ao salvar uma sessão ABC, os registros de mobilidade e musculação vão para seus respectivos históricos. Excluir uma sessão de musculação mantém o registro de mobilidade. O backup completo inclui ambos os históricos, as rotinas e os rascunhos.

Na musculação, marcar uma série como feita inicia o descanso automaticamente. Escolha 45, 60, 90 ou 120 segundos. Quando o tempo acabar, toque em **Entendi** no alerta central para voltar à ficha.

## Versão 1.5

O Treino B (Pull + Core) passa a ter: puxada alta frontal 3×10–12, remada baixa 3×10–12, **pulldown com braço estendido na polia** 3×12–15 (novo), face pull na polia 3×15 (antes 2 séries), rosca Scott máquina 3×12, abdominal máquina 3×15 e Pallof press sentado na polia 2×12 por lado. A remada articulada e o crucifixo inverso saem da ficha ativa. Os Treinos A e C não mudam.

O histórico continua inteiro. As sessões antigas guardam a ficha usada no dia, e a remada articulada e o crucifixo inverso seguem com os mesmos registros nos gráficos de evolução. Os dois exercícios também continuam disponíveis em **Substituir aparelho**. Se uma sessão do Treino B estiver em andamento com séries desses exercícios, ela termina com a ficha anterior, e a nova vale a partir da próxima sessão; nesse caso, o app guarda antes uma cópia dos dados como estavam. Se você tiver uma ficha B personalizada, ela continua valendo até você migrar para o modelo padrão.

## Versão 1.6

O histórico passa a ter uma cópia na nuvem, no projeto Supabase **mossi-performance**. Em **Backup → Nuvem**, crie a conta uma única vez (e-mail e senha de pelo menos 8 caracteres), confirme pelo link que chega no e-mail e toque em **Entrar**. Depois do primeiro cadastro, o cadastro fica fechado: ninguém mais consegue criar conta no app.

O aparelho continua sendo a fonte. O app funciona sem internet e envia as novidades quando a conexão volta. Na primeira sincronização, o app guarda uma cópia local dos dados (`meu-treino-abc-v1:antes-nuvem`) e envia um backup completo para a nuvem antes de qualquer outra coisa. Cada sessão de musculação e de mobilidade vira um registro próprio na nuvem. As fichas e os exercícios cadastrados também vão. Os rascunhos de treino em andamento ficam só no aparelho.

Nada é apagado de verdade na nuvem. Excluir uma sessão no app marca o registro como excluído e mantém os dados. Toda alteração guarda a versão anterior na tabela de versões. Se o mesmo registro mudar em dois aparelhos antes de sincronizar, vale o último que sincronizou, e a outra versão fica arquivada. O app envia um backup completo por dia quando há mudanças e outro antes de aplicar no aparelho qualquer novidade vinda da nuvem. Restaurar um backup JSON não apaga da nuvem o que falta no arquivo: na sincronização seguinte, o app soma os dois lados.

Segurança: a chave publicável que aparece em `nuvem.js` é pública por natureza. Quem protege os dados é o login com as regras de acesso por linha (RLS) em todas as tabelas: cada usuário só lê e grava os próprios registros, e o app não tem permissão de excluir linhas. A estrutura do banco está em `supabase/migrations/`.

O app instalado no iPhone passa a se atualizar sozinho: a versão nova entra quando não há treino em andamento. Com um treino aberto, ela entra na próxima vez que o app for aberto.

## Versão 1.7

A aba **Mobilidade** abre com o **Protocolo de mobilidade, alongamento e recuperação**: 20 exercícios em 6 blocos (respiração e core profundo, coluna, quadril e glúteo, posterior e pernas, ombros e peitoral, soltura miofascial), para depois do CrossFit ou dos dias de descanso, em 25 a 30 minutos, com tensão leve a moderada e nunca dor. Toque no pôster para abri-lo em tela cheia. Abaixo dele, cada bloco lista os exercícios com dose, músculo trabalhado e dica de execução.

Marque cada exercício conforme for fazendo. As marcações valem para o dia e recomeçam desmarcadas no dia seguinte. Elas ficam numa chave separada do aparelho (`meu-treino-abc-v1:protocolo-hoje`) e não entram no histórico, no backup nem na nuvem: os dados já salvos não mudam. A sessão independente de mobilidade, os indicadores e a biblioteca continuam logo abaixo, como antes. O pôster entra no cache do app e abre sem internet.
