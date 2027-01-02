/* ---------- Hub do iPad: moldura, janelas e formulários ----------
   As páginas (dia.js, paginas.js) registam-se em PAG[nome] = { titulo(), html(), depois?() } e são redesenhadas quando os dados mudam.
   Toques: qualquer elemento com data-a="nome|argumento" chama ACAO[nome](argumento, elemento). */
'use strict';
const PAG = {}, ACAO = {}, E = { pag: 'hoje' };   // E: o que está escolhido em cada página
const ICO = {
  hoje: '<path d="M5 7h14M5 12h9M5 17h11"/><circle cx="18.500" cy="12" r="1.600" fill="currentColor" stroke="none"/>', cal: '<rect x="3.500" y="5" width="17" height="15" rx="3.500"/><path d="M3.500 10h17M8 3v4M16 3v4"/>', escola: '<path d="M2.500 9 12 4.500 21.500 9 12 13.500z"/><path d="M6.500 11v4.500c3 2 8 2 11 0V11"/>',
  corpo: '<path d="M12 20C5 15.500 3.500 12 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 3-1.500 6.500-8.500 11z"/>', euro: '<path d="M17 6.500A6.500 6.500 0 1 0 17 17.500M5 10.500h8M5 13.500h8"/>', mais: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>', certo: '<path d="m6 12.500 4 4 8-9"/>', dir: '<path d="m9.500 6 6 6-6 6"/>', esq: '<path d="m14.500 6-6 6 6 6"/>',
  lua: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', peso: '<path d="M3 12h18M6.500 7.500v9M17.500 7.500v9M3.500 10v4M20.500 10v4"/>', bus: '<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8 17v2.500M16 17v2.500"/><path d="M8.500 14h.01M15.500 14h.01"/>', casa: '<path d="m4 11 8-6.500 8 6.500v8.500H4z"/>', livro: '<path d="M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13"/>',
  cartao: '<rect x="3" y="5.500" width="18" height="13" rx="3"/><path d="M3 10h18"/>', relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', sino: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>', sinc: '<path d="M20 11a8 8 0 0 0-14.500-4.500L4 8M4 4v4h4M4 13a8 8 0 0 0 14.500 4.500L20 16M20 20v-4h-4"/>', recibo: '<path d="M6 3.500h12v17l-2.500-1.500-2 1.500-1.500-1.500-1.500 1.500-2-1.500L6 20.500zM9 8.500h6M9 12h6"/>', agua: '<path d="M12 3c3 4 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 3-7 6-11z"/>', nota: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
};
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
const COR = { aula: 'azul', ginasio: 'verde', viagem: 'cinza', fecho: 'indigo', rotina: 'indigo', plano: 'roxo', outro: 'laranja', feriado: 'vermelho', livre: 'nada' };

/* ---------- Desenhar ---------- */
function desenhar() {
  if (!D.pronto) return;
  const p = PAG[E.pag];
  try { $('#titulo').textContent = p.titulo(); $('#pag').innerHTML = p.html(); if (p.depois) p.depois(); }
  catch (e) { console.error(e); $('#pag').innerHTML = `<div class="cartao"><p class="vazio">Não consegui mostrar esta página: ${esc(e.message)}</p></div>`; }
  $$('#abas button').forEach(b => b.setAttribute('aria-current', b.dataset.a === 'ir|' + E.pag ? 'page' : 'false'));
  if (folhaViva) pintarFolha();
}
ACAO.ir = v => { const [p, x] = v.split(':'); fecharFolha(); E.pag = p; if (x) E.dia = x; location.hash = p === 'hoje' ? '' : p; scrollTo(0, 0); desenhar(); };
addEventListener('hashchange', () => { const p = location.hash.slice(1) || 'hoje'; if (PAG[p] && p !== E.pag) ACAO.ir(p); });
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-a]'); if (!b) return;
  const i = b.dataset.a.indexOf('|'), n = i < 0 ? b.dataset.a : b.dataset.a.slice(0, i);
  if (ACAO[n]) ACAO[n](i < 0 ? '' : b.dataset.a.slice(i + 1), b);
});
const falhou = e => HUB.aviso('Não ficou guardado: ' + e.message);

