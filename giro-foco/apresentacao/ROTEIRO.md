# Rota em Foco: vídeos "como usar no celular" (~1 min, com narração)

Tem o vídeo geral (vertical e horizontal, abaixo) e, desde 04/12/2026, **3 versões por público** (vendedor, supervisor e equipe; ver a seção própria).

**Resumo:** o Rota em Foco junta Giro de refrigeração + FDS num link só; o vídeo mostra que dá pra usar tudo no celular em poucos toques. Duração: 1 min 4 s, com narração (voz "Luan", ElevenLabs, pt-BR).

Arquivos desta pasta:

| Arquivo | Para que serve |
|---|---|
| `Rota-em-Foco-vertical.mp4` | Vídeo pronto, celular (1080 × 1920, 30 fps, com narração). WhatsApp, status, Reels. |
| `Rota-em-Foco-horizontal.mp4` | Vídeo pronto, TV/projetor/reunião (1920 × 1080, 30 fps, com narração). |
| `Rota-em-Foco-apresentacao.html` | Apresentação num arquivo só (abre sem internet). Escolhe o formato sozinha (tela deitada = horizontal) e tem botão para trocar. "Assistir" ou "Modo interativo". |
| `index.html` + `telas/` + `fonte/` + `voz/` | O mesmo, em partes (para editar). `voz/01.mp3` … `11.mp3` = uma fala por cena. |
| `capturar-telas.js` → `converter-telas.py` → `montar.js` → `gravar-video.js vertical` / `horizontal` | Refaz tudo: prints do site (dados fictícios), WebP, arquivo único e os dois MP4. |

Trocar uma fala: gere o novo `voz/NN.mp3`, coloque a duração em `DUR_FALA` (no `index.html`) e rode `montar.js` e `gravar-video.js`. A cena estica ou encolhe sozinha para caber a fala.

Teclas na apresentação: **espaço** toca/pausa · **← →** muda de capítulo · **H** esconde os controles · **F** tela cheia.

## As 3 versões por público (04/12/2026): mais FDS, com narração

Pedido: uma versão só do vendedor (em pé, tipo story), uma só do supervisor (em pé) e uma das duas juntas (deitada, para
a apresentação). Mesma voz ("Luan"), mesmo estilo, cerca de 1 minuto cada. Tudo fica em `video.html`; cada versão tem as
suas falas em `voz-vendedor/`, `voz-supervisor/` e `voz-equipe/`.

| Arquivo | Público | Formato | Duração |
|---|---|---|---|
| `Rota-em-Foco-vendedor.mp4` | Vendedor | 1080 × 1920 (story) | 56 s |
| `Rota-em-Foco-supervisor.mp4` | Supervisor | 1080 × 1920 (story) | 66 s |
| `Rota-em-Foco-equipe.mp4` | Vendedor + supervisor | 1920 × 1080 (TV/projetor) | 57 s |
| `Rota-em-Foco-videos.html` | As 3 versões num arquivo só (sem internet). Botão "Outra versão" troca; `?versao=vendedor\|supervisor\|equipe`. | | |

Refazer: `capturar-telas.js` → `converter-telas.py` → `montar.js` → `gravar-video.js vendedor` / `supervisor` / `equipe`.
Trocar uma fala: gere o novo `voz-<versão>/NN.mp3` e ponha a duração em `VERSOES.<versão>.falas` (no `video.html`).

### Vendedor (em pé, 56 s)

