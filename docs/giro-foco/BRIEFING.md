# Giro Foco — briefing do projeto (ler antes de qualquer trabalho)

Objetivo: **refazer a aparência e a experiência do site Giro Foco** (CDA Benevides), mantendo a **mesma planilha do Google** como nuvem e, se possível, o **mesmo link do Google Sites** — para os usuários ser apenas uma atualização.

## 1. O que existe hoje

- Site: `https://sites.google.com/view/girofoco-cdabenevides/giro-foco` (Google Sites).
- Nuvem: planilha **"Giro foco - Planilha/nuvem"** — ID `1IIcrIvStwwqfweqRerUts5PmzPeEe47k_gtFCiznjZM`, aba `Nuvem_Giro`.
- Gravação: Web App do Apps Script (`cloudWebhookUrl`, termina em `/exec`).
- O código atual (Apps Script e/ou HTML incorporado no Sites) **será colado pelo usuário** na conversa. Pedir se ainda não estiver no repositório; salvar em `docs/giro-foco/codigo-atual/` antes de mudar qualquer coisa.
- Formato atual da nuvem: `A1` "Última Sincronização:", `B1` data; `A2` um único JSON com configurações
  (`adminPass`, `sellerPassMode: SAME_AS_SETOR`, `supPassMode: SAME_AS_MESA`, `sellerKeyword`, `supKeyword`,
  `calcMetricMode: ATIVOS`, `boxFactorHL: 0.0396`, `lastUpdateLabel`, `cloudWebhookUrl`) e a lista `clients`.
- Campos de cada cliente: `mes, regional, idCentro, idOrg, operacao, statusGiro, matriz, idCliente, cliente, cnpj,
  idGrupo, grupo, categoria, supId, supNome, setorId, vendedorNome, ativos, realHL, metaHL, retornoPct, unir,
  expurgado, monthStartStatus, monthStartHL, prevStatus, prevHL, vendaInformada, vendaCaixas, vendaObs,
  vendaAutor, vendaData, saidaConfirmada`.

## 1.1 Diagnóstico do código atual (19/11/2026)

Arquivos: `docs/giro-foco/codigo-atual/Codigo-apps-script.gs` (Apps Script) e `app-original.js` (JS do site, sem dados/senha).

- O site é um HTML único (~5 MB, Tailwind CDN + Chart.js + Lucide) gerado no Google AI Studio/Gemini, colado
  num bloco "Incorporar" do Google Sites. Abas: `carteira`, `amarelos` (previsão de saída), `periodo` (evolução/projeção),
  `graficos` (gráficos e mesas) e área admin (colar planilha, senhas, nuvem).
- **Publicação atual:** o admin usa "exportar HTML pré-compilado" (`buildPrecompiledHTMLString`), que embute
  `EMBEDDED_DEFAULT_STATE` com **senha de admin + todos os clientes (nomes, CNPJ)** e cola no Sites → qualquer pessoa
  com o link vê a senha e os dados no código-fonte. A página publicada também traz os cartões já renderizados.
- **Nuvem real:** o estado inteiro fica em `PropertiesService` (chave `GIRO_CDA_CLOUD_STATE`), ~458 KB — perto do
  limite total de 500 KB do armazenamento de propriedades. A aba `Nuvem_Giro` é só um backup cortado em 45.000 caracteres.
- `doGet` devolve tudo (inclusive senha) para quem tiver a URL `/exec`; `doPost` aceita sobrescrever tudo sem autenticação.
- **Perda de lançamentos:** cada ação (ex.: `confirmInformSale`) envia o estado **inteiro** do aparelho (`saveState` →
  `pushStateToGoogleCloud`). O app só lê a nuvem ao abrir ou no botão manual. Dois usuários com a página aberta
  sobrescrevem o trabalho um do outro (o último a salvar vence).
- O envio usa `mode: "no-cors"`: o site mostra "Nuvem Sincronizada ✓" mesmo se o Apps Script falhar.
- Senhas são verificadas no navegador (`confirmRoleEntry`): vendedor = setor, supervisor = mesa (modos `SAME_AS_*`
  ou palavra-chave). Todos os dados de todas as mesas são baixados para qualquer aparelho.
