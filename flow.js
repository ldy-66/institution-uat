"use strict";
const $=id=>document.getElementById(id),P=window.plan,N=i=>P[i-1],num=i=>String(i).padStart(2,'0');
const groups=['环境与权限','开户与上场','资金与保证金','委托与成交','事前风控','清算与核算'];
for(const p of P)p.down=P.filter(x=>x.up.includes(p.i)).map(x=>x.i);
function reach(i,k,set=new Set()){for(let j of N(i)[k])if(!set.has(j)){set.add(j);reach(j,k,set)}return set}
const [initialNode,initialCase]=location.hash.slice(1).split('/');
let current=Number(initialNode)||15;if(!N(current))current=15;
const selectedCases=new Map([[current,initialCase]]);
let mode=false,zoom=.91,above,below;
const cls=i=>i===current?'self':above.has(i)?'pre':below.has(i)?'post':'';
$('stats').innerHTML=[[P.length,'验收节点'],[P.reduce((a,x)=>a+x.up.length,0),'直接依赖'],[6,'业务分组']].map(([n,t])=>'<div><b>'+n+'</b><span>'+t+'</span></div>').join('');
groups.forEach((g,i)=>$('group').add(new Option(g,i)));
function select(i,center=true){
 current=i;const selected=selectedCases.get(i);history.replaceState(null,'','#'+i+(selected?'/'+selected:'')); if(mode){$('group').value='';$('search').value=''}render();
 if(center&&mode)locate();
 if(innerWidth<=730){$('detail').classList.add('mobile');$('detail').scrollTop=0}
}
const button=i=>'<button data-id="'+i+'" class="'+cls(i)+'"><b>'+num(i)+'</b>'+esc(N(i).name)+'</button>';
const links=arr=>arr.length?'<div class="links">'+arr.map(button).join('')+'</div>':'<p>无</p>';
function render(){
 const x=N(current);above=reach(current,'up');below=reach(current,'down');
 const q=$('search').value.trim().toLowerCase(),g=$('group').value;
 const list=P.filter(x=>(g===''||x.g==g)&&(num(x.i)+x.name+x.system+x.action).toLowerCase().includes(q));
 $('shown').textContent='显示 '+list.length+' / '+P.length+' 个节点';
 $('cards').innerHTML=groups.map((t,i)=>{let rows=list.filter(x=>x.g===i);return rows.length?'<h3>'+t+'<em>'+rows.length+' 项</em></h3><div class="grid">'+rows.map(x=>button(x.i)).join('')+'</div>':''}).join('')||'<p>没有匹配的节点，试试其他关键词。</p>';
 const indirect=[...below].filter(id=>!x.down.includes(id)).sort((a,b)=>a-b);
 $('detail').innerHTML='<button class="close" id="close">收起</button><small>节点 '+num(current)+'　/　'+(x.opt?'条件项':'必测')+'</small><h2>'+esc(x.name)+'</h2><p>'+esc(x.system)+'</p><p class="text">'+esc(x.action.replace(/^T[^·]*· /,''))+'</p>'+caseLinks(x)+'<div class="impact">'+[[x.up.length,'直接前置'],[x.down.length,'直接影响'],[below.size,'合计影响']].map(([n,s])=>'<span><strong>'+n+'</strong>'+s+'</span>').join('')+'</div><p>'+(below.size?'若此项受阻，另有 '+(P.length-1-below.size)+' 项不依赖它，可按各自前置条件继续。':'该节点没有下游依赖，异常可单独登记。')+'</p><button class="linkview" id="showRel">'+(mode?'查看分组':'查看依赖连线')+'</button><h3>直接前置</h3>'+links(x.up)+'<h3>直接影响</h3>'+links(x.down)+(indirect.length?'<details><summary>间接影响 · '+indirect.length+' 项</summary>'+links(indirect)+'</details>':'');
 $('showRel').onclick=()=>view(!mode);$('close').onclick=()=>$('detail').classList.remove('mobile');$('detail').scrollTop=0;
 if(mode)draw();
}
let pos,levels,W,H;
function layout(){
 pos={};levels=[];
 function place(x){
  if(pos[x.i])return pos[x.i].level;
  const level=x.up.length?1+Math.max(...x.up.map(j=>place(N(j)))):0;
  pos[x.i]={level};(levels[level]??=[]).push(x.i);return level;
 }
 for(const p of P)place(p);
 for(const a of levels)a.sort((a,b)=>(N(b).down.length>0)-(N(a).down.length>0)||a-b);
 levels.forEach((ids,k)=>ids.forEach((id,j)=>Object.assign(pos[id],{x:20+238*k,y:30+j*72})));
 W=levels.length*238;H=Math.max(...levels.map(a=>a.length))*72+40;
 $('stats').querySelectorAll('b')[1].textContent=P.reduce((n,p)=>n+p.up.length,0);
}
layout();
const colors={self:['#08756a','#08756a','white'],pre:['#e5f2ff','#4480c5','#174e84'],post:['#fff2db','#d68a31','#804407'],'':['white','#b6cbd5','#334f62']};
function draw(){
 let svg=$('svg'),edges=[],boxes=[];
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('width',W*zoom);svg.setAttribute('height',H*zoom);$('zoom').textContent=Math.round(zoom*100)+'%';
 for(const p of P){
  const b=pos[p.i],c=cls(p.i),[fill,stroke,ink]=colors[c];
  for(const u of p.up){
    const a=pos[u],active=(above.has(u)&&(p.i===current||above.has(p.i)))||((u===current||below.has(u))&&below.has(p.i));
    let lineColor=active?(above.has(u)?'#4480c5':'#cf7a13'):'#a7bdc9';
    let d='M'+(a.x+182)+' '+(a.y+26)+' C'+(a.x+219)+' '+(a.y+26)+' '+(b.x-32)+' '+(b.y+26)+' '+(b.x-5)+' '+(b.y+26);
    let str='<g opacity="'+(active?1:.46)+'"><path d="'+d+'" fill="none" stroke="'+lineColor+'" stroke-width="'+(active?2.2:1.3)+'"/><path d="M'+(b.x-8)+' '+(b.y+22)+'l8 4 -8 4Z" fill="'+lineColor+'"/></g>';
    if(active)edges.push(str);else edges.unshift(str)
  }
  const name=p.name.replace('事前风控 ','').replace(/（第.*）/,'');
  const pieces=name.match(/.{1,10}/gu);
  boxes.push('<g transform="translate('+b.x+' '+b.y+')" tabindex="0" role="button" data-id="'+p.i+'" aria-label="'+esc(p.name)+'"><title>'+esc(p.name)+'</title><rect width="182" height="52" rx="7" stroke="'+stroke+'" fill="'+fill+'"/><text x="8" y="31" font-size="13" font-weight="bold" fill="'+ink+'">'+num(p.i)+'</text>'+pieces.slice(0,2).map((v,i)=>'<text x="32" y="'+(pieces.length===1?31:21+19*i)+'" font-size="14" fill="'+ink+'">'+esc(v)+'</text>').join('')+'</g>')
 }
 svg.innerHTML=edges.join('')+boxes.join('')
}
function locate(){let p=pos[current],el=$('canvas');el.scrollLeft=(p.x+91)*zoom-el.clientWidth/2;el.scrollTop=(p.y+26)*zoom-el.clientHeight/2}
function view(b){
 mode=b;$('diagram').hidden=!b;$('cards').hidden=b;$('browse').classList.toggle('on',!b);$('network').classList.toggle('on',b);
 $('detail').classList.remove('mobile');
 if(b){$('search').value='';$('group').value=''}
 render();if(mode)locate();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)select(+b.dataset.id)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('detail').classList.remove('mobile');if(e.target.tagName==='g'&&['Enter',' '].includes(e.key)){e.preventDefault();select(+e.target.dataset.id)}});
