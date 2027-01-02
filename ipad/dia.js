/* ---------- Hub do iPad: Hoje e Agenda ---------- */
'use strict';
/* ---------- A lista do dia por horas ---------- */
function linhaDia(x, ds, m) {
  const ja = m != null && x.fim <= m, ag = m != null && x.ini <= m && m < x.fim, c = x.teste ? 'vermelho' : COR[x.tipo];
  const pend = x.tipo === 'aula' && !x.opc && !ja ? porFazer().filter(p => p.marca && p.disc && p.tipo !== 'tarefa' && curtaD(p.disc) === curtaD(x.disc) && (proximaAula(x.disc, p.data && p.data > hojeS() ? p.data : hojeS(), p.data && p.data > hojeS() ? 0 : agoraMin()) || {}).ds === ds) : [];
  const a = x.tipo === 'aula' ? `aula|${ds}|${x.disc}|${x.ini}` : x.tipo === 'fecho' ? ds === hojeS() ? 'fecho' : '' : x.tipo === 'ginasio' ? 'ir|corpo' : x.tipo === 'viagem' || x.sub === 'acordar' ? `planear|${ds}` : x.tipo === 'plano' ? `bloco|${ds}|${x.id}` : x.passe ? 'passe|0' : '';
  const s = [x.teste ? `<em class="t-vermelho">${esc(x.teste)}</em>` : '', x.s ? esc(x.s) : '', ...pend.map(p => `<em class="t-vermelho">${esc(p.t)}</em>`)].filter(Boolean).join(' · ');
  if (x.tipo === 'livre') return `<button class="hr livre ${ja ? 'ja' : ''} ${ag ? 'ag' : ''}" data-a="bloco|${ds}||${x.ini}|${x.fim}"><time>${hm(x.ini)}</time><i></i><div class="hr-c"><b>${x.almoco ? `${esc(x.t)}, com almoço` : esc(x.t)}</b><small>${x.onde ? esc(x.onde) + ' · ' : ''}${x.sug && !ja && !ag ? esc(x.sug.t) : 'Tocar para planear'}</small></div></button>`;
  const g = a ? 'button' : 'div';
  return `<${g} class="hr c-${c} ${ja ? 'ja' : ''} ${ag ? 'ag' : ''} ${x.opc ? 'opc' : ''}"${a ? ` data-a="${esc(a)}"` : ''}><time>${hm(x.ini)}${x.fim > x.ini && x.tipo !== 'viagem' ? `<small>${hm(x.fim)}</small>` : ''}</time><i></i><span class="hr-c"><b>${esc(x.t)}</b>${s ? `<small>${s}</small>` : ''}</span></${g}>`;
}
// Ginásio sem hora fixa: uma linha sem horas, antes do primeiro tempo livre
const linhaFlex = (f, ja, ds) => `<button class="hr c-verde ${ja || f.feito ? 'ja' : ''}" data-a="planear|${ds}"><time class="sh">${esc(f.q.replace(/^(de|à|ao) /, ''))}</time><i></i><span class="hr-c"><b>${esc(f.t)}</b><small>${f.feito ? 'Feito' : 'À hora que quiseres'}</small></span></button>`;
function listaDia(ds) {
  const d = diaDe(ds), m = ds === hojeS() ? agoraMin() : null, ja = m == null ? [] : d.l.filter(x => x.fim <= m), antes = ja.length > 1 ? ja : [];
  return `${d.topo.length ? `<div class="topo">${d.topo.map(t => `<span class="c-${COR[t.tipo]}">${esc(t.t)}</span>`).join('')}</div>` : ''}<div class="horas">${antes.length ? `<button class="passou" data-a="passado">${E.passado ? 'Esconder o que já passou' : `${antes.length} já ${antes.length === 1 ? 'passou' : 'passaram'}`}</button>` : ''}${(v => { const i = d.flex ? Math.max(0, v.findIndex(x => x.tipo === 'livre')) : -1, o = v.map(x => linhaDia(x, ds, m)); if (i >= 0 && !(m != null && d.primeira && m >= d.primeira.ini && !E.passado)) o.splice(i, 0, linhaFlex(d.flex, m != null && d.primeira && m >= d.primeira.ini, ds)); return o.join(''); })(d.l.filter(x => E.passado || !antes.includes(x)))}</div>`;
}
ACAO.passado = () => { E.passado = !E.passado; desenhar(); };
const resumoDia = ds => { const d = diaDe(ds), v = d.l.find(x => x.sub === 'volta'); return d.escola ? `${d.com && d.com.acordar != null ? `Acordas às ${hm(d.com.acordar)}, sais` : 'Sais'} às ${hm(d.l.find(x => x.sub === 'ida')?.ini ?? d.primeira.ini)}${v ? `, em casa às ${hm(v.fim)}` : ''}` : 'Sem aulas'; };

