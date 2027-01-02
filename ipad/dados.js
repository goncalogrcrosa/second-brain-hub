/* ---------- Hub do iPad: dados e cálculos ----------
   Lê os ficheiros do second brain pela ponte (ponte.js) e faz todas as contas. Não desenha nada.
   As regras (rumo às notas, pendentes por aula, saldo) são as mesmas do hub do PC. */
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
const r2 = x => Math.round(x * 100) / 100;
const eur = v => v == null ? '–' : v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0').replace('-', '−') + '\u00a0€';
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_L = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const maiuscula = s => s.replace(/^./, c => c.toUpperCase());
const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

/* Datas: sempre 'AAAA-MM-DD' na hora do iPad. Horas: minutos desde a meia-noite desse dia */
const dia = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dd = s => new Date(s.slice(0, 10) + 'T12:00');
const mais = (s, n) => { const d = dd(s); d.setDate(d.getDate() + n); return dia(d); };
const difDias = (a, b) => Math.round((dd(b) - dd(a)) / 864e5);
const segDe = s => mais(s, -((dd(s).getDay() + 6) % 7));
const hojeC = () => dia(new Date());
// Até às 4:00 ainda é "hoje" o dia que passou (fecho, refeições, dia mostrado)
const hojeS = () => { const d = new Date(); if (d.getHours() < 4) d.setDate(d.getDate() - 1); return dia(d); };
const agoraMin = () => { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return d.getHours() < 4 ? m + 1440 : m; };
const agoraTxt = () => { const d = new Date(); return `${dia(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const min = s => { const [a, b] = String(s).split(':').map(Number); return a * 60 + b; };
const hm = m => `${Math.floor(m / 60) % 24}:${pad(Math.round(m) % 60)}`;
const dura = m => { m = Math.round(m); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + pad(m % 60) : ''}`; };
const curta = s => `${+s.slice(8, 10)} ${MESES[+s.slice(5, 7) - 1]}`;
function quando(ds) { const n = difDias(hojeS(), ds); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n > 1 && n < 7 ? DIAS[dd(ds).getDay()] : `${DIAS[dd(ds).getDay()].slice(0, 3)}, ${curta(ds)}`; }

/* ---------- Ler ---------- */
const SEM_BOM = t => t.replace(/^\uFEFF/, '');
const FICH = {
  sono: 'dados/whoop/sono.csv', rec: 'dados/whoop/recuperacao.csv', treinos: 'dados/whoop/treinos.csv', corpoW: 'dados/whoop/corpo.csv', estado: 'dados/whoop/estado.md', whoopHoje: 'dados/whoop/hoje.md',
  gin: 'dados/corpo/ginasio.json', alim: 'dados/corpo/alimentacao.json', cp: 'dados/cp.json', tarefas: 'dados/tarefas.json', planos: 'dados/planos.json',
  fin: 'dados/financas/resumo.json', movs: 'dados/financas/movimentos.csv', saldoBase: 'dados/financas/saldo-base.json', cash: 'dados/financas/cash.json', previsto: 'dados/financas/previsto.json', subs: 'wiki/financas/subscricoes.md',
  agenda: 'dados/agenda.json', escola: 'dados/escola.json', entregas: 'wiki/escola/entregas.md', horario: 'wiki/escola/horario.md', avisos: 'wiki/escola/avisos.md',
  semana: 'wiki/eu/semana-tipo.md', transportes: 'wiki/eu/transportes.md', tertulia: 'wiki/mente/tertulia.md', agora: 'memoria/agora.md',
};
let D = {}, aGravar = 0, leituraN = 0;
async function ler(p) { const r = await fetch('/api/ficheiro?p=' + encodeURIComponent(p), { cache: 'no-store' }).catch(() => null); return r && r.ok ? SEM_BOM(await r.text()).replace(/\r\n/g, '\n') : null; }
async function carregar() {
  if (aGravar) return;
  const eu = ++leituraN, h = hojeS(), o = mais(h, -1);
  const f = { ...FICH, diarioHoje: `memoria/diario/${h}.md`, fechoHoje: `raw/hub/fecho-${h}.md`, diarioOntem: `memoria/diario/${o}.md`, fechoOntem: `raw/hub/fecho-${o}.md` };
  const ks = Object.keys(f), vs = await Promise.all(ks.map(k => ler(f[k])));
  // Uma gravação começou entretanto, ou já há uma leitura mais nova: esta já não serve
  if (aGravar || eu !== leituraN) return;
  const n = {}; ks.forEach((k, i) => { n[k] = vs[i]; });
  const mudou = ks.some(k => n[k] !== D[k]); D = n; D.pronto = true;
  if (mudou) { memo.clear(); desenhar(); }
}
window.carregar = carregar;   // a ponte chama-o quando chega algo novo
const memo = new Map();       // contas feitas uma vez por cada versão dos dados
const uma = (k, fn) => { const c = k + '|' + hojeS(); if (!memo.has(c)) memo.set(c, fn()); return memo.get(c); };
const json = k => uma('j:' + k, () => { try { return D[k] ? JSON.parse(D[k]) : null; } catch { return null; } });
function partirCSV(l) { const o = []; let i = 0; while (i <= l.length) { if (l[i] === '"') { let j = i + 1, s = ''; while (j < l.length) { if (l[j] === '"') { if (l[j + 1] === '"') { s += '"'; j += 2; continue; } break; } s += l[j++]; } o.push(s); i = j + 2; } else { let j = l.indexOf(',', i); if (j < 0) j = l.length; o.push(l.slice(i, j)); i = j + 1; } } return o; }
const csv = k => uma('c:' + k, () => { if (!D[k]) return []; const ls = D[k].trim().split('\n'), cab = partirCSV(ls[0]); return ls.slice(1).filter(Boolean).map(l => { const v = partirCSV(l); return Object.fromEntries(cab.map((c, i) => [c, v[i] ?? ''])); }); });
function seccao(md, t) { if (!md) return ''; const i = md.indexOf('\n## ' + t); if (i < 0) return ''; const r = md.slice(i + 4 + t.length), j = r.indexOf('\n## '); return j < 0 ? r : r.slice(0, j); }
const semEmoji = t => String(t).replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
const semLinks = t => String(t).replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, (m, a, b) => b.split('/').pop()).replace(/\*\*/g, '');

