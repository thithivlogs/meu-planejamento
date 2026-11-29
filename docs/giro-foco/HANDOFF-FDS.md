# Giro Foco + FDS em Foco: um site só (roteiro para o Claude Code)

Objetivo: juntar o FDS em Foco dentro do app do Giro Foco que já existe, sem mudar nada do Giro.
Vendedores e supervisores entram com o mesmo login de hoje e escolhem o painel: **Giro de refrigeração** ou **Oportunidades de FDS**.
O admin vê e atualiza os dois. Supervisores veem a análise da mesa e registram planos de ação.

## O que já existe

| Peça | Onde | Observação |
|---|---|---|
| Giro Foco (app) | Apps Script ligado à planilha **Giro foco oficial nuvem** (`1Ct7gS41xwf8fKFGaOXciSRNCtGal3IrBXwYuGKHFfZQ`), publicado como app da Web e embutido no Google Sites | Não mudar telas, regras nem colunas do Giro |
| Login | Abas **Config** (regras: `sellerPassMode`, `supPassMode`, `adminPass`) e **Senhas** (tipo, codigo, senha, obs) da planilha do Giro | Senha individual por setor e mesa já existe (Admin, Senhas). Esse login passa a valer para os dois painéis |
| Base do FDS | Planilha **FDS em Foco - Base** (`1ECrAbmrHTidZSfJEKO6MXkCuLUEi5Ooy0F6wU060Alc`) | Criada em 29/11/2026 com a base de 19/11 (3.284 linhas na aba Envio) |
| Módulo FDS | `Fds.gs`, `FdsApp.html`, `FdsImagens.html` (pasta "FDS em Foco - código" no Drive e documentos do projeto FDS) | Testado com servidor simulado: vendedor, supervisor e admin |

### Abas da planilha FDS em Foco - Base
- **Envio**: base do dia, mesmas 10 colunas da planilha "Envio de oportunidades - FDS" (Setor, Vendedor(a), Cliente, Razão Social, Canal, Visita, Qtd.Sku.F, SKU que falta ativar, Pts.Falta, Mesa), cabeçalho na linha 1.
- **Envio_Anterior**: base anterior (o site move a atual para cá ao publicar uma nova de outro dia).
- **Hierarquia**: Mesa, Supervisor, Setor, Vendedor.
- **Pontos_Canal**: tabela do banner Presença PA 2026 (Canal, Grupo, SKU, Pontos). Conferida: a soma bate com Pts.Falta em 100% das 2.841 linhas válidas.
- **SKUs**: Código, Nome no site, Arquivo da imagem (chave em `FDS_IMAGENS`), Embalagem específica (SIM = não aceita "ou").
- **Vendas_FDS**: cada SKU marcado como vendido (Data e hora, Data da base, Setor, Cliente, SKU, Pontos, Informado por, Situação = Informada/Desfeita).
- **Historico_FDS**: um resumo por base publicada.
- **Planos_Acao**: planos de ação de supervisores e admin (módulo FDS ou Giro).
- **Resumo**: fórmulas de pontos por setor, dia e mesa (só leitura).
- **Config**: dataBase, dataBaseAnterior, planilhaSenhas, dataVersion.

### Regras de dados do FDS
- Ignorar linha com Setor vazio, `#VALUE!`, `#N/A` ou repetindo o cabeçalho; Qtd.Sku.F = 0; SKU vazio; Visita fora de Segunda a Sexta; setor que não está na Hierarquia.
- Pontos de cada SKU = Pontos_Canal pelo canal do cliente. Se a soma não bater com Pts.Falta, o total do cliente é dividido igualmente.
- "Ativados pela base" = SKUs que estavam na base anterior e saíram da atual.
- Sem dia escolhido, o site abre no dia de visita de hoje (sábado e domingo abrem na segunda).

## Tarefas no projeto do Giro Foco

