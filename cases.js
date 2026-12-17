"use strict";
const $=id=>document.getElementById(id),P=window.plan,nn=n=>String(n).padStart(2,'0');
let runId='';
const parts=location.hash.slice(1).split('/');
let node=P[Number(parts[0])-1]||P[22],books,book,role='read',chosen=parts[1]||'',filter='all';
const specs={title:['用例名称',90],input:['前置条件与输入数据',1600],steps:['操作步骤',2000],expected:['预期结果与允许误差',2000],evidence:['取证要求',1100],source:['用例来源',300]};
const nodeSpecs={name:['节点名称',60],system:['业务系统',100],actionText:['操作步骤与验收要求',2000]};
const reviewed={reviewer:['确认人（公开显示的代号）',36],basis:['产品依据或需求版本',300]};
const labels={all:'全部',draft:'待确认',approved:'已确认'};
const fmt=t=>new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
const state=v=>v.approval?'approved':'draft';
const badge=v=>(v.supplemental?'<small>条件场景</small> ':'')+'<span class="badge '+state(v)+'">'+labels[state(v)]+'</span>';
const button=(op,t,cls='')=>'<button class="'+cls+'" data-op="'+op+'">'+t+'</button>';
const current=()=>book.cases.find(x=>x.id===chosen);
function detail(){
 setGraph(P,books);
 $('back').href='./flow.html#'+node.i;
 $('context').innerHTML='<div class="headRow"><small>节点 '+nn(node.i)+'　 /　'+(node.opt?'条件项':'必测')+'　 /　'+esc(book.system)+'</small>'+'<div class="nodeOps">'+button('links','前置关系')+button('node','编辑节点')+'</div>'+'</div><h1>'+esc(book.name)+'</h1><p>'+esc(book.actionText)+'</p><div class="deps">直接前置　'+(node.up.map(i=>'<a href="./cases.html#'+i+'" data-node="'+i+'">'+nn(i)+' '+esc(books[P[i-1].key].name)+'</a>').join('')||'无')+'</div>';
 if(book.special)$('context').insertAdjacentHTML('beforeend','<details class="extraNote"><summary>专项验证 · 不自动执行</summary><p>'+esc(book.special)+'</p></details>');
 const process=!!node.processCheck;
 $('work').hidden=$('caseTools').hidden=process;
 $('calcInfo').hidden=!book.calculation;
 if(process){
   $('context').insertAdjacentHTML('beforeend','<section class="processCheck"><b>检查要求</b><p>'+esc(book.processCheck || node.processCheck)+'</p></section>');
   for(const id of ['record','records','filters','count'])$(id).replaceChildren();
   history.replaceState(null,'',location.pathname+'#'+node.i);
 }else $('count').textContent=book.cases.length+' 条';
 $('picker').innerHTML=P.map(p=>'<option value="'+p.i+'">'+nn(p.i)+'　'+esc(books[p.key].name)+'</option>').join('');
 $('picker').value=node.i;
 document.title=book.name+(process?' · 流程检查':' · 数据用例');
 
 if(!process)paint();
}
function paint(){
 const list=book.cases.filter(x=>filter==='all'||state(x)===filter);
 if(!list.some(x=>x.id===chosen))chosen=list[0]?.id||'';
 const hash='#'+node.i+(chosen?'/'+chosen:'');
 history.replaceState(null,'',location.pathname+hash);
 $('back').href='./flow.html'+hash;
 $('filters').innerHTML=Object.entries(labels).map(([k,v])=>'<button data-filter="'+k+'" class="'+(filter===k?'on':'')+'">'+v+' '+book.cases.filter(x=>k==='all'||k===state(x)).length+'</button>').join('');
 $('records').innerHTML=list.map(item=>'<button class="rowCase '+(item.id===chosen?'active':'')+'" data-case="'+item.id+'"><div><small>'+code(item)+'</small>'+badge(item)+'</div><strong>'+esc(item.title)+'</strong>'+(item.check?'<small class="subStatus">'+(item.check.resolution?'按排障判定 · ':item.check.verified?'双源一致 · ':'')+esc(item.check.status)+'</small>':'')+'</button>').join('')||'<p>本分类暂无用例</p>';
 const item=current();
 if(!item){$('record').innerHTML=book.cases.length?'<p>请选择其他分类查看。</p>':'<h2>还没有用例</h2><p>点击“新增用例”录入输入数据、步骤、预期结果和证据要求。</p>';return}
 const a=item.approval;
 $('record').innerHTML='<div class="headRow"><small>'+code(item)+'　/　版本 '+item.version+'</small>'+badge(item)+'</div><h2>'+esc(item.title)+'</h2>'+
 ['input','steps','expected','evidence','comparison','source'].map(k=>k==='comparison'?checkView(item.check):'<div class="field '+k+(k==='expected'&&item.check&&!item.check.verified?' pendingAnswer':'')+'"><h3>'+(k==='expected'&&item.check&&!item.check.verified?'用例预期 · 暂不用于验收':specs[k][0])+'</h3><p>'+esc(k==='source'&&a&&item[k]==='流程样例 · 待产品核定'?'流程样例 · 产品复核':item[k])+'</p></div>').join('')+
 (a?'<div class="approvedBy"><b>产品确认</b>　'+esc(a.reviewer)+'　'+fmt(a.at)+'<p>'+esc(a.basis)+'</p></div>':'<div class="warn">'+(item.expected.includes('需产品明确')?'预期结果尚不完整，请先补充规则。':'此版本尚未确认，不计入正式验收。')+'</div>')+
 '<div class="buttons">'+(!a&&book.cases.length>1&&['edit','product'].includes(role)?button('remove','删除草稿','danger'):'')+button('copy','复制为新用例')+button('save','编辑用例')+button('rule','维护标准答案')+(role==='product'&&(a||item.rule?.version===item.version||!item.check||item.check.verified)?button(a?'withdraw':'approve',a?'撤回确认':'确认用例','on'):'')+'</div>';
}
function code(item){return 'TC '+nn(node.i)+' · '+esc(item.id.startsWith(node.key+'-')?nn(item.id.slice(node.key.length+1,node.key.length+9)):item.id.slice(0,8))}
function pick(i){$('loading').textContent='';node=P[i-1];book=books[node.key];filter='all';chosen='';detail();window.scrollTo(0,0)}
function edit(op){return;
 if(node.processCheck&&!['node','links'].includes(op))return;
 
 const item=current();
 const titles={links:'前置关系与适用性',rule:'维护标准答案',node:'编辑节点',add:'新增数据用例',save:'编辑用例',copy:'复制为新用例',approve:'确认用例',withdraw:'撤回确认',remove:'删除草稿'};
 const prompts={links:'保存后同步更新节点图和执行顺序，已有回执保留原版本。',rule:'只录入固定样本的标准值。字段按名称逐项精确比对，公式仅作说明。值支持十进制数字及放行、拒绝、告警、已撤、已报、部撤、全成、空、买入、卖出、限价、市价。保存后须产品复核。',node:node.processCheck?'操作说明和检查要求会同步到测试机，已执行项保留原版本。':'修改后该节点下的用例全部转为待确认。测试机同步后，新说明用于尚未开始的节点。已执行项保留原版本，依赖与程序逻辑不变。',approve:'请逐项核实本版本的输入和预期。计算用例还需通过双源核实。',withdraw:'撤回后该用例立即恢复为待确认。',remove:'确认从当前节点移除此草稿？'};
 const spec=op==='links'?{}:op==='rule'?ruleSpecs:op==='node'?(node.processCheck?{...nodeSpecs,processCheck:['检查要求',800]}:nodeSpecs):op==='approve'?reviewed:['withdraw','remove'].includes(op)?{}:specs;
 const values=op==='rule'?showRule(item):op==='node'?book:op==='add'?{steps:book.actionText}:op==='copy'?{...item,title:item.title+'（副本）'}:item;
 $('modalTitle').textContent=titles[op];
 $('hint').textContent=(prompts[op]||'保存内容将作为新草稿，须经产品确认。')+' 本站公开，仅填写脱敏内容。';
 $('fields').innerHTML=(['approve','withdraw','remove'].includes(op)?'<section class="summary"><b>'+esc(item.title)+' · 版本 '+item.version+'</b><p>输入　'+esc(item.input)+'</p><p>预期　'+esc(item.expected)+'</p></section>':'')+
 Object.entries(spec).map(([key,[title,max]])=>{
  const attr=' name="'+key+'" maxlength="'+max+'" required';
  const text=esc(values?.[key]||'');
  return '<label>'+title+(max<=100?'<input'+attr+' value="'+text+'">':'<textarea rows="'+(max>500?3:2)+'"'+attr+'>'+text+'</textarea>')+'</label>';
 }).join('');
 if(op==='links'){
  $('fields').innerHTML=dependencyEditor();
  $('filterDeps').oninput=e=>{for(const row of $('depList').children)row.hidden=!row.innerText.toLowerCase().includes(e.target.value.trim().toLowerCase())};
 }
 if(op==='approve')$('fields').insertAdjacentHTML('afterbegin',renderRulePreview(item));
 $('err').textContent='';
 $('submit').textContent={links:'保存关系',rule:'保存标准草稿',node:'保存节点',approve:'确认并生效',withdraw:'撤回确认',remove:'确认删除'}[op]||'保存草稿';
 const requestId=crypto.randomUUID();
 $('editForm').onsubmit=async e=>{
  e.preventDefault();
  const payload={...Object.fromEntries(new FormData(e.target)),action:['add','copy'].includes(op)?'save':op,rev:book.rev};
  if(['add','copy'].includes(op)){payload.requestId=requestId;payload.guide=book.actionText}
  if(op==='links'){payload.requires=Array.from(document.querySelectorAll('#depList input:checked'),v=>v.dataset.key);payload.optional=$('optional').checked}
  if(op==='approve'&&item.rule)payload.dual=$('dual').checked;
  if(!['node','links','add','copy'].includes(op)){payload.id=item.id;payload.version=item.version}
  $('submit').disabled=$('cancel').disabled=true;$('err').textContent='正在保存…';
  try{
   const data=await bookRequest('/api/cases/'+node.key,payload);
   book=books[node.key]=data.book;role=data.role;filter='all';
   if(['copy','add'].includes(op))chosen=data.created||book.cases[book.cases.length-1].id;
   $('editor').close();detail();
   $('loading').textContent=op==='links'?'前置关系已保存，等待执行器同步。':node.processCheck?'节点已保存。':op==='approve'?'产品确认已生效。':op==='remove'?'草稿已删除。':'已保存，当前版本待产品确认。';
  }catch(err){$('err').textContent=err.message+' 如提交超时，请先刷新核对结果。';
   if(err.message.includes('版本已变化')||err.message.includes('其他人刚更新')){
    const copy=document.createElement('button');copy.type='button';copy.textContent='复制我的未保存内容';
    copy.onclick=async()=>{await navigator.clipboard.writeText(JSON.stringify(payload,null,2));copy.textContent='已复制，刷新后请核对新版本'};
    $('err').append(copy);
   }}
  finally{$('submit').disabled=$('cancel').disabled=false}
 };
 $('editor').showModal();$('editor').scrollTop=0;
}
$('editor').oncancel=e=>{if($('submit').disabled)e.preventDefault()};
$('cancel').onclick=()=>$('editor').close();

