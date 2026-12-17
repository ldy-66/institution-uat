"use strict";
const $=id=>document.getElementById(id);
const labels={passed:"通过",failed:"失败",blocked:"阻塞",pending:"待执行",waiting:"等待",unknown:"待核实",not_applicable:"不适用"};
const pre=new Set(["packages","bct-access","jobs-access","hall-access","client-readback","original-orders","init-market","init-organization"]);
const n=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const routes=Object.create(null);
const operator=window.uatOperator;
const notifications=new Map();
const feedbackDialog=$('feedbackDialog');
const form=$('feedbackForm'),note=$('solution'),submitFeedback=$('sendSolution');
let target=null;
const hasRun=()=>last?.station?.run===last?.report?.run&&!!last?.station?.run;
const canQueue=()=>hasRun()&&['running','starting','waiting','error','stopped'].includes(last.station.phase);
const drafts=new Map();
function addRecheck(box,run,issue,stale){
 const h=issue.handoff;
 if(!h)return;
 if(!hasRun()){box.append(n('small','历史轮次仅供查阅，无法向当前智能体发送反馈。'));return}
 const submitted=notifications.get(h.ticket);
 const b=n('button',h.queued?'已进入复查队列':submitted?'已提交，等待接收':'填写处理办法','feedbackAction');
 b.disabled=!!(stale||h.queued||submitted||!canQueue()||!operator);
 const status=n('small',h.queued?'测试机已收到。复查结果见上方智能体操作回报。':submitted||(!operator?'请用控制台的专属链接提交反馈。':
   stale?'暂时离线，恢复后可提交。':!canQueue()?'当前轮次暂不接收复查。':h.previous==='still_blocked'?'上次复查仍有阻塞，请核对原因后再次提交。':h.previous==='check_unavailable'?'上次未取得回执，可重新提交。':'处理后通知 Codex 复查，不会自动标记通过。'));
 status.setAttribute('role','status');
 b.onclick=()=>{
   target={run,node:issue.node,ticket:h.ticket};
   $('feedbackName').textContent=last.report.nodes.find(x=>x.id===issue.node)?.name||issue.node;
   $('feedbackReason').textContent=issue.reason||issue.label;
   $('feedbackTip').textContent=['stopped','error'].includes(last.station.phase)?'已停止。反馈将排队，点击“继续本轮”后再复查。':'提交后，Codex 会在当前操作结束后优先复查，再继续可执行的后续节点。';
   note.value=drafts.get(h.ticket)||'';note.oninput();$('feedbackError').textContent='';
   feedbackDialog.showModal();note.focus();
 };
 box.append(b,status);
}
note.oninput=()=>{if(target)drafts.set(target.ticket,note.value);$('noteLength').textContent=note.value.length+' / 600';submitFeedback.disabled=!note.value.trim()};
$('cancelSolution').onclick=()=>feedbackDialog.close();
feedbackDialog.oncancel=e=>{if(form.dataset.busy)e.preventDefault()};
form.onsubmit=async e=>{
 e.preventDefault();
 if(!target||form.dataset.busy||!note.value.trim())return;
 const {run,node,ticket}=target;
 form.dataset.busy='1';submitFeedback.disabled=$('cancelSolution').disabled=note.disabled=true;
 const err=$('feedbackError');err.textContent='正在提交…';
 try{
  if(!canQueue()||last.snapshot||last.report.run!==run||!last.report.issues.some(i=>i.node===node&&i.handoff?.ticket===ticket&&!i.handoff.queued))throw Error('轮次或待办已更新，请核对最新状态。');
  const res=await uatRequest('/ack/'+[run,node,ticket].map(encodeURIComponent).join('/'),{method:'POST',headers:{Authorization:'Bearer '+operator,'Content-Type':'application/json'},body:JSON.stringify({solution:note.value.trim()}),signal:timeout()});
  if(!res.ok){const d=await res.json().catch(()=>({}));throw Error(d.error||'未能提交，请刷新后核实。')}
  drafts.delete(ticket);notifications.set(ticket,'处理办法已提交，等待测试机确认。');
  feedbackDialog.close();fingerprint='';render(last,true);await refresh();
 }catch(error){err.textContent=error instanceof TypeError?'网络暂不可用，已保留输入，请核对回执后重试。':error.message}
 finally{delete form.dataset.busy;$('cancelSolution').disabled=note.disabled=false;submitFeedback.disabled=!note.value.trim()}
};
function destination(link) {
  if (routes[link.key]) return routes[link.key];
  if (routes[link.base] && link.route?.startsWith("/")) {
    const base = new URL(routes[link.base]);
    const dest = new URL(link.route,base);
    if (dest.origin === base.origin && !dest.username && !dest.password) return dest.href;
  }
}
async function loadRoutes(){
  const encoded=window.uatRoutes;
  if(!encoded)return;
  try{
    const items=JSON.parse(atob(encoded.replaceAll("-","+").replaceAll("_","/")));
    for(const [key,raw] of Object.entries(items)){
      const url=new URL(raw);
      if(!["http:","https:"].includes(url.protocol)||url.username||url.password)continue;
      const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw)));
      if(Array.from(hash.slice(0,12),v=>v.toString(16).padStart(2,"0")).join("")===key)routes[key]=raw;
    }
  }catch{}
}
const timeout=()=>typeof AbortSignal!=='undefined' && AbortSignal.timeout?AbortSignal.timeout(22000):undefined;
const localTime=value=>new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(new Date(value));
let last,filter='',fingerprint='',busy=false;
function tab(chain){
 $('chain').hidden=!chain;$('panel').hidden=chain;
 $('nodes').classList.toggle('chosen',chain);$('problems').classList.toggle('chosen',!chain);
}
$('problems').onclick=()=>tab(false);$('nodes').onclick=()=>tab(true);
function render(envelope,force=false){
 const r=envelope.report; last=envelope; window.updateStation(envelope);
 const stale=envelope.snapshot || !envelope.sent || Date.now()-envelope.sent>90000;
 $('live').textContent=envelope.snapshot?'发布时快照 · 正在尝试同步':(stale?'同步已延迟 · ':'最近同步 · ')+localTime(envelope.sent);
 $('run').textContent='轮次 '+r.run+'　记录更新于 '+localTime(r.updated);
 const key=JSON.stringify([r,envelope.station?.changed,envelope.station?.phase,envelope.station?.run,filter,stale,notifications.size]);
 if(!force&&key===fingerprint)return;
 fingerprint=key;
 const outcome=x=>envelope.station?.changed?.includes(x.id)&&x.status==="passed"?"unverified":x.status!=='passed'?x.status:envelope.snapshot?'snapshot':x.calculation&&x.calculation.status!=='通过'?'unverified':'passed';
 const count=s=>r.nodes.filter(x=>outcome(x)===s).length;
 const differences=r.nodes.filter(s=>s.calculation?.status==='不通过');
 if(differences.length&&!r.issues.some(i=>i.label==='计算不通过'))r.issues=[...r.issues,...differences.map(s=>({node:s.id,kind:'business',label:'计算不通过',reason:'实测与用例不符，请查看逐字段差额。',links:[]}))];
 $('counts').textContent='共 '+r.nodes.length+' 个节点 · '+count('not_applicable')+' 项不适用';
 $('metrics').replaceChildren(...[[count('passed'),'已通过'],[count('unverified')+count('snapshot'),'操作完成 · 待核对'],[count('waiting'),'等待条件'],[count('pending'),'待执行'],[r.issues.filter(x=>x.kind==='business').length,'业务问题']].map(([v,t])=>{let el=n('div',t);el.append(n('b',v));return el}));
 const types={'':'全部',manual:'人工处理',business:'业务问题',evidence:'待补证',wait:'等待条件',unknown:'待核实'};
 for(const item of r.issues)if(!types[item.kind])types[item.kind]=item.label;
 $('types').replaceChildren(...Object.entries(types).map(([k,v])=>{let el=n('button',v+' '+r.issues.filter(x=>!k||x.kind===k).length,filter===k?'chosen':'');el.onclick=()=>{filter=k;render(last)};return el}));
 const list=r.issues.filter(x=>!filter||x.kind===filter);
 const title=s=>s?String(r.nodes.indexOf(s)+1).padStart(2,'0')+'　'+s.name:'';
 $("total").textContent=r.issues.length;
    $("issues").replaceChildren(...list.map(i=>{
      const box=n("article"), head=n("div",null,"row");
      const step=r.nodes.find(s=>s.id===i.node);
      head.append(n("strong",title(step)||i.node),n("span",i.critical?"严重阻塞":i.label,"tag "+i.kind));
      box.id="issue-"+i.node;
      box.append(head,n("p","原因："+(i.reason || i.label)));
      if(i.source)box.append(n("p","判断依据："+i.source));
      if(i.next && i.next!==i.reason)box.append(n("p","下一步："+i.next));
      if(i.affected)box.append(n("small","影响 "+i.affected+" 个后续节点"));
      const links=n("div",null,"links");
      for(const v of i.links){const href=destination(v);if(!href)continue;const a=n("a",v.name+" ↗");a.href=href;a.target="_blank";a.rel="noopener noreferrer";links.append(a);}
      if(i.links.length && !links.childElementCount)links.append(n("small","使用跨设备处理链接可打开对应页面。"));
      if(step){const a=n("a","查看依赖");a.href="./flow.html#"+(window.plan.find(x=>x.key===step.id)?.i||r.nodes.indexOf(step)+1);a.target="_blank";a.rel="noopener";links.append(a)}addRecheck(links,r.run,i,stale || envelope.snapshot);box.append(links);return box;
    }));
    if(!list.length)$("issues").append(n("p","本分类暂无待办"));
    const row=s=>{const li=n("li",null,outcome(s));const top=n("div",null,"row");top.append(n("strong",title(s)),n("span",outcome(s)==="snapshot"?"历史快照":outcome(s)==="unverified"?"操作完成":labels[s.status]||s.status,"tag"));li.append(top,n("small",s.system));
      if(s.calculation){
        const a=n('a','计算'+s.calculation.status+' · '+s.calculation.passed+'/'+(s.calculation.applicable??s.calculation.count)+' 条通过'+(s.calculation.applicable<s.calculation.count?' · 另有 '+(s.calculation.count-s.calculation.applicable)+' 条条件用例未测':''));
        a.href='./cases.html#'+(window.plan.find(x=>x.key===s.id)?.i||r.nodes.indexOf(s)+1);
        li.append(a);
      }
      const issue=r.issues.find(i=>i.node===s.id);
      if(issue){const go=n("button",issue.reason||"查看原因");go.onclick=()=>{tab(false);filter="";render(last);document.getElementById("issue-"+s.id)?.scrollIntoView({block:"center"})};li.append(go);}
      return li;};
    $("flow").replaceChildren(...r.nodes.filter(s=>!pre.has(s.id)).map(row));
    $("pre").replaceChildren(...r.nodes.filter(s=>pre.has(s.id)).map(row));

}
async function refresh(){
 if(busy)return;
 busy=true;$('reload').disabled=true;
 try{
  const response=await uatRequest('/progress',{cache:'no-store',signal:timeout()});
  if(!response.ok)throw Error();
  const data=await response.json();
  if(!data?.report?.nodes)throw Error();
  render(data);
 }catch{
  if(last)render({...last,snapshot:true});
  $('live').textContent=last?'暂时离线 · 显示最近记录，自动重试中':'连接中断 · 自动重试中';
 }finally{busy=false;$('reload').disabled=false}
}
$('reload').onclick=refresh;

loadRoutes().then(()=>{if(last)render(last,true)});
refresh();setInterval(refresh,5000);
