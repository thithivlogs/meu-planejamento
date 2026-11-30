# Rota em Foco: vídeo "como usar no celular" (~1 min, com narração, vertical 9:16 e horizontal 16:9)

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