| Tempo | Áudio (O que eu falo) | Visual (O que aparece no vídeo) |
|---|---|---|
| 0-6s | "Vendedor, sua rota inteira no celular. Refrigeração e FDS, num link só." | Fundo preto, "Sua rota inteira no celular." palavra por palavra, celular sobe girando. Adesivos "Feito pro vendedor" e "Sem app pra baixar". |
| 6-12s | "Entra com o número do seu setor e a senha. E já escolhe o painel." | Fundo verde. Tela de entrada, adesivo "Setor 15623". Toque em Entrar, vira a escolha de painel. "Fica conectado", "Base de hoje às 08:12". |
| 12-18s | "Na carteira, cada cliente tem uma cor. Toca em visita hoje e vê só quem você vai visitar." | Fundo preto. Minha carteira; blocos 3D 21% zero / 29% baixo / 50% eficiente. Toque em "Hoje": só os clientes da visita. Adesivo "Visita hoje · 6 clientes". |
| 18-24s | "Descendo a lista, você vê quem piorou desde o dia um e quantos pacotes faltam." | Fundo verde, a lista rola. "▼ Era baixo desempenho no dia 1" e "Faltam 51 × 330ml c/12". |
| 24-31s | "Vendeu? Informa a embalagem e quantos pacotes. O cliente fica amarelo até faturar." | Fundo vermelho, sobe "Informar venda". Toque em 600ml c/12, "+3 pacotes". Vira a tela Amarelos: "3 × 600ml c/12 · previsão amanhã", "Nada se perde". |
| 31-36s | "No FDS, aparecem os clientes do dia e quantos pontos estão em jogo." | Fundo preto. Painel FDS: "4 clientes hoje · 8 SKUs para ativar", moeda "160 pts em jogo", "Comece por aqui ›". |
| 36-43s | "Toca na garrafa que o cliente comprou e já soma os pontos. No dia seguinte, a base confirma em ativados." | Fundo verde, garrafas flutuando. Toque na Heineken 600, ela fica marcada, moeda "+35 pts", "▲ Ativados pela base: +45". |
| 43-47s | "Quer a lista do dia? Copia pro WhatsApp com um toque." | Fundo preto. Toque em "Copiar para o WhatsApp"; bolha de conversa com a lista do dia e "Copiado". |
| 47-56s | "Abre o link, entra com o seu setor e salva na tela inicial. Rota em Foco: parceria Trade e time comercial." | Final: logo Heineken, "Rota em Foco", botão "Abre o link · entra com seu setor", "Salva na tela inicial". |

### Supervisor (em pé, 66 s)

| Tempo | Áudio (O que eu falo) | Visual (O que aparece no vídeo) |
|---|---|---|
| 0-6s | "Supervisor, sua mesa inteira na mão. Refrigeração e FDS, num link só." | Fundo preto, "Sua mesa inteira na mão." Adesivos "Feito pro supervisor" e "Pronto pra matinal". |
| 6-11s | "Entra com o número da mesa e a senha, e escolhe o painel." | Fundo verde. Entrada com "Mesa 31470"; toque em Entrar; escolha de painel com "FDS atualizado hoje às 10:40". |
| 11-18s | "Na equipe, os setores que mais precisam de atenção vêm primeiro. Busca um setor e abre a carteira dele." | Fundo preto. Aba Equipe, "15623 · 21% zero · faltam 7,3 HL". Toque na busca, aparece o setor achado. |
| 18-24s | "No dia a dia, você vê quem saiu do giro zero e quem entrou, comparado com a base de ontem." | Fundo verde. Evolução › Dia a dia; números 3D "13 saíram do giro zero", "12 entraram em baixo", "8 viraram eficientes". |
| 24-31s | "O quadro por setor fica igual ao da operação: giro ok, baixo e zero, com o percentual." | Fundo preto. Quadro por mesa e setor; etiquetas GIRO OK 42%, GIRO BAIXO 32%, GIRO ZERO 25%. |
| 31-39s | "Na matinal, escolhe o dia, a semana ou o mês e apresenta em tela cheia. O resumo vai pro WhatsApp com um toque." | Fundo vermelho. Aba Apresentar, toque em "Esta semana"; slide do dia a dia salta da tela; "Tela cheia", "Resumo no WhatsApp". |
| 39-46s | "No FDS, o ranking da mesa mostra os pontos em jogo, o que já foi vendido e o que ativou pela base." | Fundo preto. FDS da mesa: "Ranking da mesa · 4 setores · 260 pts", moeda "260 pts em jogo", "▲ +160 ativados pela base". |
| 46-51s | "O mapa mostra onde os pontos estão parados, por vendedor e por dia." | Fundo verde. Mapa de pontos parados em 3D (vendedor × dia), depois SKUs: "Heineken 600 · 70 pts parados". |
| 51-57s | "E dali já sai o plano de ação: o que fazer, quem faz e até quando." | Fundo preto. Plano de ação: "Ativar Heineken 600", "Fernanda · 15627", "Prazo 12/12", toque em Salvar, "Plano salvo". |
| 57-66s | "Abre o link, entra com a sua mesa e salva na tela inicial. Rota em Foco: parceria Trade e time comercial." | Final com "Abre o link · entra com sua mesa". |

