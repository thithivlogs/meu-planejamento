/**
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
// Regras do servidor. Roda igual no Google Apps Script e na demonstração do navegador.
// Não acessa planilha nem internet: recebe tudo pronto em "amb" (ver planilha.js e src/lib/demo.ts).

/** Abas da planilha e suas colunas. n = número, b = sim/não, o resto é texto. */
const ABAS = {
  Hierarquia: { setor: '', vendedor: '', mesa: '', pin: '', ativo: 'b' },
  Equipe: { nome: '', funcao: '', pin: '' },
  Clientes: { codigo: '', fantasia: '', nome: '', canal: '', setor: '' },
  Materiais: { codigo: '', nome: '', marca: '', categoria: '', dimensoes: '', observacoes: '', custo: 'n', minimo: 'n', multiplo: 'n', limite: 'n', novo: 'b', mostrar: 'b', ativo: 'b', foto: '', criado_em: '', medida: '', canais: '', pier: '', sap: '', caixa: 'n', embalagem: '' },
  Estoque: { codigo: '', campanha: '', total: 'n', reservado: 'n' },
  Pedidos: { numero: '', chave: '', criado_em: '', status: '', setor: '', vendedor: '', mesa: '', pdv: '', fantasia: '', cliente: '', canal: '', fora_da_base: 'b', repetido: '', precisa_em: '', saida_em: '', observacao: '', motivo: '', nota: '', carro: '', motorista: '', pier: 'b' },
  Saidas: { id: '', pedido: '', situacao: '', data: '', setor: '', vendedor: '', mesa: '', pdv: '', fantasia: '', cliente: '', canal: '', codigo: '', material: '', quantidade: 'n', custo: 'n', valor: 'n', origem: '', criado_em: '', medida: '', nota: '', carro: '', motorista: '', pier: 'b', por: 'n', embalagem: '' },
  Movimentos: { quando: '', tipo: '', codigo: '', campanha: '', quantidade: 'n', pedido: '', motivo: '' },
  Fotos: { codigo: '', p: '', g1: '', g2: '', g3: '', g4: '', g5: '' },
}

const ABERTOS = ['Recebido', 'Em separação', 'Pronto para retirada']
const SITUACAO = { Recebido: 'Pedido novo', 'Em separação': 'Programado', 'Pronto para retirada': 'Programado', Entregue: 'Entregue', Recusado: 'Recusado', Cancelado: 'Cancelado' }
/** Situações das linhas que vieram da planilha de controle. */
const DA_PLANILHA = ['Entregue', 'Programado', 'Aguardando estoque', 'Verificar', 'Sem material', 'Desconsiderado', 'Cancelado']
/** O que conta como já recebido ou a caminho. */
const VALE = ['Pedido novo', 'Programado', 'Entregue', 'Aguardando estoque', 'Verificar']
const DIA = /^\d{4}-\d{2}-\d{2}$/
const CELULA = 45000
const SESSAO_VENDEDOR = 30 * 864e5, SESSAO_ADMIN = 12 * 36e5
const PEDIDOS_POR_DIA = 40

