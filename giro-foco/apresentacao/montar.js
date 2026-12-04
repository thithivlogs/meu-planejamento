// Junta tudo num arquivo só (imagens, fonte e falas dentro do HTML), para mandar por WhatsApp/e-mail e abrir sem internet.
//   node giro-foco/apresentacao/montar.js   →   Rota-em-Foco-apresentacao.html (index.html, vídeo geral)
//                                           →   Rota-em-Foco-videos.html (video.html, as 3 versões: vendedor, supervisor, equipe)
'use strict';
const fs = require('fs');
const path = require('path');
const AQUI = __dirname;
const tipo = { webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', mp3: 'audio/mpeg' };
for (const [origem, destino] of [['index.html', 'Rota-em-Foco-apresentacao.html'], ['video.html', 'Rota-em-Foco-videos.html']]) {
  let html = fs.readFileSync(path.join(AQUI, origem), 'utf8');
  html = html.replace(/(["'])((?:telas|fonte|voz(?:-\w+)?)\/[\w.-]+\.(webp|png|woff2|mp3))\1/g, (_, aspas, arq, ext) =>
    aspas + 'data:' + tipo[ext] + ';base64,' + fs.readFileSync(path.join(AQUI, arq)).toString('base64') + aspas);
  const saida = path.join(AQUI, destino);
  fs.writeFileSync(saida, html);
  console.log('✓', path.relative(process.cwd(), saida), (fs.statSync(saida).size / 1e6).toFixed(1) + ' MB');
}