### Equipe (deitado, 57 s)

| Tempo | Áudio (O que eu falo) | Visual (O que aparece no vídeo) |
|---|---|---|
| 0-5s | "Rota em Foco: refrigeração e FDS num link só, pra toda a equipe." | Fundo preto, "Um link. Dois painéis. Toda a equipe." Celular à direita. "Sem app pra baixar", "Vendedor + supervisor". |
| 5-11s | "Vendedor entra com o setor. Supervisor, com a mesa. E escolhe o painel." | Fundo verde. Entrada; cartões "Vendedor · número do setor" e "Supervisor · número da mesa"; escolha de painel. |
| 11-17s | "O vendedor vê a carteira por cor, quem visitar hoje e quanto falta pra meta." | Fundo preto. Carteira com blocos 3D; toque em "Hoje"; "Visita hoje · 6 clientes", "Faltam 186 pacotes". |
| 17-23s | "Vendeu, informa em poucos toques. O cliente fica amarelo até faturar." | Fundo vermelho. Informar venda (600ml c/12, +3 pacotes) → Amarelos, "Nada se perde". |
| 23-29s | "No FDS, vê os clientes do dia, toca na garrafa vendida e soma os pontos." | Fundo preto. FDS do vendedor, garrafas, toque na garrafa, moeda "+35 pts". |
| 29-35s | "O supervisor acompanha a mesa: quem saiu do giro zero e o quadro por setor." | Fundo verde. Dia a dia ("13 saíram do giro zero") → quadro por setor (GIRO ZERO 25%, GIRO OK 42%). |
| 35-41s | "No FDS da mesa: ranking, pontos parados por dia e plano de ação." | Fundo preto. Ranking (260 pts) → mapa 3D de pontos parados → plano de ação. |
| 41-47s | "Na matinal, os slides já estão prontos: dia, semana ou mês, em tela cheia." | Fundo vermelho. Três slides (capa, dia a dia, status por mesa) empilhados; "Dia · semana · mês", "Tela cheia". |
| 47-57s | "Abre o link, entra com o seu setor ou a sua mesa e salva na tela inicial. Rota em Foco: parceria Trade e time comercial." | Final com "Abre o link · entra com setor ou mesa". |

**Legendas para mandar:**
- Vendedor (story): "Sua rota no celular: carteira por cor, visita de hoje, venda em 3 toques e FDS com pontos na hora 📲"
- Supervisor (story): "Sua mesa na mão: dia a dia do giro, quadro por setor, matinal pronta e FDS com plano de ação 📊"
- Equipe (apresentação): sem legenda; abrir o MP4 na TV ou o `Rota-em-Foco-videos.html` (versão Equipe) com som.

> Na narração, "FDS" é escrito "éfe dê ésse" para a voz ler letra por letra.

## 3 opções de gancho

1. **Dor:** "Ainda pergunta no grupo quanto falta pro giro?" · Visual: tela escura, a frase aparece palavra por palavra, o celular sobe girando.
2. **Resultado (usado):** "Sua rota inteira no celular." · Visual: "celular" num bloco vermelho, o celular entra girando com a tela de entrada.
3. **Curiosidade:** "Um link. Dois painéis. Zero app pra baixar." · Visual: as três frases batendo no ritmo, cada uma com um fundo (verde, preto, vermelho).

## Roteiro (a narração já está gravada nos vídeos; tempos da versão com voz)

