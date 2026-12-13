# Base Planejamento

Aplicação web de planejamento pessoal: tarefas, Mente (captura rápida), notas, reuniões, modo caverna e relatórios. Os dados são enviados ao Supabase com autenticação e regras que isolam os registros de cada pessoa. O navegador guarda a sessão de login e, no BASE Links, uma cópia dos links para abrir rápido.

## BASE Links (`/links`)

Substitui o site de links do Canva (`thiagoandde.my.canva.site/base-links`). Usa a mesma conta e o mesmo Supabase do Planejamento.

- **Sincronizado entre aparelhos:** tudo fica na tabela `links` do Supabase. Uma mudança feita no celular aparece no computador e no tablet na hora (tempo real), e o site também confere a nuvem ao voltar para a aba.
- **Ícones reais dos sites:** o site do Canva mostrava o mesmo globo do Google em todos os cards porque o ícone apontava sempre para `example.com`. Aqui cada card busca o ícone do próprio site e, se não existir, mostra as iniciais coloridas.
- **Os 32 links do Canva** entram com um clique (“Trazer meus 32 links do Canva”). O Canva só mostra o domínio de cada link, então os que precisam do endereço completo ficam marcados como “completar”. Para puxar todos os endereços de uma vez, use *Backup e importar → Trazer os endereços completos do Canva*.
- Busca (atalho `/` ou `Ctrl+K`, Enter abre o primeiro resultado), favoritos em “Acessos rápidos”, “Mais usados” (contado em todos os aparelhos), ordem por horário (Trabalho primeiro em horário comercial), “Abrir todos” de uma categoria, categorias novas, palavras-chave e imagem personalizada.
- Instalável como app (“Adicionar à tela inicial”). No Android, aparece em **Compartilhar** para salvar um link direto. No computador, há o botão de favoritos “Salvar no BASE”.
- Backup em `.json` e importação, com desfazer ao apagar.

## Configuração

1. Crie um projeto Supabase e execute `schema.sql` no editor SQL. Se o projeto já existia só com o Planejamento, rode de novo o arquivo inteiro (ele pode ser executado mais de uma vez) para criar a tabela `links`.
2. Confira `config.js`, que contém a URL e a chave **publicável** do projeto Supabase. Nunca use a chave `service_role` no navegador.
3. Em Authentication, habilite o login por e-mail/senha. Ajuste a confirmação por e-mail conforme sua preferência.
4. Execute `python3 -m http.server 8000` neste diretório e abra `http://localhost:8000` (Planejamento) ou `http://localhost:8000/links/` (Links).

Para publicar, hospede os arquivos estáticos em HTTPS (o workflow do GitHub Pages publica a branch `main`) e configure a URL do site em Authentication → URL Configuration. O banco permanece no Supabase. A chave de `config.js` é publicável e deve ser protegida pelas regras de acesso a linhas definidas em `schema.sql`. Os relatórios podem ser vistos e exportados em CSV no aplicativo.
