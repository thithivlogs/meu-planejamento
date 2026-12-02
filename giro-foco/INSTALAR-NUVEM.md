# Instalar a nova nuvem do Giro Foco

## Planilha de teste já preparada: "Giro foco oficial nuvem"

ID `1Ct7gS41xwf8fKFGaOXciSRNCtGal3IrBXwYuGKHFfZQ`. As abas Leia-me, Clientes, Embalagens, Config, Senhas, Historico, Alertas e Log
já existem, com cabeçalhos, colunas de texto puro e o tamanho certo. A aba Clientes começa vazia: a base entra
quando o admin cola a planilha da empresa no site. **Não precisa rodar a migração nesta planilha.**

1. Abra a planilha **Giro foco oficial nuvem** → **Extensões → Apps Script**.
2. Apague o que estiver no arquivo `Código.gs`, cole todo o conteúdo de [`apps-script/Codigo.gs`](apps-script/Codigo.gs) e **Salvar**.
3. **Implantar → Nova implantação** → engrenagem → **App da Web**.
   Descrição `Giro Foco v2`; Executar como **Eu**; Quem pode acessar **Qualquer pessoa** → **Implantar**.
4. Na primeira vez o Google pede autorização: *Autorizar acesso* → sua conta → *Avançado* → *Acessar (não seguro)* → *Permitir*.
5. Copie a **URL do app da Web** (termina em `/exec`) e mande para o Claude, que liga o site nela e testa.

Para atualizar o código depois: cole o código novo, salve e use **Implantar → Gerenciar implantações → lápis →
Versão: Nova versão → Implantar**. Assim a URL `/exec` continua a mesma.

### Colocar o site em tela cheia (recomendado) e o botão no Google Sites

O bloco "Incorporar" do Google Sites tem altura fixa e encolhe no celular. Por isso o site abre pelo
próprio link do Apps Script (`/exec`), em tela cheia, e o Google Sites só tem um botão que leva até ele.
Desde a versão 2.3.0 o Apps Script **baixa o site sozinho do GitHub** (`URL_CODIGO_DO_SITE`, cache de 10 min):
não é preciso colar o site em lugar nenhum, e as melhorias do site chegam sozinhas.

1. Apps Script da planilha → `Código.gs` → Ctrl+A → cole o código novo (versão 2.3.0 ou maior) → Salvar.
2. Na caixa de funções (ao lado de "Executar") escolha **`testarSite`** → **Executar** → autorize
   (a permissão nova é "conectar a um serviço externo", para baixar o site).
3. **Implantar → Gerenciar implantações → lápis → Versão: Nova versão → Implantar.** A URL `/exec` não muda.
4. Abra a URL `/exec` no celular: o site abre em tela cheia. No Chrome: menu ⋮ → **Adicionar à tela inicial**.
5. No Google Sites: apague o bloco incorporado, use **Inserir → Botão**, nome **Abrir Giro Foco**,
   link = a URL `/exec`. Publique.

Opcional: para fixar uma versão do site (sem atualização automática), crie no Apps Script um arquivo HTML
chamado **`Site`** e cole o código do site nele; ele tem prioridade sobre o download.