ACAO.aula = v => { const [ds, disc, ini] = v.split('|'); folha(() => {
  const x = diaDe(ds).l.find(a => a.disc === disc && a.ini === +ini); if (!x) return null;
  const pend = porFazer().filter(p => p.disc && curtaD(p.disc) === curtaD(disc)), sg = proximaAula(disc, ds, x.fim), t = pend.find(p => p.tipo === 'teste');
  return { t: x.t, html: `<div class="grupo">${linha('Quando', `${esc(maiuscula(quando(ds)))}, ${hm(x.ini)} às ${hm(x.fim)}`)}${linha('Onde', esc(x.s || 'por saber'))}${linha('Próximo teste', t ? esc(maiuscula(quando(t.data))) : 'Por marcar')}${sg ? linha('Aula seguinte', `${esc(maiuscula(quando(sg.ds)))}, ${hm(sg.ini)} · ${esc(sala(sg.sala))}`) : ''}</div>
    ${pend.some(p => p.marca) ? `<h3 class="perg">Por fazer</h3><div class="grupo">${pend.filter(p => p.marca).map(linhaFazer).join('')}</div>` : ''}
    <div class="grupo"><button class="larga" data-a="lembrete|${esc(disc)}|${ds}">Juntar lembrete para esta aula</button><button class="larga" data-a="disc|${esc(disc)}">Notas de ${esc(x.t)}</button></div>` }; }); };
/* ---------- Planear o dia: cada toque grava logo ---------- */
const fichas = (l, v) => `<div class="fichas">${l.map(([a, t, s, k]) => `<button data-a="${esc(a)}" aria-pressed="${k === v}"><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</button>`).join('')}</div>`;
const durGin = d => { const g = d.l.find(x => x.tipo === 'ginasio'); return g ? g.fim - g.ini : 90; };
// Horas a propor para o ginásio: cabem num tempo livre, sem tirar o almoço nem o último transporte
function horasGin(d, n) {
  const dura = [...d.l.filter(x => x.tipo === 'aula' && (!x.opc || x.vai)), ...d.l.filter(x => x.tipo === 'viagem' && x.sub !== 'volta')], fim = d.escola ? Math.max(...transportes('Regresso').map(x => x.ini), 0) || 1140 : 1260, ini = d.escola ? d.chegada + 10 : 540, l = [];
  for (let m = Math.ceil(ini / 30) * 30; m + n <= fim; m += 30) { const p = dura.filter(x => x.ini >= m).sort((a, b) => a.ini - b.ini)[0]; if (dura.some(x => choca(x, { ini: m, fim: m + n + 5 })) || (p && m + n > 720 && p.ini > 780 && p.ini - m - n < 45)) continue; l.push(m); }
  return l.length > 7 ? l.filter(m => m % 60 === 0) : l;
}
ACAO.planear = ds => folha(() => {
  const d = diaDe(ds), g = d.l.find(x => x.tipo === 'ginasio'), i = d.l.find(x => x.sub === 'bus'), v = d.l.find(x => x.sub === 'volta'), n = durGin(d), hs = horasGin(d, n), gi = g && g.ini, de = DIAS[dd(ds).getDay()], bl = d.l.filter(x => x.tipo === 'plano'), dur = (k, l) => segmentos(k, l, n);
  if (gi != null && !hs.includes(gi)) hs.push(gi), hs.sort((a, b) => a - b);
  const tit = (t, dir) => `<div class="plan-t"><h3>${t}</h3>${dir || ''}</div>`;
  const tempos = [...bl, ...d.livres].sort((a, b) => a.ini - b.ini).map(x => linha(x.tipo === 'plano' ? x.t : x.t, `${hm(x.ini)} às ${hm(x.fim)}${x.onde ? ' · ' + esc(x.onde.toLowerCase()) : ''}${x.almoco ? ' · com almoço' : ''}`, { a: x.tipo === 'plano' ? `bloco|${ds}|${x.id}` : `bloco|${ds}||${x.ini}|${x.fim}`, semSeta: x.tipo !== 'plano', cl: x.tipo === 'plano' ? '' : 'livre', esq: `<span class="tr c-${COR[x.tipo]}"></span>`, dir: x.tipo === 'plano' ? '' : '<span class="t-azul">Planear</span>' })).join('');
  return { t: `Plano de ${quando(ds)}`, html: `
    ${d.escola ? `${tit('Ida')}${comQuem().length ? `<div class="grupo bloco"><div class="plan-q">${segmentos('plCom|' + ds, comQuem().map(x => [x.k, 'Com ' + (x.k === 'mãe' ? 'a ' : 'o ') + x.k]), d.com.k)}<span class="sub">Acordar às <b>${hm(d.com.acordar)}</b>, sair às <b>${hm(d.com.sai)}</b></span></div>
      ${d.com.carro ? `<p class="sub plan-n">De carro, chegas à escola por volta das ${hm(d.chegada)}.</p>` : fichas(d.idas.map(x => [`plIda|${ds}|${x.h}`, x.h, `${x.comboio ? 'Comboio' : x.nome}, chega às ${hm(x.fim)}`, x.h]), i && i.h)}</div>` : ''}` : ''}
    ${tit('Ginásio', segmentos('plDur|' + ds, [[60, '1 h'], [90, '1 h 30'], [120, '2 h']], n))}
    <div class="grupo bloco">${fichas([...(d.flex ? [[`plGin|${ds}|`, 'Sem hora', maiuscula(d.flex.q), 'flex']] : []), ...hs.map(m => [`plGin|${ds}|${m}`, hm(m), `até às ${hm(m + n)}`, m]), [`plGin|${ds}|nao`, 'Não vou', '', 'nao']], g ? gi : d.flex ? 'flex' : 'nao')}<button class="larga" data-a="plGinH|${ds}">Outra hora</button></div>
    ${d.duv ? `${tit('Aula de dúvidas')}<div class="grupo bloco"><div class="plan-q">${segmentos('plDuv|' + ds, [['sim', 'Vou'], ['nao', 'Não vou']], d.pl.duv === true ? 'sim' : d.pl.duv === false || !d.l.includes(d.duv) ? 'nao' : '')}<span class="sub">${esc(d.duv.t)}, ${hm(d.duv.ini)} às ${hm(d.duv.fim)}</span></div></div>` : ''}
    ${tit('Tempos livres')}<div class="grupo">${tempos || vazio('Sem tempos livres.')}</div>
    ${d.fora.length ? `<div class="grupo">${d.fora.map(x => linha(x.t, `<em class="t-vermelho">Já não cabe às ${hm(x.ini)}</em>`, { a: `bloco|${ds}|${x.id}` })).join('')}</div>` : ''}
    ${d.escola ? `${tit('Regresso')}<div class="grupo bloco">${d.voltas.length ? fichas(d.voltas.map(x => [`plVolta|${ds}|${x.h}`, x.h, `${x.comboio ? 'Comboio' : x.nome}, em casa às ${hm(x.fim + 30)}`, x.h]), v && v.h) : vazio('Acabas depois do último transporte da lista.')}</div>` : ''}
    <div class="grupo"><button class="larga" data-a="plRepetir|${ds}">Repetir em ${[0, 6].includes(dd(ds).getDay()) ? 'todos os' : 'todas as'} ${de}s</button>${Object.keys(d.pl).length ? `<button class="larga" data-a="plLimpar|${ds}">Voltar ao dia normal</button>` : ''}</div>` }; });
