# Estoque Trade

Catálogo com fotos e pedidos de materiais de trade marketing. Em construção por fases.

| Fase | O que entra | Situação |
|---|---|---|
| 1 | Visual navegável com dados fictícios, prévia da foto e da quantidade oculta | Redesenhada, para aprovação |
| 2 | Servidor no Google, segurança e pedidos reais | A fazer |
| 3 | Admin: pedidos, materiais, estoque e importação | A fazer |
| 4 | Aviso no Telegram e pedido novo na tela do admin | A fazer |
| 5 | App instalável, testes finais e publicação | A fazer |

Nesta fase **não existe servidor**: pedidos e saldos ficam só no navegador de quem testa. Código de acesso da demonstração: `TRADE26`.

## Comandos

```
npm install
npm run dev      # abre no computador
npm test         # regras de estoque e pedidos
npm run build    # gera a pasta dist
npm run prints   # percorre o fluxo, tira prints e confere acessibilidade (precisa do build e do Playwright)
```

## Onde mexer

- Nome do site e local de retirada: `src/config/site.ts`
- Cores dos dois temas: topo de `src/estilo.css`
- Materiais, mesas e pessoas fictícios: `src/dados/exemplo.ts`
- Regras de saldo, limite e múltiplo: `src/lib/regras.ts`
- Contrato com o servidor: `src/lib/api.ts` (na Fase 2, o servidor no Google substitui `apiDemo.ts`)
- Cenas 3D: `scripts/estudio` (Blender em Python). `publicar.mjs` converte tudo para WebP e vídeo

## Quantidade oculta

O administrador escolhe, por material, se o vendedor vê o número. Com ela oculta, o servidor nem envia o número: `paraVendedor`, em `src/lib/regras.ts`, manda só "Disponível" ou "Sem saldo". Não aparece "Últimas unidades", a ordenação por saldo não entrega a posição e a recusa por falta não diz quanto há. Limite que fica: quem fizer vários pedidos por tentativa pode deduzir uma quantidade aproximada. Definir um limite por pedido reduz isso.

## Caminho do servidor (proposta para a Fase 2)

Os computadores da empresa bloqueiam o Supabase como site. A proposta é usar o que o BASE Links já usa: página no GitHub Pages e dados em Google Apps Script + Planilhas, com fotos no Drive. O navegador só fala com endereços do Google e do GitHub.

- Trava única de estoque com `LockService`, e uma chave por pedido para não duplicar.
- Telegram enviado pelo Apps Script. Token e ID do chat ficam nas propriedades do script, fora do repositório.
- O Apps Script costuma levar de 1 a 2 segundos por resposta, então o catálogo fica guardado no aparelho e o botão de enviar mostra o progresso.
- Plano B, se a página do GitHub não abrir em algum computador: o próprio Apps Script entrega a página.
- Falta testar em um computador da empresa antes de fechar a decisão.

## Decisões anotadas

- Material com saldo em duas campanhas: o vendedor pede o total, e a reserva sai das campanhas na ordem do cadastro.
- Se o saldo não é múltiplo da saída (47 com saída de 10), o máximo por pedido é 40.
- A lista de nomes só aparece depois do código da equipe.
- Material sem saldo aparece por padrão, no fim da lista.
- O tema escuro é o padrão. O claro fica no menu.
- Foto enviada é recortada em 4:5 e reduzida no aparelho (400 e 960 px). Se não preencher o quadro, o fundo recebe a cor da borda da foto.
- As imagens de exemplo são cenas 3D próprias, sem logos. Marcas só em texto até chegarem os arquivos oficiais.
- Fontes Red Hat Display e Red Hat Text (licença OFL em `src/fontes`).