- Dados de 18/11/2026: 643 clientes (587 válidos, 56 expurgos `expurgado: "SIM"/"NAO"`), 7 mesas, 29 setores,
  `statusGiro`: GIRO EFICIENTE / BAIXO DESEMPENHO / GIRO ZERO. Mesa de teste: 31470 (setores 15619, 15623, 15627, 16906).
- Celular: o cabeçalho verde ocupa a primeira tela inteira; as abas ficam cortadas na horizontal; textos pequenos.
- Para testar localmente sem escrever na nuvem: servir o HTML, trocar CDNs por cópias do npm e **abortar todo
  request que não seja GET** (o ambiente bloqueia `*-atari-embeds.googleusercontent.com`, cujo número muda a cada carga).

## 2. Problema crítico a resolver primeiro: salvamento na nuvem

- O JSON inteiro vai numa célula só e é **cortado em 45.000 caracteres** (limite da célula é 50.000).
  Em 18/11/2026 só cabiam ~62 de ~643 clientes (587 válidos + 56 expurgos) e o JSON ficava **inválido**.
- Correção: **uma linha por cliente** numa aba própria (ex.: `Clientes`), configurações numa aba `Config`
  (chave/valor) e um registro de alterações (`Log`: quem, quando, o quê). Usar `LockService` e gravação em lote.
- Lançamentos feitos pelos usuários (venda informada, caixas, observação, saída confirmada) **nunca podem se perder**
  quando a base for reimportada: mesclar por `idCliente` (o app antigo também usa só o `idCliente`; o mês vem na base).
- Migrar sem perder nada do que já existe; manter a planilha **a mesma** (só adicionar abas).
- Testar: salvar → recarregar → conferir que todos os clientes voltaram.
- Cada ação grava **só o que mudou** (ex.: venda de um cliente), nunca o estado inteiro; o servidor mescla.
- Confirmar o resultado do salvamento (sem `no-cors`) e avisar de verdade quando falhar; atualizar a tela periodicamente.
- Tirar senha e dados do HTML publicado; o site busca os dados no Apps Script depois do acesso, e só os da mesa/setor.

### 2.1 Status (19/11/2026)

- **Feito:** nova nuvem em `giro-foco/apps-script/Codigo.gs` (abas Clientes/Config/Senhas/Historico/Alertas/Log,
  gravação por cliente com `LockService`, acesso por token assinado, recorte por setor/mesa, registro no Log).
- Testes: `node --test giro-foco/testes/*.test.js` (simulador do Apps Script em `giro-foco/testes/`).
  Com a cópia real do estado antigo (só local, nunca versionar): 643 clientes migrados, 0 diferenças.
- Instalação passo a passo para o usuário: `giro-foco/INSTALAR-NUVEM.md` (implantação de TESTE separada;
  a implantação oficial continua na versão antiga até a troca; no dia da troca rodar `migrarDadosAntigosForcando`).
- API (POST, corpo JSON em `text/plain`, sem `no-cors`): `entrar`, `dados` (com `desde` para atualização leve),
  `informarVenda`, `limparAmarelo`, e para admin `confirmarAmarelos`, `importarBase`, `salvarCliente`,
  `excluirCliente`, `salvarConfig`, `listarAcessos`, `definirSenha`, `novoCiclo`.
- **Site novo (prévia para aprovação):** `giro-foco/site/index.html` — arquivo único, sem CDN. Sem `URL_NUVEM`
  abre em modo demonstração (dados fictícios no localStorage; vendedor 70101/70101, supervisor 90100/90100, admin `demo`).
  Fila de envios pendentes (nada se perde sem internet), cópia local da carteira, atualização a cada 90 s.
  Teste de ponta a ponta com a nuvem real no simulador: `node giro-foco/testes/site-com-nuvem.e2e.js`.