const plano = (ds, x) => mudarPlano(ds, x).catch(falhou);
ACAO.plCom = v => { const [ds, k] = v.split('|'); plano(ds, { com: k }); };
ACAO.plIda = v => { const [ds, h] = v.split('|'); plano(ds, { ida: h }); };
ACAO.plVolta = v => { const [ds, h] = v.split('|'); plano(ds, { volta: h }); };
ACAO.plDuv = v => { const [ds, x] = v.split('|'); plano(ds, { duv: x === 'sim' }); };
ACAO.plGin = v => { const [ds, m] = v.split('|'); plano(ds, { gin: m === 'nao' ? 'nao' : m === '' ? undefined : { ini: hm(+m), fim: hm(+m + durGin(diaDe(ds))) } }); };
ACAO.plDur = v => { const [ds, n] = v.split('|'), g = diaDe(ds).l.find(x => x.tipo === 'ginasio'); if (!g) return toast('Escolhe primeiro a hora do ginásio'); plano(ds, { gin: { ini: hm(g.ini), fim: hm(g.ini + +n) } }); };
// Início e fim escritos à mão: têm de estar por ordem e não podem cair em cima de uma aula ou de uma viagem
function lerHoras(a, b, ds, menos) {
  const ini = min($('#' + a).value || 'x'), fim = min($('#' + b).value || 'x'); if (!isFinite(ini) || !isFinite(fim)) throw new Error('Falta a hora.'); if (fim <= ini) throw new Error('Tem de acabar depois de começar.');
  const c = diaDe(ds).l.find(x => ['aula', 'viagem', 'ginasio', 'plano'].includes(x.tipo) && (!x.opc || x.vai) && !menos(x) && choca(x, { ini, fim })); if (c) throw new Error(`Cai em cima de: ${c.t}, ${hm(c.ini)} às ${hm(c.fim)}.`);
  return { ini: hm(ini), fim: hm(fim) };
}
const hora2 = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
ACAO.plGinH = ds => { const d = diaDe(ds), g = d.l.find(x => x.tipo === 'ginasio'), a = g ? g.ini : horasGin(d, 90)[0] ?? 600;
  formulario({ t: 'Ginásio', campos: grupo([campo('Começa', 'pg-a', { tipo: 'time', v: hora2(a), req: true }), campo('Acaba', 'pg-b', { tipo: 'time', v: hora2(a + durGin(d)), req: true })]), gravar: () => mudarPlano(ds, { gin: lerHoras('pg-a', 'pg-b', ds, x => ['ginasio', 'plano'].includes(x.tipo) || x.sub === 'volta') }) }); };
