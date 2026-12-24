// Modo demonstração (?previa): amigos fictícios, tudo só na memória desta aba.
const NOMES = ['Bia', 'Rafa', 'Nanda', 'Léo', 'Camila', 'Guto', 'Duda', 'Caio', 'Carol'], RECADOS = ['Feliz Natal, meus amores! Já separei a mesa grande.', 'Quem levar uva passa no arroz vai ouvir.', 'Que 2027 traga mais encontros e menos “vamos marcar”.', 'Primeiro Natal na casa nova. Venham!', 'Saúde, risada e muita rabanada para todos nós.', 'O churrasco do dia 25 é comigo.', 'Que a gente nunca perca essa bagunça.', 'Obrigado por este ano, vocês são demais.', 'Um abraço apertado em cada um.'];
const midias = new Map(), enfeites = [], mensagens = []; let rev = 0, eu = null, n = 0;
const novo = p => `${p}${++n}`, guarda = d => { const id = novo('m'); midias.set(id, d); return id; };
const fala = (autor, tipo, texto, midia, segundos = 0, min = 0) => mensagens.push({ id: novo('t'), autor, tipo, texto, midia, segundos, criado: new Date(Date.now() - min * 6e4).toISOString(), apagado: false, rev: ++rev });
const pronto = new Promise(ok => { const i = new Image(); i.onload = () => {
  const L = i.width / 3, c = document.createElement('canvas'); c.width = c.height = L - 6; const g = c.getContext('2d');
  NOMES.forEach((nome, k) => { g.drawImage(i, k % 3 * L + 3, (k / 3 | 0) * L + 3, L - 6, L - 6, 0, 0, L - 6, L - 6); enfeites.push({ id: novo('e'), nome, mensagem: RECADOS[k], foto: guarda(c.toDataURL('image/jpeg', .88)), criado: new Date(Date.now() - (9 - k) * 36e5).toISOString(), apagado: false, rev: ++rev }); });
  const e = enfeites.map(x => x.id); fala(e[0], 'texto', 'Gente, que árvore linda!', null, 0, 52); fala(e[1], 'texto', 'Olha a estrela caindo, assisti três vezes', null, 0, 47); fala(e[2], 'foto', 'Já estou no clima', enfeites[2].foto, 0, 30); fala(e[3], 'texto', 'Passa sim, e quem reclama come do mesmo jeito', null, 0, 18); Object.assign(mensagens.at(-1), { missao: 'Uva passa no arroz: sim ou não? Defenda sua posição.', presente: 1 }); fala(e[5], 'texto', 'Quem leva o gelo?', null, 0, 6); ok();
}; i.src = 'arte/gente.webp'; });
export async function rpc(nome, d) {
  await pronto; await new Promise(r => setTimeout(r, 120));
  if (nome === 'mm_estado') return { criado: true };
  if (nome === 'mm_ver') return midias.get(d.p_id);
  if (nome === 'mm_novidades') { const f = l => l.filter(x => x.rev > d.p_desde).map(({ rev, ...x }) => x); return { eu, dono: false, enfeites: f(enfeites), mensagens: f(mensagens), mais: false, rev }; }
  if (nome === 'mm_enfeitar') { let e = enfeites.find(x => x.id === eu); if (!e) { e = { id: eu = novo('e'), criado: new Date().toISOString(), apagado: false }; enfeites.push(e); } Object.assign(e, { nome: d.p_nome, mensagem: d.p_mensagem, rev: ++rev }); if (d.p_foto) e.foto = guarda(d.p_foto); return { id: e.id }; }
  if (nome === 'mm_enviar') { if (!eu) throw Error('sem_bolinha'); fala(eu, d.p_tipo, d.p_texto, d.p_midia && guarda(d.p_midia), d.p_segundos); return {}; }
  if (nome === 'mm_missao') { if (!eu) throw Error('sem_bolinha'); fala(eu, d.p_tipo, d.p_texto, d.p_midia && guarda(d.p_midia), d.p_segundos); Object.assign(mensagens.at(-1), { missao: d.p_missao, presente: d.p_presente }); return {}; }
  if (nome === 'mm_apagar') { const x = (d.p_oque === 'enfeite' ? enfeites : mensagens).find(x => x.id === d.p_id); Object.assign(x, { apagado: true, rev: ++rev }); if (x.id === eu) eu = null; return {}; }
  return {};
}
