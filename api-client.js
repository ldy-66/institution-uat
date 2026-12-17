'use strict';
async function uatRequest(path,options={}){
 if(!/^\/(?:api\/(?:cases(?:\/[a-z0-9-]+)?|definition|dispatch)|progress|ack\/[\w-]+\/[\w-]+\/[0-9a-f]{32})$/.test(path))throw Error('接口路径无效');
 return fetch('https://institution-uat-monitor.noble-clove-8656.chatgpt.site'+path,{...options,credentials:'omit',mode:'cors',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});
}