ACAO.bloco = v => {
  const [ds, id, a, b] = v.split('|'), d = diaDe(ds), x = id && (planoDe(ds).blocos || []).find(y => y.id === id), nid = x ? id : novoId('b'), sg = sugestoes(ds).slice(0, 4), agr = ds === hojeS() ? Math.ceil(agoraMin() / 5) * 5 : 0;
  const i = x ? min(x.ini) : Math.max(+a, +a < agr && agr < +b - 10 ? agr : 0), f = x ? min(x.fim) : Math.min(+b, i + 90), ops = [...sg.map(s => s.t), 'Estudar', 'Almoço', 'Ler', 'Descansar'].filter((t, k, l) => l.indexOf(t) === k);
  formulario({ t: x ? 'Tempo planeado' : 'Planear tempo livre', antes: `<div class="opcs">${ops.map(t => `<button type="button" data-a="por|pb-t|${esc(t)}">${esc(t)}</button>`).join('')}</div>`,
    campos: grupo([campo('O quê', 'pb-t', { v: x ? x.t : '', ph: 'Escolhe em cima ou escreve', req: true }), campo('Começa', 'pb-a', { tipo: 'time', v: hora2(i), req: true }), campo('Acaba', 'pb-b', { tipo: 'time', v: hora2(f), req: true })]),
    gravar: () => { const t = val('pb-t'); if (!t) throw new Error('Diz o que vais fazer.'); const s = sugestoes(ds).find(y => y.t === t && y.id), n = { id: nid, ...lerHoras('pb-a', 'pb-b', ds, y => y.id === nid), t, ...(s ? { ref: s.id } : x && x.ref && x.t === t ? { ref: x.ref } : {}) };
      return mudarPlano(ds, { blocos: [...(planoDe(ds).blocos || []).filter(y => y.id !== nid), n] }); },
    apagar: x && (() => mudarPlano(ds, { blocos: (planoDe(ds).blocos || []).filter(y => y.id !== id) })) });
};
ACAO.plRepetir = ds => { const k = dd(ds).getDay(), p = structuredClone(planoDe(ds)), dd_ = diaDe(ds); if (p.blocos) p.blocos = p.blocos.filter(b => !b.ref); if (dd_.com) { p.com = dd_.com.k; } gravar('planos', d => { d.semana = d.semana || {}; d.semana[k] = p; }).then(() => toast(`Fica assim ${[0, 6].includes(k) ? 'em todos os' : 'em todas as'} ${DIAS[k]}s`), falhou); };
ACAO.plLimpar = ds => { const k = dd(ds).getDay(), so = !!docPlan().dias[ds]; gravar('planos', d => { if (so) delete (d.dias || {})[ds]; else delete (d.semana || {})[k]; }).catch(falhou); };
const btPlanear = ds => `<button class="bt leve peq" data-a="planear|${ds}">Planear</button>`;

