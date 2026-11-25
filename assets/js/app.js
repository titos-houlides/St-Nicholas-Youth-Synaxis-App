/* Νεανική Σύναξη – v50 · prayers, hymns, calendar, gatherings and events */
'use strict';
const DATA=window.PRAYER_DATA;
const main=document.getElementById('view');
// Keep the reader's exact position before following the embedded Χαιρετισμοί link.
let smallReadingPosition=null;
function returnToSmall(){
 const position=smallReadingPosition;
 showSmall(false);
 // Restore after the replacement page has been laid out (not the beginning of the Απόδειπνον).
 requestAnimationFrame(()=>{
   window.scrollTo({top: position===null ? 0 : position,behavior:'instant'});
   requestAnimationFrame(()=>window.scrollTo({top:position===null?0:position,behavior:'instant'}));
 });
}

const escapeHTML=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories=[
 {id:'morning',title:'Πρωιναὶ Προσευχαί',active:true},
 {id:'compline',title:'Ἀπόδειπνον',active:true},
 {id:'akathist',title:'Χαιρετισμοί',active:true},
 {id:'paraklisis',title:'Παρακλήσεις',active:false},
 {id:'psalter',title:'Ψαλτήριον',active:true},
 {id:'calendar',title:'Ἑορτολόγιον',active:true},
 {id:'other',title:'Ἄλλαι Προσευχαί',active:true}
];
const ids={pater:'Πάτερ ἡμῶν',king:'Βασιλεῦ οὐράνιε',trisagion:'Τρισάγιον',trinity:'Παναγία Τριάς',creed:'Πιστεύω εἰς ἕνα Θεόν',axion:'Ἄξιόν ἐστιν',theotoke:'Θεοτόκε Παρθένε',ypermaho:'Τῇ ὑπερμάχῳ',angel:'Εὐχὴ εἰς τὸν Ἅγγελον φύλακα',aspile:'Ἄσπιλε, ἀμόλυντε',allhours:'Ὁ ἐν παντὶ καιρῷ',antioch:'Εὐχὴ πρὸ ὕπνου',ps50:'Ψαλμὸς Ν΄',ps69:'Ψαλμὸς ΞΘ΄',ps142:'Ψαλμὸς ΡΜΒ΄'};
const shortById=Object.fromEntries(DATA.prayers.map(x=>[x.id,x]));
const sources={small:{name:'Ἀκολουθία τοῦ Μικροῦ Ἀποδείπνου',url:'https://iml.cy/article/mikro-apodeipno/'},akathist:{name:'Χαιρετισμοὶ τῆς Θεοτόκου',url:'https://iml.cy/article/chairetismoi-tis-yperagias-theotokoy/'}};
const saved=(k,f)=>{try{return localStorage.getItem(k)??f}catch{return f}};
const save=(k,v)=>{try{localStorage.setItem(k,String(v))}catch{}};
const selected=new Set(JSON.parse(saved('prayer-favorites','[]')));
const date=new Intl.DateTimeFormat('el-GR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());
let route={page:'home'};
function scrollPageTop(){window.scrollTo({top:0,behavior:'instant'});}
function activeNav(k){
 const actual=['home','prayers','events'].includes(k)?k:(k==='recordings'?'home':'prayers');
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.nav===actual));
 document.body.classList.toggle('home-page',route.page==='home');
}
function crumb(text,fn){return `<button type="button" class="back" data-back="${escapeHTML(fn)}">← ${escapeHTML(text)}</button>`;}
function screen(title,back,body,desc=''){
 main.innerHTML=`<section class="subpage"><div class="backline">${crumb(back==='home'?'Ἀρχική':back==='compline'?'Ἀπόδειπνον':back==='akathist'?'Χαιρετισμοί':back==='psalter'?'Ψαλτήριον':back==='other'?'Ἄλλαι Προσευχαί':back==='morning'?'Πρωιναὶ Προσευχαί':back==='favorites'?'Ἀγαπημένα':back==='saints'?'Σημερινοὶ Ἅγιοι':'Πίσω',back)}</div><h2>${escapeHTML(title)}</h2><div class="rule"><span>✦</span></div>${desc?`<p class="intro">${escapeHTML(desc)}</p>`:''}${body}</section>`;
 main.querySelector('[data-back]').onclick=()=>navigate(back);
 scrollPageTop();
}
function tile(label,id,small='',icon='book'){
 return `<button type="button" class="entry" data-open="${escapeHTML(id)}"><span class="entrybody"><strong>${escapeHTML(label)}</strong>${small?`<small>${escapeHTML(small)}</small>`:''}</span></button>`;
}
function list(title,back,items,desc){screen(title,back,`<div class="entry-list">${items.map(x=>tile(...x)).join('')}</div>`,desc); bindTiles();}
function bindTiles(){main.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openId(b.dataset.open));}
// Animate the Byzantine cover on initial app launch only. Returning to Home
// preserves instant navigation; a new launch/reload plays the entrance anew.
let firstHomeEntrance=true;
const homeHeroMarkup = `<section class="synaxis-hero" aria-label="Νεανικὴ Σύναξη Ἁγίου Νικολάου Πατρῶν">
 <img class="synaxis-photo" src="assets/images/synaxis-photo.webp" alt="Ἡ νεανικὴ μας σύναξη μπροστὰ στὸ τέμπλο τοῦ ναοῦ" width="1448" height="1086" fetchpriority="high">
 </section>`;