/* ---------- Gravar ----------
   A mudança aparece logo no ecrã; por trás lê-se a versão mais recente, aplica-se a mesma mudança e grava-se.
   Por isso fn tem de dar o mesmo resultado se correr duas vezes (pôr um valor, nunca "somar mais um"). */
const ROTAS = { escola: ['/api/escola', 2], gin: ['/api/corpo?f=ginasio', 1], alim: ['/api/corpo?f=alimentacao', 1], cp: ['/api/corpo?f=cp', 1], tarefas: ['/api/tarefas', 1], planos: ['/api/planos', 1], previsto: ['/api/previsto', 1] };
const VAZIO = { gin: { versao: 1, treinos: [] }, alim: { versao: 1, dias: {}, peso: [] }, cp: { versao: 1, passes: [] }, tarefas: { versao: 1, tarefas: [] }, planos: { versao: 1, semana: {}, dias: {} }, previsto: { versao: 1, itens: [] } };
const post = async (url, corpo, tipo) => { const r = await fetch(url, { method: 'POST', body: tipo ? corpo : JSON.stringify(corpo || {}) }); if (!r.ok) throw new Error(await r.text()); return r.json(); };
let vez = Promise.resolve();
async function gravar(k, fn) {
  const [rota, n] = ROTAS[k];
  const aplicar = t => { const d = t ? JSON.parse(t) : VAZIO[k] && structuredClone(VAZIO[k]); if (!d) throw new Error('não consegui ler os dados'); fn(d); if (k === 'escola') d.atualizado = agoraTxt().replace(' ', 'T') + ':00'; return JSON.stringify(d, null, n) + (n === 2 ? '\n' : ''); };
  aGravar++;
  try {
    D[k] = aplicar(D[k]); memo.clear(); desenhar();
    let envio;
    vez = vez.then(async () => { const t = aplicar(await ler(FICH[k])); envio = post(rota, t, 'texto'); envio.catch(() => {}); });
    const esta = vez; vez = vez.catch(() => {});
    await esta; await envio;
  } catch (e) { aGravar--; await carregar(); aGravar++; throw e; }
  finally { aGravar--; }
}
async function enviar(url, corpo) { aGravar++; try { return await post(url, corpo); } finally { aGravar--; await carregar(); } }
const captura = txt => post('/api/tertulia?f=captura', `---\ntipo: captura\nenviado: ${agoraTxt()}\norigem: hub-ipad\n---\n\n${txt}\n`, 'texto');
const guardados = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const guardarId = (k, id) => localStorage.setItem(k, JSON.stringify([...guardados(k).filter(x => x !== id), id].slice(-200)));
const novoId = l => l + Date.now().toString(36);

/* ---------- Escola ---------- */
const curtaD = d => String(d).trim().replace(/-A$/, '');
const docEsc = () => uma('esc', () => { const e = json('escola') || {}; return { ...e, periodos: e.periodos || [], disciplinas: e.disciplinas || [], avaliacoes: e.avaliacoes || [], avaliacoes_sem_data: e.avaliacoes_sem_data || [], pausas: e.pausas || [], pendentes: e.pendentes || [] }; });
const discPor = id => docEsc().disciplinas.find(d => d.id === id || curtaD(d.id) === curtaD(id));
const nomeD = id => (discPor(id) || {}).nome || id;
function feriados(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), q = h + l - 7 * m + 114;
  const p = `${ano}-${pad(Math.floor(q / 31))}-${pad(q % 31 + 1)}`;
  return new Set([...['01-01', '04-25', '05-01', '06-10', '08-15', '10-05', '11-01', '12-01', '12-08', '12-25'].map(x => `${ano}-${x}`), mais(p, -2), p, mais(p, 60)]);
}
const haAulas = ds => { const e = docEsc(), k = dd(ds).getDay(); return k > 0 && k < 6 && e.periodos.some(p => ds >= p.ini && ds <= p.fim) && !e.pausas.some(p => ds >= p.ini && ds <= p.fim) && !feriados(+ds.slice(0, 4)).has(ds); };
// Tabela de wiki/escola/horario.md: [{ini, fim, dias: [null | {disc, sala}]}]
const horario = () => uma('hor', () => (D.horario || '').split('\n').map(l => l.match(/^\|\s*(\d{1,2}:\d{2})[–-](\d{1,2}:\d{2})\s*\|(.+)\|\s*$/)).filter(Boolean)
  .map(m => ({ ini: m[1], fim: m[2], dias: m[3].split('|').slice(0, 5).map(c => { const x = c.trim().match(/^(\S+)\s*\((.+)\)$/); return x ? { disc: x[1], sala: x[2], opc: /^(Dúvidas|Apoio)/i.test(x[2]) } : null; }) })));
function aulasHorario(ds) { const k = dd(ds).getDay() - 1; return haAulas(ds) ? horario().filter(b => b.dias[k]).map(b => ({ ...b.dias[k], ini: min(b.ini), fim: min(b.fim) })) : []; }
const sala = s => /^S\d/.test(s || '') ? `Sala ${s.slice(1)}` : /^GIN/i.test(s || '') ? `Ginásio ${s.slice(3)}` : s || '';
function proximaAula(disc, ds, m) { for (let i = 0; i < 120; i++) { const d = mais(ds, i), a = aulasHorario(d).find(a => !a.opc && curtaD(a.disc) === curtaD(disc) && (i || a.fim > m)); if (a) return { ds: d, ...a }; } return null; }