- **Combinado com o usuário (19/11):** testar primeiro com **planilha nova e link novo**; depois de aprovado o
  visual, criar a planilha de teste, ligar o Apps Script e só então pensar na troca do site oficial.

- **Planilha nova de teste (19/11):** "Giro foco oficial nuvem", ID `1Ct7gS41xwf8fKFGaOXciSRNCtGal3IrBXwYuGKHFfZQ`,
  fuso America/Belem, abas criadas e formatadas pelo Claude (Clientes vazia). Próximo: o usuário cola o Apps Script,
  cria a implantação e envia a URL `/exec`; então ligar `URL_NUVEM` no site e testar ao vivo.
- **Nuvem ao vivo (19/11):** implantação da planilha nova:
  `https://script.google.com/macros/s/AKfycbxsTjYIY5IT88e4_vtzk34zlDgmLtVFIKd6-raA7qjQlXbXfeTUwluHxfPFQI8Gn-K26Q/exec`
  (versão implantada 2.1.0; o código no repositório é 2.1.1, só muda o horário do Log para Belém).
  Testado ao vivo com 3 clientes fictícios (setor 99901 / mesa 99900): entrar, importar, informar venda com embalagem,
  supervisor, atualização leve; depois os dados de teste foram apagados. Cada chamada leva 2–7 s (normal do Apps Script).
  Node no ambiente precisa de `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt` para chamar a URL.
- **Tela cheia (20/11):** o bloco "Incorporar" do Google Sites encolhe no celular (mantém a proporção), então o site
  passou a ser servido pelo próprio Apps Script: `doGet` sem `acao` devolve o arquivo HTML **`Site`** do projeto
  (HtmlService, viewport, ALLOWALL) e injeta a URL `/exec`. No Google Sites fica só um **Botão** nativo para o `/exec`.
  Desde a 2.3.0, sem o arquivo `Site` o Apps Script **baixa `giro-foco/site/index.html` do GitHub** (raw da branch
  `claude/giro-foto-site-improvements-dnxhu6`, constante `URL_CODIGO_DO_SITE`, cache em pedaços de 10 min): push na
  branch = site atualizado. Se a branch mudar/for apagada, atualizar a constante. `testarSite` autoriza o UrlFetch.
- **Publicado e funcionando (20/11):** implantação na versão **2.3.0**; o link `/exec` abre o site em tela cheia
  (confirmado pelo usuário no navegador). O Google Sites ficou **opcional**: o usuário usa o `/exec` direto
  (celular: "Adicionar à tela inicial"). Na troca do site oficial, pôr no Sites antigo um botão para o `/exec`.
  Próximo: admin cola a base real e a equipe testa vendedor/supervisor.
- **Site para o Google Sites:** `giro-foco/site/versao-google-sites.html`, gerado por `gerar-versao-google-sites.js <URL>`.
- **Embalagens (pedido do usuário, 19/11):** aba `Embalagens` (nome, ml, unidades, ativa; padrão 330ml c/12, 330ml c/24,
  600ml c/12, 600ml c/24). HL do pacote = ml × unidades ÷ 100.000. Venda guarda `vendaEmbalagem` + `vendaHL` (colunas
  novas no FIM de Clientes) e "confirmar amarelos" soma o `vendaHL` exato. No site: "Calcular em" (falta em pacotes da
  embalagem escolhida, lembrado no aparelho) e escolha da embalagem ao informar a venda; admin edita a lista.
- O Apps Script aumenta as abas quando precisa (`garantirTamanho`): aba nova do Google nasce com 1000×26.

### 2.3 FDS em Foco no mesmo site (29/11/2026)

- Roteiro original: `docs/giro-foco/HANDOFF-FDS.md`. Planilha do FDS: `1ECrAbmrHTidZSfJEKO6MXkCuLUEi5Ooy0F6wU060Alc`.
- **Uma planilha só (pedido do usuário, 29/11):** desde a **3.1.0** os dados do FDS ficam na planilha do Giro
  (`1Ct7gS41…`), abas `FDS_Envio`, `FDS_Envio_Anterior`, `FDS_Hierarquia`, `FDS_Pontos_Canal`, `FDS_SKUs`, `FDS_Vendas`,
  `FDS_Historico`, `FDS_Config`, `FDS_Resumo` e `Planos_Acao` (copiadas da planilha do FDS, que fica só como backup).
  No código só mudaram `fdsSS_` (planilha ativa) e `fdsAba_` (mapa `FDS_ABAS`, nome antigo → aba nova).
