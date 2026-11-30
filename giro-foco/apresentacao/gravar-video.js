// Grava a apresentação como vídeo MP4 vertical (1080 × 1920, 30 quadros por segundo), quadro a quadro.
//   node giro-foco/apresentacao/gravar-video.js   →   giro-foco/apresentacao/Rota-em-Foco.mp4   (precisa do ffmpeg)
'use strict';
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const FPS = 30;
const SAIDA = path.join(__dirname, 'Rota-em-Foco.mp4');
(async () => {
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(__dirname, 'index.html') + '?gravar=1');
  await p.evaluate(() => window.pronto);
  const total = Math.round(await p.evaluate(() => window.DURACAO) * FPS);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', SAIDA], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i <= total; i++) {
    await p.evaluate(s => window.renderizar(s), i / FPS);
    const img = await p.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(img)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`quadro ${i}/${total}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await nav.close();
  console.log('✓', path.relative(process.cwd(), SAIDA));
})().catch(e => { console.error(e); process.exit(1); });
