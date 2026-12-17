"use strict";
function setGraph(plan,books){
 const known=new Set(plan.map(p=>p.key));
 for(const [key,b] of Object.entries(books)){
  if(!known.has(key))plan.push({i:b.seq,key,g:b.group,processCheck:b.processCheck});
 }
 plan.sort((a,b)=>a.i-b.i);
 const ids=new Map(plan.map(p=>[p.key,p.i]));
 for(const p of plan){
  const b=books[p.key];if(!b)continue;
  if(b.requires)p.up=b.requires.map(k=>ids.get(k));
  p.opt=b.optional??p.opt;
  p.name=b.name;p.action=b.actionText;p.system=b.system;
 }
 for(const p of plan)p.down=plan.filter(x=>x.up.includes(p.i)).map(x=>x.i);
}
function dependencyEditor(){
 const blocked=new Set();
 function visit(n){if(blocked.has(n.i))return;blocked.add(n.i);for(const k of n.down)visit(P[k-1])}
 visit(node);
 return '<section class="relations"><label><input type="checkbox" id="optional" '+(node.opt?'checked':'')+'>条件项，可在有依据时判为不适用</label><h3>直接前置节点</h3><p>全部勾选项满足后才能执行。没有前置时可独立执行。当前节点及其下游已禁选。</p><input type="search" id="filterDeps" placeholder="搜索编号或名称" aria-label="搜索前置节点"><div id="depList">'+P.map(p=>'<label><input type="checkbox" data-key="'+p.key+'" '+(blocked.has(p.i)?'disabled ':'')+(node.up.includes(p.i)?'checked':'')+'> '+nn(p.i)+'　'+esc(p.name)+'</label>').join('')+'</div></section>';
}
function showRule(item){
 const c=item.priorRule||item.rule||item.check||{};
 const list=o=>Object.entries(o||{}).map(([k,v])=>k+'='+v).join('\n');
 return {inputs:list(c.inputs),outputs:list(c.outputs),target:c.target,formula:c.formula,scope:c.scope,doc:c.doc,backend:c.backend};
}
const ruleSpecs={inputs:['固定输入 · 每行一个 字段名=值',3000],outputs:['标准答案 · 每行一个 字段名=值',3000],formula:['公式说明或判定条件',1400],scope:['适用范围和计量单位',1000],target:['适用系统版本',100],doc:['产品文档依据',500],backend:['后端或排障核实依据',500]};
function renderRulePreview(item){
 if(!item.rule)return '';
 return '<section class="summary"><h3>核对当前版本的标准</h3>'+Object.entries(showRule(item)).map(([k,v])=>'<b>'+esc(ruleSpecs[k][0])+'</b><p>'+esc(v)+'</p>').join('')+'<label><input required id="dual" type="checkbox"> 我已分别核对文档和后端依据，确认固定输入、预期值和适用条件一致。</label></section>';
}
