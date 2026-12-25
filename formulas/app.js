{
const $=i=>document.getElementById(i);
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const tex=(s,d)=>{ // \\ вне cases означает перенос строки
  if(d&&s.includes('\\\\')&&!s.includes('{cases}'))s='\\begin{gathered}'+s+'\\end{gathered}';
  try{return katex.renderToString(s,{displayMode:!!d,throwOnError:false,strict:false})}catch(e){return esc(s)}};
const txt=s=>{const a=s.split('$');let o=''; // знак препинания не отрывается от формулы
  for(let i=0;i<a.length;i++){if(!(i%2)){o+=esc(a[i]);continue}
    const m=(a[i+1]||'').match(/^[.,;:!?)»]+/);if(m)a[i+1]=a[i+1].slice(m[0].length);
    o+=m?'<span class="nw">'+tex(a[i])+esc(m[0])+'</span>':tex(a[i])}
  return o};
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- данные ---------- */
const decks=[{k:'p',id:'',t:'Физика',full:'Формулы физики',src:SRC},{k:'m',id:'m',t:'Математика',full:'Математика',src:SRC_MATH},{k:'t',id:'t',t:'Теория',full:'Теория физики',src:SRC_THEORY}];
const secs=[],forms=[],cards=[];
for(const d of decks){let S,T,F,Q,n=0;
  for(const line of d.src.split('\n')){
    const m=line.match(/^(##|[#=?>+:!*~]) (.*)$/);if(!m)continue;const[,k,v]=m;
    if(k==='#')secs.push(S={d,n:++n,key:d.k+n,t:v,th:[],f:[]});
    else if(k==='##')T=v;
    else if(k==='='){F={id:d.id+n+'/'+v,s:S,topic:T,t:v,c:[],v:[],e:'',tip:''};S.f.push(F);forms.push(F)}
    else if(k==='?')Q=v;
    else if(k==='>'||k==='+'){const c={id:F.id+'/'+F.c.length,f:F,q:Q,a:v,text:k==='+'};F.c.push(c);cards.push(c)}
    else if(k===':')F.v.push(v.split(' | ').map(x=>x.trim()));
    else if(k==='!')F.e=v;else if(k==='*')F.tip=v;else S.th.push(v);
  }}
const byId=new Map(cards.map(c=>[c.id,c])),fById=new Map(forms.map(f=>[f.id,f]));
const show=(a,text)=>text?`<span class="t">${txt(a)}</span>`:tex(a,1);

/* ---------- состояние (хранится в этом браузере) ---------- */
const KEY='phys-cards-1';
let st={deck:'p',set:'all',off:{},bad:{},fav:{},best:{},run:null};
try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');for(const k in st)if(o[k]&&typeof o[k]===typeof(st[k]??{}))st[k]=o[k]}catch(e){}
if(Array.isArray(st.deck)||!['p','m','t','all'].includes(st.deck))st.deck='p';
if(st.run&&(!st.run.ids||!st.run.ids.every(i=>byId.has(i))))st.run=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const inSet=(c,s=st.set)=>s==='all'||(s==='bad'?!!st.bad[c.id]:!!st.fav[c.f.id]);
const inDeck=c=>st.deck==='all'||c.f.s.d.k===st.deck;
const mySecs=()=>secs.filter(s=>st.deck==='all'||s.d.k===st.deck);
const pool=()=>cards.filter(c=>inDeck(c)&&!st.off[c.f.s.key]&&inSet(c));
const learn=(c,ok)=>{if(ok)delete st.bad[c.id];else st.bad[c.id]=1;save()};
function toggleFav(id){if(st.fav[id])delete st.fav[id];else st.fav[id]=1;save()}

/* ---------- неправильные варианты ---------- */
const arg=(s,i)=>{while(s[i]===' ')i++;
  if(s[i]==='{'){let d=0,j=i;for(;j<s.length;j++){if(s[j]==='{')d++;if(s[j]==='}'&&!--d)break}return[s.slice(i+1,j),j+1]}
  if(s[i]==='\\'){const m=s.slice(i).match(/^\\([a-zA-Z]+|.)/);return[m[0],i+m[0].length]}
  return[s[i]||'',i+1]};
const NOMUT=new Set(['Подобие','Медиана, биссектриса, средняя линия','Интерференция','Признаки делимости','Последняя цифра степени','Знаки по четвертям']);
function mutants(c){
  const s=c.a,out=[];if(c.text||NOMUT.has(c.f.t)||/\\text\{[^}]{7}/.test(s)||/cases|\\ldots/.test(s))return out;
  const par=x=>/[+-]/.test(x.replace(/\{[^}]*\}/g,''))?`\\left(${x}\\right)`:x;
  for(let i=s.indexOf('\\frac');i>=0;i=s.indexOf('\\frac',i+1)){ // перевёрнутая дробь
    const[n,j]=arg(s,i+5),[d,k]=arg(s,j);if(/d[xQ]/.test(n+d))continue;
    out.push(s.slice(0,i)+(n==='1'?par(d)+' ':`\\frac{${d}}{${n}}`)+s.slice(k))}
  const r=s.indexOf('\\sqrt');if(r>=0&&s[r+5]!=='['){const[x,k]=arg(s,r+5);const b=s.slice(0,r);out.push(b+(/^\d/.test(x)&&/[\da-z]$/.test(b)?'\\cdot ':' ')+par(x)+' '+s.slice(k))} // забыт корень
  const p=s.lastIndexOf('^2');if(p>=0)out.push(s.slice(0,p)+' '+s.slice(p+2)); // забыт квадрат
  const g=[...s.matchAll(/([A-Za-z0-9}')])([+-])(?=[^}]*$|[^{}]*(\{|\}))(?!C|\\pi k|2\\pi k|\\infty)/g)].filter(m=>!/[\^_]\{[^}]*$/.test(s.slice(0,m.index+1)));
  if(g.length){const m=g[g.length-1],i=m.index+1;out.push(s.slice(0,i)+(m[2]==='+'?'-':'+')+s.slice(i+1))}
  if(c.f.s.d.k==='m'&&s.includes('=-'))out.push(s.replace('=-','='));
  if(/\\(sin|cos)(?![a-z])/.test(s))out.push(s.replace(/\\(sin|cos)(?![a-z])/,(m,x)=>x==='sin'?'\\cos':'\\sin'));
  if(s.includes('2\\pi'))out.push(s.replace('2\\pi','\\pi'));else if(/=\\pi k|\+\\pi k/.test(s))out.push(s.replace('\\pi k','2\\pi k'));
  return[...new Set(out)].filter(x=>x!==s);
}
const norm=s=>s.replace(/\\[ ,;]|[{}\s]/g,'');
const lhs=s=>/=/.test(s)?norm(s.split('=')[0]):null;
function wrongs(c,n){
  const res=[],seen=new Set([norm(c.a)]),L=lhs(c.a),long=/\\text\{[^}]{7}/.test(c.a);
  const add=a=>{const k=norm(a);if(res.length<n&&!seen.has(k)){seen.add(k);res.push(a)}};
  const fits=x=>x!==c&&x.text===c.text&&(c.text||lhs(x.a)===null||lhs(x.a)!==L);
  if(L===null)mix(c.f.c).filter(x=>fits(x)&&(c.text||lhs(x.a)===null)).forEach(x=>add(x.a));
  if(!c.text||res.length<n)mix(mutants(c)).forEach(add);
  const near=mix(c.f.s.f.filter(f=>f.topic===c.f.topic&&f!==c.f).flatMap(f=>f.c)).filter(fits),far=mix(c.f.s.f.filter(f=>f!==c.f).flatMap(f=>f.c)).filter(fits);
  const kind=x=>(lhs(x.a)===null)===(L===null)&&/\\text\{[^}]{7}/.test(x.a)===long;
  for(const g of[near.filter(kind),far.filter(kind),near,far])g.forEach(x=>add(x.a));
  return res;
}

/* ---------- навигация ---------- */
const MODES={cards:'Карточки',quiz:'Викторина',test:'Тест',tf:'Верно или неверно',pairs:'Найди пару'};
let run=null,timer=0,pageNow='';
const pages=['home','play','book','fav'];
function page(p){pageNow=p;for(const x of pages)$(x).hidden=x!==p;$('why').innerHTML='';
  for(const x of['home','book','fav'])$('t-'+x).setAttribute('aria-pressed',x===p||(x==='home'&&p==='play'));scrollTo(0,0)}
function route(){
  const h=location.hash.slice(1);clearInterval(timer);
  if(MODES[h]){if(run&&run.mode===h){page('play');draw();return}
    if(h==='cards'&&st.run){resume();return}try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
  run=null;
  if(h==='book'){page('book');book()}else if(h==='fav'){page('fav');favs()}else{page('home');home()}
}
const go=h=>{if(location.hash.slice(1)===h)route();else location.hash=h};
addEventListener('hashchange',route);
$('t-home').onclick=()=>go('home');$('t-book').onclick=()=>go('book');$('t-fav').onclick=()=>go('fav');$('quit').onclick=()=>go('home');

/* ---------- главный экран ---------- */
function seg(el,cur,all){el.innerHTML=[...decks,...(all?[{k:'all',t:'Всё'}]:[])].map(d=>`<button data-k="${d.k}" aria-pressed="${d.k===cur}">${d.t}</button>`).join('')}
function home(){
  seg($('deck'),st.deck,true);
  const A=cards.filter(inDeck);
  $('sets').innerHTML=[['all','Все'],['bad','Ошибки'],['fav','Избранное']].map(([k,t])=>`<button data-set="${k}" aria-pressed="${st.set===k}">${t} ${A.filter(c=>inSet(c,k)).length}</button>`).join('');
  const S=mySecs(),on=S.filter(s=>!st.off[s.key]);
  $('pick').textContent='Разделы: '+(on.length===S.length?'все':on.length===1?on[0].t:on.length+' из '+S.length);
  let last;$('secs').innerHTML=S.map(s=>`${st.deck==='all'&&s.d!==last?`<h3>${(last=s.d).full}</h3>`:''}<label><input type="checkbox" id="sec-${s.key}" value="${s.key}" ${st.off[s.key]?'':'checked'}><span>${s.n}. ${esc(s.t)}</span><small>${s.f.reduce((a,f)=>a+f.c.filter(c=>inSet(c)).length,0)}</small></label>`).join('');
  const P=pool();$('modes').classList.toggle('off',!P.length);$('empty').hidden=!!P.length;
  $('empty').textContent=!on.length?'Выбери хотя бы один раздел.':st.set==='bad'?'Здесь пока нет ошибок. Они появятся, когда ответишь неправильно.':'В избранном пусто. Нажми «В избранное» на карточке или в «Объяснениях».';
  $('sample').innerHTML=P.length?txt(P[Math.random()*P.length|0].q):'';
  const r=st.run;$('resume').hidden=!r;if(r)$('resume').textContent=`Продолжить с карточки ${r.i+1} из ${r.ids.length}`;
  $('best-tf').textContent=st.best.tf?`Рекорд: ${st.best.tf}.`:'';$('best-pairs').textContent=st.best.pairs?`Рекорд: ${st.best.pairs} с.`:'';
}
$('deck').onclick=e=>{const k=e.target.dataset.k;if(k){st.deck=k;save();home()}};
$('sets').onclick=e=>{const k=e.target.dataset.set;if(k){st.set=k;save();home()}};
$('pick').onclick=()=>{const v=$('panel').hidden;$('panel').hidden=!v;$('pick').setAttribute('aria-expanded',v)};
$('secs').onchange=e=>{const k=e.target.value;if(e.target.checked)delete st.off[k];else st.off[k]=1;save();home();$('sec-'+k).focus()};
$('all').onclick=()=>{mySecs().forEach(s=>delete st.off[s.key]);save();home()};
$('none').onclick=()=>{mySecs().forEach(s=>st.off[s.key]=1);save();home()};
$('modes').onclick=e=>{const b=e.target.closest('[data-go]');if(b)start(b.dataset.go,{ord:b.dataset.ord,n:+b.dataset.n})};
$('resume').onclick=()=>resume();

/* ---------- запуск режимов ---------- */
function start(mode,o={},from){
  const P=from||pool();if(!P.length)return;
  run={mode,o,from:P,i:0,ok:0,log:[],open:false,seq:0};
  if(mode==='cards'){const L=o.ord==='rnd'?mix(P):P;run.ids=L.map(c=>c.id);run.res={};st.run={ids:run.ids,i:0,res:run.res,ord:o.ord||'seq'};save()}
  else if(mode==='quiz')run.list=mix(P).slice(0,Math.min(P.length,200));
  else if(mode==='test'){run.list=mix(P).slice(0,o.n||P.length).map(c=>ask(c));run.end=Date.now()+run.list.length*60000}
  else if(mode==='tf')run.end=Date.now()+60000;
  else if(mode==='pairs'){if(!pairs()){run=null;return}}
  if(location.hash.slice(1)===mode){clearInterval(timer);page('play');draw()}else location.hash=mode;
}
function resume(){const r=st.run;run={mode:'cards',o:{ord:r.ord},ids:r.ids,i:r.i,res:r.res,from:r.ids.map(i=>byId.get(i)),open:false};
  if(location.hash==='#cards'){page('play');draw()}else location.hash='cards'}
const ask=c=>({c,opts:mix([c.a,...wrongs(c,3)]),pick:null});
const opts=(q,done)=>`<div class="opts ${q.c.text?'':'two'}">${q.opts.map((a,i)=>`<button class="opt ${done?(a===q.c.a?'ok':i===q.pick?'err':'dim'):i===q.pick?'sel':''}" data-i="${i}" ${done?'disabled':''}><i>${i+1}</i><span>${show(a,q.c.text)}</span></button>`).join('')}</div>`;
const askBox=c=>`<div class="ask"><small>${esc(c.f.s.t)}</small>${txt(c.q)}</div>`;
const clock=()=>{const s=Math.max(0,Math.ceil((run.end-Date.now())/1000));return(s/60|0)+':'+String(s%60).padStart(2,'0')};
const head=(pos,score,p)=>{$('pos').textContent=pos;$('score').textContent=score;$('bar').style.width=p*100+'%'};

function draw(){
  if(!run)return;const m=run.mode;$('ptitle').textContent=MODES[m];$('cards').hidden=m!=='cards'||run.done||run.i>=(run.ids||[]).length;
  $('ord').textContent=m==='cards'?(run.o.ord==='rnd'?'По порядку':'Случайно'):'';$('ord').hidden=m!=='cards';
  $('why').innerHTML='';$('stage').innerHTML='';clearInterval(timer);
  if(run.done)return finish();({cards:drawCard,quiz:drawQuiz,test:drawTest,tf:drawTf,pairs:drawPairs})[m]();
}

/* карточки */
const card=()=>byId.get(run.ids[run.i]);
function fitBox(b,max,min){b.style.fontSize=max+'px';const k=b.querySelector('.katex-display');
  if(k&&b.id==='a'){let w=0;b.querySelectorAll('.base').forEach(x=>w=Math.max(w,x.offsetWidth));const r=(b.clientWidth-8)/w;if(r<1)b.style.fontSize=Math.max(15,max*r|0)+'px';return}
  for(let s=max;s>min&&(b.scrollHeight>b.clientHeight+1||b.scrollWidth>b.clientWidth+1);)b.style.fontSize=--s+'px'}
function drawCard(){
  const n=run.ids.length;if(run.i>=n){run.done=true;return finish()}
  const c=card(),r=Object.values(run.res),ok=r.filter(x=>x).length,on=run.open;
  head(`Карточка ${run.i+1} из ${n}`,`Знаю ${ok}, не знаю ${r.length-ok}`,run.i/n);
  $('flip').classList.toggle('on',on);
  $('s1').textContent=c.f.s.n+'. '+c.f.s.t;$('q').innerHTML='<span>'+txt(c.q)+'</span>';fitBox($('q'),innerWidth<500?21:25,15);
  $('s2').textContent=c.f.t;$('s2').className=c.text?'name':'';$('a').innerHTML=on?show(c.a,c.text):'';if(on)fitBox($('a'),c.text?21:34,14);
  $('q').parentNode.setAttribute('aria-hidden',on);$('a').parentNode.setAttribute('aria-hidden',!on);
  $('show').hidden=on;$('yes').hidden=$('no').hidden=!on;$('prev').disabled=!run.i;
  $('star').textContent=st.fav[c.f.id]?'В избранном':'В избранное';$('star').setAttribute('aria-pressed',!!st.fav[c.f.id]);
  $('why').innerHTML=on?explain(c.f):'';
}
const flip=()=>{run.open=!run.open;drawCard()};
function step(d){run.i=Math.max(0,Math.min(run.ids.length,run.i+d));run.open=false;st.run=run.i<run.ids.length?{ids:run.ids,i:run.i,res:run.res,ord:run.o.ord}:null;save();
  $('in').style.transition='none';draw();$('in').offsetWidth;$('in').style.transition='';if(scrollY>120)scrollTo(0,0)}
const mark=ok=>{const c=card();run.res[c.id]=ok;learn(c,ok);step(1)};
$('flip').onclick=$('show').onclick=flip;$('yes').onclick=()=>mark(true);$('no').onclick=()=>mark(false);
$('prev').onclick=()=>step(-1);$('skip').onclick=()=>step(1);
$('star').onclick=()=>{toggleFav(card().f.id);drawCard()};
$('ord').onclick=()=>{const rnd=run.o.ord!=='rnd';start('cards',{ord:rnd?'rnd':'seq'},rnd?run.from:cards.filter(c=>run.from.includes(c)))};

/* викторина */
function drawQuiz(){
  if(run.i>=run.list.length){run.done=true;return finish()}
  const q=run.cur=run.cur&&run.cur.n===run.i?run.cur:{...ask(run.list[run.i]),n:run.i},done=q.pick!==null;
  head(`Вопрос ${run.i+1} из ${run.list.length}`,`Верно ${run.ok}, подряд ${run.seq}`,run.i/run.list.length);
  $('stage').innerHTML=askBox(q.c)+opts(q,done)+(done?`<button class="big next" data-next>${q.opts[q.pick]===q.c.a?'Верно. Дальше':'Неверно. Дальше'}</button>`:'')+(run.i?'<button class="link" data-stop>Закончить</button>':'');
  $('why').innerHTML=done?explain(q.c.f):'';
}
/* тест */
function drawTest(){
  const n=run.list.length,q=run.list[run.i];
  const tick=()=>{head(`Вопрос ${run.i+1} из ${n}`,clock(),run.i/n);if(Date.now()>=run.end){run.late=true;endTest()}};
  $('stage').innerHTML=askBox(q.c)+opts(q)+`<div class="acts"><button data-back ${run.i?'':'disabled'}>Назад</button><button data-next>${run.i===n-1?'Завершить':'Дальше'}</button></div>`;
  tick();if(!run.done)timer=setInterval(tick,500);
}
function endTest(){if(run.done)return;run.done=true;clearInterval(timer);
  for(const q of run.list){const ok=q.pick!==null&&q.opts[q.pick]===q.c.a;if(ok)run.ok++;learn(q.c,ok);run.log.push({c:q.c,ok,was:q.pick===null?null:q.opts[q.pick]})}draw()}
/* верно или неверно */
function drawTf(){
  const c=run.from[Math.random()*run.from.length|0],t=Math.random()<.5,w=t?[]:wrongs(c,1);run.cur={c,a:w[0]||c.a,true:!w.length};
  const tick=()=>{head(`Верно ${run.ok}, ошибок ${run.i-run.ok}`,clock(),1-Math.max(0,run.end-Date.now())/60000);if(Date.now()>=run.end){clearInterval(timer);run.done=true;draw()}};
  $('stage').innerHTML=askBox(c)+`<div class="ans">${show(run.cur.a,c.text)}</div><div class="acts"><button class="no" data-tf="0">Неверно</button><button data-tf="1">Верно</button></div>`;
  tick();if(!run.done)timer=setInterval(tick,250);
}
function tf(v){const q=run.cur,ok=v===q.true;run.i++;if(ok)run.ok++;learn(q.c,ok);run.log.push({c:q.c,ok,was:q.a,said:v});clearInterval(timer);draw()}
/* пары */
function pairs(){
  const L=[],t=new Set(),a=new Set();
  for(const c of mix(run.from)){if(L.length===5)break;const k=norm(c.a);if(c.f.c.length>2||t.has(c.f.t)||a.has(k)||(L.length&&c.text!==L[0].text)||c.a.length>(c.text?150:75))continue;t.add(c.f.t);a.add(k);L.push(c)}
  if(L.length<2)return false;
  run.L=L;run.left=mix(L);run.right=mix(L);run.gone=new Set();run.sel=null;run.err=0;run.t0=Date.now();return true}
function drawPairs(){
  const n=run.L.length,tick=()=>head(`Найдено ${run.gone.size} из ${n}, ошибок ${run.err}`,((Date.now()-run.t0)/1000|0)+' с',run.gone.size/n);
  const b=(c,s)=>`<button class="opt ${run.gone.has(c)?'gone':''} ${run.sel&&run.sel.c===c&&run.sel.s===s?'sel':''}" data-p="${s}${run.L.indexOf(c)}"><span>${s==='l'?esc(c.f.t):c.text?txt(c.a):tex(c.a)}</span></button>`;
  $('stage').innerHTML=`<div class="pairs"><div>${run.left.map(c=>b(c,'l')).join('')}</div><div>${run.right.map(c=>b(c,'r')).join('')}</div></div>`;
  tick();timer=setInterval(tick,1000)}
function tapPair(b){const s=b.dataset.p[0],c=run.L[+b.dataset.p.slice(1)],p=run.sel;
  if(p&&p.s!==s){run.sel=null;
    if(p.c===c){run.gone.add(c);if(!run.miss?.has(c))learn(c,true);if(run.gone.size===run.L.length){run.done=true;run.sec=Math.round((Date.now()-run.t0)/1000);if(!run.err&&run.L.length===5&&!(st.best.pairs<=run.sec)){st.best.pairs=run.sec;save()}}draw()}
    else{run.err++;(run.miss??=new Set()).add(c).add(p.c);learn(c,false);learn(p.c,false);clearInterval(timer);b.classList.add('err');$('stage').querySelector('.sel')?.classList.replace('sel','err');const r=run;setTimeout(()=>{if(run===r&&!r.done&&pageNow==='play')draw()},450)}}
  else{run.sel={c,s};clearInterval(timer);drawPairs()}}

$('stage').onclick=e=>{const t=e.target,o=t.closest('[data-i]'),p=t.closest('[data-p]');if(!run)return;
  if(p)return tapPair(p);
  if(o&&!run.done){const i=+o.dataset.i;
    if(run.mode==='quiz'&&run.cur.pick===null){const q=run.cur;q.pick=i;const ok=q.opts[i]===q.c.a;if(ok){run.ok++;run.seq++}else run.seq=0;learn(q.c,ok);run.log.push({c:q.c,ok,was:q.opts[i]});drawQuiz()}
    else if(run.mode==='test'){run.list[run.i].pick=i;$('stage').querySelectorAll('.opt').forEach((x,j)=>x.classList.toggle('sel',j===i))}return}
  if('next'in t.dataset){if(run.mode==='test'){if(run.i===run.list.length-1)return endTest();run.i++}else run.i++;draw();scrollTo(0,0)}
  else if('back'in t.dataset){run.i--;draw()}
  else if('stop'in t.dataset){run.done=true;draw();scrollTo(0,0)}
  else if(t.dataset.tf)tf(t.dataset.tf==='1');
  else if(t.dataset.end==='again')start(run.mode,run.o,run.from);
  else if(t.dataset.end==='wrong')start('cards',{ord:'seq'},run.wrong);
  else if(t.dataset.end==='home')go('home')};

/* итоги */
function finish(){
  $('cards').hidden=true;$('ord').hidden=true;let h,p='',log=run.log||[];
  if(run.mode==='cards'){const n=run.ids.length,w=run.ids.filter(i=>run.res[i]===false),ok=run.ids.filter(i=>run.res[i]).length;h=`Знаю ${ok} из ${n}`;p=n-ok-w.length?`Пропущено: ${n-ok-w.length}.`:'';log=w.map(i=>({c:byId.get(i),ok:false}))}
  else if(run.mode==='tf'){const rec=run.ok>(st.best.tf||0);if(rec){st.best.tf=run.ok;save()}h=`Верно ${run.ok} из ${run.i}`;p=rec?'Новый рекорд.':`Рекорд: ${st.best.tf||0}.`}
  else if(run.mode==='pairs'){h=`Готово за ${run.sec} с`;p=run.err?`Ошибок: ${run.err}. В рекорд идёт раунд без ошибок.`:`Без ошибок. Рекорд: ${st.best.pairs} с.`;log=[...(run.miss||[])].map(c=>({c,ok:false}))}
  else{const n=run.log.length;h=`Верно ${run.ok} из ${n}`;p=(n?Math.round(run.ok/n*100)+' %.':'')+(run.late?' Время вышло.':'')}
  head('Итог','',1);
  const bad=log.filter(x=>!x.ok),seen=new Set();run.wrong=bad.map(x=>x.c).filter(c=>!seen.has(c.id)&&seen.add(c.id));
  $('stage').innerHTML=`<div class="end"><h2>${h}</h2><p>${p}</p><div class="row">${run.wrong.length?`<button class="big" data-end="wrong">Повторить ошибки (${run.wrong.length})</button>`:''}<button class="big alt" data-end="again">Ещё раз</button><button class="big alt" data-end="home">Другой режим</button></div>
  ${bad.length?`<ul>${bad.slice(0,40).map(x=>`<li>${txt(x.c.q)}${x.was&&x.was!==x.c.a?`<div class="was">${x.said===undefined?'Твой ответ':'Было показано'}: ${x.c.text?txt(x.was):tex(x.was)}</div>`:x.was===null?'<div class="was">Без ответа</div>':''}<div>Правильно: ${x.c.text?txt(x.c.a):tex(x.c.a)}</div></li>`).join('')}</ul>`:''}</div>`;
}
addEventListener('keydown',e=>{if(!run||$('play').hidden||run.done||e.ctrlKey||e.metaKey)return;const k=e.key,m=run.mode;
  if(m==='cards'){if(k==='ArrowRight')step(1);else if(k==='ArrowLeft'){if(run.i)step(-1)}else if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();flip()}else if(run.open&&k==='1')mark(false);else if(run.open&&k==='2')mark(true)}
  else if(m==='tf'){if(k==='ArrowLeft')tf(false);else if(k==='ArrowRight')tf(true)}
  else if(k>='1'&&k<='4')$('stage').querySelector(`[data-i="${k-1}"]`)?.click();
  else if(k==='ArrowRight')$('stage').querySelector('[data-next]')?.click()});
addEventListener('resize',()=>{if(run&&run.mode==='cards'&&!run.done&&!$('play').hidden)drawCard()});

/* ---------- объяснения и избранное ---------- */
function explain(f){return `<article class="f"><div class="top"><h4>${esc(f.t)}</h4><button class="star" data-f="${esc(f.id)}" aria-pressed="${!!st.fav[f.id]}">${st.fav[f.id]?'В избранном':'В избранное'}</button></div>
  <div class="tex">${f.c.map(c=>show(c.a,c.text)).join('')}</div><p>${txt(f.e)}</p>
  ${f.v.length?`<dl>${f.v.map(v=>`<dt>${tex(v[0])}</dt><dd>${txt(v[1])}${v[2]?` <span class="u">[${esc(v[2])}]</span>`:''}</dd>`).join('')}</dl>`:''}${f.tip?`<p class="tip">${txt(f.tip)}</p>`:''}</article>`}
document.addEventListener('click',e=>{const b=e.target.closest('.star');if(!b)return;toggleFav(b.dataset.f);const on=!!st.fav[b.dataset.f];b.setAttribute('aria-pressed',on);b.textContent=on?'В избранном':'В избранное';
  if(run&&run.mode==='cards'&&!run.done)$('star').textContent=b.textContent});
let bk='p',sec=1;
function refs(){const R=REF;return `<h2>Константы и приставки</h2><h3>Как решать задачу</h3><ol class="th">${R.steps.map(s=>`<li>${txt(s)}</li>`).join('')}</ol>
 <h3>Физические постоянные</h3><table class="ref con">${R.con.map(r=>`<tr><td>${r[0]}</td><td>${tex(r[1])}</td><td>${r[2]}</td></tr>`).join('')}</table>
 <h3>Приставки</h3><table class="ref">${R.pre.map(r=>`<tr><td>${r[0]}</td><td>${tex(r[1])}</td><td>${r[2]}</td></tr>`).join('')}</table>
 <h3>Синусы и косинусы</h3><table class="ref">${R.trig.map(r=>`<tr>${r.map(x=>`<td>${x?tex(x):''}</td>`).join('')}</tr>`).join('')}</table><p>${txt(R.approx)}</p>`}
const MSTEPS=['Определи тему задачи и найди нужный раздел.','Выпиши, что дано и что нужно найти. Для уравнений сразу запиши ОДЗ: знаменатель $\\ne0$, под корнем $\\ge0$, под логарифмом $>0$.','Подбери формулу, выполни преобразования, найди ответ.','Проверь ответ: подставь корень в уравнение, продифференцируй найденный интеграл.','Если решение долгое, попробуй подставить варианты ответа.'];
const low=s=>s.toLowerCase().replace(/ё/g,'е');
function book(){
  const q=low($('find').value.trim());seg($('bdeck'),q?'':bk);
  const S=secs.filter(s=>s.d.k===bk),extra=bk==='p'?'Константы':bk==='m'?'Как решать':'';
  $('toc').hidden=!!q;$('toc').innerHTML=S.map(s=>`<button class="chip" data-n="${s.n}" aria-pressed="${s.n===sec}">${s.n}. ${esc(s.t)}</button>`).join('')+(extra?`<button class="chip" data-n="0" aria-pressed="${!sec}">${extra}</button>`:'');
  if(q){const w=q.split(/\s+/),r=forms.filter(f=>{const h=low([f.t,f.topic,f.e,f.tip,...f.c.map(c=>c.q+(c.text?c.a:'')),...f.v.map(v=>v[1])].join(' '));return w.every(x=>h.includes(x))});
    r.sort((a,b)=>low(b.t).includes(q)-low(a.t).includes(q));
    $('list').innerHTML=r.length?`<h2>Найдено: ${r.length}</h2>`+r.slice(0,25).map(f=>`<h3>${f.s.d.full}</h3>`+explain(f)).join('')+(r.length>25?'<p>Показаны первые 25. Уточни запрос.</p>':''):'<h2>Ничего не нашлось</h2><p>Попробуй другое слово, например «скорость» или «логарифм».</p>';return}
  if(!sec){$('list').innerHTML=bk==='p'?refs():`<h2>Как решать тестовую задачу</h2><ol class="th">${MSTEPS.map(s=>`<li>${txt(s)}</li>`).join('')}</ol>`;return}
  const s=S[sec-1];let t='';
  $('list').innerHTML=`<h2>${esc(s.t)}</h2>${s.f.map(f=>(f.topic!==t?`<h3>${esc(t=f.topic)}</h3>`:'')+explain(f)).join('')}${s.th.length?`<h3>Запомни для теоретических вопросов</h3><ul class="th">${s.th.map(x=>`<li>${txt(x)}</li>`).join('')}</ul>`:''}<div class="row" style="margin-top:20px"><button class="big" data-train="cards">Карточки по разделу</button><button class="big alt" data-train="quiz">Викторина по разделу</button></div>`;
}
$('bdeck').onclick=e=>{const k=e.target.dataset.k;if(k){bk=k;sec=1;$('find').value='';book();$('toc').scrollLeft=0}};
$('toc').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;const x=$('toc').scrollLeft;sec=+b.dataset.n;book();$('toc').scrollLeft=x;
  $('toc').querySelector('[aria-pressed=true]').scrollIntoView({inline:'center',block:'nearest'})};
let tm;$('find').oninput=()=>{clearTimeout(tm);tm=setTimeout(book,200)};
$('list').addEventListener('click',e=>{const m=e.target.dataset.train;if(m)start(m,{ord:'seq'},secs.find(s=>s.d.k===bk&&s.n===sec).f.flatMap(f=>f.c))});
const favCards=()=>cards.filter(c=>st.fav[c.f.id]);
function favs(){
  const F=forms.filter(f=>st.fav[f.id]),n=favCards().length;let d;
  $('fav').innerHTML=F.length?`<h2>Избранное: ${F.length}</h2><div class="row"><button class="big" data-fav="cards">Карточки (${n})</button><button class="big alt" data-fav="quiz">Викторина</button><button class="big alt" data-fav="test">Тест</button>${F.length>1?'<button class="big alt" data-fav="pairs">Пары</button>':''}</div>${F.map(f=>(f.s.d!==d?`<h3>${(d=f.s.d).full}</h3>`:'')+explain(f)).join('')}`
  :`<h2>В избранном пусто</h2><p>Нажми «В избранное» под карточкой или рядом с любой формулой в «Объяснениях». Всё отмеченное соберётся здесь, и это можно будет повторять отдельно.</p><button class="big" data-fav="book">Открыть объяснения</button>`}
$('fav').addEventListener('click',e=>{const m=e.target.dataset.fav;if(!m)return;if(m==='book')go('book');else start(m,{ord:'seq',n:20},favCards())});

route();
}
