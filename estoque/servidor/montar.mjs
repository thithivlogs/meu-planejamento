// Junta nucleo.js e planilha.js em um arquivo só, para colar no Apps Script. Uso: npm run servidor
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const ler = (a) => readFileSync(new URL(a, import.meta.url), 'utf8')
export const montar = () => `/**
 * ESTOQUE TRADE, servidor no Google Planilhas. Arquivo gerado: não edite aqui, edite em estoque/servidor.
 *
 * Como instalar (uma vez só, no computador):
 * 1. Crie uma planilha nova no Google Planilhas, com o nome "Estoque Trade".
 * 2. Menu Extensões > Apps Script. Apague o que estiver lá, cole este arquivo inteiro e salve.
 * 3. Volte para a planilha e atualize a página. Aparece o menu "Estoque Trade".
 *    Clique em "1. Preparar planilha" (o Google pede autorização) e depois em "2. Definir senha do administrador".
 * 4. No Apps Script: Implantar > Nova implantação > engrenagem > "App da Web".
 *    Executar como: Eu. Quem pode acessar: Qualquer pessoa. Implantar.
 * 5. Copie o "URL do app da Web", que termina em /exec.
 *
 * Email: escolha a função autorizarEmail no editor e clique em Executar ANTES de implantar. É ali que o Google pede a permissão.
 * Atualizou o código? Implantar > Gerenciar implantações > lápis > Versão: Nova versão. O endereço continua o mesmo.
 */
${ler('nucleo.js').replace(/^export /gm, '')}
${ler('planilha.js')}`
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { writeFileSync(new URL('Code.gs', import.meta.url), montar()); console.log('servidor/Code.gs pronto') }