- **Publicado (29/11):** a implantação `/exec` está na **3.1.0** (confirmado: ping 3.1.0, escolha de painel ligada, ponte FDS respondendo; `testarFds` ok no projeto do usuário).
- Servidor: `Codigo.gs` inclui o `Fds.gs` original no fim (cópia em `giro-foco/fds/Fds-original.gs`).
  Ligação do login: `validarSessao_(token)` (usa `validarToken` do Giro) → `fdsSessao_` do FDS funciona sem alteração.
  `fdsModulo()` entrega `giro-foco/fds/FdsImagens.html` + `FdsApp.html` (arquivo do projeto ou GitHub + cache).
  Ponte `acao: 'fds'` (POST) para as funções públicas do FDS fora do HtmlService (testes). `testarFds()` autoriza.
  Login aceita setor/mesa que só existe na Hierarquia do FDS.
- Site: `paginaDoSite` troca `window.GIRO_FDS_ATIVO || false` por `true` → depois do login aparece a **escolha de
  painel** (último usado destacado, `giro_painel`); Giro sem mudanças além do link **"Trocar painel"** na 2ª linha do
  topo. Com o servidor 2.3.0 a escolha fica desligada (site igual ao de antes). O FDS carrega sob demanda em
  `#fds-root` (depois do `#app`); cliques/digitação dentro do `#fds-root` não chegam aos handlers do Giro
  (ids `app` e `busca` coincidem). Ajuste de CSS no celular: `#fds-root main * { min-width: 0 }` (a página ia a 470 px).
- Testes: `node --test giro-foco/testes/*.test.js` (inclui `fds.test.js`), `node giro-foco/testes/site-fds.e2e.js`,
  `GIRO_E2E_FDS=1 node giro-foco/testes/site-com-nuvem.e2e.js` (Giro igual com a escolha ligada).
  Com cópia local da planilha real: 15627 Jefferson, quinta 11 clientes / 435 pts; 31476 com 6 setores.
- Pendente/opcional: botão "Plano de ação" dentro do Giro (tarefa 6 do roteiro); publicar a base do FDS pelo .xlsx
  depende do XLSX do cdnjs (testado só no servidor aqui, a rede do ambiente bloqueia o CDN).

### 2.4 Nome novo e revisão de design (29/11/2026)

- **Nome do projeto:** **Rota em Foco** · "Parceria Trade + Time Comercial" · **CDA Belém** (não mais "Giro Foco"/"CDA Benevides").
  Fica numa constante só no site: `MARCA` (perto de CONFIGURAÇÃO em `giro-foco/site/index.html`); o título da aba vem do
  `setTitle` em `paginaDoSite` (Codigo.gs). Os painéis continuam "Giro de refrigeração" e "Oportunidades de FDS".
- **Logo Heineken em vetor, sem fundo** (traçada do PNG do FDS): no site é o `<symbol id="logo-heineken">` (texto em
  `currentColor`, estrela vermelha); no FDS é `window.FDS_LOGO_SVG` em `FdsImagens.html` (verde no claro, branca no escuro).
  Logo própria enviada pelo admin do FDS continua valendo (agora funciona de verdade: antes o `applyLogo` a ignorava).
- **Tela de escolha:** "Refrigeração atualizada hoje às 08:12" / "FDS atualizado ontem às 17:40" em cada cartão
  (bolinha verde = base de hoje, amarela = ainda não chegou a de hoje). Ação nova `atualizacoes` (servidor **3.2.0**);
  o Giro grava `baseAtualizadaEm` na Config ao importar; o FDS usa `FDS_Config.dataBase` + coluna G de `FDS_Historico`.