1. **Copiar os 3 arquivos** para o projeto Apps Script do Giro (`Fds.gs`, `FdsApp.html`, `FdsImagens.html`). Se o projeto usa clasp, colocar na pasta do clasp e dar `clasp push`.
2. **Ligar o login.** Em `Fds.gs`, a função `fdsSessao_(token)` precisa chamar a mesma validação de sessão que o Giro já usa e devolver `{perfil: 'VENDEDOR'|'SUPERVISOR'|'ADMIN', codigo: setor ou mesa, nome}`. Procurar no código do Giro onde o login é validado (o token do "Manter conectado neste celular") e reaproveitar. `fdsNormalizaSessao_` já aceita nomes de campo comuns (perfil/tipo/role, codigo/setor/mesa).
3. **Tela de escolha depois do login** (única tela nova do lado do Giro):
   - Aparece para vendedor, supervisor e admin, logo depois do login certo.
   - Dois cartões grandes: **Giro de refrigeração** (abre o Giro exatamente como é hoje) e **Oportunidades de FDS** (abre o módulo novo).
   - Lembrar a última escolha no aparelho (localStorage) só para destacar o cartão, sem pular a tela.
   - No cabeçalho do Giro, acrescentar só um link discreto "Trocar painel" que volta para a escolha. Nada mais muda no Giro.
4. **Abrir o FDS**: incluir no index do Giro `<?!= include('FdsImagens'); ?>` e `<?!= include('FdsApp'); ?>` (criar a função `include` se não existir), um `<div id="fds-root" hidden></div>`, e ao clicar no cartão:
   ```js
   esconderGiro(); fdsRoot.hidden = false;
   FDS.montar(fdsRoot, TOKEN_DA_SESSAO, { onVoltar: () => { fdsRoot.hidden = true; mostrarEscolha(); } });
   ```
   Os estilos do módulo estão presos a `#fds-root`, então não mexem no visual do Giro.
5. **Admin**: o cartão FDS leva ao painel do admin do FDS (publicar a base do dia arrastando o .xlsx, visão das 5 mesas, planos de ação, tabela de presença, SKUs e imagens, modo matinal). O admin do Giro continua igual.
6. **Planos de ação no Giro (opcional, se couber hoje)**: na visão do supervisor no Giro, um botão "Plano de ação" que chama `fdsSalvarPlano(token, {modulo: 'Giro', setor, oQue, responsavel, prazo})`. Grava na mesma aba Planos_Acao.
7. **Publicar sem trocar o link**: Implantar, Gerenciar implantações, editar a implantação atual, Nova versão. Assim o endereço do app e o Google Sites continuam os mesmos. Na primeira execução o Google pode pedir autorização de novo, porque o script passa a abrir a planilha do FDS.

## Testes antes de liberar
- Vendedor 15627 com a senha dele: escolhe FDS, vê "Jefferson Souza da Silva", quinta com 11 clientes e 435 pts. Marca um SKU e confere a linha nova na aba Vendas_FDS.
- Supervisor 31476: vê os 6 vendedores da mesa, abre um setor, salva um plano de ação e confere na aba Planos_Acao.
- Admin: publica a planilha "2 - Envio de oportunidades - FDS.xlsx" e confere Envio, Envio_Anterior, Historico_FDS e Config.dataBase.
- Vendedor tentando ver outro setor pelo FDS: o servidor recusa (cada função confere o perfil).
- Giro: todas as telas iguais a antes, nos três perfis.
- Celular (Galaxy, Chrome) e navegador do computador da empresa.

## Cuidados
- A senha do admin está em texto aberto na aba Config do Giro. Vale mover para Propriedades do script.
- O FDS lê a planilha inteira a cada abertura (cerca de 3 mil linhas): se ficar lento, guardar o resultado de `fdsDados` no CacheService por alguns minutos, por perfil, e limpar o cache ao publicar.
- Não mudar nome de abas nem ordem de colunas da planilha FDS: o script lê por posição.

## Rotina diária do admin
1. Entrar como admin, escolher FDS, aba Base do dia.
2. Arrastar a planilha "Envio de oportunidades - FDS" do dia. Conferir a prévia (avisos de setor sem hierarquia, canal fora do banner, pontos que não batem).
3. Publicar. Vendedores e supervisores já veem a base nova e os ativados desde a base anterior.
