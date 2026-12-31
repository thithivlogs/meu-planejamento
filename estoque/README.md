# Estoque Trade

Catálogo com fotos e pedidos de materiais de trade marketing. Em construção por fases.

| Fase | O que entra | Situação |
|---|---|---|
| 1 | Visual, foto e quantidade oculta | Pronta |
| 2 | Servidor no Google, acesso por setor, PDV automático, pedidos, saídas e planilhas | Pronta e publicada |
| 3 | Leitura das planilhas reais, controle de saída, consulta de PDV e regra por canal | Pronta. Falta a lista de separação para imprimir |
| 4 | Aviso no Telegram e pedido novo na tela do administrador | A fazer |
| 5 | App instalável, testes finais e publicação | A fazer |

O site já aponta para o servidor do Google. `npm run build:demo` gera a **demonstração**: dados fictícios, só no aparelho de quem testa. Setor `201`, e qualquer senha de 4 letras ou mais no administrador.

## Instalar o servidor

O passo a passo está no topo de `servidor/Code.gs`, que é o arquivo para colar no Apps Script. Depois, coloque o endereço que termina em `/exec` em `servidor`, no arquivo `src/config/site.ts`, e rode `npm run build`.

A senha do administrador é criada pelo menu da planilha e só um resumo dela fica guardado, nas propriedades do script. **Nunca** coloque senha, planilha real ou base de clientes neste repositório: ele é público.

## Acesso

- O vendedor entra com o código do setor. O código não é segredo: quem souber o de outro setor entra como ele. Para fechar isso, preencha a coluna `pin` na aba Hierarquia, por setor.
- Supervisão, gestão e Trade entram pelo nome. Só entra quem está em **Planilhas > Quem entra pelo nome** (aba Equipe), com PIN opcional. O vendedor também pode usar o nome da hierarquia.
- **Aviso por email**: sai do Gmail dono da planilha quando entra pedido novo (Pedidos > sino). Os endereços ficam nos segredos do Apps Script. Limite do Google: 100 destinatários por dia. Se o email falhar, o pedido continua valendo e a tela mostra o motivo. Rode `autorizarEmail` no editor antes de implantar.
- **Unidade ou caixa**: ao dizer quantas unidades vêm em cada caixa (Materiais > Preencher), estoque, limites, regras e pedidos daquele material passam para unidades, e o valor é dividido. A planilha do estoque pode continuar vindo em caixas.
- Recusar ou cancelar um pedido exige motivo, que aparece para quem pediu.
- Trocar o vendedor ou o PIN de um setor derruba quem estava dentro. Trocar a senha derruba o administrador.
- Valor dos materiais e quantidade oculta nunca vão para o vendedor. Um código de PDV exato mostra o cadastro e o que ele já recebeu; a busca por nome só acha clientes do próprio setor.
- Um acesso por vez no aparelho: entrar com o setor apaga o acesso de administrador, e com um setor aberto a rota `#admin` volta para o catálogo.

## Planilhas

- **Hierarquia** e **clientes**: a nova substitui a antiga. **Estoque contado**: atualiza e cria, não apaga. **Controle de saída**: só registra o histórico, sem mexer no estoque, e reenviar a mesma planilha não duplica.
- No controle de saída, linha sem data e sem situação conta como "Aguardando estoque".
- O Excel baixado tem quatro abas: Estoque, Entregues, A entregar e Investido por PDV.

- A base de clientes completa serve para **clientes** (tira inativos e usa o subcanal) e para **hierarquia** (um vendedor por setor de venda).
- Status do controle: AGUARDO vira Programado, N-POSSUI vira Sem material, em branco vira Aguardando estoque. Linha já mexida no site não é trocada pela planilha.
- O material é reconhecido por nome e marca, mesmo escrito de outro jeito (`chaveMaterial`, em `servidor/nucleo.js`). Caixa, pacote e unidade nunca são somados.
- Material novo entra desligado, sem mostrar material nem quantidade. São duas chaves separadas.
- **O que o vendedor vê**: só material ligado em Materiais (`ativo`) e com estoque. Oculto não sai do servidor; sem estoque é filtrado na tela (`podeSair`).
- **Código Pier e SAP** (`pier`, `sap`) são o que aparece na tela (`codigoDe`). O `codigo` é interno e só aparece na falta deles. O envio **Só os códigos** preenche os dois sem mexer em estoque.
- **Regra por canal**: fica em cada material, 0 é não vai e outro número é o máximo por pedido. O servidor confere.
- Mudou o `Code.gs`? Colar de novo e publicar uma **nova versão** na mesma implantação. As colunas novas entram sozinhas.

## Comandos

```
npm install
npm run dev      # abre no computador
npm test         # regras, planilhas e o Code.gs rodando em um Google de mentira
npm run servidor # gera servidor/Code.gs a partir de nucleo.js e planilha.js
npm run build    # gera a pasta dist, ligada ao servidor
npm run build:demo # gera a demonstração
npm run publicar # gera a pasta ../trade, que o GitHub Pages mostra em /trade/
npm run prints   # percorre o fluxo, tira prints e confere acessibilidade (precisa do build:demo e do Playwright)
npm run integrado # o site ligado ao Code.gs, do cadastro ao pedido
```

## Onde mexer

- Nome do site e local de retirada: `src/config/site.ts`
- Cores dos dois temas: topo de `src/estilo.css`
- Materiais, mesas e pessoas fictícios: `src/dados/exemplo.ts`
- Regras de pedido, estoque e importação: `servidor/nucleo.js`, o mesmo código no Google e na demonstração
- Conversa com o servidor: `src/lib/api.ts`
- Colunas aceitas em cada planilha: `CAMPOS`, em `src/lib/excel.ts`
- Cenas 3D: `scripts/estudio` (Blender em Python). `publicar.mjs` converte tudo para WebP e vídeo

## Quantidade oculta

O administrador escolhe, por material, se o vendedor vê o número. Com ela oculta, o servidor nem envia o número: `paraVendedor`, em `servidor/nucleo.js`, manda só "Disponível" ou "Sem saldo". Não aparece "Últimas unidades", a ordenação por saldo não entrega a posição e a recusa por falta não diz quanto há. Limite que fica: quem fizer vários pedidos por tentativa pode deduzir uma quantidade aproximada. Definir um limite por pedido reduz isso.

## Caminho do servidor

Os computadores da empresa bloqueiam o Supabase como site, então a página fica no GitHub Pages e os dados no Google Planilhas, por Apps Script, como já é no BASE Links. Uma trava deixa só um pedido por vez mexer no estoque, e cada pedido leva uma chave para não duplicar. Ainda falta testar em um computador da empresa.

## Decisões anotadas

- Material com saldo em duas campanhas: o vendedor pede o total, e a reserva sai das campanhas na ordem do cadastro.
- Se o saldo não é múltiplo da saída (47 com saída de 10), o máximo por pedido é 40.
- PDV fora da base pode pedir com o nome digitado, e o pedido chega marcado para o administrador.
- Material repetido para o mesmo PDV avisa, mas não bloqueia: pode ser reposição.
- Material sem saldo aparece por padrão, no fim da lista.
- O tema escuro é o padrão. O claro fica no menu.
- Foto enviada é recortada em 4:5 e reduzida no aparelho (400 e 960 px). Se não preencher o quadro, o fundo recebe a cor da borda da foto.
- As imagens de exemplo são cenas 3D próprias, sem logos. Marcas só em texto até chegarem os arquivos oficiais.
- Fontes Red Hat Display e Red Hat Text (licença OFL em `src/fontes`).
