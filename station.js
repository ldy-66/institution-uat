(()=>{
'use strict';
const el=id=>document.getElementById(id);
const phases={idle:'待启动',starting:'正在准备',running:'实测运行中',waiting:'等待复查',stopped:'已停止',error:'执行异常',completed:'本轮已结束',stopping:'停止中'};
const names={start:'开始新一轮',resume:'继续本轮',stop:'停止'};
const params=new URLSearchParams(location.hash.slice(1));
const token=params.get('station');
window.uatOperator=params.get('operator')||token;
window.uatRoutes=params.get('links');
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
let state,online,posting=false,confirm;
const time=t=>new Date(t).toLocaleTimeString('zh-CN',{hour12:false});
function buttons(){
 for(const [id,cmd] of [['begin','start'],['resume','resume'],['halt','stop']]){
   el(id).disabled=!token||!online||posting||!state.allowed.includes(cmd)||cmd!=='stop'&&state.tag!==state.latest||!!state.pending&&cmd!=='stop';
 }
 el('pair').textContent=token?'操作权限':'获取控制权限';
}
el('journal').querySelector('summary').onclick=()=>el('journal').dataset.touched='yes';
window.updateStation=envelope=>{
 state=envelope.station;
 online=!!state&&!envelope.snapshot&&Date.now()-envelope.sent<45000;
 el('phase').textContent=online?(phases[state.phase]||'状态待核实'):'测试机离线';
 el('phase').className=online?'healthy':'';
 el('journal').open=el('journal').open||!!state?.events?.length&&!el('journal').dataset.touched;
 el('sync').textContent=online?(state.tag===state.latest?'节点大全已同步':'等待同步新版'):'仅显示最近记录';
 el('doing').textContent=online?state.message+(!state.run?' · 下方为历史记录':''):'请在测试机启动验收控制台。';
 el('stationTime').textContent=online?'测试机回报 '+time(envelope.sent)+(state.synced?'　节点同步 '+time(state.synced):''):'';
 if(!posting)el('commandInfo').textContent=state?.pending?names[state.pending]+'请求已发出，等待测试机回执。':token?'':'公开页可查看进度。用测试机专属链接启停、填写处理办法并通知 Codex 复查。';
 const logs=state?.events||[];
 el('journal').querySelector('summary').textContent='智能体操作回报 · 最近 '+logs.length+' 条';
 el('logs').replaceChildren(...logs.slice().reverse().map(row=>{
 const li=document.createElement('li');li.textContent=time(row.at)+'　'+row.text;return li}));
 buttons();
};
function dialog(title,text,label,cb){
 el('reviewChanges')?.remove();el('okRun').disabled=false;
 el('runTitle').textContent=title;el('runText').textContent=text;el('okRun').textContent=label;confirm=cb;
 el('confirmRun').showModal();
}
el('cancelRun').onclick=()=>el('confirmRun').close();
el('okRun').onclick=()=>{el('confirmRun').close();confirm()};
async function submit(action,epoch,tag){
 posting=true;buttons();el('commandInfo').textContent='正在提交'+names[action]+'请求…';
 try{
 const r=await uatRequest('/api/dispatch',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,epoch,tag})});
 if(!r.ok)throw Error((await r.json()).error||'操作未生效，请刷新后核实');
 el('commandInfo').textContent='请求已提交，等待测试机回执。';state.pending=action;
 }catch(e){el('commandInfo').textContent=e.message;window.alert(e.message)}
 finally{posting=false;buttons()}
}
el('pair').onclick=()=>dialog('测试机授权','在运行验收控制台的测试机上打开本机入口。另一台电脑请用测试机复制的专属链接进入。授权仅在当前页面有效，刷新后请重新打开专属链接。','打开本机入口',()=>window.open('http://127.0.0.1:8773/','_blank','noopener'));
for(const [id,action] of [['begin','start'],['resume','resume']])el(id).onclick=()=>{
 const epoch=state.epoch,tag=state.tag;
 dialog(names[action],(action==='start'?'新建独立的机构 UAT 轮次，历史待办将归档。':'沿原轮次先核实已提交的业务记录。')+'将调用测试机上的 Codex，在机构 UAT / Mock 环境中按当前节点指南操作，可能涉及开户、模拟资金和交易并产生模型用量。','确认'+names[action],()=>submit(action,epoch,tag));
 const button=el('okRun');button.disabled=true;
 const review=document.createElement('section');review.id='reviewChanges';
 el('runText').after(review);review.textContent='正在核对公开编辑的节点…';
 uatRequest('/api/definition',{cache:'no-store'}).then(r=>r.json()).then(d=>{
   if(!review.isConnected)return;
   if(d.tag!==tag)throw Error();
   const list=Object.values(d.books).filter(x=>x.community);
   review.replaceChildren();
   if(list.length){
    review.append('请核对以下公开编辑的节点，确认后按此版本派发。');
    for(const x of list){
     const details=document.createElement('details'),label=document.createElement('summary'),text=document.createElement('p');
     label.textContent=x.seq+'　'+x.name;
     text.textContent=[x.system,x.actionText,x.processCheck||'数据节点，仅使用已确认用例','前置 '+(x.requires.map(k=>d.books[k].seq).join('、')||'无')].join(' · ');
     details.append(label,text);review.append(details);
    }
   }
   button.disabled=false;
 }).catch(()=>{if(review.isConnected)review.textContent='未能核实最新节点版本，请刷新后重试。'});
};
el('halt').onclick=()=>submit('stop',state.epoch);
buttons();
})();
