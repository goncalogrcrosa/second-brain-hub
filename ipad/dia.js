/* ---------- Hub do iPad: Hoje e Agenda ---------- */
'use strict';
/* ---------- A lista do dia por horas ---------- */
function linhaDia(x, ds, m) {
  const ja = m != null && x.fim <= m, ag = m != null && x.ini <= m && m < x.fim, c = x.teste ? 'vermelho' : COR[x.tipo];
  const pend = x.tipo === 'aula' && !x.opc && !ja ? porFazer().filter(p => p.marca && p.disc && p.tipo !== 'tarefa' && curtaD(p.disc) === curtaD(x.disc) && (proximaAula(x.disc, p.data && p.data > hojeS() ? p.data : hojeS(), p.data && p.data > hojeS() ? 0 : agoraMin()) || {}).ds === ds) : [];
  const a = x.tipo === 'aula' ? `aula|${ds}|${x.disc}|${x.ini}` : x.tipo === 'fecho' ? ds === hojeS() ? 'fecho' : '' : x.tipo === 'ginasio' ? 'ir|corpo' : x.tipo === 'viagem' ? `viagem|${ds}` : x.passe ? 'passe|0' : '';
  const s = [x.teste ? `<em class="t-vermelho">${esc(x.teste)}</em>` : '', x.s ? esc(x.s) : '', ...pend.map(p => `<em class="t-vermelho">${esc(p.t)}</em>`)].filter(Boolean).join(' · ');
  if (x.tipo === 'livre') return `<div class="hr livre ${ja ? 'ja' : ''} ${ag ? 'ag' : ''}"><time>${hm(x.ini)}</time><i></i><div class="hr-c"><b>${x.almoco ? `${esc(x.t)}, com almoço` : esc(x.t)}</b>${x.sug && !ja && !ag ? `<small>${esc(x.sug.t)}</small>` : ''}</div></div>`;
  const g = a ? 'button' : 'div';
  return `<${g} class="hr c-${c} ${ja ? 'ja' : ''} ${ag ? 'ag' : ''} ${x.opc ? 'opc' : ''}"${a ? ` data-a="${esc(a)}"` : ''}><time>${hm(x.ini)}${x.fim > x.ini && x.tipo !== 'viagem' ? `<small>${hm(x.fim)}</small>` : ''}</time><i></i><span class="hr-c"><b>${esc(x.t)}</b>${s ? `<small>${s}</small>` : ''}</span></${g}>`;
}
// Ginásio sem hora fixa: uma linha sem horas, antes do primeiro tempo livre
const linhaFlex = (f, ja) => `<button class="hr c-verde ${ja || f.feito ? 'ja' : ''}" data-a="ir|corpo"><time class="sh">${esc(f.q.replace(/^(de|à|ao) /, ''))}</time><i></i><span class="hr-c"><b>${esc(f.t)}</b><small>${f.feito ? 'Feito' : 'À hora que quiseres'}</small></span></button>`;
function listaDia(ds) {
  const d = diaDe(ds), m = ds === hojeS() ? agoraMin() : null, ja = m == null ? [] : d.l.filter(x => x.fim <= m), antes = ja.length > 1 ? ja : [];
  return `${d.topo.length ? `<div class="topo">${d.topo.map(t => `<span class="c-${COR[t.tipo]}">${esc(t.t)}</span>`).join('')}</div>` : ''}<div class="horas">${antes.length ? `<button class="passou" data-a="passado">${E.passado ? 'Esconder o que já passou' : `${antes.length} já ${antes.length === 1 ? 'passou' : 'passaram'}`}</button>` : ''}${(v => { const i = d.flex ? Math.max(0, v.findIndex(x => x.tipo === 'livre')) : -1, o = v.map(x => linhaDia(x, ds, m)); if (i >= 0 && !(m != null && d.primeira && m >= d.primeira.ini && !E.passado)) o.splice(i, 0, linhaFlex(d.flex, m != null && d.primeira && m >= d.primeira.ini)); return o.join(''); })(d.l.filter(x => E.passado || !antes.includes(x)))}</div>`;
}
ACAO.passado = () => { E.passado = !E.passado; desenhar(); };
const resumoDia = ds => { const d = diaDe(ds), v = d.l.find(x => x.sub === 'volta'); return d.escola ? `Sais às ${hm(d.l.find(x => x.sub === 'ida')?.ini ?? d.primeira.ini)}${v ? `, em casa às ${hm(v.fim)}` : ''}` : 'Sem aulas'; };

