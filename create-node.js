"use strict";
function openNewNode(){
 const dialog=document.getElementById('createNode');
 if(dialog.open)return;
 const form=dialog.querySelector('form');
 const field=name=>form.elements.namedItem(name);
 const rows=window.plan;
 const group=field('group');
 group.replaceChildren(...groups.map((g,i)=>new Option(g,String(i))));
 group.value=$('group').value||String(N(current).g);
 function requirements(){
   $('newDeps').innerHTML=rows.map(p=>'<label><input type="checkbox" name="requires" value="'+p.key+'"><span>'+num(p.i)+'　'+esc(p.name)+'</span></label>').join('');
 }
 requirements();
 const modeChange=()=>{
  const check=field('type').value==='process';
  $('criteria').hidden=!check;field('processCheck').required=check;
  $('nodeSave').textContent=check?'保存节点':'保存并填写用例';
 };
 field('type').onchange=modeChange;modeChange();
 $('newFind').oninput=e=>{
   const search=e.target.value.trim().toLowerCase();
   for(const row of $('newDeps').children)row.hidden=!row.textContent.toLowerCase().includes(search)
 };
 $('newDeps').onchange=()=>$('preCount').textContent=form.querySelectorAll('[name="requires"]:checked').length;
 const close=()=>{dialog.close();if(location.search)history.replaceState(null,'',location.pathname+location.hash)};
 $('nodeCancel').onclick=close;
 dialog.oncancel=e=>{if($('nodeSave').disabled)e.preventDefault()};
 form.onsubmit=async e=>{
   e.preventDefault();
   const data=new FormData(form);
   const body={...Object.fromEntries(data),action:'create',group:Number(group.value),optional:data.has('optional'),requires:data.getAll('requires')};
   $('nodeError').textContent='正在保存…';
   $('nodeSave').disabled=$('nodeCancel').disabled=true;
   try{
     const result=await bookRequest('/api/cases',body);
     location.replace('./cases.html'+(body.type==='data'?'?edit=add':'')+'#'+result.book.seq);
   }catch(err){$('nodeError').textContent=err.message+' 若提交超时，请先查找同名节点。';$('nodeSave').disabled=$('nodeCancel').disabled=false}
 };
 $('nodeError').textContent='';$('newFind').value='';$('preCount').textContent='0';
 dialog.showModal();dialog.scrollTop=0;
}
$('entry').onclick=openNewNode;
