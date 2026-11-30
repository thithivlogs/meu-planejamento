// Junta tudo num arquivo só (imagens e fonte dentro do HTML), para mandar por WhatsApp/e-mail e abrir sem internet.
//   node giro-foco/apresentacao/montar.js   →   giro-foco/apresentacao/Rota-em-Foco-apresentacao.html
'use strict';
const fs = require('fs');
const path = require('path');
const AQUI = __dirname;
let html = fs.readFileSync(path.join(AQUI, 'index.html'), 'utf8');
const tipo = { webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', mp3: 'audio/mpeg' };
html = html.replace(/(["'])((?:telas|fonte|voz)\/[\w.-]+\.(webp|png|woff2|mp3))\1/g, (_, aspas, arq, ext) =>
  aspas + 'data:' + tipo[ext] + ';base64,' + fs.readFileSync(path.join(AQUI, arq)).toString('base64') + aspas);
const saida = path.join(AQUI, 'Rota-em-Foco-apresentacao.html');
fs.writeFileSync(saida, html);
console.log('✓', path.relative(process.cwd(), saida), (fs.statSync(saida).size / 1e6).toFixed(1) + ' MB');