- **Giro (revisão):** topo com logo (≥720 px) e título-botão "Giro de refrigeração ⇄" que volta à escolha (antes era um
  link sublinhado "Trocar painel" que cortava o nome no celular); Evolução com o número neutro e a variação colorida
  (▲/▼, antes "Giro zero 28%" aparecia em verde); etiqueta do cliente "▲ Era giro zero no dia 1" (verde/vermelho);
  filtros de expurgo inteiros no celular; aba e título "Amarelos" iguais; curva com 1 ponto vira aviso; plural corrigido.

### 2.5 Vídeo/apresentação para o comercial (30/11/2026)

- Pasta `giro-foco/apresentacao/`: animação vertical 1080×1920 (~45 s) no estilo do vídeo de referência do usuário
  (celular 3D inclinado com as telas do site, frases palavra por palavra, adesivos, fundo trocando verde/preto/vermelho).
  `Rota-em-Foco.mp4` (pronto) e `Rota-em-Foco-apresentacao.html` (arquivo único; "Assistir" ou "Modo interativo", que para
  em cada passo e mostra onde tocar). Roteiro com falas: `ROTEIRO.md`.
- Prints com dados **fictícios** (Carlos Mendes, Bar do Zé…): `capturar-telas.js` → `converter-telas.py` → `montar.js` →
  `gravar-video.js` (Web Animations seekable, quadro a quadro + ffmpeg). Mudou o site? Rodar os quatro de novo.
- **Narração e formato horizontal (30/11):** voz "Luan" (ElevenLabs, eleven_v4, pt-BR; a voz "Gabriel" foi descartada
  porque internamente se chama "Neymar" = imita pessoa famosa). Uma fala por cena em `voz/01..11.mp3`; `DUR_FALA` no
  `index.html` define a duração de cada cena (total ~1 min 4 s). `?formato=horizontal|vertical` (sem parâmetro: janela
  deitada = horizontal). Vídeos: `Rota-em-Foco-vertical.mp4` e `Rota-em-Foco-horizontal.mp4` (`gravar-video.js <formato>`
  mistura as falas com adelay + loudnorm). FDS falado como "éfe dê ésse" (conferido por transcrição).
- **3 versões por público (04/12, pedido do usuário: "mostra muito pouco sobre o FDS"):** `video.html` (objeto `VERSOES`:
  formato, falas e cenas de cada versão). **Vendedor** e **Supervisor** em pé (story), **Equipe** deitada (apresentação),
  ~1 min cada, bem mais FDS (clientes do dia, tocar na garrafa, ativados pela base, WhatsApp; ranking da mesa, mapa de
  pontos parados, plano de ação) + dia a dia, quadro por setor e matinal. Falas em `voz-vendedor/`, `voz-supervisor/`,
  `voz-equipe/` (mesma voz Luan). `gravar-video.js vendedor|supervisor|equipe` → `Rota-em-Foco-<versão>.mp4`;
  `montar.js` também gera `Rota-em-Foco-videos.html` (as 3 num arquivo só). Roteiros com falas em `ROTEIRO.md`.
  `capturar-telas.js` ganhou o supervisor (mesa 31470, 4 setores), FDS com Envio_Anterior (ativados) e 2 dias de base
  (dia a dia); roda em `TZ=America/Belem` (senão o "dia da visita" do FDS não bate). Junto: no celular o **quadro por
  mesa e setor** do site agora cabe inteiro na largura (antes a coluna Giro Zero ficava escondida à direita).

### 2.2 Formato da base colada pelo admin (planilha da empresa, copiada do Excel)

