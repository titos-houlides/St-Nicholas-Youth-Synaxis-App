// Public anonymous endpoint; totals can only be incremented by the restricted RPC.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const encoder=new TextEncoder();
async function boundedJSON(request){
 const reader=request.body?.getReader();if(!reader)throw Error('body');
 let size=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024)throw Error('large');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 return JSON.parse(new TextDecoder().decode(bytes));
}
export function createHandler({url,serviceKey,hashSecret,allowedOrigins=[],fetchImpl=fetch}){
 const origins=new Set(allowedOrigins.filter(value=>{try{const u=new URL(value);return u.origin===value&&(u.protocol==='https:'||(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)));}catch{return false}}));
 const configured=!!url&&!!serviceKey&&typeof hashSecret==='string'&&hashSecret.length>=32&&origins.size>0;
 const signingKey=configured?crypto.subtle.importKey('raw',encoder.encode(hashSecret),{name:'HMAC',hash:'SHA-256'},false,['sign']):null;
 return async request=>{
  const origin=request.headers.get('origin')||'';
  const headers={'Cache-Control':'no-store',Vary:'Origin'};
  if(!origins.has(origin))return new Response(null,{status:403,headers});
  Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type, apikey','Content-Type':'application/json'});
  const respond=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(request.method!=='POST')return respond({error:'method'},405);
  if(!configured)return respond({error:'not_configured'},503);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return respond({error:'content_type'},415);
  let body;
  try{body=await boundedJSON(request)}catch{return respond({error:'invalid_body'},400)}
  if(!body||typeof body!=='object'||Array.isArray(body)||!['start','complete'].includes(body.action)
   ||typeof body.recordingId!=='string'||typeof body.session!=='string'||!UUID.test(body.recordingId)||!UUID.test(body.session)
   ||(body.action==='complete'&&(typeof body.ticket!=='string'||!UUID.test(body.ticket)))
   ||(body.action==='start'&&body.ticket!==undefined)
   ||Object.keys(body).some(key=>!['action','recordingId','session','ticket'].includes(key)))return respond({error:'invalid_request'},400);
  const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',await signingKey,encoder.encode('recording-view-session:'+body.session.toLowerCase())));
  const sessionHash=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
  try{
   const response=await fetchImpl(url+'/rest/v1/rpc/synaxis_recording_view',{method:'POST',signal:controller.signal,headers:{apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json'},body:JSON.stringify({p_action:body.action,p_recording_id:body.recordingId.toLowerCase(),p_session_hash:sessionHash,p_ticket:body.action==='start'?crypto.randomUUID():body.ticket.toLowerCase()})});
   if(!response.ok)return respond({error:'unavailable'},503);
   const result=await response.json();
   if(result.status==='rate_limited'){headers['Retry-After']='60';return respond({error:'rate_limited'},429);}
   if(result.status==='not_found')return respond({error:'not_found'},404);
   if(result.status==='too_early'){headers['Retry-After']='10';return respond({error:'too_early'},425);}
   if(result.status!=='ok')return respond({error:'invalid_ticket'},409);
   if(!Number.isSafeInteger(Number(result.views))||Number(result.views)<0)return respond({error:'unavailable'},503);
   return respond({counted:!!result.counted,views:Number(result.views),...(result.ticket?{ticket:result.ticket,wait_ms:result.wait_ms}:{})});
  }catch{return respond({error:'unavailable'},503)}finally{clearTimeout(timer)}
 };
}