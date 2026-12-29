# Estoque Trade

Catálogo com fotos e pedidos de materiais de trade marketing. Em construção por fases.

| Fase | O que entra | Situação |
|---|---|---|
| 1 | Visual navegável com dados fictícios | Pronta para aprovação |
| 2 | Banco, segurança e pedidos reais (Supabase) | A fazer |
| 3 | Admin: pedidos, materiais, estoque e importação | A fazer |
| 4 | Aviso no Telegram e tempo real | A fazer |
| 5 | App instalável, testes finais e publicação | A fazer |

Nesta fase **não existe servidor**: pedidos e saldos ficam só no navegador de quem testa. Código de acesso da demonstração: `TRADE26`.

## Comandos

```
npm install
npm run dev      # abre no computador
npm test         # regras de estoque e pedidos
npm run build    # gera a pasta dist
npm run prints   # percorre o fluxo, tira prints e confere acessibilidade (precisa do build e do Playwright)
npm run fotos    # recria as imagens de exemplo (precisa do Playwright)
```

## Onde mexer

- Nome do site e local de retirada: `src/config/site.ts`
- Cores dos dois temas: topo de `src/estilo.css`
- Materiais, mesas e pessoas fictícios: `src/dados/exemplo.ts`
- Regras de saldo, limite e múltiplo: `src/lib/regras.ts`
- Contrato com o servidor: `src/lib/api.ts` (na Fase 2 o Supabase substitui `apiDemo.ts`)

## Decisões anotadas

- Material com saldo em duas campanhas: o vendedor pede o total, e a reserva sai das campanhas na ordem do cadastro.
- Se o saldo não é múltiplo da saída (47 com saída de 10), o máximo por pedido é 40.
- A lista de nomes só aparece depois do código da equipe.
- Material sem saldo aparece por padrão, no fim da lista.
- O modo compacto é uma lista com foto pequena.
- As fotos de exemplo são modelos 3D feitos em `scripts/cena.js`, sem logos. Marcas só em texto até chegarem os arquivos oficiais.
- Fonte Archivo (licença OFL em `src/fontes`), recortada para 49 KB.