/* ---------- Agora: o que está a acontecer e o que fazer ---------- */
const prep = ds => { try { const p = JSON.parse(localStorage.getItem('prep')); return p && p.ds === ds ? p.ks : []; } catch { return []; } };
const porPreparar = ds => { const k = prep(ds); return preparar(ds).filter(x => !k.includes(x.k)); };
function agora() {
  const h = hojeS(), d = diaDe(h), m = agoraMin(), f = d.fecho, am = mais(h, 1);
  const real = d.l.filter(x => x.tipo !== 'livre' && x.sub !== 'acordar' && (!x.opc || x.vai)), cur = real.filter(x => x.ini <= m && m < x.fim).pop(), px = real.find(x => x.ini > m);
  const seg = px ? `${px.t}${px.tipo === 'aula' && px.s ? `, ${px.s.toLowerCase()}` : ''} às ${hm(px.ini)}` : '';
  if (fechoFeito() && m >= f.ini - 120) return { c: 'indigo', r: 'Dia fechado', t: `Cama às ${hm(camaHoje())}`, s: diaDe(am).escola ? `Amanhã ${resumoDia(am).replace(/^./, c => c.toLowerCase())}.` : 'Amanhã não há aulas.' };
  if (m >= f.ini) return { c: 'indigo', r: 'Agora', t: 'Fecho do dia', s: `Dois minutos, e o telemóvel sai do quarto. Cama às ${hm(camaHoje())}.`, b: [['Fazer o fecho', 'fecho']] };
  if (cur && cur.tipo === 'plano') { const feito = !cur.ref || !porFazer().some(x => x.id === cur.ref); return { c: 'roxo', r: 'Agora', t: cur.t, s: `Até às ${hm(cur.fim)}${seg ? `. A seguir: ${seg}` : ''}`, p: (m - cur.ini) / (cur.fim - cur.ini), fim: cur.fim - m, b: [['Começar', `focar|${cur.ref}|${cur.t}`], ...(feito ? [] : [['Já está feito', 'feito|' + cur.ref]])] }; }
  if (cur && cur.tipo !== 'fecho') return { c: COR[cur.tipo], r: cur.sub === 'volta' ? 'A caminho de casa' : ['ida', 'bus'].includes(cur.sub) ? 'A caminho' : 'Agora', t: cur.sub === 'bus' || (cur.sub === 'ida' && !d.l.some(x => x.sub === 'bus')) ? `Chegas às ${hm(cur.fim)}` : cur.sub === 'ida' ? px.t : cur.sub === 'volta' ? `Em casa às ${hm(cur.fim)}` : cur.t, s: [cur.tipo === 'aula' || cur.tipo === 'ginasio' ? [cur.s, `até às ${hm(cur.fim)}`].filter(Boolean).join(', ') : '', cur.sub === 'ida' && px && px.sub === 'bus' ? px.s : seg ? `A seguir: ${seg}` : ''].filter(Boolean).join('. ').replace(/^./, c => c.toUpperCase()), p: (m - cur.ini) / (cur.fim - cur.ini), fim: cur.fim - m };
  if (px && px.sub === 'ida') return { c: 'cinza', r: 'A seguir', t: `Sais às ${hm(px.ini)}`, s: [px.s, d.primeira ? `Primeira aula: ${d.primeira.t}, ${d.primeira.s.toLowerCase()}, às ${hm(d.primeira.ini)}` : ''].filter(Boolean).join('. ') + '.', fim: px.ini - m };
  const falta = m >= 1080 ? porPreparar(am) : [], ate = px ? px.ini : f.ini;
  const livre = { c: 'nada', r: `Livre até às ${hm(ate)}`, falta: dura(ate - m), seg };
  if (falta.length) return { ...livre, t: 'Prepara o dia de amanhã', s: `${falta.length === 1 ? 'Falta' : 'Faltam'}: ${falta.map(x => x.t.toLowerCase()).join(', ')}.`, b: [['Planear amanhã', 'planear|' + am]] };
  const sl = sugestoes(h), jan = d.l.find(x => x.tipo === 'livre' && x.ini <= m && m < x.fim), l = jan && jan.sug ? [jan.sug, ...sl.filter(x => x.t !== jan.sug.t)] : sl;
  if (d.flex && !d.flex.feito && ate - m >= 75 && (!d.primeira || m < d.primeira.ini)) l.unshift({ t: d.flex.t, s: `Hoje ${d.flex.q}, à hora que quiseres`, gin: true });
  const u = l.filter(x => !AFAZER[x.id]); if (!u.length) return { ...livre, t: 'Nada por fazer', s: 'Descansa.' };
  const x = u[(E.troca || 0) % u.length];
  return { ...livre, t: x.t, s: x.s, b: [x.gin ? ['Marcar hora', 'planear|' + h] : ['Começar', `focar|${x.id || ''}|${x.t}`], ...(x.gin ? [['Já treinei', 'treino']] : []), ...(x.id ? [['Já está feito', 'feito|' + x.id]] : []), ...(u.length > 1 ? [['Outra coisa', 'trocar']] : [])] };
}
ACAO.trocar = () => { E.troca = (E.troca || 0) + 1; desenhar(); };
function cartaoAgora() {
  const a = agora();
  return `<section class="agora c-${a.c}"><p class="ag-r"><span>${esc(a.r)}</span>${a.falta ? `<span>${esc(a.falta)}</span>` : a.fim ? `<span>${a.p == null ? 'daqui a ' : a.fim === 1 || a.fim === 60 ? 'falta ' : 'faltam '}${dura(a.fim)}</span>` : ''}</p><h2>${esc(a.t)}</h2>${a.s ? `<p class="ag-s">${esc(a.s)}</p>` : ''}
    ${a.p != null ? `<div class="ag-b"><i style="width:${Math.round(a.p * 100)}%"></i></div>` : ''}${a.b ? `<div class="ag-a">${a.b.map(([t, x], i) => `<button class="bt ${i ? 'leve' : ''}" data-a="${esc(x)}">${esc(t)}</button>`).join('')}</div>` : ''}${a.c === 'nada' && a.seg ? `<p class="ag-n">A seguir: ${esc(a.seg)}</p>` : ''}</section>`;
}