$('browse').onclick=()=>view(false);$('network').onclick=()=>view(true);
$('reset').onclick=()=>{current=15;selectedCases.clear();history.replaceState(null,'','#15');zoom=.91;$('group').value='';$('search').value='';view(false)};
$('search').oninput=$('group').onchange=()=>view(false);
$('plus').onclick=()=>{zoom=Math.min(1.6,zoom+0.15);draw();locate()};
$('minus').onclick=()=>{zoom=Math.max(.25,zoom-0.15);draw();locate()};
$('locate').onclick=locate;
let books=null,canWrite=false;
function casePreview(item){
 const c=item.check, blocked=c&&!c.verified;
 const state=c?.resolution?c.resolution+' · '+c.status:c?.verified?(c.status==='待产品确认'?'本条公式双源一致':'双源一致 · '+c.status):c?.status;
 const label=answerTitle(item);
 const answer='<div class="nodeAnswer'+(blocked?' provisional':'')+'"><b>'+label+'</b><p>'+esc(item.expected)+'</p></div>';
 const gap=blocked&&c.gap?'<p class="nodeGap">'+esc(c.gap)+'</p>':'';
 return '<div class="nodeInput"><b>输入与条件</b><p>'+esc(item.input)+'</p></div>'+answer+fundsView(item)+gap+
   '<details class="how"><summary>操作步骤与取证'+(item.supplemental?' · 条件场景':'')+'</summary><ol>'+item.steps.split('\n').map(s=>'<li>'+esc(s.replace(/^\d+．/,''))+'</li>').join('')+'</ol><b>取证位置与记录</b><p>'+esc(item.evidence)+'</p></details>'+
   (state&&state!=='待产品确认'?'<p class="nodeState">'+esc(state)+'</p>':'');
}
function caseLinks(x){
 const b=books?.[x.key],items=b?.cases;
 const edit='<a class="editNode" href="./cases.html?edit=node#'+x.i+'">编辑节点</a><a class="editNode" href="./cases.html?edit=links#'+x.i+'">前置关系</a>';
 if(x.processCheck)return '<section class="processCheck"><b>检查要求</b><p>'+esc(b?.processCheck || x.processCheck)+'</p></section><div class="caseBox">'+edit+'</div>';
 if(items&&!items.length)return '<div class="caseBox"><a class="goCases" href="./cases.html?edit=add#'+x.i+'">新增首条用例</a>'+edit+'</div>';
 if(!items?.length)return '<div class="caseBox"><a class="goCases" href="./cases.html#'+x.i+'">查看数据用例</a>'+edit+'</div>';
 const item=items.find(v=>v.id===selectedCases.get(x.i))||items[0];
 const choice=items.length===1?'<strong class="singleCase">'+esc(item.title)+'</strong>':
   '<select id="nodeCase" aria-label="切换数据用例">'+items.map((v,j)=>'<option value="'+esc(v.id)+'"'+(v===item?' selected':'')+'>'+num(j+1)+'　'+(v.supplemental?'[条件] ':'')+esc(v.title)+'</option>').join('')+'</select>';
 const c=b.calculation;
 const summary=c?'双源一致 '+(c.verified-c.resolved)+(c.resolved?' · 按排障判定 '+c.resolved:'')+' / '+c.count+' · 实测通过 '+c.passed+' 条':'产品已确认 '+items.filter(v=>v.approval||v.check?.baseline).length+' 条';
 return '<section class="nodeCases" aria-label="节点数据用例"><div class="caseHeading"><b>数据用例 · '+items.length+' 条</b><span>'+summary+'</span></div>'+
   (b.special?'<details class="extraNote"><summary>专项验证 · 不自动执行</summary><p>'+esc(b.special)+'</p></details>':'')+choice+'<div id="casePreview">'+casePreview(item)+'</div></section>'+
   '<div class="caseBox"><a class="goCases" href="./cases.html#'+x.i+'/'+esc(item.id)+'">查看用例详情</a><a class="editNode" href="./cases.html?edit=add#'+x.i+'">新增用例</a>'+edit+'</div>';
}
$('detail').addEventListener('change',e=>{
 if(e.target.id!=='nodeCase')return;
 const item=books[N(current).key].cases.find(v=>v.id===e.target.value);
 if(!item)return;
 selectedCases.set(current,item.id);
 $('casePreview').innerHTML=casePreview(item);
 const hash='#'+current+'/'+item.id;
 $('detail').querySelector('.goCases').href='./cases.html'+hash;
 history.replaceState(null,'',hash);
});
addEventListener('hashchange',()=>{
 const [id,caseId]=location.hash.slice(1).split('/');
 const i=Number(id);
 if(!Number.isInteger(i)||!N(i))return;
 selectedCases.set(i,caseId);
 current=i;
 render();
 if(mode)locate();
});
let loadedOnce=false;
render();
async function syncBooks(){
 try{
  const result=await bookRequest('/api/cases');books=result.books;canWrite=result.role!=='read';
  setGraph(P,books);layout();let all=0,ok=0;
  for(const p of P){
   const b=books[p.key];if(!b)continue;
   Object.assign(p,{name:b.name,system:b.system,action:b.actionText});
   if(p.processCheck)continue;
   all+=b.cases.length;ok+=b.cases.filter(v=>v.approval||v.check?.baseline).length;
  }
  $('entry').disabled=false;
  $('stats').querySelector('b').textContent=P.length;
  if(!loadedOnce){
    loadedOnce=true;
    const requested=Number(location.hash.slice(1).split('/')[0]);
    if(Number.isInteger(requested)&&N(requested))current=requested;
    if(new URLSearchParams(location.search).has('new'))openNewNode();
  }
  const calc=Object.values(books).filter(b=>b.calculation).map(b=>b.calculation);
  $('caseStatus').textContent='流程检查 '+P.filter(p=>p.processCheck).length+' 个节点　 /　数据用例 '+all+' 条（有判定依据 '+ok+' 条，待核实 '+(all-ok)+' 条）　 /　其中计算用例 '+calc.reduce((n,c)=>n+c.count,0)+' 条，双源一致 '+calc.reduce((n,c)=>n+c.verified-c.resolved,0)+' 条，按排障判定 '+calc.reduce((n,c)=>n+c.resolved,0)+' 条';
  render();
 }catch{$('caseStatus').textContent='用例服务暂不可用，当前显示发布时的节点图。请刷新重试。'}
}
async function syncStatus(){
 const target=$('executorSync');
 try{
  const p=await bookRequest('/progress'),s=p?.station;
  const stamp=JSON.stringify([p?.report?.run,p?.report?.updated,s?.latest]);
  if(!books||target.dataset.stamp&&target.dataset.stamp!==stamp){
    const fundOpen=document.querySelector('#casePreview .fundDetails')?.open;
    const opened=document.querySelector('#casePreview .how')?.open;
    await syncBooks();
    if(fundOpen&&document.querySelector('#casePreview .fundDetails'))document.querySelector('#casePreview .fundDetails').open=true;
    if(opened&&document.querySelector('#casePreview .how'))document.querySelector('#casePreview .how').open=true;
  }
  target.dataset.stamp=stamp;
  if(s?.latest)target.dataset.version=s.latest;
  target.textContent=!s||Date.now()-p.sent>45000?'执行器离线 · 重新连接后自动同步':s.tag===s.latest?'执行器已同步节点、操作指南及用例 · '+new Date(s.synced).toLocaleString('zh-CN'):'新版已保存 · 等待测试机确认同步';
 }catch{target.textContent='暂时无法核实执行器版本'}
}
syncStatus();setInterval(syncStatus,12000);
addEventListener('DOMContentLoaded',syncBooks);
addEventListener('pageshow',e=>{if(e.persisted)syncBooks()});
