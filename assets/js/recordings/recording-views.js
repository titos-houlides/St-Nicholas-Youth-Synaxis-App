/* First-party, anonymous recording views. No account, IP address or fingerprint. */
'use strict';
(function(){
 const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const cookieName='synaxis_recording_session',seenName='synaxis_recording_seen',storageKey='synaxis-recording-views-v1';
 const states=new Map(),counts=new Map(),readAt=new Map(),bound=new WeakSet();
 let backend=null,session=null,readRetryAt=0,sessionFull=false;
 const counted=new Set(),pending=new Set();
 function readSeen(){
  if(!session)return;
  const value=document.cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith(seenName+'='))?.slice(seenName.length+1)||'';
  if(!value.startsWith(session+':'))return;
  const list=value.slice(session.length+1);if(list==='full'){sessionFull=true;return;}
  for(const id of list.split(','))if(UUID.test(id))counted.add(id);
 }
 function persist(){try{
  readSeen();
  if(session&&counted.size){const list=[...counted].join(',');document.cookie=seenName+'='+session+':'+(sessionFull||list.length>3300?'full':list)+'; Path=/; SameSite=Strict'+(location.protocol==='https:'?'; Secure':'');if(list.length>3300)sessionFull=true;}
  sessionStorage.setItem(storageKey,JSON.stringify({session,counted:[...counted],pending:[...pending]}));
 }catch{}}

 function sessionId(){
  if(session){readSeen();return sessionFull?null:session;}
  try{
   const existing=document.cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
   const id=UUID.test(existing||'')?existing:crypto.randomUUID();
   sessionStorage.setItem(storageKey+'-check','1');sessionStorage.removeItem(storageKey+'-check');
   if(!UUID.test(existing||'')){
    if(location.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(location.hostname))return null;
    document.cookie=cookieName+'='+id+'; Path=/; SameSite=Strict'+(location.protocol==='https:'?'; Secure':'');
   }
   if(!document.cookie.split(';').some(x=>x.trim()===cookieName+'='+id))return null;
   session=id;
   const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');
   if(saved?.session===id){for(const key of saved.counted||[])if(UUID.test(key))counted.add(key);for(const key of saved.pending||[])if(UUID.test(key)&&!counted.has(key))pending.add(key);}
   readSeen();return sessionFull?null:id;
  }catch{return null}
 }
 function state(id){if(!states.has(id))states.set(id,{id,seconds:0,qualified:false,ticket:null,readyAt:0,busy:false,retries:0,timer:null});return states.get(id)}
 function display(id,value){
  if(!Number.isSafeInteger(value)||value<0)return;
  counts.set(id,Math.max(counts.get(id)||0,value));
  for(const slot of document.querySelectorAll('[data-recording-views="'+id+'"]')){
   const text=new Intl.NumberFormat('el-GR').format(counts.get(id));
   slot.querySelector('[data-recording-view-count]').textContent=text;slot.setAttribute('aria-label','Προβολές: '+text);
  }
 }
 async function readCounts(ids){
  if(!backend||Date.now()<readRetryAt||navigator.onLine===false)return;
  const fresh=ids.filter(id=>Date.now()-(readAt.get(id)||0)>60000);if(!fresh.length)return;
  const now=Date.now();for(const id of fresh)readAt.set(id,now);
  try{
   const {data,error}=await backend.client.from('synaxis_recording_views').select('recording_id,views').in('recording_id',fresh);
   if(error)throw error;
   for(const row of data||[])if(fresh.includes(row.recording_id))display(row.recording_id,Number(row.views));
  }catch{readRetryAt=Date.now()+60000}
 }
 async function request(body){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
  try{
   const response=await fetch(backend.url+'/functions/v1/recording-views',{method:'POST',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json',apikey:backend.key},body:JSON.stringify(body),signal:controller.signal});
   if(!response.ok){const error=Error('Counter unavailable');error.retryMs=Math.min(60000,Math.max(0,Number(response.headers?.get('Retry-After'))||0)*1000);throw error;}
   return await response.json();
  }finally{clearTimeout(timer)}
 }
 async function submit(s){
  if(!backend||s.busy||counted.has(s.id)||navigator.onLine===false||s.retries>=3)return;
  const token=sessionId();if(!token||counted.has(s.id))return;
  s.busy=true;
  try{
   if(!s.ticket){
    const reply=await request({action:'start',recordingId:s.id,session:token});
    if(reply.counted){counted.add(s.id);pending.delete(s.id);display(s.id,reply.views);persist();return;}
    if(!UUID.test(reply.ticket||''))throw Error('Invalid ticket');
    s.ticket=reply.ticket;s.readyAt=Date.now()+Math.max(0,Math.min(10000,Number(reply.wait_ms)||0));
   }
   if(!s.qualified)return;
   const wait=s.readyAt-Date.now();
   if(wait>0){clearTimeout(s.timer);s.timer=setTimeout(()=>submit(s),wait+25);return;}
   const reply=await request({action:'complete',recordingId:s.id,session:token,ticket:s.ticket});
   if(!reply.counted)throw Error('Not counted');
   counted.add(s.id);pending.delete(s.id);display(s.id,reply.views);persist();
  }catch(error){
   s.retries++;s.ticket=null;
   if(s.qualified&&s.retries<3){clearTimeout(s.timer);s.timer=setTimeout(()=>submit(s),Math.max(2000*s.retries,error.retryMs||0));}
  }finally{s.busy=false}
 }
 function attach(audio,s){
  if(bound.has(audio))return;bound.add(audio);
  let active=false,lastWall=0,lastMedia=0,rate=1,timer=null;
  const anchor=()=>{lastWall=performance.now();lastMedia=audio.currentTime;rate=audio.playbackRate||1};
  const sample=()=>{
   if(!audio.isConnected){active=false;clearInterval(timer);return;}
   if(!active)return;
   const wall=Math.max(0,(performance.now()-lastWall)/1000),media=Math.max(0,audio.currentTime-lastMedia);
   if(!audio.seeking&&audio.readyState>=2)s.seconds+=Math.min(wall,media/rate);
   anchor();
   if(s.seconds>=10&&!s.qualified){s.qualified=true;pending.add(s.id);persist();submit(s);}
  };
  const start=()=>{if(audio.paused||audio.seeking)return;active=true;anchor();clearInterval(timer);timer=setInterval(sample,500);sessionId();submit(s)};
  const stop=()=>{sample();active=false;clearInterval(timer)};
  audio.addEventListener('playing',start);
  for(const name of ['pause','waiting','ended','error','emptied'])audio.addEventListener(name,stop);
  audio.addEventListener('stalled',sample);
  audio.addEventListener('seeking',()=>{active=false;clearInterval(timer);anchor()});
  audio.addEventListener('seeked',()=>{if(!audio.paused&&audio.readyState>=3)start()});
  audio.addEventListener('ratechange',()=>{sample();anchor()});
  audio.addEventListener('timeupdate',sample);
 }
 function mount(root){
  if(!root)return;
  const ids=[];
  for(const card of root.querySelectorAll('[data-recording-id]')){
   const id=(card.dataset.recordingId||'').toLowerCase();if(!UUID.test(id))continue;
   ids.push(id);display(id,counts.get(id)||0);
   const audio=card.querySelector('audio');if(!audio||card.dataset.recordingPublic==='false')continue;
   const s=state(id);attach(audio,s);
   // Restore only previously qualified, unacknowledged views, never invent plays.
   const existing=document.cookie.split(';').some(x=>x.trim().startsWith(cookieName+'='));
   if(existing&&sessionId()&&pending.has(id)&&!counted.has(id)){s.qualified=true;s.seconds=10;submit(s);}
  }
  readCounts([...new Set(ids)]);
 }
 window.addEventListener('online',()=>{readRetryAt=0;readAt.clear();mount(document.getElementById('view'));for(const s of states.values())if(s.qualified&&!counted.has(s.id)){s.retries=0;submit(s);}});
 window.SynaxisRecordingViews={mount,configure(options){backend=options;mount(document.getElementById('view'))}};
})();