const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** Código do jeito que se compara: 00123, 123 e " 123 " são o mesmo. */
const chaveCodigo = (s) => String(s ?? '').trim().toUpperCase().replace(/^0+(?=.)/, '')
const chaveNome = (s) => semAcento(s).replace(/[^a-z0-9]+/g, ' ').trim()
const APELIDOS = { hnk: 'heineken', lt: 'litro', l: 'litro', lts: 'litro', tant: 'tent', cervejela: 'cervegela', cervejelas: 'cervegela', asmtel: 'amstel', acrilica: 'acrilico' }
const SOLTAS = ['ml', 'de', 'do', 'da', 'para', 'e', 'com']
/** Reconhece o mesmo material escrito de jeitos diferentes: "Porta Garrafa - 600 ml" da Amstel é "Porta Garrafa Amstel 600ml". */
function chaveMaterial(nome, marca) {
  const p = chaveNome(`${nome || ''} ${marca || ''}`).replace(/(\d)(ml|l|lt)\b/g, '$1 $2').split(' ').map((w) => (tem(APELIDOS, w) ? APELIDOS[w] : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w))
  return [...new Set(p.filter((w) => w && !SOLTAS.includes(w)))].sort().join(' ')
}
const semSufixo = (nome) => String(nome || '').replace(/ \((caixa|pacote|unidade)\)$/i, '')
/** Unidade(s), Unidades e UN viram "Unidade". */
function medidaDe(v) { const t = chaveNome(v); return !t ? '' : /^(cx|caixa)/.test(t) ? 'Caixa' : /^(pc|pct|pacote)/.test(t) ? 'Pacote' : /^un/.test(t) ? 'Unidade' : texto(v, 20) }
const mesmaMedida = (a, b) => (medidaDe(a) || 'Unidade') === (medidaDe(b) || 'Unidade')
const contaPacote = (v) => (medidaDe(v) || 'Unidade') !== 'Unidade'
/** Quantas unidades vale 1 na medida escrita: 12 para uma caixa com 12, 1 para a unidade. */
const fatorDe = (m, medida) => (m.caixa && contaPacote(medida) && mesmaMedida(m.embalagem, medida) ? m.caixa : 1)
const plural = (n, um) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : um + 's'}`
/** Quantidade por extenso: "6 unidades", "2 caixas de 12 (24 unidades)". */
function porExtenso({ quantidade: q, medida, por, embalagem }) {
  return por > 1 && q && q % por === 0 ? `${plural(q / por, (embalagem || 'Caixa').toLowerCase())} de ${por} (${plural(q, 'unidade')})` : plural(q, (medidaDe(medida) || 'Unidade').toLowerCase())
}
const lerCanais = (v) => { try { return JSON.parse(v || '{}') } catch (_e) { return {} } }
/** Regra do material para um canal: undefined = livre, 0 = não pode, N = até N por pedido. */
function regraDoCanal(canais, canal) { const k = canal && Object.keys(canais || {}).find((c) => chaveNome(c) === chaveNome(canal)); return k ? canais[k] : undefined }
const texto = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n || 120)

function falha(mensagem, extra) { const e = new Error(mensagem); e.publico = true; return Object.assign(e, extra) }

const livre = (f) => f.saldos.reduce((s, x) => s + Math.max(0, x.total - x.reservado), 0)

/** Monta a versão do vendedor. Se a quantidade é oculta, nenhum número de saldo vai junto. Custo nunca vai. */
function paraVendedor(f) {
  const { saldos, minimo, criadoEm: _c, mostrarQuantidade: ver, custo: _v, ativo: _a, canais: _k, ...dados } = f
  const d = livre(f), acabou = d < f.multiplo
  return {
    ...dados,
    situacao: acabou ? 'acabou' : ver && d <= minimo ? 'ultimas' : 'tem',
    ...(ver && { disponivel: d }),
    campanhas: saldos.map((s) => { const n = Math.max(0, s.total - s.reservado); return { nome: s.campanha, tem: n > 0, ...(ver && { disponivel: n }) } }),
  }
}

/** Divide a quantidade entre as campanhas, na ordem em que estão cadastradas. Nulo se não couber. */
function repartir(saldos, qtd) {
  const origem = []
  let falta = qtd
  for (const s of saldos) {
    const q = Math.min(falta, Math.max(0, s.total - s.reservado))
    if (q > 0) origem.push({ campanha: s.campanha, quantidade: q })
    falta -= q
  }
  return falta > 0 ? null : origem
}

/* ---------- entrada única ---------- */

const PUBLICAS = { ola, entrar, 'adm.entrar': admEntrar }
const VENDEDOR = { catalogo, fotos, carteira, pdv, criarPedido, meusPedidos, cancelar }
const ADMIN = { 'adm.pedidos': admPedidos, 'adm.fichas': (a) => fichas(a), 'adm.fotos': fotos, 'adm.saidas': (a) => a.banco.t('Saidas').map(saida), 'adm.base': admBase, 'adm.pedido': admPedido, 'adm.mudar': admMudar, 'adm.material': admMaterial, 'adm.importar': admImportar, 'adm.saida': admSaida, 'adm.pdv': admPdv, 'adm.aviso': admAviso, 'adm.equipe': admEquipe }
/** Ações que mexem em dados: o servidor só deixa rodar uma por vez. */
const ESCREVE = ['criarPedido', 'cancelar', 'adm.pedido', 'adm.mudar', 'adm.material', 'adm.importar', 'adm.saida']

const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k)

function atender(amb, req) {
  try {
    const acao = String((req && req.acao) || ''), d = (req && req.dados) || {}
    let r
    if (tem(PUBLICAS, acao)) r = PUBLICAS[acao](amb, d)
    else if (tem(VENDEDOR, acao)) r = VENDEDOR[acao](amb, d, vendedorDaSessao(amb, req.token))
    else if (tem(ADMIN, acao)) { adminDaSessao(amb, req.token); r = ADMIN[acao](amb, d) } else throw falha('Pedido desconhecido. Atualize a página.')
    amb.banco.gravar()
    return { ok: true, dados: r }
  } catch (e) {
    if (e && e.publico) return { ok: false, erro: e.message, faltas: e.faltas, sessao: e.sessao }
    if (amb.registrar) amb.registrar(e)
    return { ok: false, erro: 'O servidor não conseguiu responder agora. Tente de novo em instantes.', interno: true }
  }
}

function ola() { return { app: 'estoque-trade', versao: 4 } }

/* ---------- sessões ---------- */

function emitir(amb, tipo, id, marca, dura) {
  const fim = amb.agora() + dura, corpo = [tipo, encodeURIComponent(id), fim].join('.')
  return corpo + '.' + amb.assinar(corpo + '|' + marca)
}
function abrir(amb, token, tipo) {
  const p = String(token || '').split('.')
  if (p.length !== 4 || p[0] !== tipo || !(Number(p[2]) > amb.agora())) return null
  return { id: decodeURIComponent(p[1]), confere: (marca) => amb.assinar(p.slice(0, 3).join('.') + '|' + marca) === p[3] }
}
const acharSetor = (amb, setor) => amb.banco.t('Hierarquia').find((x) => x.ativo !== false && x.setor && chaveCodigo(x.setor) === chaveCodigo(setor))
// trocar o vendedor do setor ou o PIN derruba as sessões antigas
const marcaSetor = (h) => h.vendedor + '|' + h.pin
const marcaNome = (x) => x.nome + '|' + x.pin
const daEquipe = (x) => ({ setor: '', nome: x.nome, mesa: x.funcao || '' })
const pessoa = (h) => ({ setor: h.setor, nome: h.vendedor, mesa: h.mesa })

function vendedorDaSessao(amb, token) {
  const s = abrir(amb, token, 'v')
  if (s && s.id.startsWith('p|')) {
    const x = amb.banco.t('Equipe').find((y) => y.nome && 'p|' + chaveNome(y.nome) === s.id)
    if (x && s.confere(marcaNome(x))) return daEquipe(x)
    throw falha('Seu acesso venceu. Entre de novo com o seu nome.', { sessao: true })
  }
  const h = s && acharSetor(amb, s.id)
  if (!h || !s.confere(marcaSetor(h))) throw falha('Seu acesso venceu. Entre de novo com o código do setor.', { sessao: true })
  return pessoa(h)
}
function adminDaSessao(amb, token) {
  const s = abrir(amb, token, 'a')
  if (!s || !s.confere(amb.marcaAdmin())) throw falha('Seu acesso venceu. Entre de novo com a senha.', { sessao: true })
}

/** Quem entra pelo nome: a lista da Equipe (Trade, supervisão, gestão) e os vendedores da hierarquia. Basta nome e sobrenome, se só uma pessoa servir. */
function acharNome(amb, nome) {
  const quer = chaveNome(nome).split(' ').filter(Boolean)
  const todos = [...amb.banco.t('Equipe').filter((x) => x.nome).map((x) => ({ ...x, id: 'p|' + chaveNome(x.nome) })), ...amb.banco.t('Hierarquia').filter((h) => h.ativo !== false && h.setor && h.vendedor).map((h) => ({ nome: h.vendedor, pin: h.pin, id: h.setor }))]
  const igual = todos.filter((x) => chaveNome(x.nome) === quer.join(' '))
  if (igual.length) return igual.length === 1 || igual[0].id.startsWith('p|') ? igual[0] : 'varios'
  const serve = todos.filter((x) => { const tem = chaveNome(x.nome).split(' '); return quer.every((p) => tem.includes(p)) })
  return serve.length > 1 ? 'varios' : serve[0]
}
function entrarPorNome(amb, nome, pin) {
  if (chaveNome(nome).split(' ').length < 2) throw falha('Escreva seu nome e sobrenome.')
  if (amb.tentativas('nome') >= 40) throw falha('Muitas tentativas erradas. Espere 10 minutos e tente de novo.')
  const x = acharNome(amb, nome)
  if (x === 'varios') throw falha('Tem mais de uma pessoa com esse nome. Escreva o nome completo ou entre pelo setor.')
  if (!x) { amb.errou('nome', 600); throw falha('Não achei esse nome. Escreva como está no cadastro ou peça ao Trade para incluir você.') }
  if (!x.id.startsWith('p|')) return entrar(amb, { setor: x.id, pin })
  if (!conferePin(amb, x.id, x.pin, pin)) return { precisaPin: true }
  return { token: emitir(amb, 'v', x.id, marcaNome(x), SESSAO_VENDEDOR), vendedor: daEquipe(x) }
}
/** Falso quando falta digitar o PIN. */
function conferePin(amb, id, certo, pin) {
  if (!certo) return true
  if (!pin) return false
  const k = 'pin' + id
  if (amb.tentativas(k) >= 6) throw falha('Muitas tentativas erradas. Espere 15 minutos e tente de novo.')
  if (String(pin).trim() !== String(certo)) { amb.errou(k, 900); throw falha('PIN não confere.') }
  return true
}
function entrar(amb, { setor, pin, nome }) {
  if (nome !== undefined) return entrarPorNome(amb, nome, pin)
  if (!chaveCodigo(setor)) throw falha('Digite o código do seu setor.')
  if (amb.tentativas('setor') >= 40) throw falha('Muitas tentativas erradas. Espere 10 minutos e tente de novo.')
  const h = acharSetor(amb, setor)
  if (!h) { amb.errou('setor', 600); throw falha('Não achei esse setor. Confira o código ou fale com o Trade.') }
  if (!conferePin(amb, chaveCodigo(h.setor), h.pin, pin)) return { precisaPin: true }
  return { token: emitir(amb, 'v', h.setor, marcaSetor(h), SESSAO_VENDEDOR), vendedor: pessoa(h) }
}
function admEntrar(amb, { senha }) {
  if (!amb.marcaAdmin()) throw falha('A senha ainda não foi criada. Na planilha, abra o menu Estoque Trade e escolha "Definir senha do administrador".')
  if (amb.tentativas('admin') >= 8) throw falha('Muitas tentativas erradas. Espere 15 minutos e tente de novo.')
  if (!amb.senhaConfere(String(senha || ''))) { amb.errou('admin', 900); throw falha('Senha não confere.') }
  return { token: emitir(amb, 'a', 'admin', amb.marcaAdmin(), SESSAO_ADMIN) }
}

/* ---------- vendedor ---------- */

function fichas(amb) {
  const porCodigo = {}
  amb.banco.t('Estoque').forEach((s) => (porCodigo[s.codigo] = porCodigo[s.codigo] || []).push({ campanha: s.campanha, total: s.total || 0, reservado: s.reservado || 0 }))
  return amb.banco.t('Materiais').filter((x) => x.codigo).map((x) => ({
    codigo: x.codigo, nome: x.nome, marca: x.marca, categoria: x.categoria, dimensoes: x.dimensoes, observacoes: x.observacoes || undefined,
    multiplo: Math.max(1, x.multiplo || 1), limite: x.limite || undefined, novo: x.novo === true, versaoFoto: x.foto || undefined,
    minimo: x.minimo || 0, criadoEm: x.criado_em, mostrarQuantidade: x.mostrar !== false, custo: x.custo || 0, ativo: x.ativo !== false,
    medida: x.medida || undefined, pier: x.pier || undefined, sap: x.sap || undefined, caixa: x.caixa || undefined, embalagem: x.embalagem || undefined, canais: x.canais ? lerCanais(x.canais) : undefined,
    saldos: porCodigo[x.codigo] || [],
  }))
}
function catalogo(amb, _d, v) { return { vendedor: v, materiais: fichas(amb).filter((f) => f.ativo).map(paraVendedor) } }

function fotos(amb, { codigos, tam }) {
  const quero = (codigos || []).slice(0, 20), r = {}
  amb.banco.t('Fotos').forEach((x) => { if (quero.includes(x.codigo)) r[x.codigo] = tam === 'g' ? [x.g1, x.g2, x.g3, x.g4, x.g5].join('') : x.p })
  return r
}

const cliente = (c) => ({ codigo: c.codigo, fantasia: c.fantasia, nome: c.nome, canal: c.canal })
/** Clientes do próprio setor, para achar pelo nome fantasia. Os outros só abrem pelo código exato. */
function carteira(amb, _d, v) { return amb.banco.t('Clientes').filter((c) => c.setor && chaveCodigo(c.setor) === chaveCodigo(v.setor)).map(cliente) }

function pdv(amb, { codigo }) {
  const k = chaveCodigo(codigo)
  if (!k) return { cliente: null, recebidos: [] }
  const c = amb.banco.t('Clientes').find((x) => chaveCodigo(x.codigo) === k)
  const regras = {}
  if (c && c.canal) for (const m of amb.banco.t('Materiais')) { const r = m.canais ? regraDoCanal(lerCanais(m.canais), c.canal) : undefined; if (r !== undefined) regras[m.codigo] = r }
  return { cliente: c ? cliente(c) : null, recebidos: recebidos(amb, k), regras }
}
/** O que o PDV já recebeu ou vai receber. Não diz quem pediu nem quanto custou. */
function recebidos(amb, k) {
  return amb.banco.t('Saidas').filter((s) => chaveCodigo(s.pdv) === k && s.quantidade > 0 && VALE.includes(s.situacao))
    .map((s) => ({ codigo: s.codigo, material: s.material, quantidade: s.quantidade, situacao: s.situacao, data: s.data, pedidoEm: s.criado_em.slice(0, 10) }))
    .sort((a, b) => (b.data || b.pedidoEm).localeCompare(a.data || a.pedidoEm)).slice(0, 60)
}
const mesmo = (m) => (r) => (r.codigo ? r.codigo === m.codigo : chaveMaterial(r.material) === chaveMaterial(m.nome, m.marca))

function pedido(amb, p, admin, saidas) {
  const itens = (saidas || amb.banco.t('Saidas').filter((s) => s.pedido === p.numero)).map((s) => ({ id: s.id, codigo: s.codigo, nome: s.material, quantidade: s.quantidade, medida: s.medida || undefined, por: s.por || undefined, embalagem: s.embalagem || undefined, ...(admin && { custo: s.custo }) }))
  const r = { numero: p.numero, criadoEm: p.criado_em, status: p.status, pdv: { codigo: p.pdv, fantasia: p.fantasia, nome: p.cliente, canal: p.canal }, precisaEm: p.precisa_em || undefined, saidaEm: p.saida_em || undefined, observacao: p.observacao || undefined, motivo: p.motivo || undefined, itens }
  return admin ? { ...r, vendedor: { setor: p.setor, nome: p.vendedor, mesa: p.mesa }, foraDaBase: p.fora_da_base === true, repetido: p.repetido || undefined, nota: p.nota || undefined, carro: p.carro || undefined, motorista: p.motorista || undefined, pier: p.pier === true } : r
}
function pedidos(amb, lista, admin) {
  const por = {}
  amb.banco.t('Saidas').forEach((s) => { if (s.pedido) (por[s.pedido] = por[s.pedido] || []).push(s) })
  return lista.map((p) => pedido(amb, p, admin, por[p.numero] || [])).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
}
// quem entra pelo nome não tem setor: os pedidos dele são os que levam o nome dele
const doSetor = (amb, v) => amb.banco.t('Pedidos').filter((p) => chaveCodigo(p.setor) === chaveCodigo(v.setor) && (v.setor || chaveNome(p.vendedor) === chaveNome(v.nome)))

function criarPedido(amb, d, v) {
  const b = amb.banco, meus = doSetor(amb, v), chave = texto(d.chave, 80)
  if (!chave) throw falha('Atualize a página e envie de novo.')
  const jaFeito = meus.find((p) => p.chave === chave)
  if (jaFeito) return pedido(amb, jaFeito)
  if (!Array.isArray(d.itens) || !d.itens.length) throw falha('O carrinho está vazio.')
  if (d.itens.length > 80) throw falha('São materiais demais para um pedido só. Divida em dois.')
  const hoje = amb.hoje()
  if (meus.filter((p) => amb.agora() - Date.parse(p.criado_em) < 864e5).length >= PEDIDOS_POR_DIA) throw falha(v.setor ? 'Seu setor já fez muitos pedidos hoje. Fale com o Trade.' : 'Você já fez muitos pedidos hoje. Fale com o Trade.')

  const k = chaveCodigo(d.pdvCodigo)
  if (!k) throw falha('Informe o código do PDV.')
  const c = b.t('Clientes').find((x) => chaveCodigo(x.codigo) === k)
  const fantasia = c ? c.fantasia : texto(d.pdvFantasia)
  if (!fantasia) throw falha('Informe o nome fantasia do PDV.')
  const precisa = texto(d.precisaEm, 10)
  if (precisa && (!DIA.test(precisa) || precisa < hoje)) throw falha('A data em que precisa já passou. Escolha de hoje em diante.')

  const todas = fichas(amb), faltas = [], itens = [], vistos = {}
  for (const i of d.itens) {
    const codigo = String(i.codigo), quantidade = i.quantidade, m = todas.find((x) => x.codigo === codigo && x.ativo)
    if (!m) throw falha(`O material ${codigo.slice(0, 20)} saiu do catálogo.`)
    if (tem(vistos, codigo)) throw falha(`${m.nome} está repetido no pedido.`)
    vistos[codigo] = true
    // tela aberta desde antes de a caixa virar unidade: 2 podia ser 2 caixas
    if ((i.por || 0) !== (m.caixa > 1 ? m.caixa : 0)) throw falha(`${m.nome} mudou no catálogo. Confira a quantidade e envie de novo.`)
    if (!Number.isInteger(quantidade) || quantidade <= 0 || quantidade % m.multiplo) throw falha(m.multiplo > 1 ? `${m.nome} só sai de ${m.multiplo} em ${m.multiplo}.` : `Confira a quantidade de ${m.nome}.`)
    if (m.limite && quantidade > m.limite) throw falha(`${m.nome}: limite de ${m.limite} por pedido.`)
    const regra = c && regraDoCanal(m.canais, c.canal)
    if (regra === 0) throw falha(`${m.nome} não pode ir para o canal ${c.canal}. Tire do pedido ou fale com o Trade.`)
    if (regra && quantidade > regra) throw falha(`${m.nome}: para o canal ${c.canal} vão no máximo ${regra}.`)
    const origem = repartir(m.saldos, quantidade)
    if (origem) itens.push({ m, quantidade, origem, por: i.emCaixa === true && quantidade % m.caixa === 0 ? m.caixa : 0 })
    else faltas.push({ codigo, nome: m.nome, ...(m.mostrarQuantidade && { disponivel: livre(m) }) })
  }
  if (faltas.length) throw falha('Não há saldo para tudo o que você pediu.', { faltas })

  const antes = recebidos(amb, k), agora = new Date(amb.agora()).toISOString()
  const n = b.t('Pedidos').reduce((x, p) => Math.max(x, Number(String(p.numero).replace(/\D/g, '')) || 0), 0) + 1
  const comum = { setor: v.setor, vendedor: v.nome, mesa: v.mesa, pdv: c ? c.codigo : texto(d.pdvCodigo, 30), fantasia, cliente: c ? c.nome : '', canal: c ? c.canal : '', criado_em: agora }
  const p = {
    ...comum, numero: 'TR-' + String(n).padStart(4, '0'), chave, status: 'Recebido', fora_da_base: !c, precisa_em: precisa, saida_em: '', motivo: '', nota: '', carro: '', motorista: '', pier: false,
    observacao: String(d.observacao ?? '').trim().slice(0, 400), repetido: itens.filter((i) => antes.some(mesmo(i.m))).map((i) => i.m.nome).join(', ').slice(0, 1000),
  }
  b.incluir('Pedidos', p)
  itens.forEach((i, x) => {
    b.incluir('Saidas', { ...comum, id: p.numero + '/' + (x + 1), pedido: p.numero, situacao: SITUACAO.Recebido, data: '', codigo: i.m.codigo, material: i.m.nome, quantidade: i.quantidade, custo: i.m.custo, valor: centavos(i.quantidade * i.m.custo), origem: JSON.stringify(i.origem), medida: i.m.medida || '', por: i.por, embalagem: i.por ? i.m.embalagem : '', nota: '', carro: '', motorista: '', pier: false })
    reservar(amb, i.m.codigo, i.origem, 1)
  })
  if (amb.avisar) amb.avisar(emailDoPedido(p, itens))
  return pedido(amb, p)
}

function meusPedidos(amb, _d, v) { return pedidos(amb, doSetor(amb, v)).slice(0, 60) }

function cancelar(amb, { numero }, v) {
  const p = doSetor(amb, v).find((x) => x.numero === numero)
  if (!p) throw falha('Pedido não encontrado.')
  if (p.status === 'Cancelado') return pedido(amb, p)
  if (p.status !== 'Recebido') throw falha('Esse pedido já está em separação. Fale com o Trade.')
  trocarStatus(amb, p, 'Cancelado')
  return pedido(amb, p)
}

/* ---------- aviso por email ---------- */

const html = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const diaBr = (s) => String(s || '').slice(0, 10).split('-').reverse().join('/')
/** O email que chega quando entra pedido novo. Tabelas e estilo na linha, que é o que o Outlook entende. */
function emailDoPedido(p, itens) {
  const linhas = itens.map((i) => ({ nome: i.m.nome, codigo: [i.m.marca, i.m.pier || i.m.sap || i.m.codigo].filter(Boolean).join(', '), qtd: porExtenso({ quantidade: i.quantidade, medida: i.m.medida, por: i.por, embalagem: i.m.embalagem }) }))
  const dados = [['PDV', `${p.fantasia} (${p.pdv})`], ['Canal', p.canal || 'Não informado'], ['Quem pediu', [p.vendedor, p.setor && 'setor ' + p.setor, p.mesa].filter(Boolean).join(', ')], ['Precisa até', p.precisa_em ? diaBr(p.precisa_em) : 'Não informou'], ...(p.observacao ? [['Observação', p.observacao]] : [])]
  const alertas = [...(p.fora_da_base ? ['Esse PDV não está na base de clientes.'] : []), ...(p.repetido ? [`Esse PDV já tinha recebido ou pedido: ${p.repetido}.`] : [])]
  const cel = 'padding:10px 0;border-bottom:1px solid #dfe6dd;font:15px Arial,sans-serif;color:#17231a;vertical-align:top'
  return {
    pedido: p.numero, rota: 'admin-p-' + p.numero,
    assunto: `Pedido ${p.numero}: ${p.fantasia}, ${plural(itens.length, 'item').replace('items', 'itens')}`,
    texto: [`Pedido novo: ${p.numero}`, '', ...dados.map(([a, b]) => `${a}: ${b}`), '', ...linhas.map((l) => `- ${l.nome} (${l.codigo}): ${l.qtd}`), ...(alertas.length ? ['', ...alertas] : [])].join('\n'),
    html: `<h1 style="margin:0 0 16px;font:bold 26px Arial,sans-serif;color:#17231a">Pedido ${html(p.numero)}</h1>`
      + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${dados.map(([a, b]) => `<tr><td width="110" style="padding:4px 12px 4px 0;font:15px Arial,sans-serif;color:#5b6a5e;vertical-align:top">${a}</td><td style="padding:4px 0;font:bold 15px Arial,sans-serif;color:#17231a">${html(b)}</td></tr>`).join('')}</table>`
      + alertas.map((a) => `<p style="margin:16px 0 0;padding:12px;background:#ffd27a;font:15px Arial,sans-serif;color:#2e1f00">${html(a)}</p>`).join('')
      + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;border-top:2px solid #205527">${linhas.map((l) => `<tr><td style="${cel}">${html(l.nome)}<br><span style="font-size:13px;color:#5b6a5e">${html(l.codigo)}</span></td><td align="right" style="${cel};font-weight:bold;padding-left:12px">${html(l.qtd)}</td></tr>`).join('')}</table>`,
  }
}
const EMAIL = /^[^\s@<>,;"']+@[^\s@<>,;"']+\.[a-z]{2,}$/i
/** Lê, muda ou testa o aviso. Os endereços ficam nos segredos do servidor, nunca na planilha nem no site. */
function admAviso(amb, d) {
  const c = amb.aviso.ler()
  if (d.para !== undefined) {
    const para = [...new Set((Array.isArray(d.para) ? d.para : []).map((e) => String(e).trim().toLowerCase()).filter(Boolean))]
    const ruim = para.find((e) => e.length > 120 || !EMAIL.test(e))
    if (ruim) throw falha(`Confira o email "${ruim.slice(0, 60)}".`)
    if (para.length > 3) throw falha('Dá para avisar até 3 emails.')
    c.para = para
  }
  if (d.ligado !== undefined) c.ligado = !!d.ligado
  if (c.ligado && !c.para.length) { if (d.ligado) throw falha('Escreva para qual email o aviso deve ir.'); c.ligado = false }
  if (d.para !== undefined || d.ligado !== undefined) amb.aviso.gravar({ para: c.para, ligado: c.ligado })
  if (d.testar) {
    if (!c.para.length) throw falha('Escreva para qual email o aviso deve ir.')
    const erro = amb.aviso.enviar({ pedido: '', rota: 'admin', assunto: 'Teste do Estoque Trade', texto: 'Funcionou. É aqui que os pedidos novos vão chegar.', html: '<h1 style="margin:0 0 10px;font:bold 26px Arial,sans-serif;color:#17231a">Funcionou</h1><p style="margin:0;font:16px Arial,sans-serif;color:#17231a">É aqui que os pedidos novos vão chegar.</p>' })
    if (erro) throw falha(erro)
  }
  return amb.aviso.ler()
}

/* ---------- estoque ---------- */

const centavos = (n) => Math.round(n * 100) / 100
const origemDe = (s) => { try { return JSON.parse(s.origem || '[]') } catch (_e) { return [] } }

function reservar(amb, codigo, origem, sinal) {
  for (const o of origem) {
    const s = amb.banco.t('Estoque').find((x) => x.codigo === codigo && x.campanha === o.campanha)
    if (s) amb.banco.alterar('Estoque', s, { reservado: Math.max(0, (s.reservado || 0) + sinal * o.quantidade) })
  }
}
/** Tira (sinal 1) ou devolve (sinal -1) do total, quando o material sai de verdade. */
function baixar(amb, it, sinal, motivo) {
  for (const o of origemDe(it)) {
    const s = amb.banco.t('Estoque').find((x) => x.codigo === it.codigo && x.campanha === o.campanha)
    if (!s) continue
    amb.banco.alterar('Estoque', s, { total: Math.max(0, (s.total || 0) - sinal * o.quantidade), reservado: Math.max(0, (s.reservado || 0) - sinal * o.quantidade) })
    movimento(amb, sinal > 0 ? 'Saída' : 'Estorno', it.codigo, o.campanha, -sinal * o.quantidade, it.pedido, motivo)
  }
}
function movimento(amb, tipo, codigo, campanha, quantidade, ped, motivo) {
  amb.banco.incluir('Movimentos', { quando: new Date(amb.agora()).toISOString(), tipo, codigo, campanha, quantidade, pedido: ped || '', motivo: motivo || '' })
}

function trocarStatus(amb, p, novo, dados) {
  const b = amb.banco, velho = p.status, itens = b.t('Saidas').filter((s) => s.pedido === p.numero)
  if (novo !== velho) for (const it of itens) {
    if (novo === 'Entregue') baixar(amb, it, 1)
    else if (velho === 'Entregue') baixar(amb, it, -1, 'Entrega desfeita')
    else if (!ABERTOS.includes(novo)) reservar(amb, it.codigo, origemDe(it), -1)
  }
  b.alterar('Pedidos', p, { ...dados, status: novo })
  for (const it of itens) b.alterar('Saidas', it, { situacao: SITUACAO[novo], data: ABERTOS.includes(novo) || novo === 'Entregue' ? p.saida_em : '', carro: p.carro || '', motorista: p.motorista || '', pier: p.pier === true })
}

/* ---------- administrador ---------- */

function admPedidos(amb) { return pedidos(amb, amb.banco.t('Pedidos'), true) }
const saida = (s) => ({ id: s.id, pedido: s.pedido, situacao: s.situacao, data: s.data, setor: s.setor, vendedor: s.vendedor, mesa: s.mesa, pdv: s.pdv, fantasia: s.fantasia, cliente: s.cliente, canal: s.canal, codigo: s.codigo, material: s.material, quantidade: s.quantidade, valor: s.valor || 0, criadoEm: s.criado_em, medida: s.medida || undefined, nota: s.nota || undefined, carro: s.carro || undefined, motorista: s.motorista || undefined, pier: s.pier === true })
/** Troca a lista de quem entra pelo nome. PIN que não veio continua o que já era. */
function admEquipe(amb, d) {
  const velhos = new Map(amb.banco.t('Equipe').map((x) => [chaveNome(x.nome), x])), vistos = {}
  if (!Array.isArray(d.equipe) || d.equipe.length > 200) throw falha('Confira a lista de nomes.')
  amb.banco.trocar('Equipe', d.equipe.map((x) => {
    const nome = texto(x.nome, 80), k = chaveNome(nome), velho = velhos.get(k), pin = x.pin === undefined ? (velho ? velho.pin : '') : texto(x.pin, 12)
    if (k.split(' ').length < 2) throw falha('Escreva nome e sobrenome.')
    if (vistos[k]) throw falha(`${nome} já está na lista.`)
    if (pin && pin.length < 4) throw falha('O PIN precisa de pelo menos 4 números.')
    vistos[k] = true
    return { nome, funcao: texto(x.funcao, 40), pin }
  }))
  return admBase(amb)
}
function admBase(amb) { return { versao: 4, equipe: amb.banco.t('Equipe').filter((x) => x.nome).map((x) => ({ nome: x.nome, funcao: x.funcao, pin: !!x.pin })), canais: [...new Set(amb.banco.t('Clientes').map((c) => c.canal).filter(Boolean))].sort(), setores: amb.banco.t('Hierarquia').filter((x) => x.setor).map((h) => ({ setor: h.setor, vendedor: h.vendedor, mesa: h.mesa, pin: !!h.pin, ativo: h.ativo !== false })), clientes: amb.banco.t('Clientes').length, historico: amb.banco.t('Saidas').filter((s) => !s.pedido).length } }

function admPedido(amb, d) {
  const b = amb.banco, p = b.t('Pedidos').find((x) => x.numero === d.numero)
  if (!p) throw falha('Pedido não encontrado.')
  if (d.era && d.era !== p.status) throw falha(`Esse pedido mudou para "${p.status}" enquanto estava aberto aqui. Atualizei a tela, confira antes de seguir.`)
  const aberto = ABERTOS.includes(p.status), novo = d.status || p.status

  if (d.itens) {
    if (!aberto) throw falha('Esse pedido já foi fechado. Não dá para mudar as quantidades.')
    const linhas = b.t('Saidas').filter((s) => s.pedido === p.numero)
    if (!linhas.some((s) => { const i = d.itens.find((x) => x.id === s.id); return i ? i.quantidade > 0 : s.quantidade > 0 })) throw falha('Para zerar o pedido todo, use Recusar.')
    for (const i of d.itens) {
      const it = linhas.find((s) => s.id === i.id)
      if (!it || it.quantidade === i.quantidade) continue
      if (!Number.isInteger(i.quantidade) || i.quantidade < 0) throw falha(`Confira a quantidade de ${it.material}.`)
      reservar(amb, it.codigo, origemDe(it), -1)
      const f = fichas(amb).find((x) => x.codigo === it.codigo), origem = f && repartir(f.saldos, i.quantidade)
      if (!origem) throw falha(`${it.material}: só há ${f ? livre(f) : 0} no estoque para este pedido.`)
      reservar(amb, it.codigo, origem, 1)
      b.alterar('Saidas', it, { quantidade: i.quantidade, origem: JSON.stringify(origem), valor: centavos(i.quantidade * (it.custo || 0)) })
    }
  }

  const dados = {}
  if (d.nota !== undefined) dados.nota = String(d.nota).trim().slice(0, 400)
  if (d.saidaEm !== undefined) { if (d.saidaEm && !DIA.test(d.saidaEm)) throw falha('Confira a data de saída.'); dados.saida_em = d.saidaEm }
  transporte(d, dados)
  if (novo !== p.status) {
    const volta = p.status === 'Entregue' && novo === 'Pronto para retirada'
    if (!volta && !(aberto && (ABERTOS.includes(novo) || novo === 'Entregue' || novo === 'Recusado'))) throw falha(`Um pedido "${p.status}" não pode virar "${novo}".`)
    if (novo === 'Entregue' && !(dados.saida_em ?? p.saida_em)) dados.saida_em = amb.hoje()
    if (novo === 'Recusado') { dados.motivo = texto(d.motivo, 300); if (!dados.motivo) throw falha('Escreva o motivo. O vendedor vai ver.') }
  }
  trocarStatus(amb, p, novo, dados)
  return pedido(amb, p, true)
}

function transporte(d, dados) {
  if (d.carro !== undefined) dados.carro = texto(d.carro, 20).toUpperCase()
  if (d.motorista !== undefined) dados.motorista = texto(d.motorista, 60)
  if (d.pier !== undefined) dados.pier = !!d.pier
}

/** Atualiza linhas que vieram da planilha de controle: programar, dar saída, corrigir a quantidade. */
function admSaida(amb, d) {
  const b = amb.banco, ids = new Set(d.ids || []), alvo = b.t('Saidas').filter((s) => !s.pedido && ids.has(s.id))
  if (!alvo.length || alvo.length !== ids.size) throw falha('Não achei essa linha. Atualize a tela e tente de novo.')
  if (d.situacao && !DA_PLANILHA.includes(d.situacao)) throw falha('Situação desconhecida.')
  if (d.saidaEm && !DIA.test(d.saidaEm)) throw falha('Confira a data de saída.')
  for (const s of alvo) {
    const eraEntregue = s.situacao === 'Entregue', novo = d.situacao || s.situacao, muda = { origem: s.origem || '[]' }
    if (d.codigo !== undefined && !eraEntregue) {
      const m = d.codigo && b.t('Materiais').find((x) => x.codigo === d.codigo)
      if (d.codigo && !m) throw falha('Material não encontrado.')
      muda.codigo = m ? m.codigo : ''; muda.custo = m ? m.custo || 0 : 0
    }
    if (d.quantidade !== undefined && d.quantidade !== s.quantidade) {
      if (eraEntregue) throw falha('Desfaça a saída antes de mudar a quantidade.')
      if (!Number.isInteger(d.quantidade) || d.quantidade < 1) throw falha('Confira a quantidade.')
      muda.quantidade = d.quantidade
    }
    if (d.nota !== undefined) muda.nota = String(d.nota).trim().slice(0, 400)
    if (d.saidaEm !== undefined) muda.data = d.saidaEm
    transporte(d, muda)
    if (novo === 'Entregue' && !eraEntregue && !(muda.data ?? s.data)) muda.data = amb.hoje()
    if (eraEntregue && novo !== 'Entregue') { devolver(amb, s); muda.origem = '[]' }
    b.alterar('Saidas', s, muda)
    if (s.custo) b.alterar('Saidas', s, { valor: centavos(s.quantidade * s.custo) })
    if (novo === 'Entregue' && !eraEntregue && d.baixar) {
      const m = fichas(amb).find((x) => x.codigo === s.codigo)
      if (!m) throw falha(`${s.material}: diga qual é o material do estoque ou desligue "Tirar do estoque".`)
      const fator = fatorDe(m, s.medida)
      if (fator === 1 && !mesmaMedida(m.medida, s.medida) && !(m.caixa && mesmaMedida(m.embalagem, s.medida))) throw falha(`${m.nome} está contado em ${(m.medida || 'unidade').toLowerCase()} e a saída está em ${(s.medida || 'unidade').toLowerCase()}. Desligue "Tirar do estoque" ou acerte a contagem.`)
      const origem = repartir(m.saldos, s.quantidade * fator)
      if (!origem) throw falha(`${m.nome}: só há ${livre(m)} livres no estoque. Diminua ou desligue "Tirar do estoque".`)
      reservar(amb, m.codigo, origem, 1)
      b.alterar('Saidas', s, { origem: JSON.stringify(origem) })
      baixar(amb, s, 1, 'Saída da planilha para ' + s.fantasia)
    }
    b.alterar('Saidas', s, { situacao: novo })
  }
  return alvo.map(saida)
}
function devolver(amb, s) { const o = origemDe(s); if (o.length) { baixar(amb, s, -1, 'Saída desfeita'); reservar(amb, s.codigo, o, -1) } }

/** Consulta de um PDV pelo código, com o vendedor da carteira. */
function admPdv(amb, { codigo }) {
  const k = chaveCodigo(codigo), c = k && amb.banco.t('Clientes').find((x) => chaveCodigo(x.codigo) === k), h = c && c.setor && acharSetor(amb, c.setor)
  return c ? { ...cliente(c), setor: c.setor, vendedor: h ? h.vendedor : '' } : null
}

function validarCanais(v) {
  const r = {}
  for (const c of Object.keys(v || {}).slice(0, 60)) { const n = v[c]; if (!Number.isInteger(n) || n < 0) throw falha('Confira a quantidade máxima por canal.'); r[texto(c, 60)] = n }
  return Object.keys(r).length ? JSON.stringify(r) : ''
}
function admMudar(amb, { codigos, mostrarQuantidade, foto, canais, ativo }) {
  const b = amb.banco, alvo = b.t('Materiais').filter((x) => (codigos || []).includes(x.codigo))
  if (mostrarQuantidade !== undefined) alvo.forEach((x) => b.alterar('Materiais', x, { mostrar: !!mostrarQuantidade }))
  if (ativo !== undefined) alvo.forEach((x) => b.alterar('Materiais', x, { ativo: !!ativo }))
  if (canais !== undefined) { const t = validarCanais(canais); alvo.forEach((x) => b.alterar('Materiais', x, { canais: t })) }
  if (foto !== undefined) for (const x of alvo) {
    const velha = b.t('Fotos').find((f) => f.codigo === x.codigo), nova = { codigo: x.codigo, p: '', g1: '', g2: '', g3: '', g4: '', g5: '' }
    if (foto) {
      const boa = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/
      if (!boa.test(foto.p) || !boa.test(foto.g)) throw falha('Essa foto não abriu. Envie em JPG, PNG ou WebP.')
      if (foto.p.length > CELULA || foto.g.length > CELULA * 5) throw falha('A foto ficou pesada demais. Tente outra.')
      nova.p = foto.p
      for (let i = 0; i < 5; i++) nova['g' + (i + 1)] = foto.g.slice(i * CELULA, (i + 1) * CELULA)
    }
    if (velha) b.alterar('Fotos', velha, nova); else if (foto) b.incluir('Fotos', nova)
    b.alterar('Materiais', x, { foto: foto ? String(amb.agora()) : '' })
  }
  return fichas(amb)
}

const naoNegativo = (v, nome) => { const n = Number(v); if (!Number.isFinite(n) || n < 0) throw falha(`Confira o campo ${nome}.`); return n }

/** Cria ou atualiza um material. Em "saldos" vai a contagem física de cada campanha. */
function admMaterial(amb, d) {
  const b = amb.banco
  let m = d.codigo && b.t('Materiais').find((x) => x.codigo === d.codigo)
  if (d.codigo && !m) throw falha('Material não encontrado.')
  const nome = texto(d.nome ?? (m && m.nome))
  if (!nome) throw falha('Escreva o nome do material.')
  const novo = !m
  if (!m) m = b.incluir('Materiais', materialNovo(amb, codigoLivre(amb, nome), nome))
  const n = d.caixa === undefined ? undefined : naoNegativo(d.caixa, 'unidades por caixa')
  if (n !== undefined && (!Number.isInteger(n) || n > 5000)) throw falha('Confira quantas unidades vêm em cada caixa.')
  // o que veio nesta tela estava em caixas: passa tudo para unidades junto com o que já estava gravado
  const vira = n >= 1 && contaPacote(d.medida ?? m.medida) && (novo || contaPacote(m.medida)) ? n : 1
  if (n !== undefined) embalar(amb, m, n, d.medida)
  const muda = { nome }
  for (const c of ['marca', 'categoria', 'dimensoes']) if (d[c] !== undefined) muda[c] = texto(d[c], 60)
  if (d.medida !== undefined && !m.caixa) muda.medida = medidaDe(d.medida)
  for (const c of ['pier', 'sap']) if (d[c] !== undefined) muda[c] = texto(d[c], 30)
  if (d.observacoes !== undefined) muda.observacoes = texto(d.observacoes, 300)
  if (d.custo !== undefined) muda.custo = vira > 1 ? miudo(naoNegativo(d.custo, 'custo') / vira) : miudo(naoNegativo(d.custo, 'custo'))
  for (const c of ['minimo', 'limite']) if (d[c] !== undefined) muda[c] = Math.floor(naoNegativo(d[c], c === 'minimo' ? 'estoque mínimo' : 'limite por pedido')) * vira
  if (d.multiplo !== undefined) muda.multiplo = Math.max(1, Math.floor(naoNegativo(d.multiplo, 'múltiplo')))
  if (d.ativo !== undefined) muda.ativo = !!d.ativo
  b.alterar('Materiais', m, muda)
  for (const s of d.saldos || []) contar(amb, m.codigo, texto(s.campanha, 60) || 'Geral', naoNegativo(s.total, 'quantidade') * vira, texto(d.motivo, 200) || 'Ajuste no site')
  return fichas(amb)
}
const miudo = (n) => Math.round(n * 1e4) / 1e4
/** Diz quantas unidades vêm na caixa. Se o material era contado em caixa, o estoque e os pedidos dele passam para unidades. */
function embalar(amb, m, n, medida) {
  const b = amb.banco, era = medidaDe(m.medida) || 'Unidade', embalagem = contaPacote(medida) ? medidaDe(medida) : contaPacote(era) ? era : m.embalagem || 'Caixa'
  // apagar o número só deixa de oferecer a caixa: o que já virou unidade continua em unidade
  if (!n) { if (m.caixa) b.alterar('Materiais', m, { caixa: 1 }); return }
  const converte = contaPacote(era) && !(medida !== undefined && !contaPacote(medida))
  if (converte && n > 1) {
    const vezes = (s) => JSON.stringify(origemDe(s).map((o) => ({ ...o, quantidade: o.quantidade * n })))
    for (const s of b.t('Estoque').filter((x) => x.codigo === m.codigo)) {
      const total = (s.total || 0) * n
      if (total) movimento(amb, 'Ajuste', m.codigo, s.campanha, total - s.total, '', `Passou de ${era.toLowerCase()} para unidade: ${n} em cada`)
      b.alterar('Estoque', s, { total, reservado: (s.reservado || 0) * n })
    }
    for (const s of b.t('Saidas').filter((x) => x.codigo === m.codigo)) {
      if (s.pedido && mesmaMedida(s.medida, era)) b.alterar('Saidas', s, { quantidade: s.quantidade * n, custo: miudo((s.custo || 0) / n), origem: vezes(s), medida: 'Unidade', por: n, embalagem })
      else if (!s.pedido && origemDe(s).length) b.alterar('Saidas', s, { origem: vezes(s) })
    }
    const canais = lerCanais(m.canais)
    b.alterar('Materiais', m, { custo: miudo((m.custo || 0) / n), minimo: (m.minimo || 0) * n, limite: (m.limite || 0) * n, multiplo: m.multiplo > 1 ? m.multiplo * n : 1, canais: m.canais ? JSON.stringify(Object.fromEntries(Object.keys(canais).map((c) => [c, canais[c] * n]))) : '' })
  }
  b.alterar('Materiais', m, { caixa: n, embalagem, medida: 'Unidade' })
}
function contar(amb, codigo, campanha, valor, motivo) {
  const b = amb.banco, total = naoNegativo(valor, 'quantidade'), s = b.t('Estoque').find((x) => x.codigo === codigo && x.campanha === campanha)
  if (!Number.isInteger(total)) throw falha('A quantidade em estoque tem que ser um número inteiro.')
  if (s && total < (s.reservado || 0)) throw falha(`Há ${s.reservado} unidades reservadas em pedidos abertos. O total não pode ficar abaixo disso.`)
  const antes = s ? s.total || 0 : 0
  if (s) b.alterar('Estoque', s, { total }); else b.incluir('Estoque', { codigo, campanha, total, reservado: 0 })
  if (total !== antes) movimento(amb, total > antes ? 'Entrada' : 'Ajuste', codigo, campanha, total - antes, '', motivo)
}
const materialNovo = (amb, codigo, nome) => ({ codigo, nome, marca: '', categoria: '', dimensoes: '', observacoes: '', custo: 0, minimo: 0, multiplo: 1, limite: 0, novo: false, mostrar: false, ativo: false, foto: '', criado_em: new Date(amb.agora()).toISOString(), medida: '', canais: '', pier: '', sap: '', caixa: 0, embalagem: '' })
function codigoLivre(amb, nome) {
  const pre = (chaveNome(nome).replace(/[^a-z]/g, '').slice(0, 2) || 'mt').toUpperCase(), usados = new Set(amb.banco.t('Materiais').map((x) => x.codigo))
  let n = 1001
  while (usados.has(`${pre}-${n}`)) n++
  return `${pre}-${n}`
}

/* ---------- planilhas que entram ---------- */

/** Grava uma planilha já lida e conferida pela tela. Repetir a mesma planilha não duplica nada. */
function admImportar(amb, { tipo, linhas }) {
  if (!tem(IMPORTA, tipo)) throw falha('Tipo de planilha desconhecido.')
  if (!Array.isArray(linhas) || !linhas.length) throw falha('A planilha não tem nenhuma linha para importar.')
  if (linhas.length > 45000) throw falha('A planilha tem linhas demais. Envie só as colunas e linhas em uso.')
  return IMPORTA[tipo](amb, linhas)
}
function semRepetir(linhas, chave) { const m = new Map(); linhas.forEach((l) => { const k = chave(l); if (k) m.set(k, l) }); return [...m.values()] }

const IMPORTA = {
  // hierarquia e clientes: a planilha nova substitui a antiga por inteiro
  hierarquia(amb, linhas) {
    const pins = new Map(amb.banco.t('Hierarquia').map((h) => [chaveCodigo(h.setor), h]))
    const nova = semRepetir(linhas, (l) => (texto(l.vendedor) ? chaveCodigo(l.setor) : '')).map((l) => {
      const setor = texto(l.setor, 30), vendedor = texto(l.vendedor), velho = pins.get(chaveCodigo(setor))
      // o PIN continua o mesmo só se a pessoa continua no setor
      return { setor, vendedor, mesa: texto(l.mesa, 60), pin: texto(l.pin, 12) || (velho && chaveNome(velho.vendedor) === chaveNome(vendedor) ? velho.pin : ''), ativo: true }
    })
    if (!nova.length) throw falha('Nenhuma linha tem setor e nome do vendedor.')
    amb.banco.trocar('Hierarquia', nova)
    return { gravadas: nova.length }
  },
  clientes(amb, linhas) {
    const nova = semRepetir(linhas, (l) => (texto(l.fantasia) || texto(l.nome) ? chaveCodigo(l.codigo) : '')).map((l) => ({ codigo: texto(l.codigo, 30), fantasia: texto(l.fantasia) || texto(l.nome), nome: texto(l.nome), canal: texto(l.canal, 60), setor: texto(l.setor, 30) }))
    if (!nova.length) throw falha('Nenhuma linha tem código e nome do cliente.')
    amb.banco.trocar('Clientes', nova)
    return { gravadas: nova.length }
  },
  // materiais: atualiza os que já existem (por código ou nome) e cria os que faltam
  materiais(amb, linhas) {
    // o mesmo material contado em caixa e em unidade vira dois, porque não dá para somar
    const porNome = new Map(), chave = (nome, marca, medida) => chaveMaterial(semSufixo(nome), marca) + '|' + (medidaDe(medida) || 'Unidade')
    const indexar = (x) => porNome.set(chave(x.nome, x.marca, x.caixa ? x.embalagem : x.medida), x)
    const b = amb.banco, porCodigo = new Map(), nomes = new Set(b.t('Materiais').map((x) => chaveMaterial(x.nome, x.marca))), soma = new Map(), codigos = new Set(b.t('Materiais').map((x) => x.codigo))
    b.t('Materiais').forEach((x) => { porCodigo.set(chaveCodigo(x.codigo), x); if (x.pier) porCodigo.set(chaveCodigo(x.pier), x); indexar(x) })
    // o que já virou unidade também atende pela unidade, se não houver outro com esse nome
    b.t('Materiais').forEach((x) => { const c = chave(x.nome, x.marca, 'Unidade'); if (x.caixa && !porNome.has(c)) porNome.set(c, x) })
    let novos = 0
    for (const l of linhas) {
      const k = chaveCodigo(l.codigo), medida = medidaDe(l.medida)
      let nome = texto(l.nome), m = (k && porCodigo.get(k)) || (!k && porNome.get(chave(nome, l.marca, medida)))
      if (!m) {
        if (!nome) continue
        if (!k && nomes.has(chaveMaterial(nome, l.marca))) nome = `${nome} (${(medida || 'unidade').toLowerCase()})`
        m = b.incluir('Materiais', materialNovo(amb, k ? texto(l.codigo, 30) : codigoLivre(amb, nome), nome)); novos++
        codigos.add(m.codigo); porCodigo.set(chaveCodigo(m.codigo), m); porNome.set(chave(nome, l.marca, medida), m); nomes.add(chaveMaterial(nome, l.marca))
      }
      // achado pelo nome, fica o nome que já está no site
      const muda = nome && (k || !m.nome) ? { nome } : {}
      if (medida && !m.caixa) muda.medida = medida
      for (const c of ['marca', 'categoria', 'dimensoes']) if (texto(l[c])) muda[c] = texto(l[c], 60)
      for (const c of ['pier', 'sap']) if (texto(l[c])) muda[c] = texto(l[c], 30)
      if (l.custo !== undefined && l.custo !== '') muda.custo = centavos(naoNegativo(l.custo, `custo de ${nome}`))
      b.alterar('Materiais', m, muda)
      if (l.quantidade !== undefined && l.quantidade !== '') {
        // o mesmo material em duas linhas soma
        const camp = texto(l.campanha, 60) || (b.t('Estoque').find((s) => s.codigo === m.codigo) || { campanha: 'Geral' }).campanha, x = m.codigo + '|' + camp
        soma.set(x, { m, camp, total: (soma.get(x) ? soma.get(x).total : 0) + naoNegativo(l.quantidade, `quantidade de ${m.nome}`) * fatorDe(m, medida) })
      }
    }
    for (const s of soma.values()) { try { contar(amb, s.m.codigo, s.camp, s.total, 'Contagem importada') } catch (e) { throw e.publico ? falha(`${s.m.nome}: ${e.message}`) : e } }
    return { gravadas: linhas.length, novos }
  },
  // só preenche os códigos da empresa no que já existe: não cria material nem mexe no estoque
  codigos(amb, linhas) {
    const b = amb.banco, porNome = new Map(), faltou = []
    b.t('Materiais').forEach((x) => { const c = chaveMaterial(semSufixo(x.nome), x.marca); porNome.set(c, [...(porNome.get(c) || []), x]) })
    let gravadas = 0
    for (const l of linhas) {
      const nome = texto(l.nome), muda = {}
      for (const c of ['pier', 'sap']) if (texto(l[c])) muda[c] = texto(l[c], 30)
      if (!nome || !Object.keys(muda).length) continue
      const l2 = porNome.get(chaveMaterial(nome, l.marca)) || [], m = l2.length > 1 ? l2.find((x) => mesmaMedida(x.caixa ? x.embalagem : x.medida, l.medida)) || l2.find((x) => mesmaMedida(x.medida, l.medida)) : l2[0]
      if (m) { b.alterar('Materiais', m, muda); gravadas++ } else faltou.push(nome)
    }
    return { gravadas, faltou }
  },
  // histórico de saída: só registra o que foi para cada PDV, sem mexer no estoque contado
  saidas(amb, linhas) {
    const b = amb.banco, porCodigo = new Map(), porNome = new Map(), base = new Map(), vez = new Map(), agora = new Date(amb.agora()).toISOString()
    b.t('Materiais').forEach((x) => { porCodigo.set(chaveCodigo(x.codigo), x); if (x.pier) porCodigo.set(chaveCodigo(x.pier), x); const c = chaveMaterial(semSufixo(x.nome), x.marca); if (!porNome.has(c) || medidaDe(x.medida) === 'Unidade') porNome.set(c, x) })
    b.t('Clientes').forEach((c) => base.set(chaveCodigo(c.codigo), c))
    const antigas = new Map(b.t('Saidas').map((s) => [s.id, s])), junto = []
    let gravadas = 0, jaNoSite = 0
    for (const l of linhas) {
      const k = chaveCodigo(l.pdv), marcaDele = texto(l.marca, 40), escrito = texto(l.material), m = porCodigo.get(chaveCodigo(l.codigo)) || porNome.get(chaveMaterial(escrito, marcaDele))
      // sem PDV é uso interno: brinde, evento, incentivo
      const quem = texto(l.fantasia) || texto(l.cliente) || (texto(l.vendedor) ? 'Interno: ' + texto(l.vendedor) : '')
      if ((!k && !quem) || (!escrito && !m)) continue
      const material = m ? m.nome : chaveMaterial(escrito) === chaveMaterial(escrito, marcaDele) ? escrito : `${escrito} ${marcaDele}`
      const quantidade = naoNegativo(l.quantidade || 1, `quantidade de ${material}`), c = base.get(k), data = DIA.test(l.data || '') ? l.data : '', pedidoEm = DIA.test(l.pedidoEm || '') ? l.pedidoEm : ''
      // a mesma linha ganha sempre o mesmo número, mesmo quando a data ou a situação muda depois
      const marca = [k || chaveNome(quem), chaveMaterial(escrito, marcaDele) || m.codigo, pedidoEm || quantidade].join('|'), n = (vez.get(marca) || 0) + 1
      vez.set(marca, n)
      const custo = m ? m.custo || 0 : 0
      const linha = {
        id: 'H|' + marca + '|' + n, pedido: '', situacao: DA_PLANILHA.includes(l.situacao) ? l.situacao : data ? 'Entregue' : 'Aguardando estoque', data,
        setor: texto(l.setor, 30), vendedor: texto(l.vendedor), mesa: '', pdv: texto(l.pdv, 30), fantasia: texto(l.fantasia) || (c ? c.fantasia : quem), cliente: c ? c.nome : texto(l.cliente), canal: c ? c.canal : texto(l.canal, 60),
        codigo: m ? m.codigo : '', material, quantidade, custo, medida: medidaDe(l.medida), nota: texto(l.nota, 400), carro: texto(l.carro, 20).replace(/^-$/, ''), motorista: texto(l.motorista, 60), pier: /^s/i.test(texto(l.pier)), valor: l.valor !== undefined && l.valor !== '' ? centavos(naoNegativo(l.valor, 'valor')) : centavos(quantidade * custo), origem: '', criado_em: pedidoEm ? pedidoEm + 'T12:00:00.000Z' : agora,
      }
      const velha = antigas.get(linha.id)
      // o que já foi mexido no site vale mais que a planilha
      if (velha && velha.origem) { jaNoSite++; continue }
      if (velha) b.alterar('Saidas', velha, pedidoEm ? linha : { ...linha, criado_em: velha.criado_em }); else junto.push(linha)
      gravadas++
    }
    if (!gravadas && !jaNoSite) throw falha('Nenhuma linha tem PDV e material.')
    junto.forEach((l) => b.incluir('Saidas', l))
    return { gravadas, novos: junto.length }
  },
}

/* ---------- Google: planilha, sessões e menu ---------- */

function doGet() { return saida_({ ok: true, app: 'estoque-trade', recado: 'O servidor do Estoque Trade está no ar.' }); }
/** Sobe quando o código passa a usar uma coluna nova: as abas se ajustam sozinhas na primeira chamada. */
const VERSAO_ABAS = '4';
const SITE = 'https://thithivlogs.github.io/meu-planejamento/trade/';
function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_e) { return saida_({ ok: false, erro: 'Pedido inválido.' }); }
  atualizarAbas_();
  if (ESCREVE.indexOf(req.acao) < 0) return saida_(atender(ambiente_(), req));
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(20000)) return saida_({ ok: false, interno: true, erro: 'Muita gente pedindo ao mesmo tempo. Tente de novo em instantes.' });
  // o ambiente nasce depois da trava, para ler o estoque já com o pedido anterior
  const fila = [];
  let r;
  try { r = atender(ambiente_(fila), req); SpreadsheetApp.flush(); } finally { trava.releaseLock(); }
  // o email sai depois de o pedido estar gravado e a fila livre: se ele falhar, o pedido continua valendo
  if (r.ok) fila.forEach((m) => { if (aviso_().ligado) entregar_(m); });
  return saida_(r);
}