(Contas pessoais do Google mostram uma faixa cinza no topo: "Este aplicativo foi criado por um usuário do
Google Apps Script". É normal e não atrapalha.)

### Ligar o FDS em Foco (versão 3.1.0) — mesmo link, mesmo login, **mesma planilha**

Desde a 3.1.0 o FDS usa a **mesma planilha do Giro** ("Giro foco oficial nuvem"), nas abas com prefixo `FDS_`
(`FDS_Envio`, `FDS_Envio_Anterior`, `FDS_Hierarquia`, `FDS_Pontos_Canal`, `FDS_SKUs`, `FDS_Vendas`, `FDS_Historico`,
`FDS_Config`, `FDS_Resumo`) e `Planos_Acao`. A planilha antiga "FDS em Foco - Base" não é mais usada (pode ficar como backup).
A tela do FDS (`FdsApp.html` e `FdsImagens.html`) vem do GitHub sozinha, só quando alguém abre o painel de FDS.

1. Abra a planilha **Giro foco oficial nuvem** → **Extensões → Apps Script** → arquivo `Código.gs`.
2. Clique dentro do código → **Ctrl+A** → **Delete**. Abra o link "raw" do [`apps-script/Codigo.gs`](apps-script/Codigo.gs),
   **Ctrl+A → Ctrl+C**, volte e **Ctrl+V** → **Salvar**. Confira no topo: `VERSAO_API = '3.1.0'`.
   Se existirem no projeto arquivos `Fds.gs`, `FdsApp.html` ou `FdsImagens.html`, apague-os (o `Fds.gs` está dentro do `Código.gs`).
3. Na caixa de funções escolha **`testarFds`** → **Executar**. O registro deve mostrar "FDS ok: base de …, 3284 linhas…".
4. **Implantar → Gerenciar implantações → lápis → Versão: Nova versão → Implantar.** O link não muda.
5. Depois do login aparece a escolha **Giro de refrigeração** ou **Oportunidades de FDS**; no Giro, o link
   "Trocar painel" (segunda linha do cabeçalho) volta para a escolha.

### Versão 3.2.0 — nome Rota em Foco e "atualizado em" na escolha do painel

O visual novo do site e do FDS vem do GitHub sozinho (até 10 min de cache). Só a linha "FDS atualizado em…" e o
título da aba precisam do código novo: cole o `Codigo.gs` (confira `VERSAO_API = '3.2.0'`), salve e publique uma
**Nova versão** em Gerenciar implantações (lápis). Não precisa rodar nada nem autorizar de novo.

### Versão 3.5.0 — período na apresentação

Cole o `Codigo.gs` 3.5.0 e publique uma **Nova versão**. A ação `comparativo` passa a aceitar `de`/`até` e devolve as
mudanças de todos os dias do período. Sem ela, a aba Apresentar avisa e mostra só o último dia. Não precisa autorizar
de novo nem criar abas.

### Versão 3.4.0 — comparativo diário (dia a dia) e apresentação

Cole o `Codigo.gs` 3.4.0 e publique uma **Nova versão**. Na próxima base colada aparecem sozinhas as abas
**Movimentos** (quem mudou de status em relação ao dia anterior) e **HistoricoDetalhe** (fotografia do dia por mesa e
setor). Não precisa autorizar de novo. A partir daí, cada base colada vira um dia no comparativo.

### Versão 3.3.0 — base nova (com Visita e Separado)

O site já lê a base nova sozinho (vem do GitHub). Para a nuvem **guardar** as colunas novas (Visita e Separado), cole o
`Codigo.gs` 3.3.0, salve e publique uma **Nova versão** (Gerenciar implantações → lápis). A aba Clientes ganha as duas
colunas no fim sozinha, na primeira importação. Não precisa autorizar de novo.

### Atualizar o Apps Script sem mudar a URL

Cole o código novo em `Código.gs`, salve e vá em **Implantar → Gerenciar implantações → lápis (editar) →
Versão: Nova versão → Implantar**. A URL `/exec` continua a mesma e o site não precisa mudar.

---

## (Alternativa) Usar a planilha antiga, migrando os dados

O site atual continua funcionando normalmente durante todo o processo.
A implantação oficial do Apps Script fica "congelada" na versão antiga até o dia da troca.

### 1. Colar o código novo

1. Abra a planilha **Giro foco - Planilha/nuvem** → **Extensões → Apps Script**.
2. Antes de tudo, copie o código antigo para um bloco de notas (backup).
3. Apague o conteúdo do arquivo `Código.gs` e cole todo o conteúdo de [`apps-script/Codigo.gs`](apps-script/Codigo.gs).
4. Clique em **Salvar** (ícone de disquete).

> ⚠️ **Não** mexa em *Implantar → Gerenciar implantações* da implantação que já existe.
> Ela continua rodando o código antigo e o site atual depende dela.

### 2. Copiar os dados para as abas novas

1. No topo do editor, na caixa de funções, escolha **`migrarDadosAntigos`** e clique em **Executar**.
2. Na primeira vez o Google pede autorização: *Revisar permissões* → escolha sua conta → *Avançado* →
   *Acessar (não seguro)* → *Permitir*. (É o seu próprio script; o aviso aparece para todo script pessoal.)
3. Espere aparecer "Execução concluída". Na planilha vão surgir as abas
   **Clientes, Config, Senhas, Historico, Alertas e Log**.
4. Escolha a função **`conferirMigracao`** e clique em **Executar**. Em *Registro de execução* deve aparecer
   algo como `Antigo: 643 | Novo: 643 | Diferenças: 0`.

A aba antiga `Nuvem_Giro` e o estado antigo não são apagados — continuam como backup.

### 3. Criar uma implantação de TESTE

1. **Implantar → Nova implantação** → engrenagem → **App da Web**.
2. Descrição: `Giro Foco v2 (teste)`. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**.
3. **Implantar** e copie a **URL do app da Web** (termina em `/exec`).
4. Mande essa URL para o Claude. Ela é usada só pelo site novo durante os testes.

### No dia da troca (depois de aprovar o site novo)

1. Execute **`migrarDadosAntigosForcando`** (traz o que o site antigo gravou até aquele momento) e depois **`conferirMigracao`**.
2. Troque o código do bloco *Incorporar* do Google Sites pelo site novo e publique o Sites. O link continua o mesmo.
3. Opcional: em *Gerenciar implantações*, atualize também a implantação antiga para a versão nova.
   Assim, quem estiver com o site velho aberto não consegue mais sobrescrever nada (o envio é recusado e fica no Log).
4. **Troque a senha de administrador** (ela ficou exposta no código do site antigo).

## Onde ficam as coisas na planilha

| Aba | O que guarda |
|---|---|
| `Clientes` | Uma linha por cliente, com status, HL e os lançamentos (venda informada, embalagem, quantidade, HL, observação, saída). |
| `Embalagens` | Embalagens que o vendedor escolhe (nome, ml, unidades, ativa). HL do pacote = ml × unidades ÷ 100.000. |
| `Config` | Regras de senha, senha de admin, fator da caixa, data da última atualização. |
| `Senhas` | Senhas individuais (quando o admin troca a senha de um setor ou mesa). Vazia = vale a regra. |
| `Historico` | Um ponto por dia do mês (gráfico de evolução). |
| `Alertas` | Últimos 80 avisos (vendas informadas, saídas confirmadas). |
| `Log` | Tudo o que foi feito: quem, quando, o quê. |
| `FDS_*` e `Planos_Acao` | FDS em Foco: base do dia (`FDS_Envio`), anterior, hierarquia, pontos, SKUs, vendas marcadas, histórico, config, resumo e planos de ação. |

Regras de senha (escolhidas pelo administrador no site, separadas para vendedor e supervisor):

- **Igual ao número** — setor 15623 → senha `15623` (como era antes).
- **Número + final** — setor 15623 com final `01` → senha `1562301`.
- **Palavra-chave** — uma senha única para todos.
- **Senha individual** — vale mais que a regra, para quem precisar.
