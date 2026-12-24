// Modo demonstração (?previa): time fictício, tudo só na memória desta aba.
const NOMES = ['Lia', 'Jonas', 'Marina', 'Otávio', 'Iara', 'Sérgio', 'Rosa', 'Davi', 'Clara'];
const DESEJOS = ['Quero um 2027 com mais calma e mais praia.', 'Que a gente se veja mais vezes na mesma cidade.', 'Aprender a dançar tambor de crioula de verdade.', 'Saúde para a minha mãe e risada para o time.', 'Mais encontros, menos “vamos marcar”.', 'Terminar a reforma. Rezem por mim.', 'Que ninguém solte a mão de ninguém.', 'Conhecer o Ver-o-Peso com quem é de lá.', 'Um ano leve, com trabalho bem feito.'];
const FEITOS = ['Tirei a carteira de motorista.', 'Treinei dois colegas novos.', '', 'Voltei a estudar.', 'Corri minha primeira prova de 5 km.', '', 'Virei tia!', 'Perdi o medo de falar em público.', ''];
const midias = new Map(), lanternas = [], mensagens = []; let rev = 0, eu = null, n = 0, carta = false;
const novo = p => `${p}${++n}`, guarda = d => { const id = novo('m'); midias.set(id, d); return id; };
const fala = (autor, tipo, texto, midia, segundos = 0, min = 0) => { mensagens.push({ id: novo('t'), autor, tipo, texto, midia, segundos, criado: new Date(Date.now() - min * 6e4).toISOString(), apagado: false, rev: ++rev }); return mensagens.at(-1); };
const pega = s => new Promise((ok, nao) => { const i = new Image(); i.onload = () => ok(i); i.onerror = nao; i.src = `arte/${s}.webp`; });
const pronto = (async () => {
  const [g, ceu, sl, be, barco] = await Promise.all(['gente', 'ceu', 'saoluis', 'belem', 'barco'].map(pega)), L = g.width / 3, tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c.toDataURL('image/jpeg', .85); };
  NOMES.forEach((nome, k) => lanternas.push({ id: novo('e'), nome, cidade: k % 2 ? 'be' : 'sl', conquista: FEITOS[k], mensagem: DESEJOS[k], foto: guarda(tela(L - 6, L - 6, q => q.drawImage(g, k % 3 * L + 3, (k / 3 | 0) * L + 3, L - 6, L - 6, 0, 0, L - 6, L - 6))), criado: new Date(Date.now() - (9 - k) * 36e5).toISOString(), apagado: false, rev: ++rev }));
  const e = lanternas.map(x => x.id), cena = (im, sx, larg, y) => guarda(tela(800, 720, (q, w, h) => { q.drawImage(ceu, 200, 100, 860, 774, 0, 0, w, h); const a = w * im.height / larg; q.drawImage(im, sx, 0, larg, im.height, 0, h * y - a, w, a); q.fillStyle = '#0a343d'; q.fillRect(0, h * y, w, h); })), par = (a, b) => guarda(tela(800, 720, (q, w, h) => { [a, b].forEach((k, i) => q.drawImage(g, k % 3 * L + 40, (k / 3 | 0) * L + 3, L - 80, L - 6, i * w / 2, 0, w / 2, h)); }));
  const momento = (a, mes, t, m, min) => Object.assign(fala(e[a], 'foto', t, m, 0, min), { mes });
  momento(0, 1, 'primeira caminhada do ano no centro', cena(sl, 0, 700, .86), 400); momento(1, 3, 'chuva passou, a feira voltou', cena(be, 0, 640, .84), 390); momento(4, 3, 'visita que virou amizade', par(4, 1), 385); momento(2, 6, 'São João começou cedo aqui', cena(sl, 560, 760, .84), 380); momento(8, 9, 'as duas cidades no mesmo treinamento', par(8, 5), 370); momento(5, 10, 'fim de tarde no Ver-o-Peso', cena(be, 860, 670, .86), 360);
  momento(6, 12, 'última reunião, primeira selfie boa', par(6, 7), 350);
  fala(e[0], 'texto', 'Gente, olha as duas cidades juntas!', null, 0, 52); fala(e[1], 'texto', 'Belém ficou mais bonita, desculpa', null, 0, 47); fala(e[2], 'foto', 'Já estou de branco', lanternas[2].foto, 0, 30); Object.assign(fala(e[3], 'texto', 'O dia em que o ônibus quebrou e a gente foi de barco', null, 0, 18), { missao: 'Qual foi o melhor dia do time em 2026?', presente: 1 }); fala(e[5], 'texto', 'Quem puxa a contagem?', null, 0, 6);
})();
export async function rpc(nome, d) {
  await pronto; await new Promise(r => setTimeout(r, 120));
  if (nome === 'vr_estado') return { criado: true };
  if (nome === 'vr_ver') return midias.get(d.p_id);
  if (nome === 'vr_novidades') { const f = l => l.filter(x => x.rev > d.p_desde).map(({ rev, ...x }) => x); return { eu, dono: false, lanternas: f(lanternas), mensagens: f(mensagens), mais: false, rev }; }
  if (nome === 'vr_soltar') { let e = lanternas.find(x => x.id === eu); if (!e) { e = { id: eu = novo('e'), criado: new Date().toISOString(), apagado: false }; lanternas.push(e); } Object.assign(e, { nome: d.p_nome, cidade: d.p_cidade, conquista: d.p_conquista, mensagem: d.p_mensagem, rev: ++rev }); if (d.p_foto) e.foto = guarda(d.p_foto); return { id: e.id }; }
  if (!eu) throw Error('sem_lanterna');
  if (nome === 'vr_carta') { carta ||= !!d.p_texto; return { tem: carta, texto: null }; }
  if (nome === 'vr_apagar') { const x = (d.p_oque === 'lanterna' ? lanternas : mensagens).find(x => x.id === d.p_id); Object.assign(x, { apagado: true, rev: ++rev }); if (x.id === eu) eu = null; return {}; }
  const m = fala(eu, d.p_tipo || 'foto', d.p_texto, d.p_midia && guarda(d.p_midia), d.p_segundos || 0); if (nome === 'vr_missao') Object.assign(m, { missao: d.p_missao, presente: d.p_presente }); if (nome === 'vr_momento') m.mes = d.p_mes; return {};
}
