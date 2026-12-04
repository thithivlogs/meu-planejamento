// Grava a apresentação como vídeo MP4 com narração, quadro a quadro (30 fps). Precisa do ffmpeg.
//   node giro-foco/apresentacao/gravar-video.js vertical     →  Rota-em-Foco-vertical.mp4   (1080 × 1920)
//   node giro-foco/apresentacao/gravar-video.js horizontal   →  Rota-em-Foco-horizontal.mp4 (1920 × 1080)
//   node giro-foco/apresentacao/gravar-video.js vendedor     →  Rota-em-Foco-vendedor.mp4   (video.html, em pé)
//   node giro-foco/apresentacao/gravar-video.js supervisor   →  Rota-em-Foco-supervisor.mp4 (video.html, em pé)
//   node giro-foco/apresentacao/gravar-video.js equipe       →  Rota-em-Foco-equipe.mp4     (video.html, deitado)
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const FPS = 30;
const PERFIS = { vendedor: 'vertical', supervisor: 'vertical', equipe: 'horizontal' };   // versões do video.html
const ARG = process.argv[2] || 'vertical';
const PERFIL = PERFIS[ARG] ? ARG : null;
const FORMATO = PERFIL ? PERFIS[PERFIL] : ARG === 'horizontal' ? 'horizontal' : 'vertical';
const [L, A] = FORMATO === 'horizontal' ? [1920, 1080] : [1080, 1920];
const NOME = PERFIL || FORMATO;
const PAGINA = PERFIL ? `video.html?gravar=1&versao=${PERFIL}` : `index.html?gravar=1&formato=${FORMATO}`;
const SAIDA = path.join(__dirname, `Rota-em-Foco-${NOME}.mp4`);
const MUDO = SAIDA.replace('.mp4', '.sem-som.mp4');
const roda = args => new Promise((ok, erro) => { const p = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] }); p.on('close', c => (c ? erro(new Error('ffmpeg ' + c)) : ok())); });
(async () => {
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: L, height: A }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(__dirname, PAGINA));
  await p.evaluate(() => window.pronto);
  const { duracao, narracao } = await p.evaluate(() => ({ duracao: window.DURACAO, narracao: window.NARRACAO }));
  const total = Math.round(duracao * FPS);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', MUDO], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i <= total; i++) {
    await p.evaluate(s => window.renderizar(s), i / FPS);
    const img = await p.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(img)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`${NOME}: quadro ${i}/${total}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await nav.close();
  // narração: cada fala entra no seu segundo (adelay) e tudo vira uma trilha só, com volume nivelado
  const entradas = narracao.flatMap(n => ['-i', path.join(__dirname, n.arquivo)]);
  const filtros = narracao.map((n, i) => `[${i + 1}:a]adelay=${Math.round(n.ini * 1000)}|${Math.round(n.ini * 1000)}[a${i}]`).join(';') +
    ';' + narracao.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${narracao.length}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,apad[voz]`;
  await roda(['-y', '-loglevel', 'error', '-i', MUDO, ...entradas, '-filter_complex', filtros, '-map', '0:v', '-map', '[voz]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', SAIDA]);
  fs.unlinkSync(MUDO);
  console.log('✓', path.relative(process.cwd(), SAIDA), duracao + ' s');
})().catch(e => { console.error(e); process.exit(1); });