ACAO.aula = v => { const [ds, disc, ini] = v.split('|'); folha(() => {
  const x = diaDe(ds).l.find(a => a.disc === disc && a.ini === +ini); if (!x) return null;
  const pend = porFazer().filter(p => p.disc && curtaD(p.disc) === curtaD(disc)), sg = proximaAula(disc, ds, x.fim), t = pend.find(p => p.tipo === 'teste');
  return { t: x.t, html: `<div class="grupo">${linha('Quando', `${esc(maiuscula(quando(ds)))}, ${hm(x.ini)} às ${hm(x.fim)}`)}${linha('Onde', esc(x.s || 'por saber'))}${linha('Próximo teste', t ? esc(maiuscula(quando(t.data))) : 'Por marcar')}${sg ? linha('Aula seguinte', `${esc(maiuscula(quando(sg.ds)))}, ${hm(sg.ini)} · ${esc(sala(sg.sala))}`) : ''}</div>
    ${pend.some(p => p.marca) ? `<h3 class="perg">Por fazer</h3><div class="grupo">${pend.filter(p => p.marca).map(linhaFazer).join('')}</div>` : ''}
    <div class="grupo"><button class="larga" data-a="lembrete|${esc(disc)}|${ds}">Juntar lembrete para esta aula</button><button class="larga" data-a="disc|${esc(disc)}">Notas de ${esc(x.t)}</button></div>` }; }); };
ACAO.viagem = ds => folha(() => {
  const d = diaDe(ds), i = d.l.find(x => x.sub === 'ida'), v = d.l.find(x => x.sub === 'volta'), c = horaCarro(); if (!i) return null;
  return { t: 'Ida e volta', html: `${c ? `<div class="centro">${segmentos('carro|' + ds, [['nao', 'De autocarro'], ['sim', 'De carro']], comCarro(ds) ? 'sim' : 'nao')}</div>` : ''}<div class="grupo">${linha('Sair de casa', esc(i.s), { dir: hm(i.ini) })}${linha('Chegar à escola', '', { dir: hm(i.fim) })}${v ? linha('Autocarro para casa', v.outras.length ? `Se te atrasares: ${v.outras.map(hm).join(', ')}` : '', { dir: hm(v.ini) }) + linha('Chegar a casa', '', { dir: hm(v.fim) }) : ''}</div>` }; });
ACAO.carro = v => { const [ds, x] = v.split('|'); if (x === 'sim') localStorage.setItem('carro', ds); else localStorage.removeItem('carro'); desenhar(); };

