/* ---------- Página: Agenda (PC e iPad) ----------
   Usa as funções do index.html e do escola.js. Lê dados/agenda.json (de hoje a 31 dias) e junta os testes e as entregas.
   Fora daqui só se usa verAgenda(dia). No iPad, as entregas abrem numa janela própria (window.abrirEntregas, em hub/ipad/abrir.js). */
const verAgenda=(()=>{
const SETA=ico('i-dir'),hojeS=()=>dia(new Date()),ir=v=>{location.hash=v;mostrarVista()};
const quandoDia=ds=>{const hj=hojeS();return ds===hj?'hoje':ds===mais(hj,1)?'amanhã':`${DIAS_L[dd(ds).getDay()].toLowerCase()}, ${curta(ds)}`};
/* ---------- Página: Agenda ---------- */
const COR={...CORES_CAL,rumo:'#8a5cff'};   // cor fixa: a do Início muda com a hora e confundia-se com a da escola
const AG={dia:null,mes:null};
const pag=$('#v-agenda'),nav=$('.nav a[data-v="agenda"]');

// Eventos do calendário + testes do hub que ainda lá não estejam. "rot": aulas, ginásio e outras coisas que se repetem
function todos(){
  const evs=eventos(),vezes={};evs.forEach(e=>{(vezes[e.t]=vezes[e.t]||new Set()).add(dia(e.ini))});
  const l=evs.map(e=>({...e,de:dia(e.ini),ate:e.todo?mais(dia(e.fim),-1):dia(e.ini),rot:vezes[e.t].size>=4})),e=docEsc();
  const ja=(ds,disc,re)=>l.some(x=>x.de===ds&&x.todo&&x.c==='escola'&&x.t.includes(disc)&&(!re||re.test(x.t)));
  e.avaliacoes.forEach(a=>{if(!ja(a.data,discCurta(a.disc),/teste|oral|ficha|avalia|apresenta/i))l.push({de:a.data,ate:a.data,todo:true,c:'escola',t:`${a.tipo}: ${nomeDisc(e,a.disc)}`,sub:a.titulo||'',ab:'disc|'+a.disc})});
  entregas().filter(x=>x.data<'9').forEach(x=>{if(!ja(x.data,x.disc))l.push({de:x.data,ate:x.data,todo:true,c:'escola',t:`${x.disc}: ${titEnt(x)}`,sub:'Entrega',ab:'entregas'})});
  return l.sort((a,b)=>a.de.localeCompare(b.de)||(b.todo-a.todo)||((a.ini||0)-(b.ini||0)));
}
const noDia=(l,ds)=>l.filter(e=>ds>=e.de&&ds<=e.ate);
const hm=d=>`${d.getHours()}:${pad(d.getMinutes())}`;
const limpo=t=>t.replace(/(:\s*)\d+_/,'$1').replace(/^[A-Z]{2,4}(-A)? · /,'');
// O que um evento abre: aula → Escola nessa aula; entrega → lista; ginásio → Corpo; fecho de hoje → fecho; passe → Finanças
function abreEv(e,ds){
  if(e.ab)return e.ab;
  if(e.c==='escola'&&e.todo)return'entregas';
  if(e.c==='escola'&&/^[A-Z]{2,4}(-A)? · /.test(e.t))return`aula|${ds}|${hm(e.ini)}`;
  if(/ginásio/i.test(e.t))return'corpo';if(/^fecho do dia/i.test(e.t))return ds===hojeS()?'fecho':'';if(/passe cp/i.test(e.t))return'financas';
  return'';
}
function linhaEv(e,ds,comDia){
  const ab=comDia?'agenda|'+ds:abreEv(e,ds);let s=e.todo?(e.c==='feriado'?'Feriado':e.sub||'Dia inteiro'):`${hm(e.ini)} às ${hm(e.fim)}`;
  if(/^aula/.test(ab)){const b=horarioEsc().find(b=>b.ini===hm(e.ini)),a=b&&b.dias[dd(ds).getDay()-1];if(a)s+=` · ${/^S\d/.test(a.sala)?'sala ':''}${a.sala}`}
  if(comDia)s=quandoDia(ds).replace(/^./,c=>c.toUpperCase())+(e.todo?'':` · ${hm(e.ini)}`);
  const ja=!comDia&&!e.todo&&e.fim<new Date();
  return`<div class="ag-e ${ja?'ja':''}" ${ab?`data-ab="${esc(ab)}" role="button"`:''}><i style="background:${COR[e.c]||'#9a9ca1'}"></i><div><b>${esc(limpo(e.t))}</b><small>${esc(s)}</small></div>${ab?SETA:''}</div>`;
}
function pagAgenda(){
  if(pag.hidden||D.agenda===undefined)return;
  const hj=hojeS(),l=todos(),ag=D.json('agenda'),g=((ag||{}).gerado||'').slice(0,10),fim=g?mais(g,31):hj;
  if(!AG.dia){AG.dia=hj;AG.mes=hj.slice(0,7)}
  // Dia
  const ds=AG.dia,evs=noDia(l,ds);
  $('#ag-dt').textContent=ds===hj?'Hoje':ds===mais(hj,1)?'Amanhã':DIAS_L[dd(ds).getDay()];
  $('#ag-ds').textContent=`${ds===hj||ds===mais(hj,1)?DIAS_L[dd(ds).getDay()]+', ':''}${+ds.slice(8)} de ${MESES_L[+ds.slice(5,7)-1].toLowerCase()}`;
  $('#ag-dl').innerHTML=evs.map(e=>linhaEv(e,ds)).join('')+(ds<g?'<p class="ag-n">Dos dias que já passaram só ficam os testes.</p>':ds>fim?`<p class="ag-n">O calendário chega aqui até ${curta(fim)}. Depois disso só vês os testes e as entregas.</p>`:evs.length?'':'<div class="vazio">Nada marcado</div>');
  // Mês
  const[a,m]=AG.mes.split('-').map(Number),um=AG.mes+'-01',ini=segDe(um),ult=dia(new Date(a,m,0)),n=ult>mais(ini,34)?42:ult>mais(ini,27)?35:28;
  $('#ag-mt').textContent=`${MESES_L[m-1]} ${a}`;
  let h=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(x=>`<span class="d">${x}</span>`).join('');
  for(let i=0;i<n;i++){const x=mais(ini,i),e=noDia(l,x),ex=e.filter(y=>!y.rot),cs=[...new Set(e.filter(y=>y.rot&&!/^fecho do dia/i.test(y.t)).map(y=>y.c))].sort();
    h+=`<button class="c ${x.slice(0,7)!==AG.mes?'f':''} ${x===hj?'hj':''} ${x===ds?'on':''}" data-ag-dia="${x}" aria-label="${curta(x)}, ${e.length} marcado(s)"><b>${+x.slice(8)}</b>${ex.slice(0,1).map(y=>`<u style="--c:${COR[y.c]||'#9a9ca1'}">${esc(limpo(y.t))}</u>`).join('')}<span>${ex.length>1?`<small>+${ex.length-1}</small>`:''}${cs.map(c=>`<i style="background:${COR[c]||'#9a9ca1'}"></i>`).join('')}</span></button>`}
  const c=$('#ag-g');c.style.setProperty('--l',n/7);c.innerHTML=h;
  // A seguir
  const px=l.filter(e=>!e.rot&&e.c!=='feriado'&&e.ate>=hj&&(e.todo||e.fim>new Date()));
  $('#ag-pl').innerHTML=px.length?px.slice(0,20).map(e=>linhaEv(e,e.de<hj?hj:e.de,true)).join(''):'<div class="vazio">Só a rotina do costume.</div>';
}
function escolherDia(ds){if(ds!==AG.dia)$('#ag-dl').scrollTop=0;AG.dia=ds;AG.mes=ds.slice(0,7);pagAgenda()}
function verAgenda(ds){ir('agenda');escolherDia(ds)}
function verAula(ds,h){
  const hor=horarioEsc(),l=hor.findIndex(b=>b.ini===h),a=l>=0&&hor[l].dias[dd(ds).getDay()-1];ES.vista='geral';
  if(a){const e=docEsc(),ag=new Date(),px=proximaAula(e,hor,hojeS(),ag.getHours()*60+ag.getMinutes()),s0=segDe(px?px.ds:hojeS());
    ES.semana=Math.round((dd(segDe(ds))-dd(s0))/6048e5);ES.aula={ds,l,...a,ini:hor[l].ini,fim:hor[l].fim}}
  ir('escola');
}
function abrirEv(ab){
  const[k,x,y]=ab.split('|');
  if(k==='aula')verAula(x,y);else if(k==='agenda')verAgenda(x);else if(k==='disc'){ES.vista='disc';ES.disc=x;ir('escola')}
  else if(k==='fecho')$('#b-fecho').click();
  else if(k==='entregas'){if(window.abrirEntregas)return abrirEntregas();ES.vista='geral';ir('escola')}
  else ir(k);
}
pag.addEventListener('click',ev=>{
  const ab=ev.target.closest('[data-ab]');if(ab)return abrirEv(ab.dataset.ab);
  const b=ev.target.closest('button');if(!b)return;const s=b.dataset;
  if('agHoje'in s)escolherDia(hojeS());
  else if(s.agDia)escolherDia(s.agDia);
  else if(s.agD)escolherDia(mais(AG.dia,+s.agD));
  else if(s.agM){const d=dd(AG.mes+'-01');d.setMonth(d.getMonth()+ +s.agM);AG.mes=dia(d).slice(0,7);pagAgenda()}
  else if('agNovo'in s)formAvaliacao(null,{data:AG.dia});
});

// Início: tocar num dia ou num evento abre a Agenda nesse dia
$('#semana').closest('section').addEventListener('click',ev=>{const d=ev.target.closest('[data-dia]');if(d)verAgenda(d.dataset.dia)});
// O ícone da Agenda volta sempre ao dia de hoje
nav.addEventListener('click',()=>{AG.dia=null;setTimeout(pagAgenda)});
addEventListener('desenhado',pagAgenda);
addEventListener('hashchange',()=>setTimeout(pagAgenda));
return verAgenda;
})();