/* ---------- aviso por email ---------- */

function aviso_() {
  const props = PropertiesService.getScriptProperties(), ler = (k) => { try { return JSON.parse(props.getProperty(k) || '{}'); } catch (_e) { return {}; } }, c = ler('AVISO');
  return { para: c.para || [], ligado: c.ligado === true, ultimo: ler('AVISO_ULTIMO') };
}
/** Manda e anota como foi. Devolve o erro já explicado, ou vazio. Nunca derruba quem chamou. */
function entregar_(m) {
  let erro = '';
  try {
    const link = SITE + '#' + m.rota, para = aviso_().para;
    MailApp.sendEmail({
      to: para.join(','), subject: m.assunto, name: 'Estoque Trade', body: m.texto + '\n\nAbrir no site: ' + link,
      htmlBody: '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;text-align:left"><tr><td bgcolor="#205527" style="padding:14px 24px;font:bold 16px Arial,sans-serif;color:#ffffff">Estoque Trade</td></tr><tr><td style="padding:24px">' + m.html + '<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:22px"><tr><td bgcolor="#205527" style="padding:13px 22px"><a href="' + link + '" style="font:bold 15px Arial,sans-serif;color:#ffffff;text-decoration:none">Abrir no site</a></td></tr></table></td></tr></table></td></tr></table>',
    });
  } catch (e) {
    console.error(e && e.stack ? e.stack : String(e));
    const t = String((e && e.message) || e);
    erro = /permiss|autoriz|authoriz/i.test(t) ? 'O Google ainda não deixou o site mandar email. No Apps Script, escolha "autorizarEmail" e clique em Executar.' : /too many|limit|vezes|quota/i.test(t) ? 'O Gmail chegou no limite de avisos de hoje. Amanhã volta sozinho.' : 'O Google não conseguiu mandar o email. Confira os endereços e teste de novo.';
  }
  try { PropertiesService.getScriptProperties().setProperty('AVISO_ULTIMO', JSON.stringify({ quando: new Date().toISOString(), pedido: m.pedido, erro: erro })); } catch (_e) { /* só perde a anotação */ }
  return erro;
}
/** Rode uma vez pelo editor, antes de implantar: é aqui que o Google pede a permissão para mandar email. */
function autorizarEmail() { console.log('Email autorizado. Hoje ainda dá para mandar ' + MailApp.getRemainingDailyQuota() + ' avisos. Agora pode implantar.'); }
function atualizarAbas_() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SEGREDO') || props.getProperty('ABAS') === VERSAO_ABAS) return;
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(20000)) return;
  try { if (props.getProperty('ABAS') !== VERSAO_ABAS) { preparar_(); SpreadsheetApp.flush(); } } finally { trava.releaseLock(); }
}
function saida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function ambiente_(fila) {
  const props = PropertiesService.getScriptProperties(), cache = CacheService.getScriptCache(), segredo = props.getProperty('SEGREDO');
  if (!segredo) throw new Error('Rode "Preparar planilha" no menu Estoque Trade.');
  return {
    banco: banco_(),
    agora: () => Date.now(),
    hoje: () => Utilities.formatDate(new Date(), 'America/Belem', 'yyyy-MM-dd'),
    assinar: (t) => Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(t, segredo, Utilities.Charset.UTF_8)).replace(/=+$/, ''),
    marcaAdmin: () => props.getProperty('SENHA') || '',
    senhaConfere: (s) => resumo_(s) === props.getProperty('SENHA'),
    tentativas: (k) => Number(cache.get('erro:' + k)) || 0,
    errou: (k, seg) => { cache.put('erro:' + k, String((Number(cache.get('erro:' + k)) || 0) + 1), seg); Utilities.sleep(500); },
    avisar: (m) => { if (fila) fila.push(m); },
    aviso: { ler: aviso_, gravar: (c) => props.setProperty('AVISO', JSON.stringify(c)), enviar: entregar_ },
    registrar: (e) => console.error(e && e.stack ? e.stack : String(e)),
  };
}
/** A senha nunca é guardada: fica só um resumo que não dá para desfazer. */
function resumo_(senha) {
  const sal = PropertiesService.getScriptProperties().getProperty('SEGREDO');
  let r = senha;
  for (let i = 0; i < 300; i++) r = Utilities.base64Encode(Utilities.computeHmacSha256Signature(r, sal, Utilities.Charset.UTF_8));
  return r;
}

