/* ---------- Só no iPad: abrir tudo com um toque ----------
   Corre depois do index.html e do escola.js e usa as funções deles ($, esc, D, eventos, entregas, ES…).
   - TOQUES: cada peça do hub e o que abre. Uma peça nova no Início junta-se aqui.
   - Janela única (#modal-ip) para avisos, entregas, Classroom, Rumo e estado do sistema. */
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
  ['#avisos .item,#modal-ip [data-ab]',e=>e.dataset.ab],
  ['#c-rumo',()=>'rumo'],['.w.sono',()=>'sono'],['#c-rec',()=>'corpo'],['.w.pulseira',()=>'analise'],
  ['#ip-avisos',()=>'avisos'],['#ip-fin',()=>'financas'],['#ip-agenda',(e,a)=>a.closest('[data-dia]')?'':'agenda'],['#ip-mail',()=>'classroom'],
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
  for(const[s,f]of TOQUES){const e=a.closest(s);if(e){const ab=f(e,a);if(ab)abrir(ab);return}}
});

window.abrirEntregas=()=>abrir('entregas');   // usado pela página Agenda (hub/pc/agenda.js)
addEventListener('desenhado',()=>{if(aberta)pintar()});
})();