$('add').onclick=()=>edit('add');
$('picker').onchange=()=>pick(Number($('picker').value));
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-op],[data-case],[data-filter],[data-node]');if(!el)return;
 const d=el.dataset;
 if(d.node){e.preventDefault();pick(Number(d.node))}
 if(d.op)edit(d.op);
 if(d.filter){filter=d.filter;paint()}
 if(d.case){chosen=d.case;paint();if(innerWidth<=760)$('record').scrollIntoView({block:'start'})}
});
async function init(){
 $('add').disabled=$('picker').disabled=true;
 try{
 const data=await bookRequest('/api/cases');
 runId=data.run||"";books=data.books;role=data.role;
 setGraph(P,books);node=P[Number(parts[0])-1]||node;book=books[node.key];
 $('loading').textContent='';$('add').disabled=$('picker').disabled=false;
 const openEdit=new URLSearchParams(location.search).get('edit');
 detail();if(['node','links','add'].includes(openEdit))edit(openEdit);
 }catch{$('loading').innerHTML='未能读取节点。<button id="again">重新加载</button>';$('again').onclick=init}
}
init();
function checkView(c){
 if(!c)return '';
 const line=(title,s)=>s?'<p><b>'+title+'</b> '+esc(s)+'</p>':'';
 const observed=Object.fromEntries(c.fields.map(f=>[f.key,f]));
 const cells=Object.entries(c.outputs||{}).map(([k,v])=>{
   const f=observed[k];
   return '<tr class="'+(f?f.ok?'match':'miss':'')+'">'+[k,v,f?.actual??'—',f?.delta||'—',f?f.missing?'缺值':f.ok?'一致':'不符':'未比对'].map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>';
 }).join('');
 return '<section class="compare"><div class="headRow"><b>公式与实测</b><span class="badge '+(c.status==='通过'?'approved':'draft')+'">'+esc(c.status)+'</span></div>'+
 line('文档依据',c.doc||'未找到适用的完整公式')+line('排障核验',c.backend||'未取得对应版本证据')+
 line(c.resolution?'验收依据':'',c.resolution)+line(c.resolution?'验收公式':c.verified?'双源一致':'待核公式',c.formula)+line('适用条件',c.scope)+line('待核实',c.gap)+
 (cells?'<details open><summary>'+(c.verified?'逐项核对':'试算参考 · 不判通过')+'</summary><div class="scroll"><table><thead><tr><th>字段</th><th>预期</th><th>实测</th><th>差额</th><th>核对</th></tr></thead><tbody>'+cells+'</tbody></table></div></details>':'')+
 (c.inputs?'<details><summary>核对输入</summary><p>'+Object.entries(c.inputs).map(([k,v])=>esc(k)+' = '+esc(v)).join('　')+'</p></details>':'')+
 line('轮次',runId||'尚无回执')+'<small>差额为实测减预期。固定样本逐项精确匹配，空缺不按零处理。</small></section>';
}

let lastStamp,refreshing=false;
async function updateResults(){
 if(refreshing||document.hidden||document.querySelector('dialog[open]'))return;
 refreshing=true;
 try{
  const p=await bookRequest('/progress');
  const stamp=JSON.stringify([p?.report?.run,p?.report?.updated,p?.station?.latest]);
  if(stamp===lastStamp)return;
  const data=await bookRequest('/api/cases');
  if(document.querySelector('dialog[open]'))return;
  const flags=Array.from(document.querySelectorAll('#record details'),e=>e.open);
  $('loading').textContent='';books=data.books;book=books[node.key];runId=data.run||'';role=data.role;detail();
  document.querySelectorAll('#record details').forEach((e,i)=>{if(i<flags.length)e.open=flags[i]});
  lastStamp=stamp;
 }catch{ $('loading').textContent='结果同步暂不可用，保留上次读取值。' }
 finally{refreshing=false}
}