/* ---------- Peças ---------- */
const cartao = (t, corpo, op = {}) => `<section class="cartao ${op.cl || ''}">${t ? `<header><h2>${esc(t)}</h2>${op.dir || ''}</header>` : ''}${corpo}</section>`;
const ligacao = (t, a) => `<button class="lig" data-a="${esc(a)}">${esc(t)}</button>`;
const redondo = (i, a, rot) => `<button class="red" data-a="${esc(a)}" aria-label="${esc(rot)}">${ico(i)}</button>`;
const segmentos = (n, l, v) => `<div class="seg" role="group">${l.map(([k, t]) => `<button data-a="${n}|${k}" aria-pressed="${k === v}">${esc(t)}</button>`).join('')}</div>`;
// Linha de lista ao estilo do iOS. a: o que abre; esq e dir: o que fica de cada lado
const linha = (t, s, op = {}) => { const g = op.a ? 'button' : 'div'; return `<div class="li ${op.cl || ''}">${op.esq || ''}<${g} class="li-c"${op.a ? ` data-a="${esc(op.a)}"` : ''}><span class="li-t"><b>${esc(t)}</b>${s ? `<small>${s}</small>` : ''}</span>${op.dir ? `<span class="li-d">${op.dir}</span>` : ''}${op.a && !op.semSeta ? `<span class="seta">${ico('dir')}</span>` : ''}</${g}></div>`; };
const vazio = t => `<p class="vazio">${esc(t)}</p>`;
const visto = (on, a, rot) => `<button class="visto" aria-pressed="${!!on}" data-a="${esc(a)}" aria-label="${esc(rot)}"><i>${ico('certo')}</i></button>`;

/* ---------- Feito: risca logo, grava 5 segundos depois (dá para anular) ---------- */
const AFAZER = {};
function riscar(id, txt, fn) {
  if (AFAZER[id]) return anularFeito(id);
  const ir = async () => { clearTimeout(AFAZER[id].t); delete AFAZER[id]; esconderToast(); try { await fn(); } catch (e) { falhou(e); } desenhar(); };
  AFAZER[id] = { t: setTimeout(ir, 5000), ir }; toast(txt, 'Anular', 'anular|' + id); desenhar();
}
const anularFeito = id => { if (!AFAZER[id]) return; clearTimeout(AFAZER[id].t); delete AFAZER[id]; esconderToast(); desenhar(); };
ACAO.anular = anularFeito;
document.addEventListener('visibilitychange', () => { if (document.hidden) Object.values(AFAZER).forEach(x => x.ir()); });
ACAO.feito = id => {
  const x = porFazer().find(t => t.id === id); if (!x) return;
  riscar(id, 'Feito: ' + x.t, async () => {
    if (x.tipo === 'lembrete') return gravar('escola', d => { const p = (d.pendentes || []).find(p => p.id === id); if (p) p.feito = hojeS(); });
    if (x.tipo === 'tarefa') return gravar('tarefas', d => { const p = d.tarefas.find(p => p.id === id); if (p) p.feito = hojeS(); });
    await captura(`feito ${curtaD(x.disc)} ${x.bruto} (id:${id})`); guardarId('esc-feitos', id);
  });
};
ACAO.visto = id => riscar(id, 'Aviso visto', async () => guardarId('esc-vistos', id));
let toastT;
function toast(t, bt, a) { const e = $('#toast'); e.innerHTML = `<span>${esc(t)}</span>${bt ? `<button data-a="${esc(a)}">${esc(bt)}</button>` : ''}`; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(esconderToast, 5000); }
const esconderToast = () => $('#toast').classList.remove('on');

/* ---------- Janelas (folhas do iOS) ----------
   folha(fn): fn devolve { t, html, dir }; volta a correr quando chegam dados novos.
   formulario({ t, campos, ok, gravar, apagar }): não se redesenha enquanto se escreve. */