23 colunas separadas por tabulação, com cabeçalho:
`Mês | Regional | ID Centro | ID Organização de vendas | Operação | Status Giro | Matriz Potencial | ID Cliente | Cliente |
CNPJ/CPF | ID Grupo de clientes | Grupo de clientes | Categoria de Cliente | Supervisor Vendas | Desc. Sup. Vendas |
Setor de Vendas | Desc. Setor de Vendas | Ativos em Campo | Real HL | Meta HL | Retorno % | UNIR | EXPURGADO`.
Valores: vírgula decimal (`0,31`), `Retorno %` como `15%`, `ID Centro` `0026` e CNPJ com zeros à esquerda (texto),
`EXPURGADO` `SIM`/`NAO`, `Supervisor Vendas` = mesa (ex.: 31473), `Setor de Vendas` = setor (ex.: 15666).
Coberto pelo teste de ponta a ponta (`site-com-nuvem.e2e.js`, passo 5). O cabeçalho é lido pelo nome, então a ordem pode mudar.

**Layout novo (02/12/2026, pedido do usuário):** 19 colunas `Regional | ID Centro | ID Organização de vendas | Operação |
Status Giro | Matriz Potencial | ID Cliente | Cliente | Supervisor Vendas | Desc. Sup. Vendas | Setor de Vendas |
Desc. Setor de Vendas | Act.equip | Real HL | Meta HL | Retorno | Separado | Expurgado | Visita` (sem Mês, CNPJ, grupo,
categoria e UNIR). `Act.equip` = ativos. Coluna que não vem na colagem **não é enviada** e a nuvem mantém o valor antigo
(ex.: CNPJ). Campos novos `visita` e `separado` no FIM de `CAMPOS_CLIENTE` (servidor **3.3.0**; a aba Clientes ganha as
colunas sozinha). No site: etiqueta "Visita: Terça"/"Visita hoje" no cartão e botões **Visita: Todos · Hoje · Seg…**
na carteira (lembrado no aparelho, `giro_visita`); "Separado" vira etiqueta quando preenchido (significado a confirmar
com o usuário). Testes: `testes/colagem.test.js`.

**Colagem sem a linha de títulos (03/12/2026, incidente):** o admin colou a base nova **sem o cabeçalho** e o site
usou a ordem antiga de 23 colunas → código do cliente = nome, mesa = Real HL, setor = Retorno, status = Matriz (tudo
"baixo"); 639 clientes reais saíram e depois um "Novo ciclo" zerou o Historico. Recuperação: restaurar a versão da
planilha de 02/12 19:23 (Histórico de versões) e colar de novo. Correção no site: sem títulos, a ordem é deduzida pela
quantidade de colunas (19 = nova, 22+ = antiga); conferência bloqueia "Publicar" se mais de 2% das linhas vierem com
status que não é de giro ou código de cliente que não é número; prévia mostra as 3 primeiras linhas (código, cliente,
mesa, setor, status, refrig.); e pergunta antes de publicar se mais de 30% dos clientes atuais vão sair da base.

**Busca de setor na aba Equipe (02/12/2026):** campo "Buscar setor ou vendedor" (admin: "…ou mesa"); com texto, os
setores achados aparecem logo abaixo da busca (sem o gráfico no meio); tocar abre a carteira do setor. Supervisor só acha
os setores da mesa dele (a nuvem só manda esses clientes). Corrigido: cliente sem mesa na base criava uma opção vazia no
seletor "Mesa" que escondia o "Todas" (agora mesa/setor vazio fica fora dos seletores e aparece como "Sem mesa na base").

### 2.6 Comparativo diário, gráficos com números e aba Apresentar (02/12/2026)

- Pedido: substituir a planilha manual "Comparativo de Giro Diário" (empilhava a base de cada dia e comparava por
  cliente: SEM HISTÓRICO / PERMANECEU / EXPURGADO / "A > B", somando **refrigeradores = ativos em campo**, sem expurgos).
- **Servidor 3.4.0:** a cada base colada, `registrarComparativo` grava na aba **Movimentos** quem mudou de status em
  relação ao **dia anterior** (tipos MUDOU, NOVO, EXPURGADO, VOLTOU, SAIU_DA_BASE) e na aba **HistoricoDetalhe** a
  fotografia do dia por mesa e por setor (clientes e refrigeradores por status). Guarda 95 dias. Clientes ganhou no fim
  `statusDiaAnterior`, `ativosDiaAnterior`, `expDiaAnterior`, `statusData` (colar de novo no mesmo dia não perde a
  comparação). Dia = carimbo do admin ("02/12") ou hoje (`diaDaBase`). Ação `comparativo` {data?} com recorte por perfil
  (45 dias). `baseAtualizadaEm` passou a ir para o site. Testes: `testes/comparativo.test.js`.
