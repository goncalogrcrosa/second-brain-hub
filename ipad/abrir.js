/* ---------- Só no iPad: abrir tudo com um toque + página Agenda ----------
   Corre depois do index.html e do escola.js e usa as funções deles ($, esc, D, eventos, entregas, ES…).
   - TOQUES: cada peça do hub e o que abre. Uma peça nova no Início junta-se aqui.
   - Janela única (#modal-ip) para avisos, entregas, Classroom, Rumo e estado do sistema.
   - Agenda: lê dados/agenda.json (de hoje a 31 dias) e junta os testes e as entregas. */
(()=>{
const ir=v=>{location.hash=v==='inicio'?'':v;mostrarVista()};
const hojeS=()=>dia(new Date());

/* ---------- Janela ---------- */
const jan=document.createElement('div');jan.className='modal';jan.id='modal-ip';
jan.innerHTML='<div class="caixa larga" role="dialog" aria-modal="true" aria-labelledby="ji-t"><div class="cab"><div><h3 id="ji-t"></h3><div class="sub" id="ji-s"></div></div><button type="button" class="nao" data-ji-fechar>Fechar</button></div><div class="ji-corpo" id="ji-c"></div></div>';
document.body.append(jan);
let aberta=null;   // função que desenha a janela aberta (volta a correr quando chegam dados novos)
function pintar(){const[t,s,h]=aberta();$('#ji-t').textContent=t;$('#ji-s').textContent=s;$('#ji-c').innerHTML=h}
function janela(fn){aberta=fn;pintar();$('#ji-c').scrollTop=0;jan.classList.add('aberto')}
const fechar=()=>{jan.classList.remove('aberto');aberta=null};
document.addEventListener('keydown',e=>{if(e.key==='Escape')fechar()});

const SETA=ico('i-dir');
const linha=(esq,t,s,at='',dir='',cl='')=>`<div class="ji-l ${cl}" ${at}>${esq}<div><b>${esc(t)}</b><small>${s}</small></div>${dir}</div>`;
const tag=t=>`<span class="tag">${esc(t.slice(0,4))}</span>`;
const quandoDia=ds=>{const hj=hojeS();return ds===hj?'hoje':ds===mais(hj,1)?'amanhã':`${DIAS_L[dd(ds).getDay()].toLowerCase()}, ${curta(ds)}`};

/* ---------- O que cada janela mostra ---------- */
const jAvisos=()=>{const av=listaAvisos();return['Avisos',av.length?(av.length===1?'1 para hoje':`${av.length} para hoje`):'Nada para hoje',
  av.length?av.map(a=>linha(`<span class="ic">${ico('i-'+a.ic)}</span>`,a.b,esc(a.s),`data-ab="${esc(a.ab||'')}" role="button"`,SETA)).join(''):'<div class="vazio">Tudo em dia.</div>']};

function jEntregas(){
  const hj=hojeS(),l=[...entregas(),...pendentesEsc()].sort((a,b)=>a.data.localeCompare(b.data));
  return['Por fazer',l.length?(l.length===1?'1 entrega ou lembrete':`${l.length} entregas e lembretes`):'Tudo em dia',
    l.length?l.map(x=>{const an=ES.anular[x.id],at=x.data<hj;
      return linha(tag(x.disc),titEnt(x),an?'Marcado como feito':x.data>'9'?'sem data':at?`<span class="acao">atrasado</span> · ${curta(x.data)}`:`${x.lembrete?'para a aula':'até'} ${quandoDia(x.data)}`,'',
        an?`<button class="es-an" data-esan="${esc(x.id)}">Anular</button>`:`<button class="es-ok" data-esfeito="${esc(x.id)}" aria-label="Marcar como feito">${ico('m-certo')}</button>`)}).join(''):'<div class="vazio">Nada por entregar.</div>'];
}
const linhaCr=x=>linha(tag(x.disc),x.txt,`${x.acao?'<span class="acao">Precisa de ação</span> · ':''}${esc(x.tipo)} · ${curta(x.data)}`);
function jClassroom(){
  const a=avisosClassroom(),ac=a.filter(x=>x.acao),re=a.filter(x=>!x.acao);
  return['Email e Classroom',ac.length?(ac.length===1?'1 precisa de ação':`${ac.length} precisam de ação`):'Nada por fazer',
    a.length?(ac.length?`<span class="lab">Precisam de ação</span>${ac.map(linhaCr).join('')}`:'')+(re.length?`<span class="lab">Para saber</span>${re.map(linhaCr).join('')}`:''):'<div class="vazio">Ainda não chegou nada.</div>'];
}
const jAviso=k=>()=>{const x=avisosClassroom().find(x=>x.data+x.disc+x.txt.slice(0,30)===k);return x?[nomeCurto(x.disc),`${x.tipo} · ${curta(x.data)}`,`<p class="ji-txt">${esc(x.txt)}</p>`]:['Aviso','','<div class="vazio">Já não está na lista.</div>']};
const nomeCurto=c=>(docEsc().disciplinas.find(d=>discCurta(d.id)===c)||{}).nome||c;
function jRumo(){
  const r=rumo(),ABRE={'Sono':'sono','Recuperação':'corpo','Hora de deitar':'sono','Entregas em dia':'entregas'};
  return['Rumo de hoje',r.v==null?'Sem dados':`${r.v} de 100`,r.partes.map(p=>{const ab=ABRE[p[0]],v=Math.round(p[2]);
    return`<div class="ji-l ji-r" ${ab?`data-ab="${ab}" role="button"`:''}><div><b>${esc(p[0])}</b><small>conta ${Math.round(p[1]*100)}%</small></div><div class="ji-b"><i style="width:${v}%"></i></div><em>${v}</em>${ab?SETA:'<span class="ji-v"></span>'}</div>`}).join('')];
}
function jEstado(){
  const sem=HUB.estado()==='sem',t=(D.estado||'').match(/Última tentativa:\s*(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/),ok=/a funcionar/.test(D.estado||''),g=(D.json('agenda')||{}).gerado,u=(D.json('fin')||{}).ultimo_movimento;
  const q=(d,h)=>`${quandoDia(d).replace(/^./,c=>c.toUpperCase())}${h?` às ${h}`:''}`,l=(t,s,mau)=>linha(`<span class="ponto" style="background:${mau?'#f5a524':'#18c964'}"></span>`,t,s);
  return['Sistema',sem?'Sem rede: estás a ver a última cópia':'Ligado ao GitHub',
    l('Whoop',t?`${ok?'Atualizada':'A última tentativa falhou'} · ${q(t[1],t[2])}`:'Sem registo',!ok)+l('Agenda',g?`Atualizada · ${q(g.slice(0,10),g.slice(11,16))}`:'Sem registo',!g||g.slice(0,10)<mais(hojeS(),-1))+l('Conta',u?`Último movimento · ${q(u.slice(0,10),u.slice(11,16))}`:'Sem movimentos',!u)
    +`<div class="acoes"><button type="button" class="ok" data-ji-sinc>${$('#b-sinc').classList.contains('roda')?'A sincronizar…':'Sincronizar agora'}</button></div>`];
}

/* ---------- Abrir ---------- */
function abrir(ab){
  const[k,x]=String(ab).split('|');
  const sai={sono:()=>abrirSono(null),analise:abrirAnalise,corpo:()=>ir('corpo'),financas:()=>ir('financas'),escola:()=>ir('escola'),
    disc:()=>{ES.vista='disc';ES.disc=x;ir('escola')},
    gastos:()=>{mesFin=hojeS().slice(0,7);ir('financas');abrirCats('por-classificar')},
    agenda:()=>verAgenda(x||hojeS()),fecho:()=>$('#b-fecho').click()}[k];
  if(sai){fechar();return sai()}
  const j={avisos:jAvisos,entregas:jEntregas,classroom:jClassroom,rumo:jRumo,estado:jEstado}[k];if(j)janela(j);
}
// [peça, o que abre]. A primeira que servir ganha; os botões e as ligações que já existiam ficam como estavam
const TOQUES=[
  ['#avisos .item,#modal-ip [data-ab],#v-agenda [data-ab]',e=>e.dataset.ab],
  ['#semana [data-dia],#eventos [data-dia]',e=>'agenda|'+e.dataset.dia],
  ['#c-rumo',()=>'rumo'],['.w.sono',()=>'sono'],['#c-rec',()=>'corpo'],['.w.pulseira',()=>'analise'],
  ['#ip-avisos',()=>'avisos'],['#ip-fin',()=>'financas'],['#ip-agenda',()=>'agenda'],['#ip-mail',()=>'classroom'],
  ['#ip-cama',()=>'sono'],['#ip-saldo',()=>'financas'],['#ligado',()=>'estado'],
  ['#ip-arec,#ip-tend,#co-vitais',()=>'analise'],['#ip-asono',()=>'sono'],
];
const por=(sel,id)=>{const e=typeof sel==='string'?$(sel):sel;if(e)e.id=id;return e};
por($('#avisos').closest('section'),'ip-avisos');por($('#f-disp').closest('section'),'ip-fin');por($('#semana').closest('section'),'ip-agenda');por($('#mails').closest('section'),'ip-mail');
por($('#p-cama').closest('.pil'),'ip-cama');por($('#p-saldo').closest('.pil'),'ip-saldo');
por($('#co-a-rec').parentElement,'ip-arec');por($('#co-a-sono').parentElement,'ip-asono');por($('#co-tend').closest('section'),'ip-tend');
// O email e Classroom não tinha seta: fica igual aos outros cartões
$('#ip-mail .cab').insertAdjacentHTML('beforeend',`<span class="seta"><svg class="i" style="width:14px"><use href="#i-seta"/></svg></span>`);
document.querySelectorAll('#c-rumo,.w.sono,#c-rec,#ligado,#ip-cama,#ip-saldo,#ip-avisos .seta,#ip-agenda .seta,#ip-mail .seta').forEach(e=>e.setAttribute('role','button'));
[['#ip-avisos .seta','Abrir os avisos'],['#ip-agenda .seta','Abrir a agenda'],['#ip-mail .seta','Abrir o email e o Classroom'],['#ligado','Estado do sistema']].forEach(([s,t])=>$(s).setAttribute('aria-label',t));

document.addEventListener('click',ev=>{
  const a=ev.target;if(!a.closest)return;
  if(a===jan||a.closest('[data-ji-fechar]'))return fechar();
  if(a.closest('[data-ji-sinc]')){$('#b-sinc').click();return pintar()}
  // Na janela, "feito" e "anular" são os mesmos da página Escola
  if(a.closest('#modal-ip [data-esfeito],#modal-ip [data-esan]')){toqueEsc(ev);return pintar()}
  // Escola → Importante: tocar no texto abre-o completo
  const imp=a.closest('#es-imp .es-li');
  if(imp&&!a.closest('button')){const b=imp.querySelector('button').dataset;return b.esvisto?janela(jAviso(b.esvisto)):abrir('entregas')}
  if(a.closest('button,a,input,select'))if(!a.closest('[data-ab]'))return;
  for(const[s,f]of TOQUES){const e=a.closest(s);if(e){const ab=f(e);if(ab)abrir(ab);return}}
});

/* ---------- Página: Agenda ---------- */
const COR={...CORES_CAL,rumo:'#8a5cff'};   // cor fixa: a do Início muda com a hora e confundia-se com a da escola
const AG={dia:null,mes:null};
const nav=[...document.querySelectorAll('.nav a')].find(a=>/Agenda/.test(a.textContent));nav.dataset.v='agenda';
const pag=document.createElement('main');pag.id='v-agenda';pag.hidden=true;
pag.innerHTML=`<div class="barra"><span class="lab data-hoje"></span></div>
<div class="topo"><h1><span>A tua</span> agenda</h1><button class="ag-hoje vidro" data-ag-hoje>Hoje</button></div>
<div class="g-ag">
  <section class="e-vidro ag-dia"><div class="cab"><div><h3 id="ag-dt"></h3><div class="sub" id="ag-ds"></div></div><div class="ag-nav"><button class="esq" data-ag-d="-1" aria-label="Dia anterior">${SETA}</button><button data-ag-d="1" aria-label="Dia seguinte">${SETA}</button></div></div><div class="ag-l" id="ag-dl"></div></section>
  <section class="cartao vidro ag-mes"><div class="cab"><div><h3 id="ag-mt"></h3><div class="es-lgd"><span><i style="background:#2b8cff"></i>Escola</span><span><i style="background:#8a5cff"></i>Rumo</span><span><i style="background:#18c964"></i>Pessoal</span></div></div>
    <div class="es-cabd"><div class="mesnav vidro"><button class="esq" id="ag-ma" data-ag-m="-1" aria-label="Mês anterior">${SETA}</button><button id="ag-ms" data-ag-m="1" aria-label="Mês seguinte">${SETA}</button></div><button class="es-mais" data-ag-novo aria-label="Marcar teste ou avaliação">${ico('i-mais')}</button></div></div><div class="ag-g" id="ag-g"></div></section>
  <section class="cartao vidro ag-prox"><div class="cab"><div><h3>A seguir</h3><div class="sub">Fora da rotina</div></div></div><div class="ag-l" id="ag-pl"></div></section>
</div>`;
$('#v-escola').after(pag);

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
pag.addEventListener('click',ev=>{
  const au=ev.target.closest('[data-ab^="aula|"]');if(au){ev.stopPropagation();return verAula(...au.dataset.ab.split('|').slice(1))}
  const b=ev.target.closest('button');if(!b)return;const s=b.dataset;
  if('agHoje'in s)escolherDia(hojeS());
  else if(s.agDia)escolherDia(s.agDia);
  else if(s.agD)escolherDia(mais(AG.dia,+s.agD));
  else if(s.agM){const d=dd(AG.mes+'-01');d.setMonth(d.getMonth()+ +s.agM);AG.mes=dia(d).slice(0,7);pagAgenda()}
  else if('agNovo'in s)formAvaliacao(null,{data:AG.dia});
});

addEventListener('desenhado',()=>{pagAgenda();if(aberta)pintar()});
addEventListener('hashchange',()=>setTimeout(pagAgenda));
// Tocar no ícone da Agenda volta sempre ao dia de hoje
nav.addEventListener('click',()=>{AG.dia=null;setTimeout(pagAgenda)});
})();
