// Avisos no celular (Web Push). O banco manda um toque e o sw.js busca o que aconteceu.
export const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
export const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const suporta = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let reg = null, info = null;
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// 'ligado' | 'desligado' | 'negado' | 'instalar' | 'semsuporte' | 'falta' (código novo do banco ainda não rodou)
export async function estado(pergunta) {
  try { info = await pergunta(); } catch (e) { return e.message === 'banco' ? 'falta' : 'erro'; }
  if (!info.chave) return 'falta';
  if (!suporta()) return iphone && !instalado ? 'instalar' : 'semsuporte';
  reg ||= await navigator.serviceWorker.register('sw.js');
  if (Notification.permission === 'denied') return 'negado';
  return Notification.permission === 'granted' && await reg.pushManager.getSubscription() ? 'ligado' : 'desligado';
}
async function anota(d) { const c = await caches.open('vr-avisos'); await c.put('dados', new Response(JSON.stringify(d))); }
export async function ligar(doGrupo, dados) {
  if (await Notification.requestPermission() !== 'granted') return false;
  await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription();
  // Se a chave do banco mudou, a inscrição antiga não serve mais.
  if (s && s.options.applicationServerKey && String(new Uint8Array(s.options.applicationServerKey)) !== String(bytes(info.chave))) { await s.unsubscribe(); s = null; }
  s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(info.chave) });
  await anota({ ...dados, visto: info.ultimo }); await doGrupo('vr_inscrever', { p_endereco: s.endpoint, p_liga: true }); return true;
}
export async function desligar(doGrupo) { const s = await reg?.pushManager.getSubscription(); if (!s) return; await doGrupo('vr_inscrever', { p_endereco: s.endpoint, p_liga: false }).catch(() => {}); await s.unsubscribe(); }
export const limpa = async () => { try { const r = reg || await navigator.serviceWorker?.getRegistration(); for (const n of await r?.getNotifications() || []) n.close(); navigator.clearAppBadge?.(); } catch {} };