- **Site:** aba Evolução com **Dia a dia | Mês**. Dia a dia: cartões (saíram/entraram no zero, viraram eficientes, giro
  zero agora, em refrigeradores e clientes), fluxo "de onde para onde" (sankey), tabela de refrigeradores por status com
  diferença, lista de quem mudou, saldo por setor e mesa, escolha do dia (dias anteriores vêm da nuvem). O dia mais
  recente é calculado na hora pelos clientes (funciona até com servidor antigo, usando `prevStatus`).
  Gráfico de linhas com o número em cada ponto; barras "refrigeradores em giro zero por dia".
- **Aba Apresentar** (supervisor e admin): slides 16:9 (capa, como estamos, dia a dia, evolução, giro zero por dia,
  ranking, quem cobrar, destaques, amarelos), tela cheia com setas/deslizar, "Copiar resumo" e "Enviar no WhatsApp"
  (texto com os números), "Salvar em PDF" (um slide por página). Admin escolhe operação inteira ou uma mesa.
- **Ajustes pedidos (02/12):** o sankey "de onde para onde" confundia → virou a lista **"Quem foi para onde"**
  (Melhoraram/Pioraram: zero→baixo, zero→eficiente, baixo→eficiente e o contrário, com clientes e refrigeradores;
  tocar filtra a lista "Quem mudou"). **Quadro por mesa e setor** igual à planilha da operação (TT Equip., Giro OK,
  Giro Baixo, Giro Zero e %; Refrigeradores ou Clientes) no Dia a dia e como slide. Apresentar tem **"Só números |
  Com nomes"** (padrão: só números de setor e mesa, para matinal; vale para slides, quadro e resumo do WhatsApp;
  lembrado em `giro_ap_nomes`). Nomes continuam aparecendo no resto do site.
- **Ajustes (02/12, tarde):** cartões do Dia a dia = Saíram do giro zero · **Entraram em baixo desempenho** ·
  **Entraram em giro eficiente** · Giro zero agora (sai o "entraram no giro zero"; idem no slide e no resumo).
  Quadro refeito no formato da apresentação da operação: faixa de totais (TT EQUIPAMENTOS · GIRO OK · GIRO BAIXO ·
  GIRO ZERO com %) e **um cartão por mesa** (Total + setores). No slide "Status por mesa" **todas as mesas cabem numa
  tela**: cada mesa vai para a coluna mais baixa e a letra é calculada pela quantidade de linhas (`quadroMesaSetor`).
- **Correção (02/12):** no tema escuro a linha Total do slide sumia (cor do tema sobre cartão branco) → cores fixas
  no slide. Com nomes a última mesa estourava → nome do vendedor na mesma linha do setor (com …) e `ajustarQuadros()`
  mede o slide já desenhado e diminui a letra até caber (começa em 1,4cqw); mesas distribuídas comparando a ordem
  normal e "maiores primeiro".
- **Período na apresentação (02/12, servidor 3.5.0):** aba Apresentar com **Último dia · Esta semana · Semana passada ·
  Mês · Escolher (De/Até)** (modo lembrado em `giro_ap_per`). `comparativo` aceita `de`/`ate` (dd/MM/yyyy) e devolve os
  movimentos do intervalo. O site compara a fotografia da base **antes** do período (D0) com a do fim (D2) e conta
  cada cliente **uma vez** (status do começo → status do fim; voltar ao mesmo status não conta). Período que começa na
  primeira base guardada compara com o primeiro dia dele. Se o fim não é a última base, quadro, ranking e "quem tinha
  mais giro zero" vêm do HistoricoDetalhe daquele dia (`clientesDaFoto`), sem "faltam HL"; amarelos são sempre os de
  agora. Gráficos de linha e barras ficam só com os dias do período. Servidor antigo: aviso e último dia.
  Corrigido junto: na prévia dos slides a lista "quem foi para onde" tinha botões dentro do botão da prévia (o slide 3
  se desmontava); no slide as linhas agora são `div`.