/* ---------- Por fazer ---------- */
function linhaFazer(x) {
  const h = hojeS(), at = x.data && x.data < h, an = AFAZER[x.id], q = x.data ? `<em class="${at || x.data === h ? 't-vermelho' : x.data === mais(h, 1) ? 't-laranja' : ''}">${at ? 'Atrasado, era ' : ''}${esc(at ? quando(x.data) : maiuscula(quando(x.data)))}${x.hora ? ` às ${esc(x.hora)}` : ''}</em>` : '';
  const abre = { tarefa: 'tarefa|' + x.id, lembrete: 'lembrete|' + x.id, entrega: 'disc|' + x.disc, teste: 'avaliacao|' + x.id, passe: 'passe|' + x.i, gastos: 'porClassificar' }[x.tipo];
  const i = { teste: 'nota', passe: 'bus', gastos: 'cartao' }[x.tipo];
  return linha(x.t, [q, x.s ? x.tipo === 'entrega' ? esc(nomeD(x.disc)) : esc(x.s) : ''].filter(Boolean).join(' · '), { a: abre, semSeta: !!x.marca, cl: an ? 'feito' : '', esq: x.marca ? visto(an, 'feito|' + x.id, 'Marcar como feito: ' + x.t) : `<span class="li-i ${x.urgente ? 'c-vermelho' : ''}">${ico(i)}</span>` });
}
ACAO.porClassificar = () => { E.cat = 'por-classificar'; E.mes = null; ACAO.ir('dinheiro'); folhaCat('por-classificar', true); };
function cartaoFazer() {
  const l = porFazer(), v = avisosPorVer(), perto = l.filter(x => !x.data || difDias(hojeS(), x.data) <= 7), resto = l.length - perto.length;
  return cartao('Por fazer', (perto.length ? `<div class="lista">${perto.map(linhaFazer).join('')}</div>` : vazio('Tudo em dia.')) + (resto ? `<button class="rodape" data-a="verFazer">Mais ${resto} para depois</button>` : '') + (v.length ? `<button class="rodape" data-a="verAvisos">${v.length === 1 ? '1 aviso' : `${v.length} avisos`} do Classroom por ver</button>` : ''), { dir: redondo('mais', 'tarefa', 'Nova tarefa') });
}
ACAO.verFazer = () => folha(() => ({ t: 'Por fazer', html: `<div class="grupo">${porFazer().map(linhaFazer).join('')}</div>` }));
const linhaAviso = (a, todos) => { const an = AFAZER[a.id]; return `<div class="li aviso ${an ? 'feito' : ''}">${todos ? '' : visto(an, 'visto|' + a.id, 'Marcar como visto')}<div class="li-c"><span class="li-t"><b>${esc(nomeD(a.disc))}</b><small>${esc(maiuscula(a.tipo))} · ${esc(quando(a.data))}</small><span class="av-t">${esc(a.txt)}</span></span></div></div>`; };
ACAO.verAvisos = () => folha(() => ({ t: 'Avisos', html: avisosPorVer().length ? `<div class="grupo">${avisosPorVer().map(a => linhaAviso(a)).join('')}</div>` : vazio('Nada por ver.') }));

