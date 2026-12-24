// Recebe o toque do banco, busca as novidades e mostra o aviso. Não guarda páginas em cache.
const CASA = new URL('./', self.location).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
let fila = Promise.resolve();
self.addEventListener('push', e => { fila = fila.then(chegou, chegou); e.waitUntil(fila); });
const base = { icon: 'icone-192.png', badge: 'selo.png', lang: 'pt-BR' };
async function chegou() {
  const c = await caches.open('vr-avisos'); let novos = [];
  try {
    const d = await (await c.match('dados')).json();
    const r = await fetch(`${d.url}/rest/v1/rpc/vr_ver_avisos`, { method: 'POST', headers: { apikey: d.anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_palavra: d.palavra, p_chave: d.chave, p_desde: d.visto || 0 }) });
    if (!r.ok) throw 0; const j = await r.json(); novos = j.avisos; await c.put('dados', new Response(JSON.stringify({ ...d, visto: j.ultimo })));
  } catch { return mostra('Virada do Time', 'Tem novidade na água.', 'geral', ''); }
  // Dois toques juntos: o primeiro já mostrou tudo.
  if (!novos.length) { if ((await self.registration.getNotifications()).length) return; const v = await self.clients.matchAll({ type: 'window' }); if (v.some(x => x.visibilityState === 'visible')) return; return mostra('Virada do Time', 'Tem novidade na água.', 'geral', ''); }
  for (const a of novos.filter(a => a.tipo === 'lanterna')) await mostra(`${a.nome} soltou a lanterna`, a.texto, 'b' + a.id, '');
  for (const a of novos.filter(a => a.tipo === 'missao')) await mostra(`${a.nome} cumpriu uma missão`, a.texto, 'm' + a.id, 'conversa');
  for (const a of novos.filter(a => a.tipo === 'momento')) await mostra(`${a.nome} contou um momento de 2026`, a.texto, 'v' + a.id, 'viagem');
  const papo = novos.filter(a => ['texto', 'foto', 'audio'].includes(a.tipo)), fala = a => a.tipo === 'foto' ? a.texto ? `Foto: ${a.texto}` : 'Mandou uma foto' : a.tipo === 'audio' ? 'Mandou um áudio' : a.texto;
  if (papo.length) {
    const antes = (await self.registration.getNotifications({ tag: 'papo' }))[0]?.data?.linhas || [], linhas = [...antes, ...papo.map(a => `${a.nome}: ${fala(a)}`)].slice(-5);
    await mostra(linhas.length > 1 ? 'Conversa do time' : papo[0].nome, linhas.length > 1 ? linhas.join('\n') : fala(papo[0]), 'papo', 'conversa', linhas);
  }
}
const mostra = (t, body, tag, abre, linhas) => self.registration.showNotification(t, { ...base, body, tag, renotify: true, data: { abre, linhas } });
self.addEventListener('notificationclick', e => {
  e.notification.close(); const abre = e.notification.data?.abre || '';
  e.waitUntil((async () => {
    const v = (await self.clients.matchAll({ type: 'window' })).find(x => x.url.startsWith(CASA));
    if (v) { await v.focus(); v.postMessage({ abre }); } else await self.clients.openWindow(CASA + '?aviso=' + (abre || 'rio'));
  })());
});
