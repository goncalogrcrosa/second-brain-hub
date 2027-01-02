/* Ponte do hub do iPad.
   A app (dados.js, app.js…) pede /api/..., com as mesmas rotas do hub do PC (hub-pc.ps1).
   Aqui não há servidor: esta ponte apanha os pedidos e fala com o repositório privado pela API do GitHub.
   - Ler: pede a lista de ficheiros (com a "impressão digital" de cada um) e só descarrega os que mudaram.
     Fica uma cópia no iPad, para abrir sem rede.
   - Gravar: uma gravação de cada vez, e só se o ficheiro não tiver mudado noutro aparelho desde que esta página o leu.
   - A chave do GitHub fica só neste iPad (localStorage), nunca no código. */
(() => {
const API = 'https://api.github.com', RAMO = 'main';
const redeReal = window.fetch.bind(window);
const cfg = () => { try { return JSON.parse(localStorage.getItem('hub.cfg')); } catch { return null; } };
const pad = n => String(n).padStart(2, '0');
const diaDe = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const agora = () => { const d = new Date(); return `${diaDe(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const diaDoFecho = () => { const d = new Date(); if (d.getHours() < 4) d.setDate(d.getDate() - 1); return diaDe(d); };
class Erro extends Error { constructor(codigo, msg) { super(msg); this.codigo = codigo; } }

/* ---------- Cópia guardada no iPad (IndexedDB) ---------- */
const base = new Promise(ok => {
  try {
    const p = indexedDB.open('hub-ipad', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('f');
    p.onsuccess = () => ok(p.result); p.onerror = p.onblocked = () => ok(null);
  } catch { ok(null); }
});
async function cofre(modo, fn) {
  const b = await base; if (!b) return undefined;
  return new Promise(ok => {
    try { const t = b.transaction('f', modo), r = fn(t.objectStore('f')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => ok(undefined); }
    catch { ok(undefined); }
  });
}
const tirar = k => cofre('readonly', s => s.get(k));
const por = (k, v) => cofre('readwrite', s => s.put(v, k));

/* ---------- GitHub ---------- */
async function gh(cam, { metodo = 'GET', corpo, cru, limite = 20000 } = {}) {
  const c = cfg(); if (!c || !c.token) throw new Erro(401, 'falta ligar o hub ao GitHub');
  const ctl = new AbortController(), fim = metodo === 'GET' ? setTimeout(() => ctl.abort(), limite) : 0;
  try {
    let r;
    try {
      r = await redeReal(`${API}/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}${cam}`, {
        method: metodo, cache: 'no-store', signal: ctl.signal, referrerPolicy: 'no-referrer',
        headers: { Authorization: 'Bearer ' + c.token, Accept: cru ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
        body: corpo ? JSON.stringify(corpo) : undefined });
    } catch { throw new Erro(0, 'sem rede'); }
    if (!r.ok) {
      if (r.status === 401) { rede('chave'); throw new Erro(401, 'a chave do GitHub é inválida ou expirou'); }
      const dito = await r.json().then(j => String(j.message || ''), () => '');
      throw Object.assign(new Erro(r.status, r.status === 403 ? 'a chave não tem autorização para isto' : `o GitHub respondeu ${r.status}`), { dito });
    }
    try { return r.status === 204 ? null : cru ? await r.arrayBuffer() : await r.json(); } catch { throw new Erro(0, 'a ligação caiu a meio'); }
  } finally { clearTimeout(fim); }
}

/* ---------- Lista dos ficheiros (caminho -> impressão digital) ---------- */
const UTEIS = /^(memoria|wiki|dados|raw\/hub)\//;
let lista = null, listaT = 0, listaP = null;
const minhas = {};    // o que acabei de gravar: o GitHub pode demorar uns segundos a mostrá-lo na lista
const mem = new Map();  // impressão digital -> bytes
async function pedirLista() {
  const j = await gh(`/git/trees/${RAMO}?recursive=1`);
  const n = {}; for (const x of j.tree) if (x.type === 'blob' && UTEIS.test(x.path)) n[x.path] = x.sha;
  for (const [p, m] of Object.entries(minhas)) {
    if (n[p] !== m.sha && m.antes.has(n[p]) && Date.now() - m.t < 120000) n[p] = m.sha; else delete minhas[p];
  }
  const mudou = !lista || JSON.stringify(n) !== JSON.stringify(lista);
  lista = n; listaT = Date.now(); rede('ok');
  if (mudou) { por('lista', n); limpar(n); }
  return mudou;
}
async function limpar(n) {
  const vivas = new Set(Object.values(n)), ks = await cofre('readonly', s => s.getAllKeys());
  const velhas = (ks || []).filter(k => k.startsWith('b:') && !vivas.has(k.slice(2)));
  if (velhas.length) cofre('readwrite', s => { velhas.forEach(k => s.delete(k)); });
  for (const k of mem.keys()) if (!vivas.has(k)) mem.delete(k);
}
const renovarLista = () => listaP || (listaP = pedirLista().finally(() => { listaP = null; }));
let arranque = null;
async function verLista() {
  // Ao abrir: mostra logo a cópia guardada e atualiza por trás
  await (arranque || (arranque = tirar('lista').then(g => {
    if (!g || lista) return;
    lista = g; listaT = Date.now();
    renovarLista().then(mudou => { if (mudou && typeof window.carregar === 'function') window.carregar(); }).catch(falhouRede);
  })));
  if (lista && Date.now() - listaT < 1500) return lista;
  try { await renovarLista(); } catch (e) { falhouRede(e); if (!lista) throw e; }
  return lista;
}
function falhouRede(e) { if (e.codigo !== 401) rede('sem'); }
async function bytes(sha) {
  if (mem.has(sha)) return mem.get(sha);
  let b = await tirar('b:' + sha);
  if (!b) { b = await gh('/git/blobs/' + sha, { cru: true }); por('b:' + sha, b); }
  mem.set(sha, b); return b;
}
const aLer = {};
const conteudo = sha => aLer[sha] || (aLer[sha] = bytes(sha).finally(() => { delete aLer[sha]; }));

/* ---------- Ler e gravar um ficheiro ---------- */
const servido = {};   // versão que a página leu de cada ficheiro
const pend = {};      // gravações a caminho: quem ler entretanto já vê o texto novo
const semBOM = t => t.replace(/^\uFEFF/, '');
const paraTexto = b => new TextDecoder('utf-8', { ignoreBOM: true }).decode(b);
async function lerTexto(p) {
  if (pend[p]) return pend[p].txt;
  const l = await verLista();
  if (pend[p]) return pend[p].txt;
  const sha = l[p]; if (!sha) { servido[p] = null; return null; }
  const t = paraTexto(await conteudo(sha));
  if (pend[p]) return pend[p].txt;
  servido[p] = sha; return t;
}
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
let fila = Promise.resolve();
const naFila = fn => { const p = fila.then(fn); fila = p.catch(() => {}); return p; };
async function enviar(p, u8, sha) {
  const nome = p.split('/').pop();
  for (let t = 0; ; t++) {
    try {
      const r = await gh('/contents/' + p.split('/').map(encodeURIComponent).join('/'), { metodo: 'PUT',
        corpo: { message: 'Hub do iPad: ' + nome, content: b64(u8), branch: RAMO, ...(sha ? { sha } : {}) } });
      const novo = r.content.sha, m = minhas[p] || (minhas[p] = { antes: new Set() });
      m.antes.add(sha || undefined); m.sha = novo; m.t = Date.now();
      mem.set(novo, u8.buffer); por('b:' + novo, u8.buffer);
      if (lista) { lista = { ...lista, [p]: novo }; por('lista', lista); }
      servido[p] = novo; rede('ok'); return;
    } catch (e) {
      if (e.codigo === 0) { rede('sem'); throw new Erro(503, 'sem rede. Não ficou guardado: tenta outra vez quando tiveres ligação.'); }
      if (e.codigo !== 409 && e.codigo !== 422) throw e;
      // 409/422: ou outro aparelho mudou este ficheiro, ou só houve outra gravação no repositório ao mesmo tempo
      await new Promise(r => setTimeout(r, 700 * (t + 1)));
      await renovarLista().catch(() => {});
      if (t < 3 && (lista[p] || null) === (sha || null)) continue;
      if (typeof window.carregar === 'function') setTimeout(window.carregar, 50);
      throw new Erro(409, 'este registo mudou noutro aparelho. Já o atualizei aqui: repete a alteração.');
    }
  }
}
// O documento inteiro vem da página: só entra se partir da versão que ela leu
function gravarTudo(p, txt) {
  const anterior = pend[p], base0 = servido[p], eu = { txt };
  pend[p] = eu;
  return naFila(async () => {
    try {
      if (anterior && anterior.falhou) throw new Erro(409, 'a alteração anterior não ficou guardada. Repete as duas.');
      const sha = anterior ? servido[p] : base0 !== undefined ? base0 : (await verLista())[p] || null;
      await enviar(p, new TextEncoder().encode(txt), sha);
    } catch (e) { eu.falhou = true; if (typeof window.carregar === 'function') setTimeout(window.carregar, 50); throw e; }
    finally { if (pend[p] === eu) delete pend[p]; }
  });
}
// A ponte lê a versão mais recente, muda-a e grava-a
const alterar = (p, fn) => naFila(async () => {
  for (let t = 0; ; t++) {
    await renovarLista().catch(e => { throw e.codigo === 0 ? new Erro(503, 'sem rede. Não ficou guardado.') : e; });
    const sha = lista[p] || null, novo = fn(sha ? paraTexto(await conteudo(sha)) : null);
    try { return await enviar(p, new TextEncoder().encode(novo), sha); } catch (e) { if (e.codigo !== 409 || t) throw e; }
  }
});

/* ---------- As mesmas rotas do hub-pc.ps1 ---------- */
const mau = m => new Erro(400, m);
const umaLinha = s => String(s ?? '').replace(/[\r\n]+/g, ' ').trim();
const PERMITIDO = /^(memoria|wiki|dados|raw\/hub)\/[A-Za-z0-9_.\/ -]+\.(md|csv|json)$/;
const objeto = t => { let d; try { d = JSON.parse(t); } catch { throw mau('JSON inválido'); } if (!d || typeof d !== 'object' || Array.isArray(d)) throw mau('dados inválidos'); return d; };
const celCSV = s => '"' + String(s).replace(/"/g, '""') + '"';
function partirCSV(l) {
  const o = []; let i = 0;
  while (i <= l.length) {
    if (l[i] === '"') { let j = i + 1, s = ''; while (j < l.length) { if (l[j] === '"') { if (l[j + 1] === '"') { s += '"'; j += 2; continue; } break; } s += l[j++]; } o.push(s); i = j + 2; }
    else { let j = l.indexOf(',', i); if (j < 0) j = l.length; o.push(l.slice(i, j)); i = j + 1; }
  }
  return o;
}
let sinc = null;
const corridas = async () => (await gh('/actions/workflows/sincronizar.yml/runs?event=workflow_dispatch&per_page=1')).workflow_runs[0] || null;

const GET = {
  async ficheiro(q) {
    const p = q.get('p') || ''; if (!PERMITIDO.test(p) || p.includes('..') || p.startsWith('dados/financas/recibos/')) throw new Erro(403, 'caminho não permitido');
    const t = await lerTexto(p); if (t == null) throw new Erro(404, 'não existe');
    return new Response(semBOM(t), { headers: { 'Content-Type': p.endsWith('.json') ? 'application/json' : 'text/plain; charset=utf-8' } });
  },
  async sinc() {
    if (!sinc) return { aCorrer: false };
    const r = await corridas().catch(() => null);
    const nova = r && r.id !== sinc.antes;
    const aCorrer = nova ? r.status !== 'completed' : Date.now() - sinc.t < 60000;
    if (!aCorrer) { sinc = null; if (nova && r.conclusion !== 'success') aviso('A sincronização acabou com um erro.'); listaT = 0; }
    return { aCorrer };
  },
};
const POST = {
  async sinc() {
    if (sinc) return { aCorrer: true };
    try {
      const u = await corridas();
      await gh('/actions/workflows/sincronizar.yml/dispatches', { metodo: 'POST', corpo: { ref: RAMO } });
      sinc = { t: Date.now(), antes: u && u.id };
    } catch (e) { if (e.codigo === 403 && !/rate limit/i.test(e.dito) || e.codigo === 404) ligar(`O GitHub não deixou sincronizar com a chave guardada neste iPad (${e.codigo}${e.dito ? ': ' + e.dito : ''}). Cola aqui a chave que tem Actions em Read and write.`, true);
      else aviso('Não consegui sincronizar: ' + e.message); throw e; }
    return { aCorrer: true };
  },
  async fecho(q, t) {
    const d = objeto(t), a = umaLinha(d.a), b = umaLinha(d.b), c = umaLinha(d.c);
    if (!a || !b) throw mau('faltam respostas'); if ((a + b + c).length > 1500) throw mau('respostas longas demais');
    const dia = diaDoFecho();
    await alterar(`raw/hub/fecho-${dia}.md`, () => `---\ntipo: fecho\ndia: ${dia}\nenviado: ${agora()}\norigem: hub-ipad\n---\n\n- Correu bem: ${a}\n- Prioridade de amanhã: ${b}\n- Telemóvel fora às: ${c}\n`);
    return { ok: true, dia };
  },
  async subscricoes(q, t) {
    const l = (objeto(t).lista || []).map(s => {
      const nome = umaLinha(String(s.nome ?? '').replace(/\|/g, ' ')), v = parseFloat(String(s.valor).replace(',', '.')), dia = Number(s.dia), cat = String(s.categoria);
      if (!nome || nome.length > 60 || !(v > 0 && v <= 1000) || !Number.isInteger(dia) || dia < 1 || dia > 31 || !/^[a-z-]{2,30}$/.test(cat)) throw mau('subscrição inválida: ' + nome);
      return `| ${nome} | ${v.toFixed(2).replace('.', ',')} | ${dia} | ${cat} | ${s.debito ? 'sim' : 'não'} |\n`;
    });
    if (l.length > 50) throw mau('demasiadas');
    const hoje = diaDe(new Date());
    await alterar('wiki/financas/subscricoes.md', md => {
      if (!md || !/## Tabela\n/.test(md)) throw mau('não encontrei a tabela das subscrições');
      return md.replace(/## Tabela\n[\s\S]*?(?=\n## )/, () => '## Tabela\n| Nome | Valor | Dia | Categoria | Débito direto |\n|---|---|---|---|---|\n' + l.join(''))
        .replace(/^atualizado: \d{4}-\d{2}-\d{2}/m, 'atualizado: ' + hoje)
        .replace(/## Histórico\n/, m => m + `- ${hoje}: tabela alterada no hub do iPad.\n`);
    });
    return { ok: true, n: l.length };
  },
  async movimento(q, t) {
    // muda só a categoria e a descrição da linha desse movimento; as outras linhas ficam iguais, letra por letra
    const d = objeto(t), id = String(d.id), cat = String(d.categoria ?? ''), nota = umaLinha(d.nota);
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || (cat && !/^[a-z-]{2,30}$/.test(cat)) || nota.length > 120) throw mau('dados inválidos');
    await alterar('dados/financas/movimentos.csv', csv => {
      if (!csv) throw new Erro(404, 'não encontrei os movimentos');
      const ls = csv.split('\n'), cab = partirCSV(semBOM(ls[0]).replace(/\r$/, '')), iId = cab.indexOf('id'), iC = cab.indexOf('categoria'), iN = cab.indexOf('nota');
      if (iId < 0 || iC < 0 || iN < 0) throw mau('o ficheiro dos movimentos mudou de formato');
      const k = ls.findIndex((l, i) => i && partirCSV(l.replace(/\r$/, ''))[iId] === id); if (k < 0) throw new Erro(404, 'movimento não existe');
      const cr = ls[k].endsWith('\r') ? '\r' : '', v = partirCSV(ls[k].replace(/\r$/, ''));
      const marca = (v[iN].match(/\s*\((historico|extrato|excel|auto:)[^)]*\)/i) || [''])[0];
      v[iC] = cat; v[iN] = (nota + marca).trim(); ls[k] = v.map(celCSV).join(',') + cr;
      return ls.join('\n');
    });
    return { ok: true };
  },
  async manual(q, t) {
    // Movimentos escritos à mão pelo dono (id manual-…). Os do banco não passam por aqui: o valor da notificação nunca muda
    const d = objeto(t), novo = !d.id, v = Math.round(Number(d.valor) * 100) / 100, cat = String(d.categoria ?? ''), nota = umaLinha(d.nota);
    if (!novo && !/^manual-[A-Za-z0-9-]{1,40}$/.test(d.id)) throw mau('só se mudam aqui os movimentos escritos à mão');
    if (!d.apagar && (!/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/.test(d.data) || !['entrada', 'saida'].includes(d.tipo) || !(v > 0 && v <= 100000) || (cat && !/^[a-z-]{2,30}$/.test(cat)) || nota.length > 120)) throw mau('dados inválidos');
    await alterar('dados/financas/movimentos.csv', csv => {
      if (!csv) throw new Erro(404, 'não encontrei os movimentos');
      const ls = csv.split('\n'), cr = ls[0].endsWith('\r') ? '\r' : '', cab = partirCSV(semBOM(ls[0]).replace(/\r$/, '')), col = ['id', 'data', 'tipo', 'valor', 'categoria', 'nota', 'recibo'];
      if (col.some(c => !cab.includes(c))) throw mau('o ficheiro dos movimentos mudou de formato');
      const linhaDe = l => Object.fromEntries(partirCSV(l.replace(/\r$/, '')).map((x, i) => [cab[i], x])), ids = ls.slice(1).filter(l => l.trim()).map(l => linhaDe(l).id);
      const escreve = o => cab.map(c => celCSV(o[c] ?? '')).join(',') + cr, campos = { data: d.data, tipo: d.tipo, valor: v.toFixed(2), categoria: cat, nota };
      if (novo) {
        const base = `manual-${d.data.replace(/\D/g, '')}-${v.toFixed(2).replace('.', '')}`; let id = base, n = 2; while (ids.includes(id)) id = `${base}-${n++}`;
        while (ls.length && !ls[ls.length - 1].trim()) ls.pop();
        ls.push(escreve({ id, ...campos }), '');
      } else {
        const k = ls.findIndex((l, i) => i && l.trim() && linhaDe(l).id === d.id); if (k < 0) throw new Erro(404, 'movimento não existe');
        if (d.apagar) ls.splice(k, 1); else ls[k] = escreve({ ...linhaDe(ls[k]), ...campos });
      }
      return ls.join('\n');
    });
    return { ok: true };
  },
  async saldo(q, t) {
    // Novo saldo base, dito pelo dono (o mesmo formato do financas-sync.ps1). Os totais refazem-se na nuvem
    const d = objeto(t), v = x => Math.round(Number(x) * 100) / 100, disp = v(d.disponivel), aut = v(d.autorizado ?? d.disponivel);
    if (!(disp >= 0 && disp <= 100000) || !(aut >= disp && aut <= 100000)) throw mau('saldo inválido');
    await alterar('dados/financas/saldo-base.json', () => JSON.stringify({ data: agora().slice(0, 16), disponivel: disp, autorizado: aut, pendentes: aut > disp ? [v(aut - disp)] : [], nota: 'Saldo dado pelo dono. pendentes = debitos ja descontados no disponivel mas ainda sem notificacao; quando a notificacao chegar, nao se descontam outra vez.' }, null, 4) + '\n');
    return { ok: true };
  },
  async previsto(q, t) {
    // Só existe no iPad: entradas e gastos planeados pelo dono
    const d = objeto(t), D8 = /^\d{4}-\d{2}-\d{2}$/;
    if (!Array.isArray(d.itens) || d.itens.length > 200 || d.itens.some(x => !x.id || !x.t || !['entrada', 'saida'].includes(x.tipo) || !(x.valor > 0 && x.valor <= 100000) || !D8.test(x.data) || (x.ate && !D8.test(x.ate)) || !['nao', 'semana', 'mes'].includes(x.repete))) throw mau('planeado inválido');
    await gravarTudo('dados/financas/previsto.json', t); return { ok: true };
  },
  async cash(q, t) {
    const v = Math.round(parseFloat(String(objeto(t).valor).replace(',', '.')) * 100) / 100, nota = umaLinha(objeto(t).nota).slice(0, 120);
    if (!(v >= 0 && v <= 100000)) throw mau('valor inválido');
    await alterar('dados/financas/cash.json', j => {
      const h = j ? [].concat(JSON.parse(semBOM(j)).historico || []) : [], a = agora();
      return JSON.stringify({ valor: v, atualizado: a, historico: [...h, { data: a, valor: v, ...(nota ? { nota } : {}) }] }, null, 2) + '\n';
    });
    return { ok: true, valor: v };
  },
  async corpo(q, t) {
    const f = q.get('f'); if (!['ginasio', 'alimentacao', 'cp'].includes(f)) throw mau('ficheiro inválido');
    objeto(t); await gravarTudo(f === 'cp' ? 'dados/cp.json' : `dados/corpo/${f}.json`, t); return { ok: true };
  },
  async escola(q, t) {
    const d = objeto(t);
    for (const c of ['periodos', 'disciplinas', 'avaliacoes']) if (!Array.isArray(d[c])) throw mau('falta ' + c);
    if (!d.disciplinas.length) throw mau('faltam as disciplinas');
    for (const a of d.avaliacoes) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.data) || !a.id || !a.disc) throw mau('avaliação sem data, id ou disciplina');
      if (a.nota != null && !(a.nota >= 0 && a.nota <= 20)) throw mau('nota fora de 0 a 20');
    }
    await gravarTudo('dados/escola.json', t); return { ok: true };
  },
  async tarefas(q, t) {
    // Só existe no iPad: as tarefas soltas do dono (o Claude lê-as no /checkin e no /fecho)
    const d = objeto(t); if (!Array.isArray(d.tarefas) || d.tarefas.some(x => !x.id || !x.txt || (x.data && !/^\d{4}-\d{2}-\d{2}$/.test(x.data)))) throw mau('tarefas inválidas');
    await gravarTudo('dados/tarefas.json', t); return { ok: true };
  },
  async planos(q, t) {
    // Só existe no iPad: o plano de cada dia (com quem vai, transportes, ginásio, tempos livres)
    const d = objeto(t), obj = x => x && typeof x === 'object' && !Array.isArray(x);
    if (!obj(d.dias) || !obj(d.semana) || Object.keys(d.dias).some(k => !/^\d{4}-\d{2}-\d{2}$/.test(k)) || Object.keys(d.semana).some(k => !/^[0-6]$/.test(k))) throw mau('plano inválido');
    await gravarTudo('dados/planos.json', t); return { ok: true };
  },
  async tertulia(q, t) {
    // Daqui só passam as capturas: notas e entregas marcadas como feitas
    if (q.get('f') !== 'captura' || t.length > 5000 || !/^---\ntipo: captura\n/.test(t)) throw mau('captura inválida');
    const d = new Date(), nome = `captura-${diaDe(d)}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.md`;
    await alterar('raw/hub/' + nome, () => t); return { ok: true, nome };
  },
};
window.fetch = async (alvo, op = {}) => {
  const u = new URL(typeof alvo === 'string' ? alvo : alvo.url || alvo, location.href);
  if (u.origin !== location.origin || !u.pathname.startsWith('/api/')) return redeReal(alvo, op);
  const m = (op.method || 'GET').toUpperCase(), rota = (m === 'POST' ? POST : GET)[u.pathname.slice(5)];
  try {
    if (!rota) throw new Erro(404, 'isto só existe no hub do PC');
    const r = await rota(u.searchParams, op.body);
    return r instanceof Response ? r : new Response(JSON.stringify(r), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) { return new Response(e.message, { status: e.codigo >= 400 ? e.codigo : 503 }); }
};

/* ---------- Recibos em PDF ---------- */
let pdfjs = null;
const abrirPdfjs = () => pdfjs || (pdfjs = new Promise((ok, erro) => {
  const s = document.createElement('script'); s.src = 'pdfjs.js'; s.onerror = () => { pdfjs = null; erro(new Error('não consegui abrir o leitor de PDF')); };
  s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdfjs-worker.js'; ok(window.pdfjsLib); }; document.head.append(s);
}));
async function recibo(r) {
  if (!/^recibos\/\d{4}-\d{2}\/[A-Za-z0-9_.-]+\.pdf$/.test(r)) return;
  const f = folha('ip-recibo', '<div class="ip-topo"><b>Recibo</b><button type="button" class="ip-preto" data-fecha>Fechar</button></div><div class="ip-pags"><p>A abrir…</p></div>'), z = f.querySelector('.ip-pags');
  try {
    const sha = (await verLista())['dados/financas/' + r]; if (!sha) throw new Error('este recibo não está no GitHub');
    const [b, lib] = await Promise.all([conteudo(sha), abrirPdfjs()]);
    const doc = await lib.getDocument({ data: new Uint8Array(b.slice(0)), isEvalSupported: false }).promise; z.innerHTML = '';
    for (let n = 1; n <= doc.numPages; n++) {
      const pg = await doc.getPage(n), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: z.clientWidth / v0.width * Math.min(devicePixelRatio || 1, 2) });
      const c = document.createElement('canvas'); c.width = v.width; c.height = v.height; z.append(c);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
    }
  } catch (e) { z.innerHTML = '<p></p>'; z.firstChild.textContent = 'Não consegui abrir o recibo: ' + e.message; }
}
function folha(cl, html) {
  const f = document.createElement('div'); f.className = 'ip-fundo ' + cl; f.innerHTML = `<div class="ip-caixa">${html}</div>`;
  f.onclick = e => { if (e.target === f || e.target.closest('[data-fecha]')) f.remove(); };
  document.body.append(f); return f;
}

/* ---------- Avisos e estado da ligação ---------- */
let avisoT;
function aviso(t) {
  let e = document.querySelector('.ip-aviso'); if (!e) { e = document.createElement('div'); e.className = 'ip-aviso'; e.setAttribute('role', 'status'); document.body.append(e); }
  e.textContent = t; e.classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => e.classList.remove('on'), 6000);
}
let estado = 'ok';
function rede(s) {
  if (s === 'chave') return quando(() => ligar('A chave do GitHub é inválida ou expirou. Cola uma nova.'));
  estado = s; document.documentElement.classList.toggle('ip-sem-rede', s === 'sem');
}
const quando = fn => document.readyState !== 'loading' ? fn() : addEventListener('DOMContentLoaded', fn, { once: true });

/* ---------- Ligar ao GitHub (só da primeira vez) ---------- */
function ligar(erro, trocar) {
  if (document.querySelector('.ip-ligar')) return;
  const c = cfg() || {}, dono = c.owner || (/\.github\.io$/.test(location.hostname) ? location.hostname.split('.')[0] : '');
  const f = document.createElement('div'); f.className = 'ip-fundo ip-ligar';
  f.innerHTML = `<form class="ip-caixa"><h2>${trocar ? 'Trocar a chave' : 'Ligar o hub'}</h2>
    <p>${trocar ? 'A nova fica no lugar da antiga.' : 'Uma vez só.'} Cria a chave em github.com → Settings → Developer settings → Fine-grained tokens, só para o repositório <b>second-brain</b>, com <b>Contents</b> e <b>Actions</b> em Read and write.</p>
    <label>Utilizador do GitHub<input name="o" autocapitalize="off" autocomplete="off" spellcheck="false" required></label>
    <label>Repositório<input name="r" autocapitalize="off" autocomplete="off" spellcheck="false" required></label>
    <label>Chave<input name="k" type="password" autocomplete="off" required></label>
    <p class="ip-msg" role="status"></p><button class="ip-preto">${trocar ? 'Trocar' : 'Ligar'}</button>${trocar ? '<button type="button" class="ip-nao">Agora não</button>' : ''}
    <small>A chave fica guardada só neste iPad.</small></form>`;
  const q = n => f.querySelector(`[name=${n}]`), msg = f.querySelector('.ip-msg'); q('o').value = dono; q('r').value = c.repo || 'second-brain'; msg.textContent = erro || '';
  if (trocar) f.querySelector('.ip-nao').onclick = () => f.remove();
  f.firstChild.onsubmit = async ev => {
    ev.preventDefault(); msg.textContent = 'A ligar…';
    const n = { owner: q('o').value.trim(), repo: q('r').value.trim(), token: q('k').value.trim() };
    try {
      const r = await redeReal(`${API}/repos/${encodeURIComponent(n.owner)}/${encodeURIComponent(n.repo)}/contents/dados?ref=${RAMO}`, { cache: 'no-store', headers: { Authorization: 'Bearer ' + n.token, Accept: 'application/vnd.github+json' } });
      if (!r.ok) { msg.textContent = r.status === 401 ? 'Esta chave não é válida.' : r.status === 404 || r.status === 403 ? 'A chave não chega a este repositório. Confirma o nome e a permissão Contents.' : `O GitHub respondeu ${r.status}.`; return; }
      if (trocar) {
        const a = await redeReal(`${API}/repos/${encodeURIComponent(n.owner)}/${encodeURIComponent(n.repo)}/actions/workflows/sincronizar.yml/runs?per_page=1`, { cache: 'no-store', headers: { Authorization: 'Bearer ' + n.token, Accept: 'application/vnd.github+json' } });
        if (!a.ok) { msg.textContent = `Esta chave também não tem Actions (${a.status}). A antiga continua guardada.`; return; }
      }
    } catch { msg.textContent = 'Sem rede. Tenta outra vez.'; return; }
    localStorage.setItem('hub.cfg', JSON.stringify(n));
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    location.reload();
  };
  document.body.append(f);
}
if (!cfg() || !cfg().token) quando(() => ligar());

/* ---------- Arranque ---------- */
if ('serviceWorker' in navigator) {
  const havia = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // Versão nova: recarrega sozinha, mas nunca com uma janela aberta, a escrever ou a gravar
  let nova = false;
  const livre = () => !document.querySelector('.aberto,.ip-fundo') && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && !Object.keys(pend).length;
  navigator.serviceWorker.addEventListener('controllerchange', () => { nova = havia; });
  setInterval(() => { if (nova && livre()) { nova = false; fila.then(() => location.reload()); } }, 2000);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (typeof window.carregar === 'function') window.carregar();
  if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
});
addEventListener('online', () => window.carregar && window.carregar());
window.HUB = { recibo, aviso, estado: () => estado, trocarChave: () => ligar('', true) };
})();