/** Lê cada aba uma vez por chamada e grava no fim só o que mudou. */
function banco_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), abas = {};
  const abrir = (nome) => {
    if (abas[nome]) return abas[nome];
    const folha = ss.getSheetByName(nome);
    if (!folha) throw new Error('Falta a aba ' + nome);
    const tipos = ABAS[nome], valores = folha.getDataRange().getValues(), cab = valores[0].map((c) => String(c).trim().toLowerCase());
    Object.keys(tipos).forEach((c) => { if (cab.indexOf(c) < 0) throw new Error('Falta a coluna ' + c + ' na aba ' + nome); });
    const linhas = [], onde = new Map();
    for (let i = 1; i < valores.length; i++) {
      if (valores[i].every((v) => v === '')) continue;
      const o = {};
      cab.forEach((c, j) => { if (c in tipos) o[c] = ler_(valores[i][j], tipos[c]); });
      linhas.push(o); onde.set(o, i + 1);
    }
    return (abas[nome] = { folha, cab, linhas, onde, novas: [], mudadas: new Set(), trocada: false, fim: folha.getLastRow() });
  };
  const formar = (a, nome, o) => a.cab.map((c) => (c in ABAS[nome] ? escrever_(o[c]) : ''));
  return {
    t: (nome) => abrir(nome).linhas,
    incluir: (nome, o) => { const a = abrir(nome); a.linhas.push(o); a.novas.push(o); return o; },
    alterar: (nome, o, muda) => {
      const a = abrir(nome);
      let igual = true;
      Object.keys(muda).forEach((c) => { if (o[c] !== muda[c]) { o[c] = muda[c]; igual = false; } });
      if (!igual && a.onde.has(o)) a.mudadas.add(o);
    },
    trocar: (nome, linhas) => { const a = abrir(nome); a.linhas = linhas; a.trocada = true; },
    gravar: () => {
      Object.keys(abas).forEach((nome) => {
        const a = abas[nome], w = a.cab.length;
        const bloco = (lin, dados) => {
          if (lin + dados.length - 1 > a.folha.getMaxRows()) a.folha.insertRowsAfter(a.folha.getMaxRows(), lin + dados.length - 1 - a.folha.getMaxRows());
          const area = a.folha.getRange(lin, 1, dados.length, w);
          area.setNumberFormats(dados.map(() => a.cab.map((c) => (ABAS[nome][c] === '' ? '@' : 'General')))); area.setValues(dados);
        };
        if (a.trocada) {
          if (a.linhas.length) bloco(2, a.linhas.map((o) => formar(a, nome, o)));
          if (a.fim > a.linhas.length + 1) a.folha.getRange(a.linhas.length + 2, 1, a.fim - a.linhas.length - 1, w).clearContent();
          return;
        }
        a.mudadas.forEach((o) => bloco(a.onde.get(o), [formar(a, nome, o)]));
        if (a.novas.length) bloco(a.fim + 1, a.novas.map((o) => formar(a, nome, o)));
      });
    },
  };
}
function ler_(v, tipo) {
  if (tipo === 'n') return Number(v) || 0;
  if (tipo === 'b') return v === '' ? undefined : v === true || /^(true|verdadeiro|sim|s|1)$/i.test(String(v));
  if (v instanceof Date) return Utilities.formatDate(v, 'America/Belem', 'yyyy-MM-dd');
  // tira o apóstrofo de proteção posto por escrever_
  return String(v).trim().replace(/^'(?=[=+\-@])/, '');
}
/** Texto que começa com = + - @ vira texto mesmo, nunca fórmula. */
function escrever_(v) { return v === undefined || v === null ? '' : typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }

/* ---------- menu na planilha ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Estoque Trade').addItem('1. Preparar planilha', 'prepararPlanilha').addItem('2. Definir senha do administrador', 'definirSenha').addToUi();
}
/** Cria as abas que faltam. Pode rodar de novo: não apaga nada. */
function prepararPlanilha() {
  preparar_();
  SpreadsheetApp.getActiveSpreadsheet().toast('Abas prontas. Agora defina a senha do administrador.', 'Estoque Trade');
}
function preparar_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SEGREDO')) props.setProperty('SEGREDO', Utilities.getUuid() + Utilities.getUuid());
  Object.keys(ABAS).forEach((nome) => {
    const cols = Object.keys(ABAS[nome]);
    let f = ss.getSheetByName(nome);
    if (!f) {
      f = ss.insertSheet(nome);
      f.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#14502a').setFontColor('#ffffff');
      f.setFrozenRows(1);
      cols.forEach((c, i) => { if (ABAS[nome][c] === '') f.getRange(2, i + 1, f.getMaxRows() - 1, 1).setNumberFormat('@'); });
      return;
    }
    const cab = f.getRange(1, 1, 1, Math.max(1, f.getLastColumn())).getValues()[0].map((c) => String(c).trim().toLowerCase());
    cols.filter((c) => cab.indexOf(c) < 0).forEach((c, i) => f.getRange(1, cab.length + 1 + i).setValue(c).setFontWeight('bold').setBackground('#14502a').setFontColor('#ffffff'));
  });
  const fotos = ss.getSheetByName('Fotos'); if (fotos) fotos.hideSheet();
  props.setProperty('ABAS', VERSAO_ABAS);
}
function definirSenha() {
  const ui = SpreadsheetApp.getUi();
  if (!PropertiesService.getScriptProperties().getProperty('SEGREDO')) prepararPlanilha();
  const r = ui.prompt('Senha do administrador', 'Digite a senha (pelo menos 8 caracteres):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const s = r.getResponseText();
  if (s.length < 8) return ui.alert('A senha precisa de pelo menos 8 caracteres.');
  PropertiesService.getScriptProperties().setProperty('SENHA', resumo_(s));
  ui.alert('Senha salva. Quem estava dentro como administrador precisa entrar de novo.');
}