## 3. Acesso (sem login de plataforma)

- Entrada simples, sem conta Google nem cadastro: a pessoa escolhe o perfil e digita o código.
  - **Vendedor:** número do setor.
  - **Supervisor:** número da mesa.
  - **Administrador:** senha de admin (guardada **somente na planilha** — nunca escrever em arquivos deste repositório, que é público).
- Senhas: padrão automático **ou** individual, configurável pelo admin:
  - Confirmado pelo usuário: o admin escolhe entre **igual ao número** (15623) e **número + final** (1562301).
    Implementado como `SAME_AS_SETOR`/`SAME_AS_MESA`, `CODE_PLUS_SUFFIX` (final configurável, padrão `01`) e `CUSTOM_KEYWORD`.
  - O admin pode trocar a senha de qualquer pessoa individualmente.
  - Já existem modos no app atual (`SAME_AS_SETOR`, `SAME_AS_MESA`, palavra-chave) — preservar e ampliar.
- Senhas não devem ficar legíveis para quem só abre o site (não mandar a lista de senhas para o navegador; validar no Apps Script).
- Lembrar o perfil no aparelho para não precisar digitar toda vez.

## 4. Funcionalidades obrigatórias

- **Expurgos:** botão para incluir/excluir expurgos dos cálculos e uma visão só com os clientes expurgados.
- **Vendedor:** sua carteira, status do giro, meta × real (HL), informar venda/caixas/observação, confirmar saída.
- **Supervisor:** gráficos e indicadores da mesa (giro, % retorno, meta × real, ranking de vendedores, evolução vs. início do mês e mês anterior).
- **Administrador:** visão geral de todas as mesas, gráficos, importação/atualização da base, senhas, configurações, data da última atualização.
- Cálculo de HL/caixas usando `boxFactorHL` e o modo `calcMetricMode` da configuração.

## 5. Visual e experiência

- Bem mais bonito, interativo e com toques 3D/profundidade (camadas, parallax leve, cartões com profundidade, gráficos animados) — sem "cara de IA".
- **Celular em primeiro lugar:** a maioria usa no telefone. Testar em 390px e 1440px; toques grandes, nada de zoom em campos, carregamento rápido em 4G.
- Animações com propósito e respeitando `prefers-reduced-motion`; nada que deixe o celular lento.
- **Fácil de mexer:** poucos arquivos, configurações num lugar só, comentários em português.
- Usar as skills: `design-taste-frontend`, `impeccable`, `emil-design-eng`, `animate`, `mobile-native`, `gestures`,
  `choreograph`, `design-critique`, `accessibility-review`.

## 6. Publicação

- Meta: **manter o mesmo link do Google Sites**. Caminho provável: atualizar o código do Apps Script e publicar em
  *Implantar → Gerenciar implantações → editar → Nova versão* (o link `/exec` não muda) e manter o mesmo incorporado no Sites.
- Antes de publicar: testar numa implantação de teste e só depois atualizar a oficial.

## 7. Ordem de trabalho

1. Receber e salvar o código atual + link; entender tudo antes de mudar.
2. Corrigir o salvamento (seção 2) e provar que não perde dados.
3. Acesso e senhas (seção 3).
4. Novo visual e gráficos (seções 4 e 5), com prints de celular e computador para aprovação.
5. Publicar mantendo o link (seção 6).

## 8. Observações do ambiente na nuvem do Claude Code

- `sites.google.com` foi bloqueado pela rede do ambiente; para testar o Web App pode ser preciso liberar
  `script.google.com` / `script.googleusercontent.com` nas configurações de rede do ambiente.
- O usuário ainda vai acrescentar pedidos — anotar aqui neste arquivo o que for combinado.