function renderHome(){
 route={page:'home'};activeNav('home');
 const playEntrance=firstHomeEntrance;firstHomeEntrance=false;
 main.innerHTML=`<div class="home-cover">${homeHeroMarkup}
 <section class="synaxis-heading"><span class="small-caption">Ι.Ν. ΑΓΙΟΥ ΝΙΚΟΛΑΟΥ ΠΑΤΡΩΝ</span><h1>ΝΕΑΝΙΚΗ ΣΥΝΑΞΗ</h1><div class="thin-symbol" aria-hidden="true"><svg class="synaxis-white-cross" viewBox="0 0 20 32" width="20" height="32" aria-hidden="true" focusable="false"><path d="M10 1.8V30.2M2 10.7H18" stroke="currentColor" stroke-width="2.3" stroke-linecap="square"/></svg></div>
 <h2>«Ὅλα κατ’ εὐχήν, ὅλα εὐλογημένα»</h2>
 <p class="verse">«Οὗ γάρ εἰσι δύο ἢ τρεῖς συνηγμένοι εἰς τὸ ἐμὸν ὄνομα, ἐκεῖ εἰμι ἐν μέσῳ αὐτῶν.»</p><span class="verse-ref">ΜΑΤΘΑΙΟΣ 18:20</span></section>
 <section class="today synaxis-today"><div class="today-left"><span>ΣΗΜΕΡΑ</span><strong>${escapeHTML(getAthensDateLabel())}</strong></div><button type="button" class="today-saints-trigger" data-today-saints>Γιορτάζουν σήμερα <span aria-hidden="true">›</span></button></section></div>
 <section class="home-actions" aria-label="Βασικὲς ἐνότητες">
 <button type="button" class="action-card" data-go="prayers"><span class="action-content"><strong>Προσευχές</strong><small>ΚΑΘΗΜΕΡΙΝΗ ΖΩΗ</small></span></button>
 <button type="button" class="action-card" data-go="events"><span class="action-content"><strong>Εκδηλώσεις</strong><small>ΣΥΝΑΝΤΗΣΕΙΣ ΚΑΙ ΔΡΑΣΤΗΡΙΟΤΗΤΕΣ</small></span></button>
 <button type="button" class="action-card" data-go="recordings"><span class="action-content"><strong>Ηχογραφημένες Συνάξεις</strong><small>ΟΜΙΛΙΕΣ ΚΑΙ ΣΥΖΗΤΗΣΕΙΣ</small></span></button>
 </section>`;
 main.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>navigate(b.dataset.go));
 main.querySelector('[data-today-saints]')?.addEventListener('click',()=>showSaintsDay());
 scrollPageTop();
 if(playEntrance)beginHomeEntrance();
 else document.documentElement.classList.remove('launch-pending');
}
function beginHomeEntrance(){
 const cover=main.querySelector('.home-cover');
 const img=main.querySelector('.synaxis-photo');
 let revealed=false;
 const reveal=()=>{
  if(revealed)return;revealed=true;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   document.documentElement.classList.remove('launch-pending');
   document.documentElement.classList.add('launch-revealed');
   cover?.classList.add('synaxis-enter');
  }));
 };
 if(img?.complete)reveal();
 else if(img){img.addEventListener('load',reveal,{once:true});img.addEventListener('error',reveal,{once:true});}
 else reveal();
 setTimeout(reveal,3500);
}
function renderPrayerHub(){
 route={page:'prayers'};activeNav('prayers');
 const cards=categories.map(c=>`<button type="button" class="card ${c.active?'':'inactive'}" ${c.active?`data-cat="${c.id}"`:'disabled aria-disabled="true"'}><span class="label">${escapeHTML(c.title)}</span>${c.active?'':'<small>Προσεχῶς</small>'}</button>`).join('');
 screen('Προσευχές','home',`<p class="intro">Οἱ προσευχὲς καὶ οἱ ἀκολουθίες τοῦ Προσευχηταρίου.</p><div class="grid prayer-hub-grid">${cards}</div><button type="button" class="inline-link" data-favs>♡ Ἀγαπημένα</button>`);
 main.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>navigate(b.dataset.cat));
 main.querySelector('[data-favs]').onclick=()=>navigate('favorites');
}
// Recording years remain separate; published data is loaded from Supabase.
let chosenRecordingsYear='2026-2027';
function adminTools(type,id){
 if(!window.SynaxisAdmin?.isAdmin)return '';
 const kind=type==='recording'?'recording':'event';
 return `<div class="synaxis-item-admin-tools"><button type="button" data-admin-action="edit-${kind}" data-id="${escapeHTML(id)}">✎ Επεξεργασία</button><button type="button" class="admin-delete" data-admin-action="delete-${kind}" data-id="${escapeHTML(id)}">Διαγραφή</button></div>`;
}
// Build a real downloadable URL. Supabase Storage supports ?download=<filename>,
// which provides Content-Disposition: attachment on iOS Safari and Android.
function recordingDownloadLink(src,title){
 try{
  const url=new URL(src,window.location.href);
  if(url.protocol!=='https:' && !(url.origin===window.location.origin && url.protocol==='http:'))return '';
  const extension=url.pathname.match(/\.(mp3|m4a|ogg|wav)$/i)?.[1]?.toLowerCase()||'mp3';
  const filename=(String(title||'Ηχογράφηση').replace(/[\\/:*?"<>|\x00-\x1f]/g,'').trim().slice(0,80)||'Ηχογράφηση')+'.'+extension;
  const isSupabase=/\/storage\/v1\/object\/public\/synaxis-audio\//.test(url.pathname);
  if(isSupabase)url.searchParams.set('download',filename);
  return `<a class="synaxis-recording-download" href="${escapeHTML(url.href)}" download="${escapeHTML(filename)}" ${isSupabase?'':'target="_blank" rel="noopener noreferrer"'} aria-label="Λήψη ηχογράφησης: ${escapeHTML(title)}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3"/></svg><span>Λήψη ηχογράφησης</span></a>`;
 }catch{return ''}
}
function renderRecordings(){
 route={page:'recordings'};activeNav('recordings');
 const all=Array.isArray(window.SYNAXIS_RECORDINGS)?window.SYNAXIS_RECORDINGS:[];
 const isAdmin=!!window.SynaxisAdmin?.isAdmin;
 const years=['2025-2026','2026-2027'];
 const filtered=all.filter(x=>x&&x.title&&(isAdmin||x.file)&&String(x.year||'2026-2027')===chosenRecordingsYear)
   .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 const items=filtered.map(x=>{
   const recordingId=String(x.id||'').toLowerCase();
   const views=`<span class="synaxis-recording-views" data-recording-views="${escapeHTML(recordingId)}" role="img" aria-label="Προβολές: 0" title="Προβολές"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg><span data-recording-view-count>0</span></span>`;
   const audio=String(x.file||'');
   const validAudio=/^(?:\.\/|\/[^/]|[a-zA-Z0-9_.-])[^?#]*\.(?:mp3|m4a|ogg|wav)(?:[?#].*)?$|^https:\/\/[^\s]+$/i.test(audio);
   const player=validAudio?`<audio controls preload="none" src="${escapeHTML(audio)}" aria-label="Ηχογράφηση: ${escapeHTML(x.title)}"></audio>`:'<p class="admin-note">Δεν έχει προστεθεί αρχείο ήχου.</p>';
   const download=validAudio?recordingDownloadLink(audio,x.title):'';
   return `<article class="synaxis-recording" data-recording-id="${escapeHTML(recordingId)}" data-recording-public="${x.published!==false}"><details class="synaxis-recording-details" name="synaxis-one-open"><summary class="synaxis-recording-toggle"><span class="synaxis-recording-title">${escapeHTML(x.title)}</span>${views}<svg class="recording-chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg></summary><div class="synaxis-recording-content">${x.date?`<p class="recording-meta">${escapeHTML(x.date)}</p>`:''}${x.description?`<p>${escapeHTML(x.description)}</p>`:''}${isAdmin&&!x.published?'<p class="synaxis-draft">Πρόχειρο — μη δημοσιευμένο</p>':''}${player}${download}${isAdmin&&x.id?adminTools('recording',x.id):''}</div></details></article>`;
 }).join('');
 const adminAdd=isAdmin?'<div class="synaxis-admin-toolbar"><button type="button" class="synaxis-add-button" data-admin-action="new-recording">＋ Προσθήκη ηχογράφησης</button></div>':'';
 const switcher=`<div class="synaxis-year-tabs" role="group" aria-label="Ακαδημαϊκό έτος">${years.map(y=>`<button type="button" data-recording-year="${y}" aria-pressed="${y===chosenRecordingsYear}" class="${y===chosenRecordingsYear?'selected':''}">${y.replace('-','–')}</button>`).join('')}</div>`;
 screen('Ηχογραφημένες Συνάξεις','home',`${switcher}${adminAdd}${items?`<div class="recordings-list">${items}</div>`:'<div class="synaxis-empty"><p>Δεν έχουν δημοσιευθεί ακόμη ηχογραφήσεις για αυτή τη χρονιά.</p></div>'}`,'Ομιλίες, συζητήσεις και ηχογραφήσεις από τις συναντήσεις μας.');
 window.SynaxisRecordingViews?.mount(main);
 main.querySelectorAll('[data-recording-year]').forEach(b=>b.onclick=()=>{chosenRecordingsYear=b.dataset.recordingYear;renderRecordings()});
 // Pause playback when an open recording is collapsed. Only one is expanded at a time.
 main.querySelectorAll('.synaxis-recording-details').forEach(details=>{
  details.addEventListener('toggle',()=>{
   if(!details.open)details.querySelector('audio')?.pause();
   else main.querySelectorAll('.synaxis-recording-details').forEach(other=>{if(other!==details)other.open=false});
  });
 });
}

// Event dates are content, not inferred. Empty date means no event has been announced.
const EVENTS_MONTHS=['Ιανουάριος','Φεβρουάριος','Μάρτιος','Απρίλιος','Μάιος','Ιούνιος','Ιούλιος','Αύγουστος','Σεπτέμβριος','Οκτώβριος','Νοέμβριος','Δεκέμβριος'];
const EVENTS_WEEKDAYS=['Δ','Τ','Τ','Π','Π','Σ','Κ'];
let eventView=null;
let eventSelected=null;
let eventPickerOpen=false;
function eventDateKey(y,m,d){return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;}
function validatedEvents(){
 return (Array.isArray(window.SYNAXIS_EVENTS)?window.SYNAXIS_EVENTS:[])
  .filter(e=>e&&/^\d{4}-\d{2}-\d{2}$/.test(e.date||'')&&e.title&&Number.isFinite(Date.parse(e.date+'T12:00:00Z')))
  .sort((a,b)=>a.date.localeCompare(b.date)||String(a.start||'').localeCompare(String(b.start||'')));
}
// Google Calendar templates only: no API, account access or automatic saving.
// Missing end: provisional 60 elapsed minutes, editable in Google's event editor.
const EVENT_CALENDAR_DURATION_MINUTES=60;
function eventGoogleCalendar(e){
 const date=String(e.date||''),start=String(e.start||''),end=String(e.end||'');
 const day=new Date(date+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(+day)||day.toISOString().slice(0,10)!==date)return null;
 const format=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Athens',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 const parts=ms=>Object.fromEntries(format.formatToParts(new Date(ms)).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
 const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 // Resolve wall times with IANA rules, independently of the visitor's timezone.
 const instant=(date,time)=>{
  if(!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time))return null;
  const wall=Date.parse(date+'T'+(time.length===5?time+':00':time)+'Z'),candidates=new Set();
  for(const delta of [-86400000,0,86400000]){
   const sample=wall+delta,p=parts(sample);
   const offset=Date.parse(p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+':'+p.second+'Z')-sample;
   const candidate=wall-offset,q=parts(candidate);
   if(q.year+'-'+q.month+'-'+q.day===date&&q.hour+':'+q.minute+':'+q.second===(time.length===5?time+':00':time))candidates.add(candidate);
  }
  // Repeated autumn hour: first occurrence. Nonexistent spring times: no link.
  return candidates.size?Math.min(...candidates):null;
 };
 let dates,note='';
 if(!start){
  dates=date.replaceAll('-','')+'/'+new Date(+day+86400000).toISOString().slice(0,10).replaceAll('-','');
  note='Δεν έχει ανακοινωθεί ώρα. Προστίθεται προσωρινά ως ολοήμερη εκδήλωση· ορίστε την ώρα στο Google Calendar.';
 }else{
  const from=instant(date,start);if(from===null)return null;
  let to;
  if(end){
   const endDate=(end.length===5?end+':00':end)<=(start.length===5?start+':00':start)?new Date(+day+86400000).toISOString().slice(0,10):date;
   to=instant(endDate,end);if(to===null||to<=from)return null;
  }else{
   to=from+EVENT_CALENDAR_DURATION_MINUTES*60000;
   note='Προσωρινή διάρκεια '+EVENT_CALENDAR_DURATION_MINUTES+' λεπτών: δεν έχει ανακοινωθεί ώρα λήξης. Αλλάξτε τη λήξη στο Google Calendar πριν την αποθήκευση.';
  }
  dates=stamp(from)+'/'+stamp(to);
 }
 const url=new URL('https://calendar.google.com/calendar/render');
 const details=[e.description,e.speaker?'Ομιλητής: '+e.speaker:'',note].filter(Boolean).join('\n\n');
 for(const [key,value]of Object.entries({action:'TEMPLATE',text:e.title,dates,ctz:'Europe/Athens',location:e.location||'',details}))if(value)url.searchParams.set(key,value);
 return {url:url.href,note};
}
function eventGoogleCalendarCard(e){
 const calendar=eventGoogleCalendar(e);if(!calendar)return '';
 return `<div class="event-google-calendar"><a class="event-google-calendar-link" href="${escapeHTML(calendar.url)}" target="_blank" rel="noopener noreferrer" aria-label="Προσθήκη στο Google Calendar: ${escapeHTML(e.title)} (νέα καρτέλα)"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="17" height="16" rx="2"/><path d="M7 2v6m9-6v6M3 11h17m-8 4v4m-2-2h4"/></svg><span>Προσθήκη στο Google Calendar</span></a>${calendar.note?`<small class="event-google-calendar-note">${escapeHTML(calendar.note)}</small>`:''}</div>`;
}

function eventInfoCard(e){
 const url=e.url&&/^https:\/\/[^\s<>]+$/i.test(e.url)?`<a href="${escapeHTML(e.url)}" target="_blank" rel="noopener noreferrer">Περισσότερες πληροφορίες</a>`:'';
 return `<article class="event-item"><div class="event-kind">${escapeHTML(e.type||'Εκδήλωση')}${window.SynaxisAdmin?.isAdmin&&!e.published?' · ΠΡΟΧΕΙΡΟ':''}</div><h3>${escapeHTML(e.title)}</h3><div class="event-meta">${e.start?`<span>Ώρα: ${escapeHTML(e.start)}</span>`:''}${e.location?`<span>Τόπος: ${escapeHTML(e.location)}</span>`:''}${e.speaker?`<span>Ομιλητής: ${escapeHTML(e.speaker)}</span>`:''}</div>${e.description?`<p>${escapeHTML(e.description)}</p>`:''}${url}${eventGoogleCalendarCard(e)}${e.id?adminTools('event',e.id):''}</article>`;
}
function eventLongDate(y,m,d){return new Intl.DateTimeFormat('el-GR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(y,m-1,d));}
function renderEventDay(){
 const box=main.querySelector('#synaxis-event-selected');if(!box||!eventSelected)return;
 const [y,m,d]=eventSelected;
 const date=eventDateKey(y,m,d),entries=validatedEvents().filter(e=>e.date===date);
 box.innerHTML=`<h3 class="event-selected-heading">${escapeHTML(eventLongDate(y,m,d))}</h3>${entries.length?entries.map(eventInfoCard).join(''):'<p class="event-no-results">Δεν έχει ανακοινωθεί σύναξη ή άλλη δραστηριότητα για αυτή την ημέρα.</p>'}`;
}
function drawEventsCalendar(){
 const container=main.querySelector('#synaxis-events-calendar');if(!container||!eventView)return;
 const [year,month]=eventView,t=getAthensDateParts();
 const count=new Date(year,month,0).getDate();
 const offset=(new Date(year,month-1,1).getDay()+6)%7;
 const datesWithEvents=new Set(validatedEvents().map(e=>e.date));
 const cells=Array.from({length:offset},()=>'<span class="event-day-empty" aria-hidden="true"></span>');
 for(let day=1;day<=count;day++){
  const date=eventDateKey(year,month,day),sel=eventSelected?.[0]===year&&eventSelected?.[1]===month&&eventSelected?.[2]===day;
  const isToday=day===t.day&&month===t.month&&year===t.year;
  const hasEvent=datesWithEvents.has(date);
  cells.push(`<button type="button" class="event-day${sel?' is-selected':''}${isToday?' is-today':''}${hasEvent?' has-event':''}" data-event-day="${day}" aria-label="${day} ${EVENTS_MONTHS[month-1]} ${year}${hasEvent?', προγραμματισμένη εκδήλωση':''}" aria-pressed="${!!sel}"><span>${day}</span>${hasEvent?'<i aria-hidden="true"></i>':''}</button>`);
 }
 container.innerHTML=`<div class="events-month-controls"><button type="button" data-event-month="-1" aria-label="Προηγούμενος μήνας">‹</button><div><strong>${EVENTS_MONTHS[month-1]}</strong><span>${year}</span></div><button type="button" data-event-month="1" aria-label="Επόμενος μήνας">›</button></div><div class="events-weekdays">${EVENTS_WEEKDAYS.map(day=>`<span>${day}</span>`).join('')}</div><div class="events-day-grid">${cells.join('')}</div><div class="events-calendar-actions"><button type="button" data-events-today>Σήμερα</button><label>Επιλογή ημερομηνίας <input type="date" id="events-date-input" value="${eventDateKey(...eventSelected)}"></label></div><p class="events-legend"><span class="event-dot-legend" aria-hidden="true"></span> Οι ημέρες με κουκκίδα έχουν ανακοινωμένη δραστηριότητα.</p>`;
 container.querySelectorAll('[data-event-month]').forEach(b=>b.onclick=()=>{
  const dt=new Date(year,month-1+Number(b.dataset.eventMonth),1);
  eventView=[dt.getFullYear(),dt.getMonth()+1];eventSelected=[...eventView,1];drawEventsCalendar();renderEventDay();
 });
 container.querySelectorAll('[data-event-day]').forEach(b=>b.onclick=()=>{
  eventSelected=[year,month,Number(b.dataset.eventDay)];drawEventsCalendar();renderEventDay();
 });
 container.querySelector('[data-events-today]').onclick=()=>{
  const d=getAthensDateParts();eventView=[d.year,d.month];eventSelected=[d.year,d.month,d.day];drawEventsCalendar();renderEventDay();
 };
 container.querySelector('#events-date-input').onchange=e=>{
  const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(e.target.value||'');if(!match)return;
  const [y,m,d]=match.slice(1).map(Number);
  if(y<1900||y>2099||m<1||m>12||d<1||d>new Date(y,m,0).getDate())return;
  eventView=[y,m];eventSelected=[y,m,d];drawEventsCalendar();renderEventDay();
 };
}
function renderEvents(){
 const today=getAthensDateParts();
 if(!eventView)eventView=[today.year,today.month];
 if(!eventSelected)eventSelected=[today.year,today.month,today.day];
 route={page:'events'};activeNav('events');
 const todayISO=eventDateKey(today.year,today.month,today.day);
 const upcoming=validatedEvents().filter(e=>e.date>=todayISO).slice(0,6);
 const isAdmin=!!window.SynaxisAdmin?.isAdmin;
 const adminAdd=isAdmin?'<div class="synaxis-admin-toolbar"><button type="button" class="synaxis-add-button" data-admin-action="new-event">＋ Προσθήκη εκδήλωσης</button></div>':'';
 const adminArchive=isAdmin?`<section class="synaxis-admin-archive"><h3>Διαχείριση όλων των εκδηλώσεων</h3>${validatedEvents().map(e=>`<article class="synaxis-archive-item"><div><strong>${escapeHTML(e.title)}</strong><small>${escapeHTML(e.date)} · ${escapeHTML(e.start||'')} ${e.published?'· Δημοσιευμένο':'· Πρόχειρο'}</small></div>${e.id?adminTools('event',e.id):''}</article>`).join('')||'<p>Δεν υπάρχουν καταχωρίσεις.</p>'}</section>`:'';

 screen('Εκδηλώσεις','home',`${adminAdd}<p class="intro">Εδώ θα εμφανίζονται οι ημερομηνίες των συνάξεων, οι συναντήσεις και οι δραστηριότητες της Νεανικής Σύναξης.</p><div class="calendar-pick-action"><button type="button" class="calendar-choose-button" id="synaxis-events-toggle" aria-expanded="${eventPickerOpen}" aria-controls="synaxis-events-calendar"><span>Επίλεξε ημέρα</span><span class="calendar-choose-chevron" aria-hidden="true">${eventPickerOpen?'⌃':'⌄'}</span></button></div><div class="synaxis-events-calendar" id="synaxis-events-calendar" ${eventPickerOpen?'':'hidden'}></div><div id="synaxis-event-selected" class="synaxis-event-selected" aria-live="polite"></div><section class="synaxis-upcoming"><h3>Προσεχείς δραστηριότητες</h3>${upcoming.length?upcoming.map(e=>`<div class="upcoming-item"><strong>${escapeHTML(e.title)}</strong><span>${escapeHTML(eventLongDate(...e.date.split('-').map(Number)))}${e.start?' · '+escapeHTML(e.start):''}${e.speaker?' · Ομιλητής: '+escapeHTML(e.speaker):''}</span>${eventGoogleCalendarCard(e)}</div>`).join(''):'<p>Δεν έχουν ανακοινωθεί ακόμη προσεχείς δραστηριότητες.</p>'}</section>${adminArchive}`);
 drawEventsCalendar();renderEventDay();
 const toggle=main.querySelector('#synaxis-events-toggle');
 toggle.onclick=()=>{
  eventPickerOpen=!eventPickerOpen;
  main.querySelector('#synaxis-events-calendar').hidden=!eventPickerOpen;
  toggle.setAttribute('aria-expanded',String(eventPickerOpen));
  toggle.querySelector('.calendar-choose-chevron').textContent=eventPickerOpen?'⌃':'⌄';
 };
}
function navigate(page){
 document.getElementById('appearance').hidden=true;
 route={page};activeNav(page);
 switch(page){
 case 'home':return renderHome();
 case 'prayers':return renderPrayerHub();
 case 'recordings':return renderRecordings();
 case 'events':return renderEvents();

 case 'morning':return list('Πρωιναὶ Προσευχαί','home',[['Βασιλεῦ οὐράνιε','prayer:king'],['Τρισάγιον','prayer:trisagion'],['Παναγία Τριάς','prayer:trinity'],['Πάτερ ἡμῶν','prayer:pater'],['Πιστεύω εἰς ἕνα Θεόν','prayer:creed'],['Ἄξιόν ἐστιν','prayer:axion']], 'Αὐτοτελεῖς προσευχὲς γιὰ πρωινὴ ἀνάγνωση — ὄχι πλήρης ἀκολουθία Ὄρθρου.');
 case 'compline':screen('Ἀπόδειπνον','home',`<div class="entry-list">${tile('Μικρὸν Ἀπόδειπνον','small','Ἡ ἀκολουθία ἀπὸ τὴν ἀρχὴ ἕως τὸ τέλος','moon')}<div class="entry disabled"><span class="entrybody"><strong>Μέγα Ἀπόδειπνον</strong><small>Τὸ πλήρες κείμενο δὲν ἔχει ἀκόμη ἐνσωματωθεῖ</small></span></div></div><p class="source-note">Τὸ Μικρὸ Ἀπόδειπνο περιέχει ἐσωτερικὴ παραπομπὴ στοὺς Χαιρετισμούς.</p>`,'Ἐπίλεξε ἀκολουθία γιὰ νὰ τὴ διαβάσεις ἐδῶ.');bindTiles();return;
 case 'akathist':return list('Χαιρετισμοὶ τῆς Θεοτόκου','home',[['Ὁλόκληρος Ἀκάθιστος Ὕμνος','akathist','Προοίμια καὶ 24 οἶκοι'],['Α΄ Στάσις','akathist:1','Οἶκοι Α΄–Ζ΄'],['Β΄ Στάσις','akathist:2','Οἶκοι Η΄–Μ΄'],['Γ΄ Στάσις','akathist:3','Οἶκοι Ν΄–Σ΄'],['Δ΄ Στάσις','akathist:4','Οἶκοι Τ΄–Ω΄']],'Κάθε στάση ἀνοίγει μὲ ὅλους τοὺς ἀντίστοιχους οἴκους.');
 case 'psalter':return list('Ψαλτήριον','home',[['Ψαλμὸς Ν΄ (50)','prayer:ps50'],['Ψαλμὸς ΞΘ΄ (69)','prayer:ps69'],['Ψαλμὸς ΡΜΒ΄ (142)','prayer:ps142']],'Οἱ τρεῖς ψαλμοὶ τοῦ Μικροῦ Ἀποδείπνου. Τὸ πλήρες Ψαλτήριον δὲν ἔχει ἀκόμη προστεθεῖ.');
 case 'other':return list('Ἄλλαι Προσευχαί','home',DATA.prayers.filter(p=>!p.id.startsWith('ps')).map(p=>[p.title,'prayer:'+p.id]),'Ἐπίλεξε τὴν προσευχὴ ποὺ θέλεις νὰ διαβάσεις.');
 case 'calendar':return showSaintsDay();
 case 'favorites':return renderFavorites();

  case 'saints':return calSelection?renderSaintCalendar(calSelection.year,calSelection.month,calSelection.day):showSaintsDay();

 }
}
// Ἑτήσιον Ἑορτολόγιον · Νέο ημερολόγιο (Ἑλλάδα/Κύπρος).
// Distinguishes Orthodox commemorations (curated) from name days (online dataset).
// In no case does a name-day listing imply a hymn has been authenticated.
const CAL_MONTHS=window.SAINTS_CALENDAR_EDITORIAL.monthNames;
const CAL_WEEKDAYS=window.SAINTS_CALENDAR_EDITORIAL.weekdays;
// Broadly observed FIXED feasts, NOT a full Synaxarion. No hymn has been invented.
const CAL_MAJOR_FIXED=window.SAINTS_CALENDAR_EDITORIAL.majorFixed;
let calSelection=null;
let calNamedays=null;
let calMovingNamedays=null;
let calLoading=false;
let calLoadError=false;
function getAthensDateParts(){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Athens',month:'2-digit',day:'2-digit',year:'numeric'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 return {day:Number(p.day),month:Number(p.month),year:Number(p.year),key:`${p.month}-${p.day}`};
}
function getAthensDateLabel(){
 return new Intl.DateTimeFormat('el-GR',{timeZone:'Europe/Athens',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());
}
const calPad=n=>String(n).padStart(2,'0');
const calKey=(m,d)=>`${calPad(m)}-${calPad(d)}`;
function calDayDate(year,month,day){return new Date(Date.UTC(year,month-1,day,12));}
function calLabel(y,m,d){return new Intl.DateTimeFormat('el-GR',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(calDayDate(y,m,d));}
function calShift(dt,delta){const d=new Date(dt.getTime());d.setUTCDate(d.getUTCDate()+delta);return d;}
function calSame(dt,y,m,d){return dt.getUTCFullYear()===y&&dt.getUTCMonth()+1===m&&dt.getUTCDate()===d;}
// Orthodox Paschalion: Julian computus, converted to Gregorian for 1900–2099.
function orthodoxPascha(y){
 const a=y%4,b=y%7,c=y%19,dm=(19*c+15)%30,e=(2*a+4*b-dm+34)%7;
 const x=dm+e+114, julianMonth=Math.floor(x/31),julianDay=x%31+1;
 const shift=Math.floor(y/100)-Math.floor(y/400)-2;
 return calShift(calDayDate(y,julianMonth,julianDay),shift);
}
function calMovableFeasts(y,m,d){
 const easter=orthodoxPascha(y), out=[];
 const mov=window.SAINTS_CALENDAR_EDITORIAL.movableFeasts;
 mov.forEach(([delta,label])=>{if(calSame(calShift(easter,delta),y,m,d))out.push(label)});
 return out;
}
// Annual Greek namedays are served by a public upstream; cache locally for subsequent offline reads.
// They are separate from the Synaxarion, not names of saints by default.
const CAL_NAMEDAYS_URLS=window.SAINTS_CALENDAR_EDITORIAL.namedayURLs;
const CAL_MOVING_URLS=window.SAINTS_CALENDAR_EDITORIAL.movingNamedayURLs;
async function calDownloadJSON(urls,validator){
 for(const url of urls){
  try{
   const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),6500);
   let res;
   try{res=await fetch(url,{mode:'cors',cache:'default',signal:ctrl.signal});}finally{clearTimeout(timeout)}
   if(!res.ok)continue;
   const obj=await res.json();if(validator(obj))return obj;
  }catch(e){}
 }
 return null;
}
function calReadCache(){
 if(calNamedays)return calNamedays;
 try{const item=localStorage.getItem('prayer-cal-namedays-fixed-v1');if(item){const data=JSON.parse(item);if(data&&typeof data==='object'){calNamedays=data;return data}}}catch(e){}
 return null;
}
function calReadMovableCache(){
 if(calMovingNamedays)return calMovingNamedays;
 try{const stored=localStorage.getItem('prayer-cal-namedays-moving-v1');if(stored){const obj=JSON.parse(stored);if(Array.isArray(obj?.namedays)){calMovingNamedays=obj;return obj}}}catch(e){}
 return null;
}
async function calFetchNamedays(){
 if(calLoading)return;
 if(calReadCache()&&calReadMovableCache())return;
 calLoading=true;calLoadError=false;
 if(!calReadCache()){
  const fixed=await calDownloadJSON(CAL_NAMEDAYS_URLS,x=>x&&typeof x==='object'&&Array.isArray(x['1/1']?.names));
  if(fixed){calNamedays=fixed;try{localStorage.setItem('prayer-cal-namedays-fixed-v1',JSON.stringify(fixed))}catch(e){}}
 }
 if(!calReadMovableCache()){
  const moving=await calDownloadJSON(CAL_MOVING_URLS,x=>x&&Array.isArray(x.namedays));
  if(moving){calMovingNamedays=moving;try{localStorage.setItem('prayer-cal-namedays-moving-v1',JSON.stringify(moving))}catch(e){}}
 }
 calLoading=false;calLoadError=!calNamedays;
 if(route.page==='saints'&&calSelection)renderCalendarDayOnly();
}
function calMovingNames(y,m,d){
 const data=calReadMovableCache();if(!data)return [];
 const easter=orthodoxPascha(y);
 let found=[];
 for(const entry of data.namedays){
  const desc=String(entry.celebration||''),names=Array.isArray(entry.names)?entry.names:[];
  let target=null;
  const offset=/([0-9]+)\s+ημέρ(?:α|ες)\s+(πριν|μετά)\s+το\s+Πάσχα/i.exec(desc);
  if(offset)target=calShift(easter,(offset[2]==='πριν'?-1:1)*Number(offset[1]));
  else if(/την ημέρα του Πάσχα/i.test(desc))target=easter;
  else if(/πρώτη Κυριακή.+13 Φεβρουαρίου/i.test(desc)){
    const feb13=calDayDate(y,2,13);target=calShift(feb13,(7-feb13.getUTCDay())%7);
  }else if(/στις 23 Απριλίου/i.test(desc)){
    const fixed=calDayDate(y,4,23);target=easter.getTime()>fixed.getTime()?calShift(easter,1):fixed;
  }else if(/στις 25 Απριλίου/i.test(desc)){
    const apr23=calDayDate(y,4,23);target=easter.getTime()>apr23.getTime()?calShift(easter,2):calDayDate(y,4,25);
  }else if(/11 Δεκεμβρίου/.test(desc)){
    const dec11=calDayDate(y,12,11);target=calShift(dec11,(7-dec11.getUTCDay())%7);
  }
  if(target&&calSame(target,y,m,d))found.push(...names.filter(n=>typeof n==='string'));
 }
 return [...new Set(found)];
}
function calNameList(y,m,d){
 const data=calReadCache(),rec=data?.[`${d}/${m}`];
 const fixed=Array.isArray(rec?.names)?rec.names.filter(n=>typeof n==='string'&&n.trim()):[];
 return [...new Set([...fixed,...calMovingNames(y,m,d)])];
}
function calIsValid(y,m,d){return y>=1900&&y<=2099&&m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()}
let calPickerOpen=false;
function showSaintsDay(){const today=getAthensDateParts();calPickerOpen=false;renderSaintCalendar(today.year,today.month,today.day)}
function renderSaintCalendar(y,m,d){
 if(!calIsValid(y,m,d)){const today=getAthensDateParts();y=today.year;m=today.month;d=today.day}
 calSelection={year:y,month:m,day:d};route={page:'saints'};activeNav('home');
 screen('Ἑορτολόγιον','home',`
  <label class="saints-native-date" for="cal-date-input">
   <span data-cal-selected-date>${escapeHTML(calLabel(y,m,d))}</span>
   <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18"/></svg>
   <input type="date" id="cal-date-input" aria-label="Ἐπιλογὴ ἡμερομηνίας" min="1900-01-01" max="2099-12-31" value="${y}-${calPad(m)}-${calPad(d)}">
  </label>
  <div id="calendar-day-detail" aria-live="polite"></div>
 `);
 main.querySelector('.subpage').classList.add('compact-saints');
 const input=main.querySelector('#cal-date-input');
 const control=input.closest('.saints-native-date');
 const fallback=()=>{control.classList.add('native-date-fallback');input.focus({preventScroll:true})};
 if(typeof input.showPicker!=='function')control.classList.add('native-date-fallback');
 input.onclick=()=>{
  // Keep the native input's default action available; no recursive click or
  // preventDefault. A missing/blocked API leaves an editable native date field.
  if(typeof input.showPicker==='function'){
   try{input.showPicker()}catch{fallback()}
  }else fallback();
 };
 input.onkeydown=event=>{
  if(event.key==='Enter'||event.key===' '){event.preventDefault();input.onclick()}
 };
 input.onchange=()=>{
  const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(input.value);
  if(match&&input.validity.valid)selectCalDay(...match.slice(1).map(Number));
 };
 renderCalendarDayOnly();
 calFetchNamedays();
}
function selectCalDay(y,m,d){
 if(!calIsValid(y,m,d))return;
 const preservedScrollY=window.scrollY;
 calSelection={year:y,month:m,day:d};
 const input=main.querySelector('#cal-date-input');
 if(input)input.value=`${y}-${calPad(m)}-${calPad(d)}`;
 renderCalendarDayOnly();
 if(Math.abs(window.scrollY-preservedScrollY)>1)window.scrollTo({top:preservedScrollY,behavior:'instant'});
}
// Presentation-only grouping: never infer a saint from a generic hymn or day title.
function calSaintCards(records,key='undated'){
 // One presentation entity per supported identity; raw source rows are evidence,
 // never identities. Keep unresolved evidence out of the saint-card listing.
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const relationships=window.SAINTS_CALENDAR_EDITORIAL.displayAliases;
 const source=window.SAINTS_CALENDAR_EDITORIAL.evidenceBaseURL;
 const rows=calEditorialSubjects(records,key)||calSourceCandidates(records,key);
 const model=[];
 for(const row of rows){
  const trusted=row.kind!=='unresolved'&&(row.kind||row.hymns.length||row.records.some(index=>!records[index].needs_review));
  const displayName=relationships[row.label]||row.label;
  const kind=row.kind||(!trusted?'unresolved':/^(Ἅγιοι|Ἁγίες|Ὅσιοι|Οἱ Τρεῖς|Οἱ Ἅγιοι)/u.test(displayName)?'collective':/Σκέπη|Γέννησις|Θεοφάνεια|Ὑπαπαντὴ|Εὐαγγελισμὸς|Μεταμόρφωσις|Κοίμησις|Γενέθλιον|Ὕψωσις|Εἰσόδια|Περιτομὴ|Ἀνάμνησις/u.test(displayName)?'feast':'saint');
  const identity=trusted?normalize(displayName):'unresolved-source-evidence';
  const id=`${key}/${kind}/${encodeURIComponent(identity)}`;
  const provenance=row.records.map(index=>({index,source:records[index].source||'',sourceFile:records[index].source_file||'',originalName:records[index].name,originalHeading:records[index].original_heading||'',originalDedication:records[index].dedication||'',needsReview:!!records[index].needs_review,dedicationVerified:!!records[index].dedication_verified}));
  if(row.evidence||row.kind)provenance.push({source:row.evidence||`${source}${key.replace('-','/')}/h91/gr-en/index.html`,relationship:'explicit-source-mapping'});
  let entry=model.find(item=>item.id===id);
  if(!entry){entry={id,date:key,type:kind,displayName,label:displayName,kind,status:trusted?'identified':'unresolved',records:[],hymns:[],provenance:[],evidence:row.evidence||'',reason:trusted?'curated identity or explicitly identified source heading':'Generic heading or combined dedication does not identify independent subjects'};model.push(entry)}
  entry.records.push(...row.records);
  entry.hymns.push(...row.hymns.filter(index=>!entry.hymns.includes(index)));
  entry.provenance.push(...provenance);
 }
 const fixed=typeof CAL_MAJOR_FIXED!=='undefined'?CAL_MAJOR_FIXED[key]:null;
 // The existing fixed-feast table is an independent curated source. It can
 // identify a day otherwise backed only by unresolved import evidence. Never
 // append it beside identified subjects: spelling variants are not new feasts.
 if(fixed&&!model.some(entry=>entry.status==='identified')){
  const type=/^(Ἅγιοι|Ἁγίες|Οἱ Τρεῖς|Σύναξις)/u.test(fixed)?'collective':/Ἅγιος|Ἁγία|Ὅσιος|Προφήτης/u.test(fixed)?'saint':'feast';
  const id=`${key}/${type}/${encodeURIComponent(normalize(fixed))}`;
  model.unshift({id,date:key,type,kind:type,displayName:fixed,label:fixed,status:'identified',records:[],hymns:[],provenance:[{source:'assets/js/data/calendar/saints-editorial.js#majorFixed',relationship:'curated-fixed-commemoration'}],reason:'Existing fixed-commemoration table; imported hymn attribution remains unresolved'});
 }
 return model;
}
function calEditorialSubjects(records,key){
 const day=window.SAINTS_CALENDAR_EDITORIAL.days[key];
 if(!day||day.guards.length!==records.length||!day.guards.every((guard,index)=>{const row=records[index];return (row.source_file||'')===guard.sourceFile&&(row.hymn||'').startsWith(guard.incipit)&&(row.tone||'')===guard.tone}))return null;
 return day.subjects;
}
function calSourceCandidates(records,key){
 // Reviewed relationships have one canonical owner in the calendar data layer.
 const checked=calEditorialSubjects(records,key);
 if(checked)return checked;
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 // Explicit case-form alias from the curated 27 October name and the checked
 // imported heading. Never use partial-name or shared-hymn matching: those
 // would conflate, for example, Demetrius the New and the Great Martyr.
 const aliases=window.SAINTS_CALENDAR_EDITORIAL.headingAliases;
 const cards=[];
 for(const [index,saint] of records.entries()){
  const heading=String(saint.original_heading||saint.name||'').trim();
  const headingSubject=heading.replace(/^Ἀπολυτ[ίί]κιον\s*(?:[—–-]\s*)?/u,'').split(/[,·]?\s*Ἦχος/u)[0].trim();
  const words=normalize(headingSubject).split(' ');
  const generic=new Set(window.SAINTS_CALENDAR_EDITORIAL.genericHeadingWords);
  const namedHeading=/^Ἀπολυτ[ίί]κιον/u.test(heading)&&saint.rubric_checked&&words.some(word=>word.length>3&&!generic.has(word));
  const identified=saint.dedication_verified||(!saint.needs_review&&!/^απολυτικιον/.test(normalize(saint.name)))||namedHeading;
  const label=String(saint.dedication_verified?saint.dedication||saint.name:namedHeading?headingSubject:saint.dedication||saint.name||'Μνήμη τῆς ἡμέρας').trim();
  const normalizedLabel=normalize(label);
  const identity=aliases[normalizedLabel]||normalizedLabel;
  let card=cards.find(entry=>entry.identity===identity);
  if(!card){card={label,identity,records:[],hymns:[]};cards.push(card)}
  card.records.push(index);
  if(saint.hymn&&identified)card.hymns.push(index);
 }
 return cards;
}
function renderCalendarDayOnly(){
 const detail=document.getElementById('calendar-day-detail');if(!detail||!calSelection)return;
 const {year:y,month:m,day:d}=calSelection,key=calKey(m,d);
 const day=window.SAINTS_CALENDAR?.[key];
 const records=day?.saints||[];
 const cards=calSaintCards(records,key);
 const selectedDate=main.querySelector('[data-cal-selected-date]');
 if(selectedDate)selectedDate.textContent=calLabel(y,m,d);
 const cardsHtml=cards.filter(card=>card.status!=='unresolved').map(card=>`<article class="compact-saint-card" data-commemoration-id="${escapeHTML(card.id)}" data-commemoration-type="${escapeHTML(card.type)}" data-saint-records="${card.records.join(',')}"><h4>${escapeHTML(card.label)}</h4>${card.hymns.length?card.hymns.length===1?`<button type="button" class="compact-saint-hymn" data-saint="${card.hymns[0]}">Ἀπολυτίκιον</button>`:`<details class="compact-saint-hymns"><summary>Ἀπολυτίκιον <span>(${card.hymns.length})</span></summary><div>${card.hymns.map((index,n)=>`<button type="button" class="compact-saint-hymn" data-saint="${index}">Ἀπολυτίκιον ${n+1}</button>`).join('')}</div></details>`:'<small class="compact-saint-unavailable">Δεν βρέθηκε απολυτίκιο</small>'}</article>`).join('');
 const feasts=[...(CAL_MAJOR_FIXED[key]?[CAL_MAJOR_FIXED[key]]:[]),...calMovableFeasts(y,m,d)];
 const sources=[...new Set([day?.source,day?.menaion_source,...records.map(record=>record.source),...cards.map(card=>card.evidence)].filter(url=>typeof url==='string'&&/^https:\/\//.test(url)))];
 const site=`https://www.saint.gr/${calPad(m)}/${calPad(d)}/index.aspx`;
 const emptyHtml=cards.some(card=>card.status==='unresolved')?'<p class="compact-saint-unavailable">Οἱ καταχωρίσεις χρειάζονται ταυτοποίηση· βλ. Πηγὲς καὶ σημειώσεις.</p>':'<p class="compact-saint-unavailable">Δεν υπάρχουν καταχωρισμένες μνήμες για αυτή την ημερομηνία.</p>';
 detail.innerHTML=`<section class="compact-saints-list" aria-labelledby="compact-saints-title"><h3 id="compact-saints-title">Ἅγιοι ἡμέρας</h3>${cardsHtml||emptyHtml}</section>
 <details class="compact-saints-sources"><summary>Πηγὲς καὶ σημειώσεις</summary>
 ${cards.filter(card=>card.status==='unresolved').map(card=>`<p data-unresolved-source="${escapeHTML(card.id)}">${escapeHTML(card.label)}</p>`).join('')}
 ${day?.commemoration?`<p>${escapeHTML(day.commemoration)}</p>`:''}
 ${feasts.length?`<p>${feasts.map(escapeHTML).join(' · ')}</p>`:''}
 <a href="${escapeHTML(site)}" target="_blank" rel="noopener noreferrer">Ὀρθόδοξος Συναξαριστής</a>
 ${sources.map(url=>`<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(url)}</a>`).join('')}
 ${records.filter(record=>record.source_file||record.original_heading).map(record=>`<p>${escapeHTML(record.original_heading||record.name)}${record.source_file?' · '+escapeHTML(record.source_file):''}</p>`).join('')}
 <p>Ἡ συλλογὴ δὲν ἀποτελεῖ πλήρες Ὀρθόδοξο Συναξάρι. Διατηροῦνται οἱ ἐπιγραφὲς καὶ οἱ ἐκκρεμότητες ἐλέγχου τῶν πηγῶν· γενικὴ ἐπιγραφὴ δὲν τεκμηριώνει ἀτομικὴ ἀπόδοση ὕμνου.</p>
 </details>`;
 detail.querySelectorAll('[data-saint]').forEach(button=>button.onclick=()=>showSaintHymn(key,Number(button.dataset.saint)));
}
function showSaintHymn(key,index){
 const saint=window.SAINTS_CALENDAR?.[key]?.saints?.[index];
 if(!saint)return renderSaintCalendar(calSelection.year,calSelection.month,calSelection.day);
 route={page:'saint-hymn',key,index};activeNav('home');
 const dedicate=saint.dedication||saint.name;
 const sourceHeading=saint.original_heading||saint.name;
 const rawTone=String(saint.tone||'').trim();
 const tonePattern=rawTone.match(/^(Ἦχος\s+(?:(?:πλ\.\s*)?[αβγδ][΄’']|βαρ[ὺύ]ς))\.?\s*(.*)$/u);
 const tone=tonePattern?tonePattern[1]:rawTone;
 const impliedModel=tonePattern&&tonePattern[2]?tonePattern[2].trim().replace(/\.$/,''):'';
 const melody=String(saint.melodic_model||impliedModel||'').trim();
 const kind=String(saint.hymn_kind||'').trim();
 const toneQualifier=String(saint.tone_qualifier||'').trim();
 const canListen=Boolean(saint.chant_audio_reference&&/^https:\/\/glt\.goarch\.org\/music\/[\w.-]+\.mp3$/i.test(saint.chant_audio_reference));
 const heading=`<div class="saint-hymn-header">Ἀπολυτίκιον</div>`;
 const rubric=`<div class="hymn-rubrics"><div class="hymn-rubric-line"><span>Ἦχος</span><strong>${escapeHTML(tone||'Δὲν ἀναγράφεται')}</strong></div>
  ${toneQualifier?`<div class="hymn-rubric-line"><span>Μαρτυρούμενη ἔνδειξη τοῦ ἤχου</span><strong>${escapeHTML(toneQualifier)}</strong></div>`:''}
  ${kind?`<div class="hymn-rubric-line"><span>Εἶδος μέλους</span><strong>${escapeHTML(kind)}</strong></div>`:''}
  ${melody?`<div class="hymn-rubric-line"><span>Μελωδικὸ πρότυπο</span><strong>«${escapeHTML(melody)}»</strong></div>`:`<p class="hymn-rubric-note">Τὸ πρωτότυπο δὲν ἀναγράφει χωριστὸ μελωδικὸ πρότυπο γιὰ τὸ συγκεκριμένο ἀπολυτίκιο. Ὁ ἦχος μόνος του δὲν ἀποτελεῖ πλήρη μουσικὴ σημειογραφία.</p>`}
  ${canListen?`<a class="hymn-audio-source" href="${escapeHTML(saint.chant_audio_reference)}" target="_blank" rel="noopener noreferrer">Ἄκουσε τὸ μουσικὸ δείγμα τῆς πηγῆς ↗</a><p class="hymn-rubric-note">Ἐξωτερικὴ ἠχογράφηση. Ἡ ἀναπαραγωγὴ ἐξαρτᾶται ἀπὸ τὴ διαθεσιμότητα τῆς πηγῆς· δὲν περιλαμβάνεται ἡχογράφηση στὴν ἐφαρμογή.</p>`:`<p class="hymn-rubric-note">Τὸ παρεχόμενο ἀρχεῖο δὲν περιλαμβάνει ἀκουστικὴ παραπομπὴ γιὰ αὐτὸν τὸν ὕμνο.</p>`}
  </div>`;
 const hymnBody=saint.hymn?`${heading}${rubric}${saint.needs_review&&!saint.rubric_checked?'<p class="cal-note">Ἡ ἐπιγραφὴ χρειάζεται πρόσθετη διασταύρωση μὲ τὴν πρωτότυπη ἀκολουθία.</p>':''}<article class="service-part"><div class="prayer-text saint-hymn">${renderLiturgicalText(saint.hymn)}</div></article>`:
 `<p class="saints-help">Δὲν ἔχει ἀκόμη ἐπαληθευθεῖ ἰδιαίτερο ἀπολυτίκιο γιὰ αὐτὴν τὴ μνήμη.</p>`;
 const entrySource=saint.source_file?`<p class="cal-source-small">Ἀρχεῖο Μηναίου: ${escapeHTML(saint.source_file)}</p>`:'';
 const labelSource=saint.original_heading?`<p class="cal-source-small">Ἀκριβὴς ἐπιγραφή: ${escapeHTML(sourceHeading)}</p>`:'';
 const sourceUrl=saint.source&&/^https:\/\//.test(saint.source)?`<a href="${escapeHTML(saint.source)}" target="_blank" rel="noopener noreferrer">Ἐκκλησιαστικὴ πηγή</a>`:'';
 screen(dedicate,'saints',`${hymnBody}<details class="source"><summary>Πηγὴ καὶ διασταύρωση</summary>${labelSource}${entrySource}${sourceUrl}<p class="cal-source-small">Ἡ πηγὴ τῶν μεταγραμμένων κειμένων εἶναι τὰ ψηφιοποιημένα Μηναῖα, Ὄρθρος. Χρειάζεται τελικὴ λειτουργικὴ ἐπιμέλεια πρὸ τῆς δημόσιας ἀναδημοσιεύσεως.</p></details>`);
}
function sourceDetails(key){const s=sources[key];return `<details class="source"><summary>Πηγὴ καὶ διασταύρωση</summary><p>${escapeHTML(s.name)}</p><a href="${escapeHTML(s.url)}" target="_blank" rel="noopener noreferrer">Ἐπισκέψου τὴν πηγή</a></details>`;}
/** Liturgical typography only — all characters remain identical to the sources.
 * Escaped plain text is decorated without changing spelling or accents.
 * Short doxologies are centered/red; first grapheme of ordinary paragraphs is
 * a red illuminated initial; repetition indications are also rubricated.
 */
function decorateLiturgicalAnnotations(line){
 // A restricted set of repetition marks found in the actual text, not arbitrary
 // parentheses (which may contain content that should remain black).
 const marks=/(\((?:ἐκ\s+[^()]{1,16}|τρίς|τρὶς|τρις|ιβ΄)\))/gu;
 let html='', last=0;
 for(const match of line.matchAll(marks)){
  html+=escapeHTML(line.slice(last,match.index));
  html+='<span class="liturgical-repetition">'+escapeHTML(match[0])+'</span>';
  last=match.index+match[0].length;
 }
 return html+escapeHTML(line.slice(last));
}
function renderLiturgicalText(text){
 // The specific Synaxis responses requested in the Akathist (Oikoi A, T, Omega).
 // No prayer wording is changed by this rendering logic.
 const omegaEnding='καὶ τῆς μελλούσης λύτρωσαι κολάσεως τοὺς σοὶ βοῶντας· Ἀλληλούϊα.';
 const chanterLines=new Set([
  'Ἄγγελος πρωτοστάτης οὐρανόθεν ἐπέμφθη εἰπεῖν τῇ Θεοτόκῳ τὸ Χαῖρε·',
  'Τεῖχος εἶ τῶν παρθένων, Θεοτόκε Παρθένε, καὶ πάντων τῶν εἰς σὲ προστρεχόντων·',
  omegaEnding
 ]);
 // The spoken response and blessing request immediately before «Ἄσπιλε».
 const theotokosPraise='Τὴν τιμιωτέραν τῶν Χερουβεὶμ καὶ ἐνδοξοτέραν ἀσυγκρίτως τῶν Σεραφείμ, τὴν ἀδιαφθόρως Θεὸν Λόγον τεκοῦσαν, τὴν ὄντως Θεοτόκον, σε μεγαλύνομεν.';
 const blessingRequest='Ἐν ὀνόματι Κυρίου, εὐλόγησον, πάτερ.';
 const priestKyrie='Κύριε, ἐλέησον. (ιβ΄)';
 const priestTheotokos='Καὶ σῶσον ἡμᾶς, Παναγία Παρθένε.';
 let omegaCount=0, priestTurn=false;
 return String(text??'').replace(/\r\n?/g,'\n').split('\n').map(line=>{
  if(!line.trim())return '<div class="liturgical-gap" aria-hidden="true"></div>';
  const trimmed=line.trim();
  if(trimmed===omegaEnding)omegaCount++;
  if(trimmed===blessingRequest)priestTurn=true;
  const communal=trimmed==='Ὑπεραγία Θεοτόκε, σῶσον ἡμᾶς.' ||
   (trimmed===omegaEnding && omegaCount===2) ||
   trimmed===theotokosPraise || trimmed===blessingRequest;
  if(communal)return `<p class="liturgical-paragraph liturgical-response">${escapeHTML(line)}</p>`;
  if(priestTurn && (trimmed===priestKyrie || trimmed===priestTheotokos)){
   if(trimmed===priestTheotokos)priestTurn=false;
   return `<p class="liturgical-paragraph">${decorateLiturgicalAnnotations(line)}</p>`;
  }
  
if (chanterLines.has(trimmed)) {
  const ornate = trimmed.startsWith('Ἄγγελος πρωτοστάτης');
  return `<p class="liturgical-paragraph${ornate ? ' liturgical-ornate' : ''}">${escapeHTML(line)}</p>`;
}

  const doxology=/^(?:Δόξα σοὶ ὁ Θεὸς ἡμῶν, δόξα σοί\.|Δόξα Πατρὶ(?:\s|\.)|Δόξα\. Καὶ νῦν\.|Καὶ νῦν καὶ ἀεὶ)/u.test(trimmed);
  if(doxology)return `<p class="liturgical-paragraph liturgical-response">${decorateLiturgicalAnnotations(line)}</p>`;
  // Keep the entire polytonic Greek word in one text node. Splitting off its
  // first letter caused characters to render beneath the floating drop cap
  // (especially on iOS Safari, where selection repainted the hidden letters).
  // CSS ::first-letter colors the initial without interrupting text shaping.
  const hasInitial=/^[\s\p{P}\p{S}]*\p{L}/u.test(line);
  return `<p class="liturgical-paragraph${hasInitial?' liturgical-ornate':''}">${decorateLiturgicalAnnotations(line)}</p>`;
 }).join('\n');
}
function article(s,idx,prefix){return `<article class="service-part" id="${prefix}-${idx}"><h3>${escapeHTML(s.title)}</h3>${s.caption?`<p class="rubric">${escapeHTML(s.caption)}</p>`:''}<div class="prayer-text">${renderLiturgicalText(s.text??'')}</div></article>`;}
function toggleFav(id){if(selected.has(id)){selected.delete(id)}else{selected.add(id)}save('prayer-favorites',JSON.stringify([...selected]));updateFavButtons();}
function updateFavButtons(){main.querySelectorAll('[data-favorite]').forEach(b=>{const id=b.dataset.favorite;const on=selected.has(id);b.textContent=on?'♥ Ἀφαίρεση ἀπὸ τὰ Ἀγαπημένα':'♡ Προσθήκη στὰ Ἀγαπημένα';b.setAttribute('aria-pressed',String(on));});}
function favButton(id){return `<button type="button" class="favorite-action" data-favorite="${escapeHTML(id)}"></button>`;}
function wireFav(){main.querySelectorAll('[data-favorite]').forEach(b=>b.onclick=()=>toggleFav(b.dataset.favorite));updateFavButtons();}
function showSmall(jumpTo){
 route={page:'small'};activeNav('home');
 const parts=DATA.small.map((s,i)=>s.jump?`<aside class="intext-link" id="small-return"><span class="rubric">${escapeHTML(s.title)}</span><p>${escapeHTML(s.note)}</p><button type="button" id="open-akathist">Ἄνοιγμα Χαιρετισμῶν →</button><button type="button" id="open-communion" disabled title="Ἡ ἀκολουθία τῆς Θείας Μεταλήψεως δὲν ἔχει προστεθεῖ">Ἀκολουθία Θείας Μεταλήψεως (προσεχῶς)</button></aside>`:article(s,i,'small')).join('');
 screen('Μικρὸν Ἀπόδειπνον','compline',`<p class="rubric">Κατ’ οἶκον ἀνάγνωσις, χωρὶς ἱερέα</p>${favButton('small')}<div class="reading">${parts}</div>${sourceDetails('small')}`,'Ἡ ἀκολουθία ὡς συνεχὲς κείμενο, μὲ ὅλους τοὺς τρεῖς ψαλμοὺς καὶ τὶς εὐχές.');
 main.querySelector('#open-akathist').onclick=()=>{smallReadingPosition=window.scrollY;showAkathist(0,true)};
 wireFav();
 if(jumpTo)requestAnimationFrame(()=>document.getElementById('small-return')?.scrollIntoView({block:'start'}));
}
function showAkathist(stance=0,fromSmall=false){
 route={page:'akathist-reading',stance,fromSmall};activeNav('home');
 const source=DATA.akathist;
 const pfx=source[0];
 const beginIndex=source.findIndex(t=>t.id==='st'+stance);
 const nextIndex=stance<4?source.findIndex(t=>t.id==='st'+(stance+1)):source.length-1;
 const texts=stance===0?source:[source[0],...source.slice(beginIndex,stance<4?nextIndex:source.length-1)];
 const content=texts.map((s,i)=>s.kind==='division'?`<div class="stance-heading" id="${s.id}">${escapeHTML(s.title)}</div>`:article(s,i,'ak')).join('');
 const label=stance===0?'Ἀκάθιστος Ὕμνος':`${['','Α΄','Β΄','Γ΄','Δ΄'][stance]} Στάσις τῶν Χαιρετισμῶν`;
 // Back from an embedded referral returns after the Creed, not to top of the service.
 screen(label,fromSmall?'compline':'akathist',`<div class="read-actions">${favButton('akathist'+(stance||''))}${fromSmall?'<button type="button" class="return-inline" id="return-small">← Ἐπιστροφὴ στὸ Ἀπόδειπνον</button>':''}</div><div class="reading">${content}</div>${fromSmall?'<div class="return-at-end"><button type="button" class="return-inline" id="return-small-bottom">← Ἐπιστροφὴ στὸ Ἀπόδειπνον</button></div>':''}${sourceDetails('akathist')}`,'Οἱ οἶκοι τοῦ Ἀκαθίστου Ὕμνου σὲ πολυτονικὸ κείμενο.');
 if(fromSmall){
  main.querySelector('[data-back]').onclick=returnToSmall;
  main.querySelector('#return-small').onclick=returnToSmall;
  main.querySelector('#return-small-bottom').onclick=returnToSmall;
 }
 wireFav();
}
function showPrayer(id,backCategory='other'){const p=shortById[id];if(!p)return renderHome();route={page:'prayer',id};activeNav('home');
 const back=backCategory;
 screen(p.title,back,`<div class="read-actions">${favButton('prayer:'+id)}</div><article class="service-part"><div class="prayer-text">${renderLiturgicalText(p.text)}</div></article>${sourceDetails('small')}`);
 wireFav();
}
function openId(id){if(id==='small')return showSmall();if(id==='akathist')return showAkathist();if(id.startsWith('akathist:'))return showAkathist(Number(id.split(':')[1]));if(id.startsWith('prayer:'))return showPrayer(id.split(':')[1],['morning','psalter','other','favorites'].includes(route.page)?route.page:'other');}
function renderFavorites(){route={page:'favorites'};activeNav('favorites');const listItems=[...selected].map(id=>{
 if(id==='small')return ['Μικρὸν Ἀπόδειπνον','small'];
 if(id.startsWith('akathist'))return ['Χαιρετισμοὶ τῆς Θεοτόκου',id==='akathist'?'akathist':'akathist:'+String(Number(id.replace('akathist',''))||0)];
 if(id.startsWith('prayer:')){const pr=shortById[id.split(':')[1]];return pr?[pr.title,id]:null;}
 return null}).filter(Boolean);
 screen('Ἀγαπημένα','home',listItems.length?`<div class="entry-list">${listItems.map(x=>tile(...x)).join('')}</div>`:'<p class="intro">Πάτησε «♡ Προσθήκη στὰ Ἀγαπημένα» σὲ μία προσευχὴ γιὰ νὰ ἐμφανιστεῖ ἐδῶ.</p>');bindTiles();
}
const themes=[['monochrome','Μαῦρο καὶ λευκό','#000000','#ffffff']];
let theme='monochrome';
const readerFonts={
 classic:'"Noto Serif", Georgia, serif',
 ecclesiastical:'"GFS Didot", Georgia, serif',
 palatino:'Palatino, "Palatino Linotype", "Book Antiqua", Georgia, serif',
 simple:'"Noto Sans", Arial, sans-serif'
};
let readerFont=saved('prayer-reader-font','classic');
if(!Object.hasOwn(readerFonts,readerFont))readerFont='classic';
let fontSize=Number(saved('prayer-font','100'));if(!Number.isFinite(fontSize))fontSize=100;fontSize=Math.min(200,Math.max(70,fontSize));
function updateReadingStyle(){
 document.documentElement.style.setProperty('--reader-font',readerFonts[readerFont]);
 document.querySelectorAll('[data-reader-font]').forEach(b=>{
  const active=b.dataset.readerFont===readerFont;
  b.classList.toggle('selected',active);
  b.setAttribute('aria-pressed',String(active));
 });
}
function appearance(){updateReadingStyle();document.body.dataset.theme=theme;document.documentElement.style.setProperty('--scale',fontSize/100);document.getElementById('font-size-value').textContent=fontSize+'%';document.getElementById('themes').innerHTML=themes.map(t=>`<button class="theme-choice ${theme===t[0]?'selected':''}" data-theme="${t[0]}" aria-pressed="${theme===t[0]}"><span class="swatch" style="background:linear-gradient(130deg,${t[2]} 55%,${t[3]} 55%)"></span>${t[1]}</button>`).join('');document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{theme=b.dataset.theme;save('prayer-theme',theme);appearance()})}
function toggleAppearance(){const p=document.getElementById('appearance');p.hidden=!p.hidden;if(!p.hidden)requestAnimationFrame(()=>p.scrollIntoView({block:'start',behavior:'smooth'}));}
document.querySelectorAll('[data-reader-font]').forEach(b=>b.onclick=()=>{
 readerFont=b.dataset.readerFont;
 save('prayer-reader-font',readerFont);
 updateReadingStyle();
});
document.getElementById('settings').onclick=toggleAppearance;
// Κλείσιμο τῶν Ρυθμίσεων ὅταν ὁ χρήστης πατᾶ ἔξω ἀπὸ τὸ πλαίσιο.
// Τὰ κουμπιά καὶ ὁ λογαριασμὸς μέσα στὶς Ρυθμίσεις συνεχίζουν νὰ λειτουργοῦν.
document.addEventListener('pointerdown',event=>{
 const panel=document.getElementById('appearance');
 const gear=document.getElementById('settings');
 if(panel.hidden || panel.contains(event.target) || gear.contains(event.target))return;
 panel.hidden=true;
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape')document.getElementById('appearance').hidden=true;
});
document.getElementById('go-home').onclick=()=>{document.getElementById('appearance').hidden=true;renderHome();};document.getElementById('close-settings').onclick=()=>document.getElementById('appearance').hidden=true;
function adjust(v){fontSize=Math.min(200,Math.max(70,fontSize+v));save('prayer-font',fontSize);appearance()}
document.getElementById('smaller').onclick=()=>adjust(-10);document.getElementById('bigger').onclick=()=>adjust(10);document.getElementById('reset-font').onclick=()=>{fontSize=100;save('prayer-font',fontSize);appearance()};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>navigate(b.dataset.nav));
// Supabase refreshes only the active screen, preserving the reader and visual preferences.
window.synaxisRefresh=()=>{
 if(route.page==='recordings')renderRecordings();
 else if(route.page==='events')renderEvents();
};
renderHome();appearance();
if(window.SynaxisAdmin?.init)window.SynaxisAdmin.init().catch(e=>console.warn('Admin initialization:',e.message));
// Refresh the home date automatically after midnight in Athens; never interrupt reading.
let displayedSaintsDay=getAthensDateParts().key;
setInterval(()=>{
 const current=getAthensDateParts().key;
 if(current!==displayedSaintsDay){
  displayedSaintsDay=current;
  if(route.page==='home')renderHome();
 }
},60000);
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