/* ---------- Agora: o que está a acontecer e o que fazer ---------- */
const prep = ds => { try { const p = JSON.parse(localStorage.getItem('prep')); return p && p.ds === ds ? p.ks : []; } catch { return []; } };
const porPreparar = ds => { const k = prep(ds); return preparar(ds).filter(x => !k.includes(x.k)); };
function agora() {
  const h = hojeS(), d = diaDe(h), m = agoraMin(), f = d.fecho, am = mais(h, 1);
  const real = d.l.filter(x => x.tipo !== 'livre' && !x.opc), cur = real.filter(x => x.ini <= m && m < x.fim).pop(), px = real.find(x => x.ini > m);
  const seg = px ? `${px.t}${px.tipo === 'aula' && px.s ? `, ${px.s.toLowerCase()}` : ''} às ${hm(px.ini)}` : '';
  if (fechoFeito() && m >= f.ini - 120) return { c: 'indigo', r: 'Dia fechado', t: `Cama às ${hm(camaHoje())}`, s: diaDe(am).escola ? `Amanhã ${resumoDia(am).replace(/^S/, 's')}.` : 'Amanhã não há aulas.' };
  if (m >= f.ini) return { c: 'indigo', r: 'Agora', t: 'Fecho do dia', s: `Dois minutos, e o telemóvel sai do quarto. Cama às ${hm(camaHoje())}.`, b: [['Fazer o fecho', 'fecho']] };
  if (cur && cur.tipo !== 'fecho') return { c: COR[cur.tipo], r: cur.sub === 'volta' ? 'A caminho de casa' : cur.sub === 'ida' ? 'A caminho' : 'Agora', t: cur.sub === 'ida' ? `Chegas às ${hm(cur.fim)}` : cur.sub === 'volta' ? `Em casa às ${hm(cur.fim)}` : cur.t, s: [cur.tipo === 'aula' || cur.tipo === 'ginasio' ? [cur.s, `até às ${hm(cur.fim)}`].filter(Boolean).join(', ') : '', seg ? `A seguir: ${seg}` : ''].filter(Boolean).join('. ').replace(/^./, c => c.toUpperCase()), p: (m - cur.ini) / (cur.fim - cur.ini), fim: cur.fim - m };
  if (px && px.sub === 'ida') return { c: 'cinza', r: 'A seguir', t: `Sais às ${hm(px.ini)}`, s: [px.s, d.primeira ? `Primeira aula: ${d.primeira.t}, ${d.primeira.s.toLowerCase()}, às ${hm(d.primeira.ini)}` : ''].filter(Boolean).join('. ') + '.', fim: px.ini - m };
  const falta = m >= 1080 ? porPreparar(am) : [], ate = px ? px.ini : f.ini;
  const livre = { c: 'nada', r: `Livre até às ${hm(ate)}`, falta: dura(ate - m), seg };
  if (falta.length) return { ...livre, t: 'Prepara o dia de amanhã', s: `${falta.length === 1 ? 'Falta' : 'Faltam'}: ${falta.map(x => x.t.toLowerCase()).join(', ')}.` };
  const sl = sugestoes(h), jan = d.l.find(x => x.tipo === 'livre' && x.ini <= m && m < x.fim), l = jan && jan.sug ? [jan.sug, ...sl.filter(x => x.t !== jan.sug.t)] : sl;
  if (d.flex && !d.flex.feito && ate - m >= 75 && (!d.primeira || m < d.primeira.ini)) l.unshift({ t: d.flex.t, s: `Hoje ${d.flex.q}, à hora que quiseres`, gin: true });
  const u = l.filter(x => !AFAZER[x.id]); if (!u.length) return { ...livre, t: 'Nada por fazer', s: 'Descansa.' };
  const x = u[(E.troca || 0) % u.length];
  return { ...livre, t: x.t, s: x.s, b: [x.gin ? ['Registar treino', 'treino'] : ['Começar', `focar|${x.id || ''}|${x.t}`], ...(x.id ? [['Já está feito', 'feito|' + x.id]] : []), ...(u.length > 1 ? [['Outra coisa', 'trocar']] : [])] };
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
  return `<section class="cartao nums">${c('Sono', n ? dura(n.h * 60) : '–', n ? nova ? `deitar às ${n.deitar}` : `noite de ${curta(n.data)}` : '', 'ir|corpo')}${c('Recuperação', n && n.rec != null ? `${Math.round(n.rec)}%` : '–', n && n.rec != null ? zona(n.rec).t.split(/[,:]| para /)[0] : '', 'ir|corpo', n && n.rec != null ? 't-' + zona(n.rec).c : '')}${c('Saldo', eur(s), subscricoes()[0] ? `${esc(subscricoes()[0].nome)} ${quando(subscricoes()[0].q)}` : '', 'ir|dinheiro')}</section>`;
}
function cartaoProximos() {
  const l = proximosDias(5);
  return cartao('Próximos dias', `<div class="prox">${l.map(d => `<button data-a="ir|agenda:${d.ds}"><span class="pr-d"><small>${DIAS[dd(d.ds).getDay()].slice(0, 3)}</small><b>${+d.ds.slice(8)}</b></span><span class="pr-l">${d.r ? `<span>${esc(d.r)}</span>` : ''}${d.x.map(x => `<span class="c-${x.teste ? 'vermelho' : COR[x.tipo]}"><i></i>${esc(x.t)}${x.h ? `<small>${x.h}</small>` : ''}</span>`).join('')}${!d.r && !d.x.length ? '<span class="pr-v">Livre</span>' : ''}</span></button>`).join('')}</div>`, { dir: ligacao('Agenda', 'ir|agenda') });
}
PAG.hoje = {
  titulo: () => `${maiuscula(DIAS[dd(hojeS()).getDay()])}, ${curta(hojeS())}`,
  html: () => {
    const h = hojeS(), am = mais(h, 1), v = E.ver === am ? am : h, noite = agoraMin() >= 1080, cheio = diaDe(v).escola, pr = v === am || noite ? cartaoPreparar(am) : '';
    return `<div class="duas"><div>${cartaoAgora()}${cartao(v === h ? 'O teu dia' : 'O dia de amanhã', `<p class="sub">${esc(resumoDia(v))}</p>${listaDia(v)}`, { dir: segmentos('ver', [[h, 'Hoje'], [am, 'Amanhã']], v) })}${cheio ? '' : cartaoProximos()}</div><div>${pr}${cartaoFazer()}${cartao('Registar', registo(h))}${cartaoNumeros()}${cheio ? cartaoProximos() : ''}</div></div>`;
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
      <div>${cartao(`${maiuscula(quando(ds))}${/,/.test(quando(ds)) ? '' : `, ${curta(ds)}`}`, `<p class="sub">${esc(resumoDia(ds))}</p>${tar.length ? `<div class="lista">${tar.map(linhaFazer).join('')}</div>` : ''}${listaDia(ds)}${lim ? '<p class="grupo-n">Só as aulas: a agenda do Google chega até 31 dias à frente.</p>' : ''}`, { dir: redondo('mais', 'juntarDia|' + ds, 'Juntar a este dia') })}</div></div>`;
  },
};
ACAO.juntarDia = ds => folha(() => ({ t: maiuscula(quando(ds)), html: `<div class="grupo">${linha('Tarefa', '', { a: 'tarefa', esq: `<span class="li-i">${ico('certo')}</span>` })}${linha('Teste ou avaliação', '', { a: 'avaliacao|' + ds, esq: `<span class="li-i">${ico('nota')}</span>` })}</div><p class="grupo-n">Eventos com hora criam-se no Google Calendar. Chegam aqui na atualização seguinte.</p>` }));