/* ---------- Preparar, registar e números ---------- */
function cartaoPreparar(ds) {
  const l = preparar(ds), k = prep(ds); if (!l.length) return '';
  return cartao(`Para levar ${quando(ds)}`, `<div class="lista">${l.map(x => linha(x.t, esc(x.s), { cl: k.includes(x.k) ? 'feito' : '', esq: visto(k.includes(x.k), `prep|${ds}|${x.k}`, 'Pronto: ' + x.t) })).join('')}</div>`);
}
ACAO.prep = v => { const [ds, k] = v.split('|'), l = prep(ds); localStorage.setItem('prep', JSON.stringify({ ds, ks: l.includes(k) ? l.filter(x => x !== k) : [...l, k] })); desenhar(); };
function registo(ds) {
  const x = diaAl(docAlim(), ds), m = ds === hojeS() ? agoraMin() : 9999, px = REFS.find(([k, , h]) => !comeu(x.refeicoes[k]) && h + 90 >= m), g = garrafa(), n = x.garrafas || 0, nm = { pa: 'Manhã', almoco: 'Almoço', lanche: 'Lanche', jantar: 'Jantar', ceia: 'Ceia' };
  return `<div class="refs">${REFS.map(([k, t]) => `<button aria-pressed="${comeu(x.refeicoes[k])}" class="${px && px[0] === k ? 'segue' : ''}" data-a="refeicao|${ds}|${k}" aria-label="${t}"><i>${ico('certo')}</i><span>${nm[k]}</span></button>`).join('')}</div>
    <div class="agua"><span class="li-i c-azul">${ico('agua')}</span><span class="li-t"><b>${String(r2(n * g)).replace('.', ',')} L de água</b><small>Meta: ${META_AGUA} L</small></span>${n ? `<button class="red" data-a="agua|${ds}|${n - 1}" aria-label="Tirar uma garrafa">${ico('menos')}</button>` : ''}<button class="red" data-a="agua|${ds}|${n + 1}" aria-label="Mais uma garrafa">${ico('mais')}</button></div>
    <div class="supl">${[['creatina', 'Creatina'], ['proteina', 'Batido']].map(([k, t]) => `<button aria-pressed="${!!x[k]}" data-a="supl|${ds}|${k}">${ico('certo')}${t}</button>`).join('')}</div>`;
}
ACAO.refeicao = v => { const [ds, k] = v.split('|'), on = !comeu(diaAl(docAlim(), ds).refeicoes[k]); mudarDia(ds, x => { x.refeicoes[k] = on; }).catch(falhou); };
ACAO.agua = v => { const [ds, n] = v.split('|'); mudarDia(ds, x => { x.garrafas = Math.max(0, +n); }).catch(falhou); };
ACAO.supl = v => { const [ds, k] = v.split('|'), on = !diaAl(docAlim(), ds)[k]; mudarDia(ds, x => { x[k] = on; }).catch(falhou); };
function cartaoNumeros() {
  const n = noites().slice(-1)[0], s = disponivel(), nova = n && n.data === hojeC();
  const c = (t, v, x, a, cl) => `<button data-a="${a}"><small>${t}</small><b class="${cl || ''}">${v}</b><span>${x}</span></button>`;
  return `<section class="cartao nums">${c('Sono', n ? dura(n.h * 60) : '–', n ? nova ? `deitar às ${n.deitar}` : `noite de ${curta(n.data)}` : '', 'ir|corpo')}${c('Recuperação', n && n.rec != null ? `${Math.round(n.rec)}%` : '–', n && n.rec != null ? zona(n.rec).t.split(/[,:]| para /)[0] : '', 'ir|corpo', n && n.rec != null ? 't-' + zona(n.rec).c : '')}${c('Saldo', eur(s), (p => p ? `${p.ent ? '+ ' : ''}${esc(p.t)} ${quando(p.ds)}` : '')(previsto(mais(hojeC(), 30)).find(p => !p.atraso)), 'ir|dinheiro')}</section>`;
}
function cartaoProximos() {
  const l = proximosDias(5);
  return cartao('Próximos dias', `<div class="prox">${l.map(d => `<button data-a="ir|agenda:${d.ds}"><span class="pr-d"><small>${DIAS[dd(d.ds).getDay()].slice(0, 3)}</small><b>${+d.ds.slice(8)}</b></span><span class="pr-l">${d.r ? `<span>${esc(d.r)}</span>` : ''}${d.x.map(x => `<span class="c-${x.teste ? 'vermelho' : COR[x.tipo]}"><i></i>${esc(x.t)}${x.h ? `<small>${x.h}</small>` : ''}</span>`).join('')}${!d.r && !d.x.length ? '<span class="pr-v">Livre</span>' : ''}</span></button>`).join('')}</div>`, { dir: ligacao('Agenda', 'ir|agenda') });
}
PAG.hoje = {
  titulo: () => `${maiuscula(DIAS[dd(hojeS()).getDay()])}, ${curta(hojeS())}`,
  html: () => {
    const h = hojeS(), am = mais(h, 1), v = E.ver === am ? am : h, noite = agoraMin() >= 1080, cheio = diaDe(v).escola, pr = v === am || noite ? cartaoPreparar(am) : '';
    return `<div class="duas"><div>${cartaoAgora()}${cartao(v === h ? 'O teu dia' : 'O dia de amanhã', `<p class="sub">${esc(resumoDia(v))}</p>${listaDia(v)}`, { dir: `<span class="setas">${btPlanear(v)}${segmentos('ver', [[h, 'Hoje'], [am, 'Amanhã']], v)}</span>` })}${cheio ? '' : cartaoProximos()}</div><div>${pr}${cartaoFazer()}${cartao('Registar', registo(h))}${cartaoNumeros()}${cheio ? cartaoProximos() : ''}</div></div>`;
  },
};
ACAO.ver = v => { E.ver = v; desenhar(); };