let folhaViva = null, pilha = [], aoGravar = null, aoApagar = null;
const abrirFundo = () => { $('#folha').classList.add('aberto'); document.documentElement.classList.add('preso'); };
function pintarFolha() { const f = folhaViva(); if (!f) return fecharFolha(); $('#fo-cab').innerHTML = `<span>${pilha.length ? `<button type="button" class="lig" data-a="voltar">Voltar</button>` : ''}</span><h2>${esc(f.t)}</h2><span>${f.dir || '<button type="button" class="lig forte" data-a="fechar">OK</button>'}</span>`; $('#fo-c').innerHTML = f.html; if (f.depois) f.depois(); }
function folha(fn) { if (folhaViva && $('#folha').classList.contains('aberto')) pilha.push(folhaViva); folhaViva = fn; aoGravar = null; pintarFolha(); $('#fo-c').scrollTop = 0; abrirFundo(); }
function fecharFolha() { $('#folha').classList.remove('aberto'); document.documentElement.classList.remove('preso'); folhaViva = null; pilha = []; aoGravar = aoApagar = null; }
function voltarFolha() { aoGravar = aoApagar = null; if (!pilha.length) return fecharFolha(); folhaViva = pilha.pop(); pintarFolha(); }
ACAO.fechar = fecharFolha; ACAO.voltar = voltarFolha;
function formulario(o) {
  if (folhaViva) pilha.push(folhaViva);
  folhaViva = null; aoGravar = o.gravar; aoApagar = o.apagar || null;
  $('#fo-cab').innerHTML = `<span><button type="button" class="lig" data-a="voltar">Cancelar</button></span><h2>${esc(o.t)}</h2><span><button type="submit" class="lig forte">${esc(o.ok || 'Guardar')}</button></span>`;
  $('#fo-c').innerHTML = `<p class="fo-msg" role="alert"></p>${o.antes || ''}${o.campos}${o.apagar ? `<div class="grupo"><button type="button" class="apagar" data-a="apagar">${esc(o.apagarT || 'Apagar')}</button></div>` : ''}`;
  $('#fo-c').scrollTop = 0; abrirFundo(); const f = $('#fo-c [autofocus]'); if (f) f.focus();
}
const grupo = (campos, nota) => `<div class="grupo">${campos.join('')}</div>${nota ? `<p class="grupo-n">${nota}</p>` : ''}`;
const campo = (rot, id, op = {}) => `<label class="campo"><span>${esc(rot)}</span><input id="${id}" type="${op.tipo || 'text'}" value="${esc(op.v ?? '')}" placeholder="${esc(op.ph || '')}" maxlength="${op.max || 120}" ${op.modo ? `inputmode="${op.modo}"` : ''} ${op.req ? 'required' : ''} ${op.foco ? 'autofocus' : ''} autocomplete="off"></label>`;
const texto = (rot, id, v, ph) => `<label class="campo alto"><span>${esc(rot)}</span><textarea id="${id}" rows="3" maxlength="600" placeholder="${esc(ph || '')}">${esc(v || '')}</textarea></label>`;
const escolha = (rot, id, l, v) => `<label class="campo"><span>${esc(rot)}</span><select id="${id}">${l.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const val = id => $('#' + id).value.replace(/\s+/g, ' ').trim();
$('#fo').addEventListener('submit', async ev => {
  ev.preventDefault(); if (!aoGravar) return; const m = $('.fo-msg'), b = $('#fo-cab [type=submit]'), fn = aoGravar; m.textContent = ''; b.disabled = true; b.textContent = 'A guardar…';
  try { await fn(); if (aoGravar === fn) voltarFolha(); } catch (e) { if (aoGravar === fn) { m.textContent = e.message; b.disabled = false; b.textContent = 'Guardar'; } else falhou(e); }
});
ACAO.apagar = async (x, b) => { if (!b.dataset.sim) { b.dataset.sim = 1; b.textContent = 'Toca outra vez para confirmar'; return; } const fn = aoApagar; b.disabled = true; try { await fn(); voltarFolha(); } catch (e) { $('.fo-msg').textContent = e.message; b.disabled = false; } };
$('#folha').addEventListener('click', e => { if (e.target.id === 'folha' && !aoGravar) fecharFolha(); });

/* ---------- Juntar (o botão + em cima) ---------- */
ACAO.juntar = () => folha(() => ({ t: 'Juntar', html: `<div class="grupo">${[['Tarefa', 'Com ou sem dia marcado', 'certo', 'tarefa'], ['Lembrete para uma aula', 'O que levar ou fazer', 'escola', 'lembrete'], ['Teste ou avaliação', 'Entra na agenda e na Escola', 'nota', 'avaliacao'], ['Treino', 'Se a Whoop não o apanhou', 'peso', 'treino'], ['Gasto ou entrada', 'Dinheiro que já saiu ou entrou', 'euro', 'novoMov'], ['Planear dinheiro', 'O que vai entrar ou sair', 'cal', 'prev|novo|saida'], ['Nota ou ideia', 'O Claude arruma-a na próxima sessão', 'livro', 'nota']].map(x => linha(x[0], esc(x[1]), { a: x[3], esq: `<span class="li-i">${ico(x[2])}</span>` })).join('')}</div>` }));
ACAO.tarefa = id => {
  const x = docTar().tarefas.find(t => t.id === id), nid = x ? id : novoId('t');
  formulario({ t: x ? 'Tarefa' : 'Nova tarefa', campos: grupo([campo('O quê', 'ta-t', { v: x && x.txt, ph: 'Ligar ao barbeiro', req: true, foco: !x }), campo('Dia', 'ta-d', { tipo: 'date', v: x ? x.data || '' : E.pag === 'agenda' && E.dia > hojeS() ? E.dia : hojeS() })], 'Sem dia, fica no fim da lista.'),
    gravar: () => { const t = val('ta-t'), ds = $('#ta-d').value || null; if (!t) throw new Error('Escreve a tarefa.'); return gravar('tarefas', d => { const y = d.tarefas.find(t => t.id === nid); if (y) { y.txt = t; y.data = ds; } else d.tarefas.push({ id: nid, txt: t, data: ds, feito: null, criado: hojeC() }); }); },
    apagar: x && (() => gravar('tarefas', d => { d.tarefas = d.tarefas.filter(t => t.id !== id); })) });
};
const opDisc = () => docEsc().disciplinas.map(d => [d.id, d.nome]);
ACAO.lembrete = v => {
  const [disc0, ds0] = v.split('|'), x = docEsc().pendentes.find(p => p.id === v), disc = x ? x.disc : disc0 || (docEsc().disciplinas[0] || {}).id, px = d => (proximaAula(d, hojeS(), agoraMin()) || {}).ds || hojeS(), id = x ? x.id : novoId('l');
  formulario({ t: x ? 'Lembrete' : 'Lembrete para a aula', campos: grupo([campo('O quê', 'le-t', { v: x && x.txt, ph: 'Levar a calculadora', req: true, foco: !x, max: 100 }), escolha('Disciplina', 'le-d', opDisc(), disc), campo('Aula de', 'le-dt', { tipo: 'date', v: x ? x.data : ds0 || px(disc), req: true })], 'A aula fica assinalada até riscares o lembrete.'),
    gravar: () => { const t = val('le-t'), di = $('#le-d').value, ds = $('#le-dt').value; if (!t || !ds) throw new Error('Falta o texto ou o dia.'); return gravar('escola', d => { d.pendentes = d.pendentes || []; const n = { id, disc: di, data: ds, txt: t, feito: null }, i = d.pendentes.findIndex(p => p.id === id); if (i < 0) d.pendentes.push(n); else d.pendentes[i] = n; }); },
    apagar: x && (() => gravar('escola', d => { d.pendentes = d.pendentes.filter(p => p.id !== id); })) });
  if (!x && !ds0) $('#le-d').onchange = e => { $('#le-dt').value = px(e.target.value); };
};
const lerNota = t => { t = t.trim().replace(',', '.'); if (!t) return null; const v = Number(t); if (!isFinite(v) || v < 0 || v > 20) throw new Error('A nota vai de 0 a 20.'); return v; };
ACAO.avaliacao = v => {
  const a = avaliacoes().find(x => x.id === v), id = a ? a.id : novoId(''), x = a || { disc: discPor(v) ? v : (docEsc().disciplinas[0] || {}).id, tipo: 'Teste', data: /^\d{4}-/.test(v) ? v : '', titulo: '', nota: null };
  formulario({ t: a ? 'Avaliação' : 'Marcar avaliação', campos: grupo([escolha('Disciplina', 'av-d', opDisc(), x.disc), escolha('Tipo', 'av-t', ['Teste', 'Trabalho', 'Oral', 'Ficha', 'Outro'].map(t => [t, t]), x.tipo), campo('Dia', 'av-dt', { tipo: 'date', v: x.data || '', req: !a || !!a.data }), campo('Título', 'av-ti', { v: x.titulo, ph: 'Teste 3', max: 80 }), campo('Nota', 'av-n', { v: x.nota == null ? '' : notaT(x.nota), ph: 'por saber', modo: 'decimal', max: 5 })]),
    gravar: () => { const n = { disc: $('#av-d').value, tipo: $('#av-t').value, titulo: val('av-ti'), nota: lerNota($('#av-n').value) }, data = $('#av-dt').value;
      return gravar('escola', d => { d.avaliacoes_sem_data = d.avaliacoes_sem_data || []; const i = d.avaliacoes.findIndex(y => y.id === id), j = d.avaliacoes_sem_data.findIndex(y => y.id === id), novo = { ...(d.avaliacoes[i] || d.avaliacoes_sem_data[j] || {}), id, ...n };
        if (data) { novo.data = data; delete novo.periodo; if (j >= 0) d.avaliacoes_sem_data.splice(j, 1); if (i >= 0) d.avaliacoes[i] = novo; else d.avaliacoes.push(novo); } else if (j >= 0) d.avaliacoes_sem_data[j] = novo; else throw new Error('Falta o dia.'); }); },
    apagar: a && (() => gravar('escola', d => { d.avaliacoes = d.avaliacoes.filter(y => y.id !== id); d.avaliacoes_sem_data = (d.avaliacoes_sem_data || []).filter(y => y.id !== id); })) });
};
ACAO.nota = () => formulario({ t: 'Nota', ok: 'Guardar', campos: grupo([texto('Nota', 'no-t', '', 'Uma ideia, algo para ler, um recado para o Claude')]), gravar: async () => { const t = $('#no-t').value.trim(); if (!t) throw new Error('Escreve alguma coisa.'); await captura(t); toast('Nota guardada'); } });

/* ---------- Fecho do dia ---------- */
ACAO.fecho = () => {
  const s = sugestoes(mais(hojeS(), 1)).filter(x => x.s !== 'A tua prioridade').slice(0, 3), t = agoraMin(), hs = [...new Set([hm(Math.ceil(t / 5) * 5), hm(diaDe(hojeS()).fecho.ini), hm(diaDe(hojeS()).fecho.fim)])];
  const opc = (id, l) => `<div class="opcs">${l.map(x => `<button type="button" data-a="por|${id}|${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  formulario({ t: 'Fecho do dia', ok: 'Fechar o dia', campos: `<h3 class="perg">O que correu bem hoje?</h3>${grupo([texto('', 'fe-a', '', 'Uma coisa chega')])}<h3 class="perg">A prioridade de amanhã</h3>${grupo([campo('', 'fe-b', { ph: 'Só uma', max: 200, req: true })])}${opc('fe-b', s.map(x => x.t))}<h3 class="perg">Telemóvel fora do quarto às</h3>${grupo([campo('', 'fe-c', { ph: '22:00', max: 20 })])}${opc('fe-c', hs)}`,
    gravar: async () => { const a = $('#fe-a').value.trim(), b = val('fe-b'), c = val('fe-c'); if (!a || !b) throw new Error('Faltam as duas primeiras respostas.'); await enviar('/api/fecho', { a, b, c }); } });
};
ACAO.por = v => { const i = v.indexOf('|'); $('#' + v.slice(0, i)).value = v.slice(i + 1); };

/* ---------- Foco: um temporizador para os tempos livres ---------- */
let focoT = null, ecra = null;
const foco = () => { try { return JSON.parse(localStorage.getItem('foco')); } catch { return null; } };
ACAO.focar = v => { const [id, ...r] = v.split('|'), t = r.join('|'), n = diaDe(hojeS()).l.find(x => x.ini > agoraMin() && x.tipo !== 'livre' && !x.opc), max = n ? n.ini - agoraMin() : 999;
  folha(() => ({ t: 'Começar', html: `<h3 class="foco-t">${esc(t)}</h3><div class="foco-m">${[15, 25, 45].map(m => `<button data-a="arrancar|${m}|${esc(id)}|${esc(t)}" ${m > max ? 'disabled' : ''}><b>${m}</b>min</button>`).join('')}</div>${n ? `<p class="grupo-n">A seguir: ${esc(n.t)} às ${hm(n.ini)}.</p>` : ''}` })); };
ACAO.arrancar = v => { const [m, id, ...t] = v.split('|'); localStorage.setItem('foco', JSON.stringify({ fim: Date.now() + m * 6e4, tot: m * 6e4, id, t: t.join('|') })); fecharFolha(); verFoco(); };
function verFoco() {
  const f = foco(), e = $('#foco'); clearInterval(focoT); if (!f) { e.hidden = true; if (ecra) { ecra.release().catch(() => {}); ecra = null; } return; }
  if (!ecra && navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { ecra = w; }).catch(() => {});
  e.hidden = false; e.innerHTML = `<div><p>${esc(f.t)}</p><strong></strong><div class="foco-b"><i></i></div><div class="foco-a"></div></div>`; let fim = null;
  const passo = () => { const r = Math.max(0, f.fim - Date.now()), s = Math.ceil(r / 1000), ac = !r;
    $('strong', e).textContent = ac ? 'Acabou' : `${Math.floor(s / 60)}:${pad(s % 60)}`; $('.foco-b i', e).style.transform = `scaleX(${1 - r / f.tot})`;
    if (ac !== fim) { fim = ac; $('.foco-a', e).innerHTML = (f.id && ac ? `<button data-a="focoFim|${esc(f.id)}">Está feito</button>` : '') + '<button data-a="focoMais">Mais 5 min</button><button data-a="focoFim|">' + (ac ? 'Fechar' : 'Parar') + '</button>'; } if (ac) clearInterval(focoT); };
  focoT = setInterval(passo, 500); passo();
}
ACAO.focoMais = () => { const f = foco(); if (!f) return; f.fim = Math.max(f.fim, Date.now()) + 3e5; f.tot += 3e5; localStorage.setItem('foco', JSON.stringify(f)); verFoco(); };
ACAO.focoFim = id => { localStorage.removeItem('foco'); verFoco(); if (id) ACAO.feito(id); };

/* ---------- Estado e sincronizar ---------- */
let aSinc = false;
ACAO.estado = () => folha(() => {
  const q = t => t ? `${quando(t.slice(0, 10))} às ${t.slice(11, 16)}` : 'sem registo', w = (D.estado || '').match(/Última tentativa:\s*(\S+ \S+)/), ok = /a funcionar/.test(D.estado || ''), ag = (json('agenda') || {}).gerado, mv = (json('fin') || {}).ultimo_movimento;
  return { t: 'Sistema', html: `<div class="grupo">${linha('Ligação', HUB.estado() === 'sem' ? 'Sem rede: estás a ver a última cópia' : 'Ligado ao GitHub')}${linha('Whoop', esc((ok ? '' : 'A última tentativa falhou · ') + q(w && w[1])))}${linha('Agenda', esc(q(ag)))}${linha('Último movimento da conta', esc(q(mv)))}</div><div class="grupo"><button class="larga" data-a="sincronizar" ${aSinc ? 'disabled' : ''}>${aSinc ? 'A sincronizar… (1 a 3 min)' : 'Sincronizar agora'}</button></div><div class="grupo"><button class="larga" data-a="chave">Trocar a chave do GitHub</button></div>` };
});
ACAO.chave = () => { fecharFolha(); HUB.trocarChave(); };
ACAO.sincronizar = async () => { if (aSinc) return; aSinc = true; desenhar(); try { await post('/api/sinc'); for (let i = 0; i < 120; i++) { await new Promise(r => setTimeout(r, 3000)); if (!(await fetch('/api/sinc').then(r => r.json())).aCorrer) break; } } catch { /* a ponte já avisou */ } aSinc = false; await carregar(); desenhar(); };