const perDe = ds => { const e = docEsc(), p = e.periodos.filter(p => p.ini <= ds); return p.length ? p[p.length - 1].n : (e.periodos[0] || { n: 1 }).n; };
const avaliacoes = () => uma('avs', () => { const e = docEsc(); return [...e.avaliacoes.map(a => ({ ...a, per: perDe(a.data) })), ...e.avaliacoes_sem_data.map(a => ({ ...a, per: a.periodo, data: null }))].sort((a, b) => a.per - b.per || (a.data || '9').localeCompare(b.data || '9')); });
function partes(d, avs, per) {
  return (d.criterios || []).map(c => {
    const peso = p => per === 'ano' && c.peso_periodo ? c.peso_periodo[p] || 1 : 1;
    const v = avs.filter(a => a.nota != null && c.tipos.includes(a.tipo)).map(a => [+a.nota, peso(a.per)]);
    Object.entries(c.nota_periodo || {}).forEach(([p, n]) => { if (per === 'ano' || +p === per) v.push([n, peso(p)]); });
    const w = v.reduce((s, x) => s + x[1], 0); return { ...c, media: w ? v.reduce((s, x) => s + x[0] * x[1], 0) / w : null };
  });
}
function conhecida(d, avs, per) { const p = partes(d, avs, per).filter(x => x.media != null), w = p.reduce((s, x) => s + x.peso, 0); return w ? p.reduce((s, x) => s + x.peso * x.media, 0) / w : null; }
const notaT = v => v == null ? '–' : String(Math.round(v * 100) / 100).replace('.', ',');
const n1 = v => v == null ? '–' : (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
// Último período em que já saiu pelo menos metade das notas
const perComNotas = () => { const e = docEsc(), p = e.periodos.filter(p => e.disciplinas.filter(d => (d.periodos || {})[p.n] != null).length * 2 >= e.disciplinas.length); return p.length ? p[p.length - 1].n : null; };
// A média é uma reta em função da nota do próximo teste: dois pontos chegam para a resolver
function simular(d, alvo) {
  const avs = avaliacoes().filter(a => a.disc === d.id), e = docEsc(), h = hojeS(), atual = conhecida(d, avs, 'ano'); if (atual == null) return null;
  const p = (e.periodos.find(x => x.fim >= h) || e.periodos[e.periodos.length - 1]).n, com = x => conhecida(d, [...avs, { tipo: 'Teste', nota: x, per: p }], 'ano'), f0 = com(0), f20 = com(20);
  return { atual, max: f20, precisa: Math.ceil((alvo - f0) / ((f20 - f0) / 20) * 10 - 1e-6) / 10 };
}

/* ---------- Por fazer ---------- */
const titEnt = t => t.replace(/^\d+_/, '').replace(/ do 1\.º Período| 1\.º Período/i, '').replace(/\s*\((formulário|Direção de Turma)\)/i, '').trim();
const entregas = () => { const f = guardados('esc-feitos'); return seccao(D.entregas, 'Por fazer').split('\n').filter(l => /^- \[ \]/.test(l)).map(l => { const p = l.replace(/^- \[ \]\s*/, '').split(' · ').map(x => x.trim()), dt = p[0].slice(0, 10), h = p[0].slice(11); return { id: (l.match(/id:(\S+)/) || [])[1] || l, tipo: 'entrega', data: /^\d{4}-/.test(dt) ? dt : null, hora: /^\d/.test(h) ? h : '', disc: p[1] || '', bruto: p[2] || '', t: titEnt(p[2] || '') }; }).filter(x => !f.includes(x.id)); };
const avisosEsc = () => (D.avisos || '').split('\n').map(l => l.match(/^- (\d{4}-\d{2}-\d{2}) · ([^·]+) · ([^·]+) · (.+)$/)).filter(Boolean).map(m => ({ data: m[1], disc: m[2].trim(), tipo: m[3].trim(), txt: m[4].replace(/\s*·?\s*🔔\s*$/u, '').trim(), acao: /🔔/u.test(m[4]), id: (m[1] + m[2] + m[4].slice(0, 30)).replace(/\s+/g, ' ') }));
const docTar = () => { const d = json('tarefas') || {}; return { ...d, tarefas: d.tarefas || [] }; };
function estadoPasse(p) { const n = difDias(hojeS(), p.fim); return p.inicio && p.inicio > hojeS() ? { k: 'futuro', t: `Começa a ${curta(p.inicio)}` } : n < 0 ? { k: 'expirado', t: `Acabou a ${curta(p.fim)}` } : n <= 2 ? { k: 'renovar', t: n ? n === 1 ? 'Acaba amanhã' : 'Acaba daqui a 2 dias' : 'Acaba hoje' } : { k: 'ativo', t: `Válido até ${curta(p.fim)}` }; }
const passes = () => ((json('cp') || {}).passes || []).map((p, i) => ({ ...p, i, e: estadoPasse(p) }));

// A lista única do que há para fazer, por ordem de urgência. "marca": pode riscar-se com um toque
function porFazer() {
  const h = hojeS(), l = [];
  entregas().forEach(x => l.push({ ...x, s: curtaD(x.disc), marca: true }));
  docEsc().pendentes.filter(x => !x.feito).forEach(x => { const m = x.data <= h ? agoraMin() : 0, a = proximaAula(x.disc, x.data < h ? h : x.data, m); l.push({ id: x.id, tipo: 'lembrete', data: a ? a.ds : x.data, disc: x.disc, t: x.txt, s: `Para a aula de ${nomeD(x.disc)}`, marca: true }); });
  docTar().tarefas.filter(x => !x.feito).forEach(x => l.push({ id: x.id, tipo: 'tarefa', data: x.data || null, t: x.txt, s: '', marca: true }));
  docEsc().avaliacoes.filter(a => a.nota == null && a.data >= h && difDias(h, a.data) <= 14).forEach(a => l.push({ id: a.id, tipo: 'teste', data: a.data, disc: a.disc, t: `${a.tipo} de ${nomeD(a.disc)}`, s: a.titulo || '' }));
  passes().filter(p => p.e.k === 'renovar' || (p.e.k === 'expirado' && p.renova !== 'nao')).forEach(p => l.push({ id: 'passe' + p.i, tipo: 'passe', i: p.i, data: null, urgente: true, t: 'Renovar o passe', s: `${p.nome} · ${p.e.t}` }));
  const g = movimentos().filter(m => m.cat === 'por-classificar').length; if (g) l.push({ id: 'gastos', tipo: 'gastos', data: null, t: g === 1 ? '1 gasto por classificar' : `${g} gastos por classificar`, s: '' });
  const nota = x => x.data && x.data < h ? 0 : x.urgente ? 1 : x.data ? 2 : 3;
  return l.sort((a, b) => nota(a) - nota(b) || (a.data || '9').localeCompare(b.data || '9'));
}
// Avisos com 🔔 das últimas 2 semanas que o dono ainda não viu e que não sejam já uma entrega
const avisosPorVer = () => { const v = guardados('esc-vistos'), e = entregas(); return avisosEsc().filter(a => a.acao && a.data >= mais(hojeS(), -14) && !v.includes(a.id) && !e.some(t => curtaD(t.disc) === curtaD(a.disc) && a.txt.toLowerCase().includes(t.t.toLowerCase()))); };

/* ---------- O dia ----------
   Junta agenda, horário (salas) e a semana-tipo (saída, autocarros, casa) numa lista por horas.
   tipo: aula, ginasio, viagem, livre, rotina, outro */
function linhaSemana(nome, ds) { const l = (D.semana || '').split('\n').find(l => l.startsWith('| ' + nome)); return l ? (l.split('|')[dd(ds).getDay() + 1] || '') : ''; }
const horas = t => [...String(t).matchAll(/(\d{1,2}:\d{2})/g)].map(m => min(m[1]));
// Tabelas da wiki: cada linha em células, sem negritos
const tabela = md => (md || '').split('\n').filter(l => /^\|/.test(l) && !/^\|[\s:|-]+$/.test(l)).slice(1).map(l => l.split('|').slice(1, -1).map(c => semLinks(c).trim()));
// Com quem vai: [{k, nome, acordar, sai, carro}] (semana-tipo). Transportes: [{h, ini, fim, nome, comboio, pref, fila}]
const comQuem = () => uma('cq', () => tabela(seccao(D.semana, 'Com quem vou')).map(c => ({ k: c[0].toLowerCase(), nome: c[0], acordar: min(c[1]), sai: min(c[2]), carro: /^carro/i.test(c[3]) })));
const transportes = s => uma('tr:' + s, () => tabela(seccao(D.transportes, s)).filter(c => /^\d/.test(c[0])).map(c => { const f = (c[3] || '').match(/fila às (\d{1,2}:\d{2})/); return { h: c[0], ini: min(c[0]), fim: min(c[1].replace('~', '')), nome: c[2].replace(/\s*\(.*/, ''), comboio: /comboio/i.test(c[2]), pref: /⭐/.test(c[3] || ''), fila: f ? min(f[1]) : null }; }));
/* ---------- O plano do dia (dados/planos.json) ----------
   dias[AAAA-MM-DD] e semana[dia da semana] (o que se repete): { com, ida, volta, gin: 'nao' | {ini, fim}, duv: true | false, blocos: [{id, ini, fim, t, ref}] }. Horas em 'H:MM'. */
const docPlan = () => { const d = json('planos') || {}; return { semana: d.semana || {}, dias: d.dias || {} }; };
const planoDe = ds => ({ ...(docPlan().semana[dd(ds).getDay()] || {}), ...(docPlan().dias[ds] || {}) });
const mudarPlano = (ds, x) => gravar('planos', d => { d.dias = d.dias || {}; d.semana = d.semana || {}; const p = d.dias[ds] = { ...(d.dias[ds] || {}), ...x }; Object.keys(p).forEach(k => { if (p[k] === undefined) delete p[k]; }); if (!Object.keys(p).length) delete d.dias[ds]; });
const choca = (a, b) => a.ini < b.fim && b.ini < a.fim;
const eventos = () => uma('evs', () => ((json('agenda') || {}).eventos || []).map(e => { const todo = !!e.dia || !/T/.test(e.i), a = todo ? null : new Date(e.i), b = todo ? null : new Date(e.f);
  const ds = todo ? e.i.slice(0, 10) : dia(a), ini = todo ? 0 : a.getHours() * 60 + a.getMinutes();
  return { ds, ate: todo ? mais(e.f, -1) : ds, todo, ini, fim: todo ? 0 : ini + Math.round((b - a) / 6e4), c: e.c, bruto: e.t, t: semEmoji(e.t).replace(/\s*\(\/\w+\)/, '').trim() }; }));
function diaDe(ds) { return uma('dia:' + ds, () => montarDia(ds)); }
function montarDia(ds) {
  const ag = json('agenda'), cobre = ag && ds >= ag.gerado.slice(0, 10) && ds <= mais(ag.gerado, 31), evs = eventos().filter(e => e.ds <= ds && e.ate >= ds), hor = aulasHorario(ds), l = [], topo = [], pl = planoDe(ds), pg = pl.gin && pl.gin !== 'nao' ? { ini: min(pl.gin.ini), fim: min(pl.gin.fim) } : null, semHora = linhaSemana('Ginásio', ds).match(/^\s*(.+?),? sem hora fixa/i);
  let flex = null; // ginásio sem hora fixa (semana-tipo): não ocupa horas, fica à parte
  const eAula = e => e.c === 'escola' && !e.todo && e.t.match(/^([A-Z]{2,4}(?:-A)?) · (.+)$/);
  const nova = a => { const t = docEsc().avaliacoes.find(x => x.data === ds && x.disc === a.disc && !a.opc); l.push({ tipo: 'aula', ini: a.ini, fim: a.fim, disc: a.disc, t: nomeD(a.disc), s: a.opc ? 'Aula de dúvidas, voluntária' : sala(a.sala), opc: a.opc, teste: t ? t.tipo : '' }); };
  if (cobre) evs.forEach(e => { const m = eAula(e); if (!m) return; const b = hor.find(a => a.ini === e.ini && a.disc === m[1]); nova({ disc: m[1], ini: e.ini, fim: e.fim, sala: b && b.sala, opc: /dúvidas|apoio/i.test(m[2]) }); });
  else hor.forEach(nova);
  evs.forEach(e => { if (eAula(e)) return;
    if (e.todo) { if (e.c === 'feriado') topo.push({ t: e.t, tipo: 'feriado' }); else if (!/📌|📝/u.test(e.bruto)) topo.push({ t: e.t, tipo: 'outro' }); return; }
    if (/ginásio/i.test(e.t) && pl.gin) return;   // o plano manda
    if (/ginásio/i.test(e.t) && semHora) { flex = { tipo: 'ginasio', t: 'Ginásio', q: semHora[1].toLowerCase(), feito: treinos().some(t => t.gin && t.data === ds) }; return; }
    if (/ginásio/i.test(e.t)) return l.push({ tipo: 'ginasio', ini: e.ini, fim: e.fim, t: 'Ginásio', s: '' });
    if (/^fecho do dia/i.test(e.t)) return l.push({ tipo: 'fecho', ini: e.ini, fim: e.fim, t: 'Fecho do dia', s: 'Telemóvel fora do quarto' });
    l.push({ tipo: 'outro', ini: e.ini, fim: e.fim, t: e.t, s: '', passe: /^passe/i.test(e.t) }); });
  docEsc().avaliacoes.filter(a => a.data === ds && !l.some(x => x.disc === a.disc && !x.opc)).forEach(a => topo.push({ t: `${a.tipo}: ${nomeD(a.disc)}`, tipo: 'aula', disc: a.disc }));
  entregas().filter(x => x.data === ds).forEach(x => topo.push({ t: `Entregar: ${x.t}`, tipo: 'aula', disc: x.disc }));
  if (!l.some(x => x.tipo === 'fecho')) { const f = [5, 6].includes(dd(ds).getDay()) ? 1425 : 1305; l.push({ tipo: 'fecho', ini: f, fim: f + 15, t: 'Fecho do dia', s: 'Telemóvel fora do quarto' }); }

  if (pg) l.push({ tipo: 'ginasio', ...pg, t: 'Ginásio', s: '' });
  // Aula voluntária: sai se o dono disse que não vai, ou se marcou outra coisa por cima. Se disse que vai, conta como as outras
  const duv = l.find(x => x.opc) || null; if (duv) { duv.vai = pl.duv === true; if (pl.duv === false || (!duv.vai && [pg, ...(pl.blocos || []).map(b => ({ ini: min(b.ini), fim: min(b.fim) }))].some(x => x && choca(x, duv)))) l.splice(l.indexOf(duv), 1); }
  const fixas = l.filter(x => (x.tipo === 'aula' && (!x.opc || x.vai)) || x.tipo === 'ginasio').sort((a, b) => a.ini - b.ini), escola = l.some(x => x.tipo === 'aula' && !x.opc), aulas = l.filter(x => x.tipo === 'aula' && !x.opc);
  let chegada = null, volta = null, casa = null, idas = [], voltas = [], com = null;
  const jan = [], fecho = l.find(x => x.tipo === 'fecho').ini;   // janelas: [{ini, fim, onde}]
  if (escola) {
    const prim = Math.min(...aulas.map(x => x.ini)), ult = Math.max(...fixas.map(x => x.fim)), q = comQuem();
    com = q.find(x => x.k === pl.com) || q[0] || { acordar: null, sai: horas(linhaSemana('Saída de casa', ds))[0] ?? prim - 60, nome: '' };
    idas = com.carro ? [] : transportes('Ida').filter(x => x.fim <= prim - 5 && x.ini > com.sai);
    const t = idas.find(x => x.h === pl.ida) || idas.find(x => x.pref) || idas[0], quem = com.nome ? `Com ${com.k === 'mãe' ? 'a' : 'o'} ${com.k}` : '';
    if (com.acordar != null) l.push({ tipo: 'rotina', sub: 'acordar', ini: com.acordar, fim: com.acordar, t: 'Acordar', s: '' });
    if (t) {
      const espera = (t.fila || t.ini) - com.sai - 20 >= 45; chegada = t.fim; if (espera) jan.push({ ini: com.sai + 20, fim: t.fila || t.ini, onde: `Antes do ${t.comboio ? 'comboio' : 'autocarro'}` });
      l.push({ tipo: 'viagem', sub: 'ida', ini: com.sai, fim: espera ? com.sai + 20 : t.ini, t: 'Sair de casa', s: quem });
      l.push({ tipo: 'viagem', sub: 'bus', ini: t.ini, fim: t.fim, t: `${t.comboio ? 'Comboio' : 'Autocarro'} das ${t.h}`, s: [t.comboio ? '' : t.nome, `chega às ${hm(t.fim)}`, t.fila ? `na fila às ${hm(t.fila)}` : ''].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()), h: t.h });
    } else { chegada = Math.min(prim - 5, com.sai + 45); l.push({ tipo: 'viagem', sub: 'ida', ini: com.sai, fim: chegada, t: 'Sair de casa', s: [quem, com.carro ? 'de carro' : ''].filter(Boolean).join(', ') }); }
    voltas = transportes('Regresso').filter(x => x.ini >= ult);
    const habitual = horas(linhaSemana('Autocarro de regresso', ds)), v = voltas.find(x => x.h === pl.volta) || voltas.find(x => habitual.includes(x.ini)) || voltas[0];
    if (v) { volta = v.ini; casa = v.fim + 30; l.push({ tipo: 'viagem', sub: 'volta', ini: volta, fim: casa, t: `${v.comboio ? 'Comboio' : 'Autocarro'} para casa`, s: `Em casa às ${hm(casa)}`, h: v.h }); }
    // Tempos livres: à espera do transporte, entre a chegada e o regresso, e em casa
    jan.push({ ini: chegada, fim: volta ?? ult, onde: '' }); if (casa != null) jan.push({ ini: casa, fim: fecho, onde: 'Em casa' });
  } else jan.push({ ini: 540, fim: fecho, onde: '' });
  // O que o dono marcou nos tempos livres. O que já não cabe (o ginásio mudou de hora, por exemplo) fica em "fora", para ele ver
  const fora = [], duros = [...fixas, ...l.filter(x => x.tipo === 'viagem')];
  (pl.blocos || []).forEach(b => { const x = { tipo: 'plano', id: b.id, ini: min(b.ini), fim: min(b.fim), t: b.t, s: '', ref: b.ref || '' }; if (duros.some(f => choca(x, f))) fora.push(x); else l.push(x); });
  const ocup = l.filter(x => x.tipo === 'plano' || fixas.includes(x) || (!escola && x.tipo === 'outro')).sort((a, b) => a.ini - b.ini), livresD = [];
  jan.forEach(w => { let m = w.ini; for (const x of [...ocup.filter(x => choca(x, w)), { ini: w.fim, fim: w.fim }]) { if (x.ini - m >= 25) livresD.push({ tipo: 'livre', ini: m, fim: x.ini, onde: w.onde, t: `${dura(x.ini - m)} livres`, almoco: escola && m <= 750 && x.ini >= 800 }); m = Math.max(m, x.fim); } });
  // Na lista do dia só entram os da escola; os de casa e os de dias sem aulas servem para planear
  if (escola) l.push(...livresD.filter(x => x.onde !== 'Em casa'));
  l.sort((a, b) => a.ini - b.ini || (a.opc ? 1 : 0) - (b.opc ? 1 : 0));
  // Cada tempo livre leva uma sugestão: as janelas maiores ficam com o mais importante
  const livres = l.filter(x => x.tipo === 'livre').sort((a, b) => (b.fim - b.ini) - (a.fim - a.ini)), c = sugestoes(ds).filter(x => !l.some(b => b.tipo === 'plano' && b.t === x.t));
  livres.forEach((x, i) => { x.sug = (x.fim - x.ini < 45 && c.find(y => y.leve)) || c[i % Math.max(1, c.length)] || null; });
  return { ds, l, topo, flex, pl, com, idas, voltas, duv, fora, livres: livresD, fixas, ult: fixas.length ? Math.max(...fixas.map(x => x.fim)) : null, escola, chegada, volta, casa, primeira: escola ? fixas.find(x => x.tipo === 'aula') : null, fecho: l.find(x => x.tipo === 'fecho') };
}

// O que vale a pena fazer num tempo livre, do mais para o menos importante
function prioridade(ds) {
  const o = mais(ds, -1), f = ds === hojeS() ? D.fechoOntem || D.diarioOntem : D.fechoHoje || D.diarioHoje, a = (f || '').match(/^- Prioridade de amanhã:\s*(.+)$/m), b = (D.agora || '').match(new RegExp(`\\*\\*Prioridade de amanhã \\(${ds}\\)\\*\\*:\\s*(.+)`));
  const t = semLinks((a || b || [])[1] || '').trim(); return o && /^[…\s.]*$/.test(t) ? '' : t;
}
function sugestoes(ds) {
  const l = [], p = prioridade(ds), h = hojeS();
  if (p) l.push({ t: p, s: 'A tua prioridade' });
  entregas().filter(x => !x.data || difDias(ds, x.data) <= 10).sort((a, b) => (a.data || '9').localeCompare(b.data || '9')).forEach(x => l.push({ id: x.id, t: x.t, s: `${nomeD(x.disc)}${x.data ? ` · ${x.data < h ? 'atrasado' : 'até ' + quando(x.data)}` : ''}` }));
  docEsc().avaliacoes.filter(a => a.nota == null && a.data > ds && difDias(ds, a.data) <= 14).sort((a, b) => a.data.localeCompare(b.data)).forEach(a => l.push({ t: `Estudar ${nomeD(a.disc)}`, s: `${a.tipo} ${quando(a.data)}` }));
  docTar().tarefas.filter(x => !x.feito && (!x.data || x.data <= ds)).forEach(x => l.push({ id: x.id, t: x.txt, s: 'Tarefa' }));
  const per = perComNotas(), fr = per && docEsc().disciplinas.filter(d => !d.so_nota_final && (d.periodos || {})[per] != null).sort((a, b) => a.periodos[per] - b.periodos[per]);
  if (fr) fr.slice(0, 2).forEach((d, i) => l.push({ t: `Rever ${d.nome}`, s: i ? `${notaT(d.periodos[per])} no ${per}.º período` : `A nota mais baixa do ${per}.º período: ${notaT(d.periodos[per])}` }));
  const le = seccao(D.tertulia, 'Em curso').split('\n').find(x => /^- /.test(x)), ps = le && le.match(/passo: ([^·]+)/); if (ps) l.push({ t: maiuscula(semLinks(ps[1]).replace(/\s*\(.*$/, '').replace(/ do PDF$/, '').trim()), s: semLinks((le.match(/\*\*(.+?)\*\*/) || [])[1] || 'Leitura'), leve: true });
  return l;
}
const fechoFeito = () => !!D.fechoHoje || /^## Fecho do dia\n+- \S/m.test(D.diarioHoje || '');
const camaHoje = () => { const m = (D.whoopHoje || '').match(/cama até às (\d{1,2}:\d{2})/), d = (D.whoopHoje || '').match(/^data: (\S+)/m); if (m && d && d[1] === hojeS()) { const x = min(m[1]); return x < 720 ? x + 1440 : x; } return diaDe(hojeS()).fecho.fim; };
// O que levar amanhã: sai das aulas, do ginásio e dos lembretes
function preparar(ds) {
  const d = diaDe(ds), l = []; if (!d.escola) return l;
  docEsc().pendentes.filter(x => !x.feito && x.data <= ds && d.l.some(a => a.tipo === 'aula' && a.disc === x.disc)).forEach(x => l.push({ k: 'p' + x.id, t: x.txt, s: nomeD(x.disc) }));
  l.push({ k: 'mochila', t: 'Mochila', s: [...new Set(d.l.filter(a => a.tipo === 'aula' && !a.opc && a.disc !== 'EDF').map(a => curtaD(a.disc)))].join(', ') });
  if (d.l.some(a => a.disc === 'EDF')) l.push({ k: 'edf', t: 'Equipamento de Educação Física', s: '' });
  if (d.flex || d.l.some(a => a.tipo === 'ginasio')) l.push({ k: 'gin', t: 'Saco do ginásio', s: '' });
  l.push({ k: 'comida', t: 'Almoço e lanche', s: '' });
  return l;
}
// Resumo dos próximos dias: só o que não é rotina, e uma linha com as horas das aulas
function proximosDias(n) {
  const o = [];
  for (let i = 1; i <= n; i++) { const ds = mais(hojeS(), i), d = diaDe(ds), x = [...d.topo.map(t => ({ ...t, h: '' })), ...d.l.filter(a => a.tipo === 'outro' || a.teste).map(a => ({ ...a, t: a.teste ? `${a.teste}: ${a.t}` : a.t, h: hm(a.ini) }))];
    const au = d.l.filter(a => a.tipo === 'aula' && !a.opc), g = d.l.find(a => a.tipo === 'ginasio');
    o.push({ ds, x, r: [au.length ? `Aulas das ${hm(au[0].ini)} às ${hm(Math.max(...au.map(a => a.fim)))}` : '', g ? `ginásio às ${hm(g.ini)}` : d.flex ? `ginásio ${d.flex.q}` : ''].filter(Boolean).join(', ') }); }
  return o;
}

/* ---------- Corpo ---------- */
const noites = () => uma('noites', () => { const r = {}; csv('rec').filter(x => x.estado === 'SCORED').forEach(x => { r[x.data] = x; }); return csv('sono').filter(s => s.sesta !== 'sim' && s.estado === 'SCORED').map(s => ({ data: s.data, h: num(s.horas_dormidas), nec: num(s.horas_necessarias), deitar: s.deitar.slice(11, 16).replace(/^0/, ''), acordar: s.acordar.slice(11, 16).replace(/^0/, ''), rec: r[s.data] ? num(r[s.data].recuperacao_pct) : null, s, r: r[s.data] || null })); });
const minNoite = t => { const m = min(t); return m < 720 ? m + 1440 : m; };
const zona = p => p >= 67 ? { c: 'verde', t: 'Pronto para treinar forte' } : p >= 34 ? { c: 'laranja', t: 'Treino normal, sem recordes' } : { c: 'vermelho', t: 'Dia leve: descansa e dorme cedo' };
const DESP = { weightlifting: 'Musculação', walking: 'Caminhada', running: 'Corrida', cycling: 'Bicicleta', functional_fitness: 'Treino funcional', soccer: 'Futebol', basketball: 'Basquetebol', swimming: 'Natação', hiit: 'HIIT', yoga: 'Ioga', activity: 'Atividade' };
const nomeDesp = d => { const x = (d || 'activity').replace(/_msk$/, ''); return DESP[x] || maiuscula(x.replace(/_/g, ' ')); };
const treinos = () => uma('tre', () => {
  const g = ((json('gin') || {}).treinos || []), pw = {}; g.filter(t => t.whoop_id).forEach(t => { pw[t.whoop_id] = t; });
  const w = csv('treinos').filter(t => t.estado === 'SCORED').map(t => { const m = pw[t.id]; return { k: 'w-' + t.id, w: t, m, data: t.data, hora: t.inicio.slice(11, 16), tipo: nomeDesp(t.desporto), gin: /weightlifting|functional|powerlifting|crossfit/.test(t.desporto) || !!(m && m.tipo === 'Musculação'), dur: num(t.duracao_min), esf: num(t.esforco) }; });
  const h = g.filter(t => !t.whoop_id).map(m => ({ k: m.id, w: null, m, data: m.data, hora: m.hora || '', tipo: m.tipo, gin: m.tipo === 'Musculação', dur: num(m.duracao_min), esf: null }));
  return [...w, ...h].sort((a, b) => (a.data + a.hora) < (b.data + b.hora) ? 1 : -1);
});
const ginSemana = seg => new Set(treinos().filter(t => t.gin && segDe(t.data) === seg).map(t => t.data)).size;
const META_GIN = 4, META_AGUA = 2;
const REFS = [['pa', 'Pequeno-almoço', 360], ['almoco', 'Almoço', 780], ['lanche', 'Lanche', 1020], ['jantar', 'Jantar', 1230], ['ceia', 'Ceia', 1350]];
const docAlim = () => { const d = json('alim') || {}; return { ...d, dias: d.dias || {}, peso: d.peso || [] }; };
const diaAl = (doc, ds) => ({ refeicoes: {}, garrafas: 0, proteina: false, creatina: false, nota: '', ...((doc.dias || {})[ds] || {}) });
const comeu = v => v === true || (typeof v === 'string' && v.trim() !== '');
const garrafa = () => num(docAlim().garrafa_l) || 0.5;
const mudarDia = (ds, fn) => gravar('alim', d => { d.dias = d.dias || {}; const x = diaAl(d, ds); x.refeicoes = { ...x.refeicoes }; fn(x); x.atualizado = agoraTxt(); d.dias[ds] = x; });
const pesos = () => { const m = {}; csv('corpoW').forEach(r => { const v = num(r.peso_kg); if (v) m[r.data] = v; }); docAlim().peso.forEach(p => { if (num(p.kg)) m[p.data] = num(p.kg); }); return Object.entries(m).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([data, kg]) => ({ data, kg })); };
const seguidos = campo => { const d = docAlim(); let n = 0, ds = hojeS(); if (!diaAl(d, ds)[campo]) ds = mais(ds, -1); while (diaAl(d, ds)[campo] && n < 366) { n++; ds = mais(ds, -1); } return n; };

/* ---------- Dinheiro ---------- */
const CATS = { comida: 'Comida', transporte: 'Transporte', lazer: 'Lazer', compras: 'Compras', ginasio: 'Ginásio', escola: 'Escola', subscricoes: 'Subscrições', 'cuidados-pessoais': 'Cuidados pessoais', presentes: 'Presentes', levantamento: 'Levantamentos', taxas: 'Taxas do banco', poupanca: 'Poupança', outro: 'Outro' };
const nomeCat = c => c === 'por-classificar' ? 'Por classificar' : CATS[c] || maiuscula(c);
const movimentos = () => uma('mov', () => csv('movs').map(m => ({ ...m, v: num(m.valor) || 0, ent: m.tipo === 'entrada', cat: m.tipo === 'entrada' ? '' : m.categoria || 'por-classificar' })).sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
const semMarca = n => (n || '').replace(/\s*\((historico|extrato|excel|auto:)[^)]*\)/gi, '').trim();
const descMov = m => semMarca(m.nota) || (m.ent ? 'Entrada' : nomeCat(m.cat));
// Próxima cobrança de cada subscrição. "desde 27 fev 2027" no nome: antes dessa data não conta
const subscricoes = () => uma('subs', () => { const h = hojeS(); return seccao(D.subs, 'Tabela').split('\n').filter(l => /^\| (?!Nome|---)/.test(l)).map(l => {
  const c = l.split('|').map(x => x.trim()), d = +c[3], noMes = ym => `${ym}-${pad(Math.min(d, new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate()))}`, seg = ym => mais(ym + '-28', 7).slice(0, 7);
  const de = c[1].match(/desde (\d{1,2}) (\w{3}) (\d{4})/), ini = de ? `${de[3]}-${pad(MESES.indexOf(de[2]) + 1)}-${pad(de[1])}` : h; let q = noMes(h.slice(0, 7)); while (q < h || q < ini) q = noMes(seg(q.slice(0, 7)));
  return { completo: c[1], nome: c[1].split(' (')[0], valor: num(c[2]), dia: d, cat: c[4] || 'subscricoes', debito: c[5] === 'sim', q, ini: de ? ini : '' };
}).filter(s => s.valor && s.dia).sort((a, b) => a.q.localeCompare(b.q)); });
// O mesmo cálculo do resumo.json, feito aqui para mudar logo quando o dono mexe (a nuvem demora cerca de 1 min)
const disponivel = () => { const s = serieSaldo(), b = json('saldoBase'), f = json('fin'); return b ? s.filter(x => x.t > b.data).pop()?.v ?? b.disponivel : f ? f.saldo.disponivel : null; };
// Saldo ao longo do tempo: parte do saldo que o dono confirmou e anda para trás e para a frente com os movimentos
const serieSaldo = () => uma('serie', () => {
  const b = json('saldoBase'); if (!b) return [];
  const ms = [...movimentos()].reverse(), auto = ms.filter(m => !/^manual-/.test(m.id)), ini = auto.length ? auto[0].data : b.data, pend = (b.pendentes || []).map(Number), tras = [], ev = [];
  let d = r2(b.disponivel + pend.reduce((a, x) => a + x, 0));
  for (const m of ms.filter(m => m.data <= b.data && m.data >= ini).reverse()) { tras.push({ t: m.data, v: d }); d = r2(m.ent ? d - m.v : d + m.v); }
  ev.push(...tras.reverse()); if (pend.length) ev.push({ t: b.data, v: b.disponivel });
  let s = b.disponivel; const falta = [...pend];
  for (const m of ms.filter(m => m.data > b.data)) { if (!m.ent) { const k = falta.findIndex(x => Math.abs(x - m.v) < .005); if (k >= 0) { falta.splice(k, 1); continue; } } s = r2(m.ent ? s + m.v : s - m.v); ev.push({ t: m.data, v: s }); }
  return ev;
});
// Movimento escrito à mão que depois também chegou do banco: mesmo valor, até 2 dias
const repetido = m => /^manual-/.test(m.id) && movimentos().some(x => /^gh/.test(x.id) && x.ent === m.ent && Math.abs(x.v - m.v) < .005 && Math.abs(difDias(x.data, m.data)) <= 2);

/* ---------- Planeado (dados/financas/previsto.json) ----------
   itens[]: { id, tipo, t, valor, data, repete: nao|semana|mes, ate, cat, criado, feitos: { AAAA-MM-DD: 'sim' | 'nao' } } */
const docPrev = () => (json('previsto') || {}).itens || [];
const noMes = (ym, d) => `${ym}-${pad(Math.min(d, new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate()))}`;
const mesSeg = (ym, n = 1) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5) - 1 + n, 1); return dia(d).slice(0, 7); };
const fimMes = n => { const ym = mesSeg(hojeC().slice(0, 7), n); return noMes(ym, 31); };
function vezes(x, de, ate) {
  const o = [], fim = x.ate && x.ate < ate ? x.ate : ate; if (x.repete === 'nao') return x.data >= de && x.data <= fim ? [x.data] : [];
  for (let i = 0, ds = x.data; ds <= fim && i < 600; i++, ds = x.repete === 'semana' ? mais(x.data, 7 * i) : noMes(mesSeg(x.data.slice(0, 7), i), +x.data.slice(8))) if (ds >= de) o.push(ds);
  return o.filter((d, i) => o.indexOf(d) === i);
}
// O que falta entrar e sair até "ate", por ordem: planeado e subscrições. O que já chegou do banco com o mesmo valor não conta outra vez
function previsto(ate) {
  return uma('prev:' + ate, () => {
    const h = hojeC(), usados = new Set(), l = [];
    docPrev().forEach(x => vezes(x, mais(h, -14), ate).forEach(ds => { if (!(x.feitos || {})[ds]) l.push({ k: 'prev', x, ds, t: x.t, v: x.valor, ent: x.tipo === 'entrada', a: `prev|${x.id}|${ds}`, criado: x.criado || '', antes: 3, depois: 14 }); }));
    subscricoes().forEach(s => { for (let ym = mesSeg(h.slice(0, 7), -1); ym <= ate.slice(0, 7); ym = mesSeg(ym)) { const ds = noMes(ym, s.dia); if (ds >= mais(h, -5) && ds <= ate && ds >= s.ini) l.push({ k: 'sub', x: s, ds, t: s.nome, v: s.valor, ent: false, a: 'sub|' + s.completo, criado: '', antes: 3, depois: 5 }); } });
    const ms = [...movimentos()].reverse();
    return l.sort((a, b) => a.ds.localeCompare(b.ds)).filter(p => {
      const m = ms.find(m => { const n = difDias(p.ds, m.data); return !usados.has(m.id) && m.ent === p.ent && Math.abs(m.v - p.v) < .005 && m.data >= p.criado.slice(0, m.data.length) && n >= -p.antes && n <= p.depois; });
      if (m) usados.add(m.id); return !m;
    }).map(p => ({ ...p, atraso: p.ds < h }));
  });
}
// Saldo previsto: o de hoje mais o que falta. O que está atrasado conta como se fosse hoje
function projecao(ate) {
  const h = hojeC(), l = previsto(ate), pts = [{ ds: h, v: disponivel() || 0 }]; let s = pts[0].v, ent = 0, sai = 0;
  l.forEach(p => { s = r2(p.ent ? s + p.v : s - p.v); if (p.ent) ent = r2(ent + p.v); else sai = r2(sai + p.v); pts.push({ ds: p.ds < h ? h : p.ds, v: s }); });
  // Mínimo no fim de cada dia, para a ordem dentro do mesmo dia não contar
  const fim = Object.values(Object.fromEntries(pts.map(p => [p.ds, p]))), min = fim.reduce((a, p) => p.v < a.v ? p : a);
  return { l, pts: fim, fim: s, ent, sai, min, falta: fim.find(p => p.v < 0) || null };
}
