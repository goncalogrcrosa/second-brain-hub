/* ---------- Página: Escola ----------
   Usa as funções do index.html ($, esc, D, seccao, anel…). Molde para o iPad:
   - só gravarEscola() e marcarEntrega() falam com o servidor; o resto são cálculos e desenho;
   - tudo funciona ao toque (nada depende de passar o rato por cima). */

/* ---------- Gravar (a única parte que muda de aparelho para aparelho) ---------- */
// Lê o ficheiro na hora, aplica só a mudança e grava: não apaga o que o telemóvel escreveu entretanto
async function gravarEscola(mudar){
  const t=await ler('dados/escola.json');if(!t)throw new Error('não consegui ler as notas');
  const doc=JSON.parse(t.replace(/^\uFEFF/,''));mudar(doc);
  const d=new Date();doc.atualizado=`${dia(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const txt=JSON.stringify(doc,null,2)+'\n';
  const r=await fetch('/api/escola',{method:'POST',headers:{'X-Hub':'1','Content-Type':'application/json'},body:txt});
  if(!r.ok)throw new Error(await r.text());
  D.escola=txt;
}
// Uma entrega feita segue como captura: o Claude fecha-a nas entregas e no calendário
async function marcarEntrega(e){
  const d=new Date(),txt=`---\ntipo: captura\nenviado: ${dia(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}\norigem: hub-pc\n---\n\nfeito ${e.disc} ${e.titulo} (id:${e.id})\n`;
  const r=await fetch('/api/tertulia?f=captura',{method:'POST',headers:{'X-Hub':'1','Content-Type':'text/plain'},body:txt});
  if(!r.ok)throw new Error(await r.text());
}
const juntarMarca=(k,id)=>localStorage.setItem(k,JSON.stringify([...marcados(k).filter(x=>x!==id),id].slice(-200)));

/* ---------- Estado da página ---------- */
const ES={vista:'geral',per:null,disc:null,semana:null,aula:null,mes:null,alvo:null,anular:{}};
const DIAS_L=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const TIPOS_AV=['Teste','Trabalho','Oral','Ficha','Outro'];
const n1=v=>v==null?'–':(Math.round(v*10)/10).toFixed(1).replace('.',',');
const nota=v=>v==null?'–':String(v).replace('.',',');
const dd=s=>new Date(s+'T12:00');
const mais=(s,n)=>{const d=dd(s);d.setDate(d.getDate()+n);return dia(d)};
const curta=s=>`${+s.slice(8)} ${MESES[+s.slice(5,7)-1]}`;
const ico=(n,x='')=>`<svg class="i"${x}><use href="#${n}"/></svg>`;

/* ---------- Dados ---------- */
const docEsc=()=>{const e=D.json('escola')||{};return{...e,periodos:e.periodos||[],disciplinas:e.disciplinas||[],avaliacoes:e.avaliacoes||[],avaliacoes_sem_data:e.avaliacoes_sem_data||[],pausas:e.pausas||[],pendentes:e.pendentes||[]}};
const perDe=(e,ds)=>{const p=e.periodos.filter(p=>p.ini<=ds);return p.length?p[p.length-1].n:(e.periodos[0]||{n:1}).n};
// Todas as avaliações, com o período; as que não têm data ficam no fim do período delas
const avsTodas=e=>[...e.avaliacoes.map(a=>({...a,per:perDe(e,a.data)})),...e.avaliacoes_sem_data.map(a=>({...a,per:a.periodo,data:null}))]
  .sort((a,b)=>a.per-b.per||(a.data||'9').localeCompare(b.data||'9'));
const avsDe=(e,id,per)=>avsTodas(e).filter(a=>a.disc===id&&(per==='ano'||a.per===per));
const nomeDisc=(e,id)=>(e.disciplinas.find(d=>d.id===id)||{}).nome||id;
// Partes dos critérios com a média de cada uma. Só entra o que tem nota.
function partes(d,avs,per){
  return(d.criterios||[]).map(c=>{
    const v=avs.filter(a=>a.nota!=null&&c.tipos.includes(a.tipo)).map(a=>[+a.nota,per==='ano'&&c.peso_periodo?(c.peso_periodo[a.per]||1):1]);
    Object.entries(c.nota_periodo||{}).forEach(([p,n])=>{if(per==='ano'||+p===per)v.push([n,per==='ano'&&c.peso_periodo?(c.peso_periodo[p]||1):1])});
    const w=v.reduce((s,x)=>s+x[1],0);return{...c,media:w?v.reduce((s,x)=>s+x[0]*x[1],0)/w:null}})}
function conhecida(d,avs,per){const p=partes(d,avs,per).filter(x=>x.media!=null),w=p.reduce((s,x)=>s+x.peso,0);return w?p.reduce((s,x)=>s+x.peso*x.media,0)/w:null}

// Feriados nacionais (os fixos e os que dependem da Páscoa)
function feriados(ano){
  const a=ano%19,b=Math.floor(ano/100),c=ano%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),q=h+l-7*m+114;
  const pascoa=`${ano}-${pad(Math.floor(q/31))}-${pad(q%31+1)}`;
  return new Set([...['01-01','04-25','05-01','06-10','08-15','10-05','11-01','12-01','12-08','12-25'].map(x=>`${ano}-${x}`),mais(pascoa,-2),pascoa,mais(pascoa,60)])}
const haAulas=(e,ds)=>e.periodos.some(p=>ds>=p.ini&&ds<=p.fim)&&!e.pausas.some(p=>ds>=p.ini&&ds<=p.fim)&&!feriados(+ds.slice(0,4)).has(ds);
// Tabela de wiki/escola/horario.md → [{ini,fim,dias:[null|{disc,sala}]}]
function horarioEsc(){
  return(D.horario||'').split('\n').map(l=>l.match(/^\|\s*(\d{1,2}:\d{2})[–-](\d{1,2}:\d{2})\s*\|(.+)\|\s*$/)).filter(Boolean)
    .map(m=>({ini:m[1],fim:m[2],dias:m[3].split('|').slice(0,5).map(c=>{const x=c.trim().match(/^(\S+)\s*\((.+)\)$/);return x?{disc:x[1],sala:x[2]}:null})}))}
// Aulas de apoio (voluntárias): aparecem no horário, mas os trabalhos, os testes e a "aula seguinte" ficam nas aulas normais
const apoio=a=>/^(Dúvidas|Apoio)/i.test(a.sala);
const minutos=h=>{const[a,b]=h.split(':');return a*60+ +b};
// Próxima aula a partir de um momento (disc opcional)
function proximaAula(e,hor,de,min,disc){
  for(let i=0;i<120;i++){const ds=mais(de,i),k=dd(ds).getDay()-1;if(k<0||k>4||!haAulas(e,ds))continue;
    for(const[l,b]of hor.entries()){const a=b.dias[k];if(a&&(!disc||(a.disc===disc&&!apoio(a)))&&(i>0||minutos(b.fim)>min))return{ds,l,...a,ini:b.ini,fim:b.fim}}}
  return null}

/* ---------- Pendentes por aula (o que põe uma aula a vermelho) ----------
   Entregas do Classroom com data + lembretes do dono (pendentes[] em dados/escola.json: levar ou fazer algo).
   Contam para a primeira aula da disciplina a partir da data; se passar sem estar feito, passam para a aula seguinte. */
const pendentesEsc=()=>docEsc().pendentes.filter(x=>!x.feito).map(x=>({id:x.id,disc:discCurta(x.disc),data:x.data,titulo:x.txt,lembrete:true}));
function porFazer(e,hor){
  const ag=new Date(),hj=dia(ag),min=ag.getHours()*60+ag.getMinutes(),m={};
  [...entregas().filter(x=>x.data<='9'),...pendentesEsc()].filter(x=>!ES.anular[x.id]).forEach(x=>{
    const d=e.disciplinas.find(d=>discCurta(d.id)===x.disc);if(!d)return;
    const a=x.data>hj?proximaAula(e,hor,x.data,0,d.id):proximaAula(e,hor,hj,min,d.id);if(!a)return;
    const k=a.ds+'|'+a.l;(m[k]=m[k]||[]).push(x)});
  return m}

/* ---------- Desenhar ---------- */
function paginaEscola(){
  if($('#v-escola').hidden)return;
  const e=docEsc();if(!e.disciplinas.length){$('#es-corpo').innerHTML='<div class="vazio">Sem dados da escola</div>';return}
  $('#es-vista').innerHTML=[['geral','Visão geral'],['disc','Disciplinas']].map(x=>`<span data-esv="${x[0]}" class="${ES.vista===x[0]?'on':''}">${x[1]}</span>`).join('');
  // Período por omissão: o último em que já saiu pelo menos metade das notas
  const comNotas=e.periodos.filter(p=>e.disciplinas.filter(d=>(d.periodos||{})[p.n]!=null).length*2>=e.disciplinas.length);
  const ultimo=comNotas.length?comNotas[comNotas.length-1].n:(e.periodos[0]||{n:1}).n;
  if(ES.per==null)ES.per=ultimo;
  $('#es-per').hidden=ES.vista!=='disc';
  $('#es-per').innerHTML=[...e.periodos.map(p=>[p.n,`${p.n}.º período`]),['ano','Ano']].map(x=>`<span data-esp="${x[0]}" class="${ES.per===x[0]?'on':''}">${x[1]}</span>`).join('');
  const g=$('#es-corpo');
  if(g.dataset.v!==ES.vista){g.dataset.v=ES.vista;g.className='g-esc '+ES.vista;g.innerHTML=ES.vista==='geral'?MOLDE_GERAL:MOLDE_DISC;delete jaDesenhado['es-anel']}
  if(ES.vista==='geral'){cMedia(e,ultimo);cHorario(e);cCalendario(e);cImportante()}else vistaDisc(e);
}
const MOLDE_GERAL=`<section class="e-vidro e-med"><div class="cab"><div><h3>Média do período</h3><div class="sub" id="es-m-sub"></div></div></div>
  <div class="anel" id="es-anel"></div><div class="es-tl" id="es-tl"></div><div class="es-esp" id="es-esp"></div>
  <button class="es-ver" data-esv="disc">Ver por disciplina ${ico('i-dir')}</button></section>
<section class="cartao vidro e-hor"><div class="cab"><div><h3>Horário</h3><div class="sub" id="es-h-sub"></div></div><div class="mesnav vidro"><button class="esq" data-essem="-1" aria-label="Semana anterior">${ico('i-dir')}</button><button data-essem="1" aria-label="Semana seguinte">${ico('i-dir')}</button></div></div>
  <div class="es-hor"><div class="es-tab" id="es-tab"></div><div class="es-pain" id="es-pain"></div></div></section>
<section class="cartao vidro e-cal"><div class="cab"><div><h3 id="es-c-tit"></h3><div class="es-lgd"><span><i></i>Testes e orais</span><span><i class="t"></i>Entregas</span></div></div>
  <div class="es-cabd"><div class="mesnav vidro"><button class="esq" data-esmes="-1" aria-label="Mês anterior">${ico('i-dir')}</button><button data-esmes="1" aria-label="Mês seguinte">${ico('i-dir')}</button></div><button class="es-mais" data-esnova="" aria-label="Marcar teste">${ico('i-mais')}</button></div></div><div class="es-cal" id="es-cal"></div></section>
<section class="cartao vidro e-imp"><div class="cab"><div><h3>Importante</h3><div class="sub" id="es-i-sub"></div></div></div><div class="es-lista" id="es-imp"></div></section>`;

function cMedia(e,per){
  const ds=e.disciplinas.filter(d=>(d.periodos||{})[per]!=null).map(d=>({d,n:+d.periodos[per]})).sort((a,b)=>b.n-a.n);
  const m=ds.length?ds.reduce((s,x)=>s+x.n,0)/ds.length:null;
  $('#es-m-sub').textContent=`${per}.º período · ${ds.length} disciplinas`;
  anel('es-anel',m==null?{pct:null}:{pct:m*5,c1:'#1c69bd',c2:'#84ccff',v:n1(m),n:'em 20'});
  const t=avsTodas(e).filter(a=>a.per===per&&a.tipo==='Teste'&&a.nota!=null),mt=t.length?t.reduce((s,a)=>s+ +a.nota,0)/t.length:null;
  let fi=0,fj=0;e.disciplinas.forEach(d=>{const f=(d.faltas||{})[per];if(f){fi+=f.injustificadas||0;fj+=f.justificadas||0}});
  const nm=x=>x?`${nota(x.n)}<small>${esc(x.d.nome.replace(/ A$/,'').replace('Educação Física','Ed. Física'))}</small>`:'–';
  $('#es-tl').innerHTML=[['Testes',n1(mt)],['Mais alta',nm(ds[0])],['Mais baixa',nm(ds[ds.length-1])],['Faltas',fi?`${fi}<small>injustificadas</small>`:`${fj}<small>justificadas</small>`]].map(x=>`<div>${x[0]}<b>${x[1]}</b></div>`).join('');
  const hj=dia(new Date()),esp=e.avaliacoes.filter(a=>a.nota==null&&a.data<hj).sort((a,b)=>b.data.localeCompare(a.data));
  $('#es-esp').innerHTML=esp.length?`<span class="lab">À espera de nota</span>`+esp.slice(0,3).map(a=>`<button data-esav="${esc(a.id)}"><b>${esc(nomeDisc(e,a.disc))} · ${esc(a.titulo||a.tipo)}</b><span>${curta(a.data)}</span></button>`).join(''):'';
}

function cHorario(e){
  const hor=horarioEsc(),ag=new Date(),hj=dia(ag),min=ag.getHours()*60+ag.getMinutes(),prox=proximaAula(e,hor,hj,min);
  if(!hor.length){$('#es-tab').innerHTML='<div class="vazio">Sem horário</div>';$('#es-pain').innerHTML='';return}
  const seg0=segDe(prox?prox.ds:hj),seg=mais(seg0,7*(ES.semana||0));
  const dias=[0,1,2,3,4].map(i=>mais(seg,i)),fim=dias[4],mesmo=seg.slice(5,7)===fim.slice(5,7);
  const nAulas=dias.filter(d=>haAulas(e,d)).length;
  $('#es-h-sub').textContent=`${mesmo?+seg.slice(8):curta(seg)} a ${curta(fim)}`+(nAulas===0?' · sem aulas':seg===segDe(hj)?' · esta semana':prox&&seg===seg0&&prox.ds>mais(hj,1)?` · as aulas voltam ${DIAS_L[dd(prox.ds).getDay()].toLowerCase()}`:'');
  // Aula escolhida: a que tocaste ou, se não houver, a próxima
  let sel=ES.aula&&dias.includes(ES.aula.ds)?ES.aula:prox&&dias.includes(prox.ds)?prox:null;
  const pf=porFazer(e,hor);
  let h='<span></span>'+dias.map(d=>`<span class="d ${d===hj?'hj':''}">${SEM3[dd(d).getDay()]} ${+d.slice(8)}</span>`).join('');
  hor.forEach((b,l)=>{h+=`<span class="h">${b.ini}</span>`;
    b.dias.forEach((a,k)=>{const ds=dias[k];
      if(!a||!haAulas(e,ds)){h+='<div class="v"></div>';return}
      const t=!apoio(a)&&e.avaliacoes.find(x=>x.data===ds&&x.disc===a.disc),on=sel&&sel.ds===ds&&sel.l===l,pd=pf[ds+'|'+l];
      h+=`<button class="a ${on?'on':''} ${t?'t':''} ${pd?'pend':''}" data-esaula="${ds}|${l}|${k}"${pd?` aria-label="${esc(nomeDisc(e,a.disc))}, ${pd.length} por fazer"`:''}><b>${esc(a.disc)}</b><small>${t?esc(t.tipo):esc(a.sala)}</small></button>`})});
  $('#es-tab').innerHTML=h;
  if(!sel){$('#es-pain').innerHTML=`<p>${nAulas?'Toca numa aula para ver a sala, o que há para entregar e o próximo teste.':'Sem aulas nesta semana.'}</p>`;return}
  const id=sel.disc,pd=pf[sel.ds+'|'+sel.l]||[],tst=e.avaliacoes.filter(a=>a.disc===id&&a.nota==null&&a.data>=hj).sort((a,b)=>a.data.localeCompare(b.data))[0];
  const seguinte=proximaAula(e,hor,sel.ds,minutos(sel.fim),id);
  $('#es-pain').innerHTML=`<h4>${esc(nomeDisc(e,id))}</h4><p>${DIAS_L[dd(sel.ds).getDay()]}, ${sel.ini} às ${sel.fim}<br>${/^S\d/.test(sel.sala)?'Sala ':''}${esc(sel.sala)}</p>
    ${pd.length?`<div class="es-pd">${pd.map(x=>`<div><b>${esc(titEnt(x))}</b><button class="es-ok" data-esfeito="${esc(x.id)}" aria-label="Marcar como feito">${ico('m-certo')}</button></div>`).join('')}</div>`:''}
    <dl>${pd.length?'':'<div><dt>Por fazer</dt><dd>Nada</dd></div>'}<div><dt>Próximo teste</dt><dd>${tst?curta(tst.data):'Por marcar'}</dd></div>
    <div><dt>Aula seguinte</dt><dd>${seguinte?`${SEM3[dd(seguinte.ds).getDay()]} ${+seguinte.ds.slice(8)}, ${seguinte.ini} · ${esc(seguinte.sala)}`:'–'}</dd></div></dl>
    <div class="es-bts"><button class="es-abrir" data-eslemb="${esc(id)}|${sel.ds}">${ico('i-mais')}Lembrete</button><button class="es-abrir" data-esdisc="${esc(id)}">Abrir</button></div>`;
}
const titEnt=x=>x.titulo.replace(/^\d+_/,'').replace(/ do 1\.º Período| 1\.º Período/i,'').replace(/\s*\((formulário|Direção de Turma)\)/i,'').trim();

const eventosDia=(e,ds)=>[...e.avaliacoes.filter(a=>a.data===ds).map(a=>({av:a,c:discCurta(a.disc)})),...entregas().filter(x=>x.data===ds).map(x=>({ent:x,c:x.disc}))];
function cCalendario(e){
  const hj=dia(new Date());if(!ES.mes)ES.mes=hj.slice(0,7);
  const[a,m]=ES.mes.split('-').map(Number),um=`${ES.mes}-01`,ini=segDe(um),ult=dia(new Date(a,m,0)),n=ult>mais(ini,34)?42:35;
  $('#es-c-tit').textContent=`${MESES_L[m-1]} ${a}`;
  let h=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(x=>`<span class="d">${x}</span>`).join('');
  for(let i=0;i<n;i++){const ds=mais(ini,i),ev=eventosDia(e,ds);
    const tags=ev.length>2?`<u class="${ev.some(x=>x.av)?'':'t'}">${ev.length}</u>`:ev.map(x=>`<u class="${x.av?'':'t'}">${esc(x.c)}</u>`).join('');
    h+=`<button class="c ${ds.slice(0,7)!==ES.mes?'f':''} ${ds===hj?'hj':''}" data-esdia="${ds}" aria-label="${curta(ds)}${ev.length?`, ${ev.length} marcado(s)`:''}"><b>${+ds.slice(8)}</b><span>${tags}</span></button>`}
  const c=$('#es-cal');c.style.setProperty('--l',n/7);c.innerHTML=h;
}

function cImportante(){
  const hj=dia(new Date()),ents=[...entregas(),...pendentesEsc()].sort((a,b)=>a.data.localeCompare(b.data)),vistos=marcados('esc-vistos');
  // Avisos 🔔 das últimas duas semanas que não sejam já uma entrega
  const avs=avisosClassroom().filter(x=>x.acao&&x.data>=mais(hj,-14)).map(x=>({...x,k:x.data+x.disc+x.txt.slice(0,30)}))
    .filter(x=>!vistos.includes(x.k)&&!ents.some(t=>t.disc===x.disc&&x.txt.toLowerCase().includes(titEnt(t).toLowerCase())));
  $('#es-i-sub').textContent=ents.length||avs.length?[ents.length?(ents.length===1?'1 por fazer':`${ents.length} por fazer`):'',avs.length?(avs.length===1?'1 aviso':`${avs.length} avisos`):''].filter(Boolean).join(' · '):'Tudo em dia';
  const linha=(d,t,s,at,b)=>`<div class="es-li"><span class="tag">${esc(d)}</span><div><b>${esc(t)}</b><small class="${at?'at':''}">${s}</small></div>${b}</div>`;
  $('#es-imp').innerHTML=ents.map(x=>{const at=x.data<hj,an=ES.anular[x.id];
      return linha(x.disc,titEnt(x),an?'Marcado como feito':x.data>'9'?'sem data':at?`atrasado · ${curta(x.data)}`:x.data===hj?'hoje':`${DIAS_L[dd(x.data).getDay()].toLowerCase()} · ${curta(x.data)}`,at&&!an,
        an?`<button class="es-an" data-esan="${esc(x.id)}">Anular</button>`:`<button class="es-ok" data-esfeito="${esc(x.id)}" aria-label="Marcar como feito">${ico('m-certo')}</button>`)}).join('')
    +avs.map(x=>linha(x.disc,(x.txt.match(/"([^"]+)"/)||[])[1]||x.txt,`aviso · ${curta(x.data)}`,false,`<button class="es-ok" data-esvisto="${esc(x.k)}" aria-label="Marcar como visto">${ico('m-certo')}</button>`)).join('')
    ||'<div class="vazio">Nada por fazer.</div>';
}

/* ---------- Disciplinas ---------- */
const MOLDE_DISC=`<section class="e-vidro e-dis"><div class="cab"><div><h3>Notas</h3><div class="sub" id="es-d-sub"></div></div></div><div class="es-dl" id="es-dl"></div></section>
<section class="cartao vidro e-det"><div class="cab"><div><h3 id="es-dt"></h3><div class="sub" id="es-dts"></div></div><div class="es-nums" id="es-nums"></div></div><div class="es-graf" id="es-graf"></div><div class="es-crit" id="es-crit"></div></section>
<section class="cartao vidro e-sim"><div class="cab"><div><h3>Que nota preciso?</h3><div class="sub">Para a média do ano chegar a</div></div></div><div id="es-sim"></div></section>
<section class="cartao vidro e-avs"><div class="cab"><div><h3>Avaliações</h3><div class="sub">Toca para editar</div></div><button class="es-mais" data-esnova="disc" aria-label="Nova avaliação">${ico('i-mais')}</button></div><div class="es-lista" id="es-avs"></div></section>
<section class="cartao vidro e-res"><div class="cab"><div><h3>Notas finais</h3><div class="sub">Toca para lançar</div></div></div><div class="es-box" id="es-box"></div><div class="es-inf" id="es-inf"></div></section>`;

function vistaDisc(e){
  const per=ES.per,rot=per==='ano'?'Ano':`${per}.º período`;
  const oficial=d=>per==='ano'?d.final:(d.periodos||{})[per];
  const ord=[...e.disciplinas].sort((a,b)=>(oficial(b)??-1)-(oficial(a)??-1));
  // Por omissão abre a que mais precisa de atenção (a nota mais baixa com avaliações)
  if(!ES.disc||!e.disciplinas.some(d=>d.id===ES.disc))ES.disc=([...ord].reverse().find(d=>oficial(d)!=null&&!d.so_nota_final)||ord[0]).id;
  $('#es-d-sub').textContent=rot;
  $('#es-dl').innerHTML=ord.map(d=>{const av=avsDe(e,d.id,per),q=av.filter(a=>a.nota==null).length,k=conhecida(d,av,per);
    const s=d.so_nota_final?'só a nota final':q?(q===1?'1 nota por saber':`${q} notas por saber`):k!=null?`média ${n1(k)}`:av.length?'faltam os critérios':'sem avaliações';
    return`<button class="${d.id===ES.disc?'on':''}" data-esdisc="${esc(d.id)}"><div><b>${esc(d.nome)}</b><small>${s}</small></div><s>${av.slice(-7).map(a=>a.nota==null?'<i class="q"></i>':`<i style="height:${Math.max(8,a.nota*5)}%"></i>`).join('')}</s><em>${nota(oficial(d))}</em></button>`}).join('');
  const d=e.disciplinas.find(x=>x.id===ES.disc),av=avsDe(e,d.id,per),k=conhecida(d,av,per),of=oficial(d);
  $('#es-dt').textContent=d.nome;$('#es-dts').textContent=`${rot} · ${av.length===1?'1 avaliação':av.length+' avaliações'}`;
  $('#es-nums').innerHTML=`<div><span>Média conhecida</span><b>${n1(k)}</b></div><div><span>${per==='ano'?'Nota final':'Nota do período'}</span><b>${nota(of)}</b></div>`;
  const ps=partes(d,av,per);
  $('#es-crit').innerHTML=ps.length?ps.map(p=>`<div style="flex-grow:${p.peso}"><i class="${p.media==null?'x':''}"></i>${esc(p.id==='testes'?'Testes':p.id==='trabalhos'?'Trabalhos':p.id==='participacao'?'Participação':'Atitudes')} · ${p.peso}%<b>${p.media==null?'–':n1(p.media)}</b></div>`).join('')
    :`<div class="es-nota">${d.so_nota_final?'Só a nota final conta para a média.':'Faltam os critérios de avaliação. Quando os tiveres, diz ao Claude.'}</div>`;
  grafEsc(d,av,of); // depois dos critérios: só então se sabe a altura que sobra
  simulador(e,d);
  $('#es-avs').innerHTML=av.length?[...av].reverse().map(a=>`<button class="es-li" data-esav="${esc(a.id)}"><span class="tag">${a.tipo==='Trabalho'?'Trab.':esc(a.tipo)}</span><div><b>${esc(a.titulo||a.tipo)}</b><small>${a.data?`${DIAS_L[dd(a.data).getDay()].toLowerCase()} · ${curta(a.data)}`:`${a.per}.º período · sem data`}</small></div><em>${a.nota==null?'<small>por saber</small>':nota(a.nota)}</em></button>`).join(''):'<div class="vazio">Sem avaliações registadas</div>';
  $('#es-box').innerHTML=[...e.periodos.map(p=>[p.n,`${p.n}.º P`,(d.periodos||{})[p.n]]),['final','Final',d.final]].map(x=>`<button data-esnp="${x[0]}"><b>${nota(x[2])}</b><span>${x[1]}</span></button>`).join('');
  const hor=horarioEsc(),aul=[];hor.forEach(b=>b.dias.forEach((a,i)=>{if(a&&a.disc===d.id)aul.push([i,`${SEM3[i+1]} ${b.ini} · ${a.sala}`])}));
  const f=per==='ano'?Object.values(d.faltas||{}).reduce((s,x)=>({injustificadas:s.injustificadas+x.injustificadas,justificadas:s.justificadas+x.justificadas}),{injustificadas:0,justificadas:0}):(d.faltas||{})[per];
  $('#es-inf').innerHTML=`<div><span>Faltas</span><b>${f?`${f.injustificadas} injust. · ${f.justificadas} just.`:'–'}</b></div>`+aul.sort((a,b)=>a[0]-b[0]).map((a,i)=>`<div><span>${i?'':'Aulas'}</span><b>${esc(a[1])}</b></div>`).join('');
}
// Evolução: pontos à mesma distância; a linha liga só os testes
function grafEsc(d,av,of){
  const el=$('#es-graf'),W=el.clientWidth,H=el.clientHeight,c=av.filter(a=>a.nota!=null);
  if(!c.length||W<80||H<60){el.innerHTML='<div class="vazio">Ainda sem notas</div>';return}
  const x0=30,x1=W-10,y0=20,y1=H-24,Y=v=>y1-(y1-y0)*v/20,X=i=>c.length===1?(x0+x1)/2:x0+55+(x1-x0-110)*i/(c.length-1);
  const pts=c.map((a,i)=>({a,x:X(i),y:Y(+a.nota)})),ts=pts.filter(p=>p.a.tipo==='Teste'),cheio=c.length>6;
  el.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="Notas de ${esc(d.nome)}">${[0,10,20].map(v=>`<path class="g" d="M${x0} ${Y(v)}H${x1}"/><text x="${x0-8}" y="${Y(v)+4}" text-anchor="end">${v}</text>`).join('')}
    ${of!=null?`<path class="of" d="M${x0} ${Y(of)}H${x1}"/>`:''}<path class="ln" d="${ts.map((p,i)=>`${i?'L':'M'}${p.x} ${p.y}`).join('')}"/>
    ${pts.map(p=>`<circle class="${p.a.tipo==='Teste'?'':'o'}" cx="${p.x}" cy="${p.y}" r="5"/><text class="n" x="${p.x}" y="${p.y<y0+16?p.y+21:p.y-11}" text-anchor="middle">${nota(p.a.nota)}</text><text x="${p.x}" y="${H-5}" text-anchor="middle">${cheio?(p.a.data?curta(p.a.data):''):esc((p.a.titulo||p.a.tipo).slice(0,17))+(p.a.data&&c.length<5?' · '+curta(p.a.data):'')}</text>`).join('')}</svg>`;
}
// A média é uma reta em função da nota do próximo teste: dois pontos chegam para a resolver
function simulador(e,d){
  const el=$('#es-sim'),avs=avsDe(e,d.id,'ano'),hj=dia(new Date()),at=conhecida(d,avs,'ano');
  const p=(e.periodos.find(x=>x.fim>=hj)||e.periodos[e.periodos.length-1]).n;
  if(at==null){el.innerHTML=`<div class="vazio">${d.so_nota_final?'Não se aplica: só a nota final conta.':'Precisa dos critérios e de uma nota.'}</div>`;return}
  const com=x=>conhecida(d,[...avs,{tipo:'Teste',nota:x,per:p}],'ano'),f0=com(0),f20=com(20);
  const r=Math.round(at),b=Math.min(18,f20<r+1?r:r+1),op=[b,b+1,b+2];if(!op.includes(ES.alvo))ES.alvo=f20>=op[1]?op[1]:op[0];
  const x=Math.ceil((ES.alvo-f0)/((f20-f0)/20)*10-1e-6)/10,c=(d.criterios||[]).find(c=>c.tipos.includes('Teste'));
  const dobro=c&&c.peso_periodo&&c.peso_periodo[p]>(c.peso_periodo[1]||1);
  el.innerHTML=`<div class="es-alvo">${op.map(v=>`<button class="${v===ES.alvo?'on':''}" data-esalvo="${v}">${v}</button>`).join('')}</div>
    <div class="es-prec"><span class="lab">No próximo teste</span>${x>20?`<b class="nao">Não chega</b><p>Com 20, a média ficava em ${n1(f20)}. Precisas de mais do que um teste.</p>`:x<=0?'<b class="nao">Garantido</b><p>Já lá estás, seja qual for a nota.</p>'
      :`<b>${n1(x)}</b><p>${dobro?'Este teste vale o dobro dos do 1.º período. ':''}Hoje tens ${n1(at)}. Estimativa sem participação nem atitudes.</p>`}</div>`;
}

/* ---------- Janelas ---------- */
const mEsc=$('#modal-esc'),fEsc=$('#f-esc');let aoGuardar=null;
const fecharEsc=()=>mEsc.classList.remove('aberto');
function abrirEsc(html,fn){fEsc.innerHTML=html;aoGuardar=fn;mEsc.classList.add('aberto')}
const lerNotaEsc=t=>{t=t.trim().replace(',','.');if(!t)return null;const v=Number(t);if(!isFinite(v)||v<0||v>20)throw new Error('a nota tem de ser de 0 a 20');return v};
const acoes=(ap,ok='Guardar')=>`<div class="msg" role="status"></div><div class="acoes">${ap?'<button type="button" class="apagar" data-esapagar>Apagar</button>':''}<button type="button" class="nao" data-esfechar>Cancelar</button><button type="submit" class="ok">${ok}</button></div>`;
let avEdit=null;
function formAvaliacao(id,pre={}){
  const e=docEsc(),a=id?avsTodas(e).find(x=>x.id===id):null;if(id&&!a)return;avEdit=a;
  const v=a||{tipo:'Teste',disc:pre.disc||e.disciplinas[0].id,data:pre.data||'',titulo:'',nota:null};
  abrirEsc(`<h3>${a?'Editar avaliação':'Nova avaliação'}</h3>
    <label>Disciplina<select id="ea-d">${e.disciplinas.map(d=>`<option value="${esc(d.id)}" ${d.id===v.disc?'selected':''}>${esc(d.nome)}</option>`).join('')}</select></label>
    <div class="es-2"><label>Data<input id="ea-dt" type="date" value="${esc(v.data||'')}" ${a&&!a.data?'':'required'}></label><label>Tipo<select id="ea-t">${TIPOS_AV.map(t=>`<option ${t===v.tipo?'selected':''}>${t}</option>`).join('')}</select></label></div>
    <div class="es-2"><label>Título<input id="ea-ti" maxlength="80" value="${esc(v.titulo||'')}" placeholder="Teste 3"></label><label>Nota<input id="ea-n" inputmode="decimal" maxlength="5" value="${v.nota==null?'':nota(v.nota)}" placeholder="por saber"></label></div>${acoes(!!a)}`,
  async()=>{const n={disc:$('#ea-d').value,data:$('#ea-dt').value,tipo:$('#ea-t').value,titulo:$('#ea-ti').value.trim(),nota:lerNotaEsc($('#ea-n').value)};
    await gravarEscola(doc=>{doc.avaliacoes_sem_data=doc.avaliacoes_sem_data||[];
      const velho=a?[...doc.avaliacoes,...doc.avaliacoes_sem_data].find(x=>x.id===a.id)||{}:{},{data,...resto}=n,novo={...velho,id:a?a.id:Date.now().toString(36),...resto};
      const i=doc.avaliacoes.findIndex(x=>x.id===novo.id),j=doc.avaliacoes_sem_data.findIndex(x=>x.id===novo.id);
      if(data){novo.data=data;delete novo.periodo;if(j>=0)doc.avaliacoes_sem_data.splice(j,1);if(i>=0)doc.avaliacoes[i]=novo;else doc.avaliacoes.push(novo)}
      else if(j>=0)doc.avaliacoes_sem_data[j]=novo;else throw new Error('falta a data')})});
}
function formNota(id,p){
  const d=docEsc().disciplinas.find(x=>x.id===id),v=p==='final'?d.final:(d.periodos||{})[p];
  abrirEsc(`<h3>${esc(d.nome)}</h3><label>${p==='final'?'Nota final':`Nota do ${p}.º período`}<input id="ep-n" inputmode="decimal" maxlength="5" value="${v==null?'':nota(v)}" placeholder="vazio se ainda não sabes"></label>${acoes(false)}`,
  async()=>{const n=lerNotaEsc($('#ep-n').value);await gravarEscola(doc=>{const x=doc.disciplinas.find(y=>y.id===id);if(p==='final')x.final=n;else{x.periodos=x.periodos||{};if(n==null)delete x.periodos[p];else x.periodos[p]=n}})});
  $('#ep-n').focus();
}
function verDia(ds){
  const e=docEsc(),ev=eventosDia(e,ds);if(!ev.length)return formAvaliacao(null,{data:ds});
  abrirEsc(`<h3>${DIAS_L[dd(ds).getDay()]}, ${curta(ds)}</h3><div class="es-lista">${ev.map(x=>x.av?`<button type="button" class="es-li" data-esav="${esc(x.av.id)}"><span class="tag">${esc(x.c)}</span><div><b>${esc(x.av.titulo||x.av.tipo)}</b><small>${esc(x.av.tipo)}</small></div><em>${x.av.nota==null?'':nota(x.av.nota)}</em></button>`
    :`<div class="es-li"><span class="tag t">${esc(x.c)}</span><div><b>${esc(titEnt(x.ent))}</b><small>entrega</small></div></div>`).join('')}</div>
    <div class="acoes"><button type="button" class="nao" data-esfechar>Fechar</button><button type="button" class="ok" data-esnova="${ds}">Marcar avaliação</button></div>`,null);
}
fEsc.onsubmit=async ev=>{ev.preventDefault();if(!aoGuardar)return;const m=fEsc.querySelector('.msg'),b=fEsc.querySelector('.ok');m.textContent='A guardar…';b.disabled=true;
  try{await aoGuardar();fecharEsc();desenhar()}catch(x){m.textContent='Não guardou: '+x.message;b.disabled=false}};
mEsc.addEventListener('click',e=>{if(e.target===mEsc)fecharEsc()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')fecharEsc()});

/* ---------- Toques ---------- */
async function apagarAv(b){
  if(!b.dataset.sim){b.dataset.sim=1;b.textContent='Apagar mesmo?';return}
  const id=avEdit.id;try{await gravarEscola(doc=>{doc.avaliacoes=doc.avaliacoes.filter(x=>x.id!==id);doc.avaliacoes_sem_data=(doc.avaliacoes_sem_data||[]).filter(x=>x.id!==id)});fecharEsc();desenhar()}
  catch(x){fEsc.querySelector('.msg').textContent='Não apagou: '+x.message}}
function formLembrete(disc,ds){
  const e=docEsc();
  abrirEsc(`<h3>Lembrete para a aula</h3><label>O que tens de levar ou fazer?<input id="el-t" maxlength="100" placeholder="Levar a calculadora" required></label>
    <div class="es-2"><label>Disciplina<select id="el-d">${e.disciplinas.map(d=>`<option value="${esc(d.id)}" ${d.id===disc?'selected':''}>${esc(d.nome)}</option>`).join('')}</select></label><label>Para a aula de<input id="el-dt" type="date" value="${esc(ds)}" required></label></div>${acoes(false)}`,
  async()=>{const n={id:'l'+Date.now().toString(36),disc:$('#el-d').value,data:$('#el-dt').value,txt:$('#el-t').value.replace(/\s+/g,' ').trim(),feito:null};
    if(!n.txt)throw new Error('escreve o que tens de fazer');await gravarEscola(doc=>{doc.pendentes=[...(doc.pendentes||[]),n]})});
  $('#el-t').focus();
}
// "Feito" espera 5 segundos antes de seguir, para se poder anular
function feitoEsc(id){
  const x=[...entregas(),...pendentesEsc()].find(t=>t.id===id);if(!x||ES.anular[id])return;
  ES.anular[id]=setTimeout(async()=>{delete ES.anular[id];try{if(x.lembrete)await gravarEscola(doc=>{const p=(doc.pendentes||[]).find(p=>p.id===id);if(p)p.feito=dia(new Date())});else{await marcarEntrega(x);juntarMarca('esc-feitos',id)}}catch(err){alert('Não consegui guardar: '+err.message)}desenhar()},5000);paginaEscola()}
function toqueEsc(ev){
  const b=ev.target.closest('[data-esv],[data-esp],[data-essem],[data-esmes],[data-esaula],[data-esdisc],[data-esdia],[data-eslemb],[data-esnova],[data-esav],[data-esalvo],[data-esnp],[data-esfeito],[data-esan],[data-esvisto],[data-esfechar],[data-esapagar]');if(!b)return;
  const s=b.dataset;
  if('esfechar'in s)return fecharEsc();if('esapagar'in s)return apagarAv(b);
  if(s.esav)return formAvaliacao(s.esav);
  if('esnova'in s)return formAvaliacao(null,s.esnova==='disc'?{disc:ES.disc}:{data:s.esnova});
  if(s.eslemb)return formLembrete(...s.eslemb.split('|'));
  if(s.esdia)return verDia(s.esdia);if(s.esnp)return formNota(ES.disc,s.esnp);
  if(s.esfeito)return feitoEsc(s.esfeito);if(s.esan){clearTimeout(ES.anular[s.esan]);delete ES.anular[s.esan];return paginaEscola()}
  if(s.esvisto){juntarMarca('esc-vistos',s.esvisto);return cImportante()}
  if(s.esv)ES.vista=s.esv;
  if(s.esp)ES.per=s.esp==='ano'?'ano':+s.esp;
  if(s.essem){ES.semana=(ES.semana||0)+ +s.essem;ES.aula=null}
  if(s.esmes){const d=dd(ES.mes+'-01');d.setMonth(d.getMonth()+ +s.esmes);ES.mes=dia(d).slice(0,7)}
  if(s.esaula){const[ds,l,k]=s.esaula.split('|'),h=horarioEsc()[l];ES.aula={ds,l:+l,...h.dias[k],ini:h.ini,fim:h.fim}}
  if(s.esdisc){ES.disc=s.esdisc;ES.vista='disc';ES.alvo=null}
  if(s.esalvo)ES.alvo=+s.esalvo;
  paginaEscola();
}
$('#v-escola').addEventListener('click',toqueEsc);fEsc.addEventListener('click',toqueEsc);
addEventListener('resize',()=>{if(D.escola!==undefined)paginaEscola()});
