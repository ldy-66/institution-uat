"use strict";
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function bookRequest(url,data){
 const headers={};
 if(data)headers['Content-Type']='application/json';
 const res=await uatRequest(url,{method:data?'POST':'GET',headers,cache:'no-store',body:data?JSON.stringify(data):undefined,signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(26000):undefined});
 if(!res.ok){let msg;try{msg=(await res.json()).error}catch{}throw Error(msg||'服务未能处理请求，请刷新后重试。')}
 return res.json();
}