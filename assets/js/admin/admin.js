/* Νεανική Σύναξη v57 — Supabase public content + restricted editor.
 * This browser contains a publishable key ONLY. Permissions are enforced by RLS.
 */
'use strict';
(function(){
const PROJECT='svkeczjcbsgczvwyblmg';
const KEY='sb_publishable_V_xWNyDQ0vUQEiewnHXM7A_LaDPpJax';
const API=`https://${PROJECT}.supabase.co`;
const BUCKET='synaxis-audio';
const MAX_FILE=50*1024*1024; // Current bucket limit, checked 30 Oct 2026.
const YEARS=['2025-2026','2026-2027'];
function loadScript(src){
 return new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=src;s.async=true;
  s.onload=resolve;s.onerror=()=>reject(new Error('Δεν ήταν δυνατή η φόρτωση της βιβλιοθήκης.'));
  document.head.append(s);
 });
}
const clean=(v='')=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let sb=null,admin=false,currentUser=null,recordings=[],events=[],loading=false,modalBusy=false;
let audioProcess={seq:0,state:'idle',original:null,result:null,worker:null,controller:null,detail:''};
const $=id=>document.getElementById(id);
const notice=(msg,error=false)=>{const el=$('synaxis-admin-status');if(el){el.textContent=msg;el.classList.toggle('admin-error',!!error)}};
function btns(){
 const box=$('synaxis-account');if(!box)return;
 if(!sb){box.innerHTML='<p class="admin-note">Έλεγχος σύνδεσης…</p>';return;}
 if(currentUser&&admin){
   box.innerHTML=`<p class="admin-signed-in">Συνδεδεμένος διαχειριστής</p><p class="admin-note">${clean(currentUser.email)}</p><button type="button" class="admin-settings-button" id="synaxis-logout">Αποσύνδεση</button>`;
   $('synaxis-logout').onclick=logout;
 }else{
   box.innerHTML=`<button type="button" class="admin-settings-button" id="synaxis-show-login">Σύνδεση σε λογαριασμό</button><div id="synaxis-login-area" hidden><form id="synaxis-login-form" class="admin-login-form"><label>Όνομα χρήστη (email)<input name="email" type="email" autocomplete="username" required placeholder="email@example.com"></label><label>Κωδικός πρόσβασης<input name="password" type="password" autocomplete="current-password" required minlength="1"></label><button type="submit" class="admin-primary">Σύνδεση</button></form></div><p class="admin-note">Η πρόσβαση διαχείρισης επιτρέπεται μόνο στον εξουσιοδοτημένο λογαριασμό Supabase.</p>`;
   $('synaxis-show-login').onclick=()=>{const v=$('synaxis-login-area');v.hidden=!v.hidden;if(!v.hidden)v.querySelector('input')?.focus()};
   $('synaxis-login-form').onsubmit=login;
 }
}
function injectAccountBox(){
 const settings=$('appearance');if(!settings)return;
 const div=document.createElement('section');div.className='synaxis-account-section';div.innerHTML='<h3>Λογαριασμός</h3><div id="synaxis-account"></div><p id="synaxis-admin-status" role="status" aria-live="polite"></p>';
 settings.append(div);btns();
}
async function login(e){
 e.preventDefault();const form=e.currentTarget,submit=form.querySelector('button[type="submit"]');submit.disabled=true;notice('Σύνδεση…');
 try{
  const email=form.elements.email.value.trim(),password=form.elements.password.value;
  const {error}=await sb.auth.signInWithPassword({email,password});
  if(error)throw new Error('Λανθασμένα στοιχεία σύνδεσης ή μη ενεργός λογαριασμός.');
  await refreshAuth();
  if(!admin){await sb.auth.signOut();await refreshAuth();throw new Error('Ο λογαριασμός δεν έχει δικαιώματα διαχειριστή.');}
  notice('Η σύνδεση ολοκληρώθηκε.');
 }catch(err){notice(err.message||'Αποτυχία σύνδεσης.',true)}finally{submit.disabled=false}
}
async function logout(){
 try{await sb.auth.signOut();await refreshAuth();notice('Έγινε αποσύνδεση.')}catch(e){notice('Αποτυχία αποσύνδεσης.',true)}
}
async function refreshAuth(){
 try{
  const {data,error}=await sb.auth.getUser();if(error)throw error;
  currentUser=data.user||null;admin=false;
  if(currentUser){
   const {data:row,error:checkError}=await sb.from('admin_members').select('user_id').eq('user_id',currentUser.id).maybeSingle();
   if(checkError)throw checkError;admin=!!row;
  }
 }catch(err){currentUser=null;admin=false;console.warn('Σύνδεση/ρόλος:',err?.message)}
 btns();await fetchContent();
}
async function fetchContent(){
 if(!sb||loading)return;
 loading=true;
 try{
  const [er,rr]=await Promise.all([
    sb.from('synaxis_events').select('id,title,description,starts_at,ends_at,venue,speaker,published').order('starts_at',{ascending:true}),
    sb.from('synaxis_recordings').select('id,title,academic_year,recorded_on,description,audio_url,storage_path,published,created_at').order('recorded_on',{ascending:false})
  ]);
  if(er.error)throw er.error;
  if(rr.error)throw rr.error;
  events=er.data||[];recordings=rr.data||[];
  window.SYNAXIS_EVENTS=events.map(e=>{
   const p=athensParts(e.starts_at);
   return {id:e.id,date:p.date,start:p.time,title:e.title,type:'Σύναξη',location:e.venue,speaker:e.speaker,description:e.description,published:e.published,raw:e};
  });
  window.SYNAXIS_RECORDINGS=recordings.map(r=>({
   id:r.id,title:r.title,year:r.academic_year,date:r.recorded_on||'',description:r.description,
   file:r.storage_path?sb.storage.from(BUCKET).getPublicUrl(r.storage_path).data.publicUrl:(r.audio_url||''),
   published:r.published,raw:r
  }));
  if(typeof window.synaxisRefresh==='function')window.synaxisRefresh();
 }catch(e){console.warn('Supabase content:',e?.message);notice('Αδυναμία φόρτωσης δεδομένων. Έλεγξε το διαδίκτυο.',true)}
 finally{loading=false}
}
function athensParts(iso){
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Athens',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const p=Object.fromEntries(fmt.formatToParts(new Date(iso)).map(t=>[t.type,t.value]));
 return {date:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};
}
function athensToUTC(dayTime){
 const [day,time]=dayTime.split('T');if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!/^\d{2}:\d{2}$/.test(time))throw new Error('Συμπλήρωσε έγκυρη ημερομηνία και ώρα.');
 const naive=Date.parse(`${day}T${time}:00Z`);
 const d=athensParts(new Date(naive).toISOString());
 const local=Date.parse(`${d.date}T${d.time}:00Z`);
 return new Date(naive-(local-naive)).toISOString();
}
function dataById(type,id){return (type==='recording'?recordings:events).find(x=>x.id===id)}
function modalShell(title,body){
 closeModal();
 const wrap=document.createElement('div');wrap.id='synaxis-admin-modal';wrap.className='synaxis-admin-overlay';
 wrap.innerHTML=`<section class="synaxis-admin-dialog" role="dialog" aria-modal="true" aria-labelledby="synaxis-admin-heading"><div class="synaxis-admin-dialog-top"><h2 id="synaxis-admin-heading">${clean(title)}</h2><button type="button" id="synaxis-close-modal" aria-label="Κλείσιμο">✕</button></div>${body}</section>`;
 document.body.append(wrap);document.body.classList.add('synaxis-modal-open');
 $('synaxis-close-modal').onclick=closeModal;
 wrap.addEventListener('click',e=>{if(e.target===wrap&&!modalBusy)closeModal()});
 wrap.querySelector('input,button')?.focus();
}
function closeModal(){if(modalBusy)return;cancelAudioProcess();document.getElementById('synaxis-admin-modal')?.remove();document.body.classList.remove('synaxis-modal-open')}
function formStatus(msg,error=false){
 const el=$('synaxis-form-status'),panel=$('synaxis-save-state');if(!el||!panel)return;
 panel.hidden=!msg;
 panel.classList.toggle('is-loading',!!msg&&!error&&modalBusy);
 panel.classList.toggle('is-error',!!error);
 el.textContent=msg;
 el.setAttribute('role',error?'alert':'status');
 el.classList.toggle('admin-error',!!error);
 if(error){
  const bar=$('synaxis-upload-progress');if(bar)bar.hidden=true;
  el.scrollIntoView({block:'nearest',behavior:'instant'});
 }
}
function requireAdmin(){if(!admin||!currentUser||!sb)throw new Error('Δεν υπάρχει ενεργή εξουσιοδοτημένη σύνδεση.');}
function openRecording(id){
 if(!admin)return;const r=id?dataById('recording',id):null;
 if(id&&!r)return;
 const year=r?.academic_year||YEARS[1];
 modalShell(r?'Επεξεργασία ηχογράφησης':'Νέα ηχογραφημένη σύναξη',`<form id="synaxis-record-form" class="synaxis-admin-form">
 <label>Τίτλος ομιλίας *<input name="title" maxlength="240" required value="${clean(r?.title||'')}" placeholder="Τίτλος ομιλίας"></label>
 <label>Ακαδημαϊκό έτος *<select name="academic_year" required>${YEARS.map(y=>`<option value="${y}" ${year===y?'selected':''}>${y.replace('-','–')}</option>`).join('')}</select></label>
 <label>Ημερομηνία σύναξης<input name="recorded_on" type="date" value="${clean(r?.recorded_on||'')}"></label>
 <label>Περιγραφή<textarea name="description" rows="3">${clean(r?.description||'')}</textarea></label>
 <label>Αρχείο ήχου (MP3, M4A, WAV, OGG)${r?' — προαιρετικό για αντικατάσταση':' — προαιρετικό για πρόχειρο'}<input name="audio" type="file" accept=".mp3,.m4a,.wav,.ogg,.aac,audio/*" aria-describedby="synaxis-audio-limit synaxis-audio-feedback"></label>
 <p class="admin-note" id="synaxis-audio-limit">Αυτόματη μετατροπή σε MP3, κατάλληλο για ομιλίες. Το τελικό αρχείο πρέπει να είναι έως 50 MB. Η μετατροπή γίνεται στη συσκευή σου και μπορεί να χρειαστεί χρόνο ή περισσότερη μνήμη για πολύωρες ομιλίες.</p>
 <p id="synaxis-audio-feedback" class="synaxis-audio-feedback" role="status" aria-live="polite" hidden></p>
 <progress id="synaxis-mp3-progress" class="synaxis-mp3-progress" max="100" value="0" aria-label="Πρόοδος μετατροπής MP3" hidden></progress>
 <button type="button" id="synaxis-clear-audio" class="synaxis-clear-audio" hidden>Ακύρωση επιλογής αρχείου</button>
 <label class="admin-check"><input name="published" type="checkbox" ${r?.published?'checked':''}> Δημοσιευμένη (ορατή σε όλους)</label>
 <div id="synaxis-save-state" class="synaxis-save-state" hidden>
  <p id="synaxis-form-status" class="admin-form-status" role="status" aria-live="polite" aria-atomic="true"></p>
  <progress id="synaxis-upload-progress" class="synaxis-upload-progress" max="100" value="0" aria-label="Πρόοδος μεταφόρτωσης αρχείου" hidden></progress>
 </div>
 <button type="submit" class="admin-primary">${r?'Αποθήκευση αλλαγών':'Αποθήκευση ηχογράφησης'}</button>
 </form>`);
 const form=$('synaxis-record-form');
 form.elements.audio.addEventListener('change',()=>handleSelectedAudio(form));
 $('synaxis-clear-audio').addEventListener('click',()=>{cancelAudioProcess();form.elements.audio.value='';updateRecordingFileState(form);form.elements.audio.focus()});
 form.onsubmit=e=>saveRecording(e,r);
}
function openEvent(id){
 if(!admin)return;const r=id?dataById('event',id):null;if(id&&!r)return;
 const start=r?athensParts(r.starts_at):null;
 modalShell(r?'Επεξεργασία εκδήλωσης':'Νέα εκδήλωση',`<form id="synaxis-event-form" class="synaxis-admin-form">
 <label>Τίτλος *<input name="title" required maxlength="180" value="${clean(r?.title||'')}"></label>
 <label>Ημερομηνία και ώρα Ελλάδας *<input name="starts_at" type="datetime-local" required value="${start?`${start.date}T${start.time}`:''}"></label>
 <label>Τοποθεσία<input name="venue" value="${clean(r?.venue||'Ι.Ν. Αγίου Νικολάου Πατρών')}"></label>
 <label>Ομιλητής<input name="speaker" value="${clean(r?.speaker||'')}"></label>
 <label>Περιγραφή<textarea name="description" rows="4">${clean(r?.description||'')}</textarea></label>
 <label class="admin-check"><input name="published" type="checkbox" ${r?.published?'checked':''}> Δημοσιευμένη (ορατή σε όλους)</label>
 <div id="synaxis-save-state" class="synaxis-save-state" hidden>
  <p id="synaxis-form-status" class="admin-form-status" role="status" aria-live="polite" aria-atomic="true"></p>
  <progress id="synaxis-upload-progress" class="synaxis-upload-progress" max="100" value="0" aria-label="Πρόοδος μεταφόρτωσης αρχείου" hidden></progress>
 </div>
 <button type="submit" class="admin-primary">${r?'Αποθήκευση αλλαγών':'Αποθήκευση εκδήλωσης'}</button>
 </form>`);
 $('synaxis-event-form').onsubmit=e=>saveEvent(e,r);
}
function beginSave(form){
 modalBusy=true;form.setAttribute('aria-busy','true');
 form.querySelectorAll('button,input,select,textarea').forEach(x=>x.disabled=true);
 formStatus('Αποθήκευση σε εξέλιξη…');
 // Keep the status and save button in view while a long upload starts.
 form.querySelector('button[type=submit]')?.scrollIntoView({block:'center',behavior:'instant'});
}
function endSave(form){modalBusy=false;form.removeAttribute('aria-busy');form.querySelectorAll('button,input,select,textarea').forEach(x=>x.disabled=false)}
function fileSizeMB(bytes){return (bytes/(1024*1024)).toLocaleString('el-GR',{minimumFractionDigits:1,maximumFractionDigits:1})}
const AUDIO_EXTS=['mp3','m4a','wav','ogg','aac'];
function fileExtension(file){return (file?.name?.split('.').pop()||'').toLowerCase()}
function fileProblem(file){
 if(!file)return '';
 if(!AUDIO_EXTS.includes(fileExtension(file)))return 'Μη υποστηριζόμενο αρχείο. Επίλεξε MP3, M4A, WAV, OGG ή AAC.';
 if(file.size>MAX_FILE)return `Το τελικό MP3 έχει μέγεθος ${fileSizeMB(file.size)} MB και ξεπερνά το όριο των 50 MB.`;
 return '';
}
function fileCheck(file){const problem=fileProblem(file);if(problem)throw new Error(problem)}
function cancelAudioProcess(){
 audioProcess.seq++;
 audioProcess.controller?.abort();
 audioProcess.worker?.terminate();
 audioProcess={seq:audioProcess.seq,state:'idle',original:null,result:null,worker:null,controller:null,detail:''};
}
function updateRecordingFileState(form){
 const state=audioProcess,selected=form.elements.audio.files[0]||null;
 const feedback=$('synaxis-audio-feedback'),bar=$('synaxis-mp3-progress');
 const submit=form.querySelector('button[type="submit"]'),clear=$('synaxis-clear-audio');
 const bad=state.state==='error';
 const waiting=state.state==='working';
 if(feedback){
  feedback.hidden=!selected;
  feedback.classList.toggle('admin-file-invalid',bad);
  feedback.classList.toggle('admin-file-valid',state.state==='ready');
  feedback.setAttribute('role',bad?'alert':'status');
  feedback.textContent=selected?state.detail:'';
 }
 if(bar){bar.hidden=!waiting;if(!waiting)bar.value=0;}
 form.elements.audio.setAttribute('aria-invalid',bad?'true':'false');
 if(clear){clear.hidden=!selected;clear.textContent=waiting?'Ακύρωση μετατροπής':'Αφαίρεση αρχείου';}
 if(submit)submit.disabled=!!selected&&(state.state!=='ready')||modalBusy;
 return !selected||state.state==='ready';
}
function rpc(worker,message,signal,transfer=[]){
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(new Error('Η μετατροπή ακυρώθηκε.'));return;}
  const cleanup=()=>{worker.removeEventListener('message',onMessage);worker.removeEventListener('error',onError);signal.removeEventListener('abort',onAbort)};
  const onMessage=e=>{cleanup();e.data?.error?reject(new Error(e.data.error)):resolve(e.data)};
  const onError=()=>{cleanup();reject(new Error('Η υπηρεσία κωδικοποίησης MP3 δεν ήταν διαθέσιμη. Έλεγξε τη σύνδεσή σου.'))};
  const onAbort=()=>{cleanup();reject(new Error('Η μετατροπή ακυρώθηκε.'))};
  worker.addEventListener('message',onMessage);
  worker.addEventListener('error',onError);
  signal.addEventListener('abort',onAbort,{once:true});
  try{worker.postMessage(message,transfer)}catch(err){cleanup();reject(err)}
 });
}
function outputBitrate(seconds){
 // 48 kbps mono by default, then progressively lower to fit very long talks.
 for(const kbps of [48,40,32,24]){
  if(seconds*kbps*1000/8<MAX_FILE*.92)return kbps;
 }
 throw new Error('Η ηχογράφηση είναι υπερβολικά μεγάλη για να χωρέσει με αποδεκτή ποιότητα στα 50 MB. Χώρισέ την σε δύο μέρη.');
}
async function convertAudioToMp3(file,seq,progress){
 const signal=audioProcess.controller.signal;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC||!window.Worker)throw new Error('Αυτός ο browser δεν υποστηρίζει μετατροπή MP3. Δοκίμασε από ενημερωμένο Chrome ή Safari σε υπολογιστή.');
 let ctx=null;
 try{
  progress('Ανάγνωση και αποκωδικοποίηση ηχογράφησης…',0);
  ctx=new AC();
  const raw=await file.arrayBuffer();
  if(signal.aborted)throw new Error('Ακυρώθηκε.');
  // Decoding requires additional memory proportional to the recording duration.
  const audio=await ctx.decodeAudioData(raw);
  if(signal.aborted)throw new Error('Ακυρώθηκε.');
  const seconds=audio.duration;
  if(!Number.isFinite(seconds)||seconds<=0)throw new Error('Το ηχητικό αρχείο δεν περιέχει έγκυρη διάρκεια.');
  const bitrate=outputBitrate(seconds),rate=22050;
  const left=audio.getChannelData(0),right=audio.numberOfChannels>1?audio.getChannelData(1):null;
  const worker=new Worker('assets/js/workers/mp3-worker.js?v=55');
  audioProcess.worker=worker;
  await rpc(worker,{action:'init',bitrate,sampleRate:rate},signal);
  const total=Math.ceil(seconds*rate),step=rate*2,ratio=audio.sampleRate/rate;
  for(let offset=0;offset<total;offset+=step){
   if(signal.aborted||seq!==audioProcess.seq)throw new Error('Ακυρώθηκε.');
   const n=Math.min(step,total-offset),pcm=new Float32Array(n);
   for(let j=0;j<n;j++){
    const sourcePos=(offset+j)*ratio,i=Math.min(Math.floor(sourcePos),left.length-1);
    const next=Math.min(i+1,left.length-1),f=sourcePos-i;
    const a=left[i]+(left[next]-left[i])*f;
    const b=right?right[i]+(right[next]-right[i])*f:a;
    pcm[j]=(a+b)/2;
   }
   await rpc(worker,{action:'chunk',samples:pcm},signal,[pcm.buffer]);
   const pct=Math.round((offset+n)/total*100);
   progress(`Μετατροπή σε MP3 (${bitrate} kbps): ${pct}%`,pct);
  }
  const response=await rpc(worker,{action:'finish'},signal);
  if(!response?.blob)throw new Error('Δεν δημιουργήθηκε έγκυρο αρχείο MP3.');
  const filename=file.name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,90)||'synaxis';
  const result=new File([response.blob],`${filename}.mp3`,{type:'audio/mpeg',lastModified:Date.now()});
  fileCheck(result);
  return result;
 }catch(err){
  if(err instanceof RangeError)throw new Error('Η διαθέσιμη μνήμη της συσκευής δεν επαρκεί για τη μετατροπή. Δοκίμασε από υπολογιστή ή χώρισε το αρχείο.');
  throw err;
 }finally{
  if(ctx){try{await ctx.close()}catch{}}
 }
}
function handleSelectedAudio(form){
 cancelAudioProcess();
 const file=form.elements.audio.files[0]||null;
 if(!file){updateRecordingFileState(form);return;}
 audioProcess.original=file;
 if(!AUDIO_EXTS.includes(fileExtension(file))){
  audioProcess.state='error';audioProcess.detail='⚠ Μη υποστηριζόμενο αρχείο. Επίλεξε MP3, M4A, WAV, OGG ή AAC.';
  updateRecordingFileState(form);return;
 }
 if(fileExtension(file)==='mp3'&&file.size<=MAX_FILE){
  audioProcess.state='ready';audioProcess.result=file;
  audioProcess.detail=`✓ Το MP3 «${file.name}» (${fileSizeMB(file.size)} MB) είναι έτοιμο για ανέβασμα.`;
  updateRecordingFileState(form);return;
 }
 const seq=audioProcess.seq;
 audioProcess.state='working';audioProcess.controller=new AbortController();
 audioProcess.detail=`Γίνεται προετοιμασία της ηχογράφησης «${file.name}» (${fileSizeMB(file.size)} MB). Η μετατροπή γίνεται στη συσκευή σου, χωρίς να ανεβαίνει ακόμη το αρχείο.`;
 updateRecordingFileState(form);
 const progress=(label,pct)=>{
  if(seq!==audioProcess.seq)return;
  audioProcess.detail=label;
  const el=$('synaxis-mp3-progress');if(el)el.value=pct;
  updateRecordingFileState(form);
 };
 convertAudioToMp3(file,seq,progress).then(mp3=>{
  if(seq!==audioProcess.seq)return;
  audioProcess.state='ready';audioProcess.result=mp3;
  audioProcess.detail=`✓ Έτοιμο MP3: ${fileSizeMB(mp3.size)} MB (αρχικό: ${fileSizeMB(file.size)} MB). Πάτησε «Αποθήκευση» για δημοσίευση.`;
  audioProcess.worker?.terminate();audioProcess.worker=null;
  updateRecordingFileState(form);
 }).catch(err=>{
  if(seq!==audioProcess.seq)return;
  audioProcess.state='error';audioProcess.result=null;
  audioProcess.detail=`⚠ Η μετατροπή δεν ολοκληρώθηκε: ${err.message||'Άγνωστο σφάλμα'} Μπορείς να επιλέξεις άλλο αρχείο.`;
  audioProcess.worker?.terminate();audioProcess.worker=null;
  updateRecordingFileState(form);
 });
}
async function uploadAudio(file,show){
 fileCheck(file);const ext=file.name.split('.').pop().toLowerCase();
 const id=(globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`);
 const path=`recordings/${id}.${ext}`;
 const MIME={mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg'};
 const contentType=MIME[ext];
 if(file.size<=6*1024*1024){
  show('Μεταφόρτωση αρχείου…');
  const {error}=await sb.storage.from(BUCKET).upload(path,file,{contentType,upsert:false,cacheControl:'3600'});
  if(error)throw error;
 }else{
  if(!window.tus?.Upload){
   await loadScript('https://cdn.jsdelivr.net/npm/tus-js-client@4.3.1/dist/tus.min.js');
  }
  if(!window.tus?.Upload)throw new Error('Δεν φορτώθηκε η υπηρεσία μεταφόρτωσης μεγάλων αρχείων.');
  const {data:{session}}=await sb.auth.getSession();
  if(!session?.access_token)throw new Error('Η σύνδεση έληξε. Συνδέσου ξανά.');
  await new Promise((resolve,reject)=>{
   const upload=new window.tus.Upload(file,{
    endpoint:`https://${PROJECT}.storage.supabase.co/storage/v1/upload/resumable`,
    retryDelays:[0,3000,5000,10000,20000],chunkSize:6*1024*1024,
    headers:{authorization:`Bearer ${session.access_token}`,apikey:KEY},
    metadata:{bucketName:BUCKET,objectName:path,contentType,cacheControl:'3600'},
    removeFingerprintOnSuccess:true,
    onError:reject,
    onProgress:(done,total)=>show(`Μεταφόρτωση: ${Math.floor(done/total*100)}%`,Math.floor(done/total*100)),
    onSuccess:resolve
   });
   upload.start();
  });
 }
 return path;
}
async function saveRecording(e,old){
 e.preventDefault();const form=e.currentTarget;
 if(modalBusy)return;
 // Validate again on submit as a safety net (including programmatic submissions).
 if(!updateRecordingFileState(form))return;
 let newPath=null;beginSave(form);
 try{
  requireAdmin();
  const selected=form.elements.audio.files[0]||null;
  const file=selected?audioProcess.result:null;
  if(selected&&!file)throw new Error('Ολοκλήρωσε πρώτα τη μετατροπή MP3.');
  fileCheck(file);
  const title=form.elements.title.value.trim(),year=form.elements.academic_year.value;
  if(!title||!YEARS.includes(year))throw new Error('Συμπλήρωσε τίτλο και έγκυρο έτος.');
  const publishing=form.elements.published.checked;
  if(publishing&&!file&&!old?.storage_path&&!old?.audio_url)throw new Error('Για δημοσίευση απαιτείται πρώτα ηχογραφημένο αρχείο.');
  const showUpload=(message,percent=null)=>{
   const bar=$('synaxis-upload-progress');
   if(bar){
    const firstProgress=bar.hidden&&percent!==null;
    bar.hidden=percent===null;
    if(percent!==null)bar.value=Math.max(0,Math.min(100,percent));
    if(firstProgress)form.querySelector('button[type=submit]')?.scrollIntoView({block:'center',behavior:'instant'});
   }
   formStatus(message);
  };
  if(file){
   newPath=await uploadAudio(file,showUpload);
   showUpload('Αποθήκευση των στοιχείων της ηχογράφησης…');
  }
  const entry={title,academic_year:year,recorded_on:form.elements.recorded_on.value||null,
   description:form.elements.description.value.trim(),published:publishing};
  // recording_source constraint: store only one audio source.
  // For Supabase-hosted files keep storage_path, derive public URL only when reading.
  // Explicitly clear audio_url when replacing an older external URL during edits.
  if(newPath){entry.storage_path=newPath;entry.audio_url=null;}
  const res=old?await sb.from('synaxis_recordings').update(entry).eq('id',old.id).select('id').single():await sb.from('synaxis_recordings').insert(entry).select('id').single();
  if(res.error)throw res.error;
  if(newPath&&old?.storage_path&&old.storage_path!==newPath){
   const cleanup=await sb.storage.from(BUCKET).remove([old.storage_path]);
   if(cleanup.error)console.warn('Old audio cleanup',cleanup.error.message);
  }
  modalBusy=false;closeModal();await fetchContent();
 }catch(err){
  if(newPath){await sb.storage.from(BUCKET).remove([newPath]).catch(()=>{})}
  formStatus(`Αποτυχία: ${err.message||'Σφάλμα αποθήκευσης'}`,true);
 }finally{endSave(form);if(document.contains(form))updateRecordingFileState(form)}
}
async function saveEvent(e,old){
 e.preventDefault();const form=e.currentTarget;if(modalBusy)return;beginSave(form);
 try{
  requireAdmin();const title=form.elements.title.value.trim();if(!title)throw new Error('Ο τίτλος είναι υποχρεωτικός.');
  const entry={title,starts_at:athensToUTC(form.elements.starts_at.value),
   venue:form.elements.venue.value.trim()||'Ι.Ν. Αγίου Νικολάου Πατρών',
   speaker:form.elements.speaker.value.trim()||null,description:form.elements.description.value.trim(),published:form.elements.published.checked};
  const res=old?await sb.from('synaxis_events').update(entry).eq('id',old.id).select('id').single():await sb.from('synaxis_events').insert(entry).select('id').single();
  if(res.error)throw res.error;
  modalBusy=false;closeModal();await fetchContent();
 }catch(err){formStatus(`Αποτυχία: ${err.message||'Σφάλμα αποθήκευσης'}`,true)}finally{endSave(form)}
}
async function remove(type,id){
 if(!admin)return;
 const isRec=type==='recording',r=dataById(type,id);if(!r)return;
 if(!window.confirm(`Να διαγραφεί οριστικά ${isRec?'η ηχογράφηση':'η εκδήλωση'} «${r.title}»;`))return;
 try{
  requireAdmin();const table=isRec?'synaxis_recordings':'synaxis_events';
  const {error}=await sb.from(table).delete().eq('id',id);if(error)throw error;
  if(isRec&&r.storage_path){const x=await sb.storage.from(BUCKET).remove([r.storage_path]);if(x.error)window.alert('Η καταχώριση διαγράφηκε, αλλά το παλαιό αρχείο ήχου χρειάζεται χειροκίνητη διαγραφή.');}
  await fetchContent();
 }catch(err){window.alert(`Δεν ολοκληρώθηκε η διαγραφή: ${err.message}`)}
}
function bindDelegation(){
 document.addEventListener('click',e=>{
  const el=e.target.closest('[data-admin-action]');if(!el||!admin)return;
  const action=el.dataset.adminAction,id=el.dataset.id;
  if(action==='new-recording')openRecording();
  else if(action==='edit-recording')openRecording(id);
  else if(action==='delete-recording')remove('recording',id);
  else if(action==='new-event')openEvent();
  else if(action==='edit-event')openEvent(id);
  else if(action==='delete-event')remove('event',id);
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modalBusy)closeModal()});
}
async function init(){
 injectAccountBox();bindDelegation();
 try{
  if(!window.supabase?.createClient)await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js');
 }catch(err){notice('Δεν φορτώθηκε το Supabase. Χρειάζεται σύνδεση στο διαδίκτυο.',true);return;}
 if(!window.supabase?.createClient){notice('Η βιβλιοθήκη Supabase δεν φορτώθηκε.',true);return}
 sb=window.supabase.createClient(API,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 window.SynaxisRecordingViews?.configure({client:sb,url:API,key:KEY});
 btns();
 sb.auth.onAuthStateChange(()=>{setTimeout(()=>refreshAuth(),0)});
 await refreshAuth();
}
window.SynaxisAdmin={init,refreshAuth,fetchContent,get isAdmin(){return admin},get isReady(){return !!sb}};
})();