| Tempo estimado | Áudio (O que eu falo) | Visual (O que aparece no vídeo) |
|---|---|---|
| 0-6s | "Sua rota inteira no celular. Giro de refrigeração e FDS, num link só." | Fundo preto, [TEXTO NA TELA] "Sua rota inteira no celular." palavra por palavra. Celular sobe girando com a tela de entrada. Adesivo "Sem app pra baixar". [SFX] whoosh |
| 6-11s | "Entra com o número do setor e a senha. Supervisor entra com a mesa." | [TRANSIÇÃO] fundo verde abre em círculo. Tela com setor 15623 e senha. Adesivos "Vendedor = setor" e "Supervisor = mesa". Toque no botão Entrar. [SFX] clique |
| 11-16s | "Aí é só escolher o painel. E ele já mostra a hora que a base atualizou." | Fundo preto. Tela "Olá, Carlos!" com os dois painéis. Adesivos "Refrigeração atualizada hoje" e "FDS atualizado hoje". Toque em Giro de refrigeração. |
| 16-23s | "Sua carteira por cor: giro zero, baixo e eficiente. E quanto falta pra meta." | Fundo verde. Tela Minha carteira. Três blocos 3D (21% zero, 29% baixo, 50% eficiente) saem do celular. Adesivo "Faltam 186 pacotes". [SFX] pop pop pop |
| 23-29s | "Descendo a lista, você vê quem piorou desde o dia um. Esse você cobra primeiro." | Fundo preto, celular mais perto, a lista rola. Adesivos "▼ Era baixo desempenho no dia 1" (vermelho) e "▲ Era giro zero no dia 1" (verde). |
| 29-35s | "Vendeu? Toca em informar venda, escolhe a embalagem, quantos pacotes, e pronto." | Fundo vermelho, a folha "Informar venda" sobe. Toques em 600ml c/12 e no +. Adesivos com a garrafa "600ml c/12" e o selo "+3 pacotes". [SFX] ding |
| 35-40s | "O cliente fica amarelo até faturar. Nenhum lançamento se perde." | Fundo preto. Tela Amarelos. Adesivos "3 × 600ml c/12 · previsão amanhã" e "Ninguém perde o lançamento". |
| 40-44s | "E dá pra ver o mês evoluir, comparado com o dia um." | Fundo verde. Tela Evolução do mês. Gráfico desenhando: giro zero caindo, eficiente subindo. |
| 44-50s | "No FDS, toca na garrafa que o cliente comprou. Marcou, ganhou os pontos." | Fundo preto. Tela do FDS com os clientes do dia. Toque na Heineken 600, ela fica marcada. Garrafas flutuando e a moeda "+35 pts". [SFX] moeda |
| 50-55s | "O supervisor vê a mesa toda, com ranking e modo reunião." | Fundo verde. Tela Equipe. Adesivos "Cobrar primeiro" e "Modo reunião". |
| 55-64s | "Abre o link, entra com o seu setor e salva na tela inicial. Rota em Foco: parceria Trade e time comercial." | Fundo preto. Logo Heineken, "Rota em Foco", "Parceria Trade + Time Comercial · CDA Belém", botão "Abre o link · entra com seu setor", adesivo "Salva na tela inicial". |

## Pra postar / mandar no grupo

- **Texto da capa:** "Sua rota no celular"
- **Legenda:** "Giro de refrigeração e FDS num link só. Entra com seu setor, vê quem cobrar primeiro e informa a venda em 3 toques. Salva o link na tela inicial 📲"
- **Hashtags (uso interno):** #RotaEmFoco #TimeComercial #TradeMarketing #CDABelem
- **Trilha:** os vídeos têm só a voz. Se quiser música de fundo, coloque no CapCut/Reels um beat animado baixinho (~15% do volume), da biblioteca do app (sem problema de direitos).

## Checklist de gravação (para filmar o monitor, como no vídeo de referência)

- Abrir `Rota-em-Foco-apresentacao.html` no Chrome do computador → **F** (tela cheia) → **H** (esconde os controles) → espaço para tocar.
- Monitor no brilho máximo, sala escura, luz de fundo vermelha ou verde atrás do monitor (dá o clima do vídeo de referência).
- Celular na vertical, 4K/30 fps, foco travado na tela do monitor, levemente de lado (ângulo de ~20°).
- Fechar abas e notificações do computador. Sem dados reais na tela: os prints usam clientes e pessoas inventados.
- Se for só mandar o vídeo, usar direto o `Rota-em-Foco-vertical.mp4` (celular) ou `Rota-em-Foco-horizontal.mp4` (TV), já com narração.
- Na reunião: abrir o `.html` na TV, ele já fica deitado (horizontal); **F** para tela cheia e ligar o som.
