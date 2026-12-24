# Base Planejamento

Aplicação web de planejamento pessoal: tarefas, Mente (captura rápida), notas, reuniões, modo caverna e relatórios. Os dados do Planejamento são enviados ao Supabase com autenticação e regras que isolam os registros de cada pessoa. O BASE Links guarda os links numa planilha do Google Planilhas.

## BASE Links (`/links`)

Substitui o site de links do Canva (`thiagoandde.my.canva.site/base-links`).

- **Sincronizado entre aparelhos pelo Google Planilhas:** os links ficam na aba `Links` de uma planilha sua, servida por um App da Web do Apps Script (`links/apps-script/Code.gs`). Funciona em redes que liberam o Google, como o computador da empresa. Cada aparelho confere a planilha a cada 20 segundos e ao voltar para a aba; quando nada mudou, a resposta é mínima.
- **Senha própria:** a primeira conexão cria a senha que protege a planilha (guardada como SHA-256 nas propriedades do script). Sem ela, o App da Web não lê nem altera nada. *Backup e importar → Conectar outro aparelho* copia um link que já entra conectado; mande só para você mesmo. Esqueceu a senha? No Apps Script, execute `apagarSenha` e crie outra no site.
- **Logos reais:** logo oficial da marca (Iconify, conjuntos CC0), ícone do próprio site ou uma imagem escolhida por você (enviada, buscada por marca ou colada por link). Imagens enviadas são reduzidas para caber numa célula da planilha.
- **Os 32 links do Canva** entram com um clique (“Trazer meus 32 links do Canva”). O Canva só mostra o domínio de cada link, então os que precisam do endereço completo ficam marcados como “completar”. Para puxar todos os endereços de uma vez, use *Backup e importar → Trazer os endereços completos do Canva*.
- Busca (`/` ou `Ctrl/⌘ K`, Enter abre o primeiro resultado), favoritos em “Acessos rápidos”, “Mais usados” (contado em todos os aparelhos), ordem por horário (Trabalho primeiro em horário comercial), “Abrir todos” de uma categoria, categorias novas e palavras-chave.
- Visual verde-floresta, bege-areia e roxo, com menu lateral que recolhe, modo noturno e animações (desligadas se o aparelho pedir menos movimento). Funciona no computador, tablet e celular.
- Instalável como app (“Adicionar à tela inicial”). No Android, aparece em **Compartilhar** para salvar um link direto. No computador, há o botão de favoritos “Salvar no BASE”.
- Backup em `.json` e importação, com desfazer ao apagar.

### Criar a planilha (uma vez, uns 5 minutos)

1. Crie uma planilha nova no Google Planilhas e vá em **Extensões → Apps Script**.
2. Cole o conteúdo de `links/apps-script/Code.gs` (o site tem o botão “Copiar código” na tela de conexão) e salve.
3. **Implantar → Nova implantação → App da Web**, com *Executar como: Eu* e *Quem pode acessar: Qualquer pessoa*. Autorize.
4. Abra `/links/`, cole o URL do App da Web (termina em `/exec`) e crie a senha.
5. Opcional: coloque esse URL em `sheetsUrl` no `config.js` para os aparelhos só pedirem a senha.

Ao mudar o `Code.gs`, use **Implantar → Gerenciar implantações → editar → Nova versão** para manter o mesmo URL.

## Configuração do Planejamento

1. Crie um projeto Supabase e execute `schema.sql` no editor SQL (para o Planejamento; o BASE Links não precisa mais da tabela `links`).
2. Confira `config.js`, que contém a URL e a chave **publicável** do projeto Supabase. Nunca use a chave `service_role` no navegador.
3. Em Authentication, habilite o login por e-mail/senha. Ajuste a confirmação por e-mail conforme sua preferência.
4. Execute `python3 -m http.server 8000` neste diretório e abra `http://localhost:8000` (Planejamento) ou `http://localhost:8000/links/` (Links).

Para publicar, hospede os arquivos estáticos em HTTPS (o workflow do GitHub Pages publica a branch `main`) e configure a URL do site em Authentication → URL Configuration. O banco permanece no Supabase. A chave de `config.js` é publicável e deve ser protegida pelas regras de acesso a linhas definidas em `schema.sql`. Os relatórios podem ser vistos e exportados em CSV no aplicativo.

## Natal dos Mais Mais (`/natal`)

Cartão animado em aquarela: a estrela cai do céu, a árvore cresce e cada amigo pendura uma bolinha com foto, nome e recado. O grupo conversa por texto, foto e áudio, abre presentes com desafios e vê as fotos na aba Momentos. A estrela abre a contagem regressiva e um toque na paisagem troca dia e noite.

- **Ligar (uma vez):** rode `natal/banco.sql` no SQL Editor do Supabase, abra `/natal/` e crie a palavra do grupo. O aparelho que cria a palavra pode apagar qualquer bolinha ou mensagem.
- **Convidar:** o botão de convite gera um link que já leva a palavra do grupo. Quem tiver esse link entra, então mande só para o grupo.
- **Privacidade:** as tabelas `mm_*` não têm acesso direto; leitura e escrita passam por funções que conferem a palavra. Não coloque a palavra neste repositório, que é público.
- **Mesma pessoa, outro aparelho:** a bolinha pertence ao navegador que a criou. Em outro aparelho, a pessoa penduraria uma nova.
- **Avisos no celular:** o próprio banco assina e envia (Web Push com `pg_net`, sem servidor extra) e `natal/sw.js` busca o que aconteceu. A chave privada é sorteada dentro do banco e não sai de lá. No iPhone, o site precisa ser aberto pelo ícone da Tela de Início.
- **Missões:** ficam em `natal/missoes.js`. Cada pessoa tem a própria ordem; ao cumprir uma, o presente recebe a próxima.
- **Mudou um `.js` ou o `.css`?** Aumente o `?v=` em `index.html` e nos `import` de `app.js`, para ninguém ficar com arquivo velho.
- **Demonstração:** `/natal/?previa` mostra tudo com amigos fictícios, sem tocar no banco.
- As ilustrações de `natal/arte` foram geradas para este projeto. A cena é Canvas 2D, sem bibliotecas. As músicas são canções tradicionais em domínio público, tocadas pelo navegador.

## Virada do Time de Trade (`/virada`)

Lanternas na água entre São Luís e Belém, com foto, desejo e conquista de cada pessoa, viagem de barco pelos meses de 2026 e contagem com fogos à meia-noite de 31/12 (horário de Brasília).

- **Ligar (uma vez):** rode `virada/banco.sql` no SQL Editor do Supabase, abra `/virada/` e crie a palavra do time. Tabelas, palavra e chave de avisos são separadas do site de Natal.
- **Quem pode o quê:** cada pessoa edita e apaga o que é seu; o aparelho que cria a palavra pode apagar qualquer coisa.
- **Carta para o futuro:** o site só devolve o texto a partir de 1º de dezembro de 2027, e só para quem escreveu. Quem administra o banco consegue ler a tabela.
- **Demonstração:** `/virada/?previa` usa um time fictício e não toca no banco.
- As ilustrações de `virada/arte` foram geradas para este projeto. Nenhuma marca é usada.