/* ---------- Agenda ---------- */
ACAO.dia = ds => { E.dia = ds; E.mesAg = ds.slice(0, 7); desenhar(); };
ACAO.mesAg = n => { const [a, m] = E.mesAg.split('-').map(Number), d = new Date(a, m - 1 + +n, 1); E.mesAg = dia(d).slice(0, 7); desenhar(); };
function marcasDia(ds) { const d = diaDe(ds); return [d.l.some(x => x.teste) || d.topo.some(x => x.tipo === 'aula' && !/^Entregar/.test(x.t)) ? 'vermelho' : '', d.topo.some(x => /^Entregar/.test(x.t)) || docTar().tarefas.some(t => !t.feito && t.data === ds) ? 'azul' : '', d.l.some(x => x.tipo === 'outro' && !/^Revisão semanal/.test(x.t)) || d.topo.some(x => x.tipo === 'outro') ? 'laranja' : ''].filter(Boolean); }
PAG.agenda = {
  titulo: () => 'Agenda',
  html: () => {
    const h = hojeS(); if (!E.dia) E.dia = h; if (!E.mesAg) E.mesAg = E.dia.slice(0, 7);
    const [a, m] = E.mesAg.split('-').map(Number), um = E.mesAg + '-01', ini = segDe(um), n = mais(ini, 34) < dia(new Date(a, m, 0)) ? 42 : 35, ds = E.dia, fer = s => feriados(+s.slice(0, 4)).has(s);
    const cal = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(x => `<span>${x}</span>`).join('') + [...Array(n)].map((_, i) => { const s = mais(ini, i); return `<button class="${s.slice(0, 7) !== E.mesAg ? 'fora' : ''} ${s === h ? 'hj' : ''} ${fer(s) || dd(s).getDay() === 0 ? 'fer' : ''}" aria-pressed="${s === ds}" data-a="dia|${s}" aria-label="${DIAS[dd(s).getDay()]}, ${curta(s)}"><b>${+s.slice(8)}</b><i>${marcasDia(s).map(c => `<u class="c-${c}"></u>`).join('')}</i></button>`; }).join('');
    const tar = docTar().tarefas.filter(t => t.data === ds && !t.feito).map(t => ({ id: t.id, tipo: 'tarefa', data: t.data, t: t.txt, s: '', marca: true })), g = (json('agenda') || {}).gerado, lim = g && ds > mais(g, 31);
    const f = []; for (let i = 0; i < 60 && f.length < 8; i++) { const s = mais(h, i), d = diaDe(s); [...d.topo, ...d.l.filter(x => x.teste || x.tipo === 'outro').map(x => ({ ...x, t: x.teste ? `${x.teste}: ${x.t}` : x.t }))].forEach(x => { if (f.length < 8 && !(i === 0 && x.fim && x.fim <= agoraMin()) && !f.some(y => y.t === x.t)) f.push({ ...x, ds: s }); }); }
    return `<div class="duas ag"><div>${cartao(`${maiuscula(MESES_L[m - 1])} de ${a}`, `<div class="mes">${cal}</div>`, { dir: `<span class="setas">${redondo('esq', 'mesAg|-1', 'Mês anterior')}${redondo('dir', 'mesAg|1', 'Mês seguinte')}</span>` })}
      ${cartao('A seguir', f.length ? `<div class="lista">${f.map(x => linha(x.t, `${esc(maiuscula(quando(x.ds)))}${x.ini != null ? ` às ${hm(x.ini)}` : ''}`, { a: 'dia|' + x.ds, semSeta: true, esq: `<span class="tr c-${x.teste ? 'vermelho' : COR[x.tipo]}"></span>` })).join('')}</div>` : vazio('Nada marcado.'))}</div>
      <div>${cartao(`${maiuscula(quando(ds))}${/,/.test(quando(ds)) ? '' : `, ${curta(ds)}`}`, `<p class="sub">${esc(resumoDia(ds))}</p>${tar.length ? `<div class="lista">${tar.map(linhaFazer).join('')}</div>` : ''}${listaDia(ds)}${lim ? '<p class="grupo-n">Só as aulas: a agenda do Google chega até 31 dias à frente.</p>' : ''}`, { dir: `<span class="setas">${btPlanear(ds)}${redondo('mais', 'juntarDia|' + ds, 'Juntar a este dia')}</span>` })}</div></div>`;
  },
};
ACAO.juntarDia = ds => folha(() => ({ t: maiuscula(quando(ds)), html: `<div class="grupo">${linha('Tarefa', '', { a: 'tarefa', esq: `<span class="li-i">${ico('certo')}</span>` })}${linha('Teste ou avaliação', '', { a: 'avaliacao|' + ds, esq: `<span class="li-i">${ico('nota')}</span>` })}</div><p class="grupo-n">Eventos com hora criam-se no Google Calendar. Chegam aqui na atualização seguinte.</p>` }));
