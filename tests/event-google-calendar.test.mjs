import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {root,read} from './helpers.mjs';
const app=read('assets/js/app.js').toString(),context=vm.createContext({Intl,URL,Date});
vm.runInContext(app.slice(app.indexOf('// Google Calendar templates only:'),app.indexOf('function eventLongDate('))+';this.link=eventGoogleCalendar;this.card=eventInfoCard;',context);
vm.runInContext("function escapeHTML(s){return String(s).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));}this.window={};",context);
const event={title:'Νεανική Σύναξη',date:'2026-11-05',start:'20:00'};
const params=e=>new URL(context.link(e).url).searchParams;
test('Google link preserves Greek metadata, explicit end and source data',()=>{
 const e=Object.freeze({...event,end:'21:30',description:'Ἀγάπη & προσευχή\nΔεύτερη γραμμή',location:'Ι.Ν. Αγίου Νικολάου',speaker:'π. Ιερόθεος'}),before=JSON.stringify(e),p=params(e);
 assert.equal(p.get('action'),'TEMPLATE');assert.equal(p.get('text'),e.title);
 assert.equal(p.get('ctz'),'Europe/Athens');assert.equal(p.get('location'),e.location);
 assert.equal(p.get('dates'),'20261105T180000Z/20261105T193000Z');
 assert.ok(p.get('details').startsWith(e.description));assert.ok(p.get('details').includes(e.speaker));
 assert.equal(context.link(e).note,'');assert.equal(JSON.stringify(e),before);
});
test('missing end uses disclosed editable 60 minutes and absent optional metadata is omitted',()=>{
 const p=params(event);
 assert.equal(p.get('dates'),'20261105T180000Z/20261105T190000Z');
 assert.equal(p.has('location'),false);assert.ok(p.get('details').includes('60 λεπτών'));
 assert.ok(p.get('details').includes('δεν έχει ανακοινωθεί ώρα λήξης'));
 assert.ok(context.card(event).includes('event-google-calendar-note'));assert.equal('end' in event,false);
});
test('Athens winter/summer rules and both DST transitions preserve precise instants',()=>{
 assert.equal(params({...event,date:'2026-07-05',end:'21:00'}).get('dates'),'20260705T170000Z/20260705T180000Z');
 assert.equal(params({...event,date:'2026-01-05',end:'21:00'}).get('dates'),'20260105T180000Z/20260105T190000Z');
 assert.equal(params({...event,date:'2026-03-29',start:'02:30'}).get('dates'),'20260329T003000Z/20260329T013000Z');
 assert.equal(params({...event,date:'2026-10-25',start:'03:30'}).get('dates'),'20261025T003000Z/20261025T013000Z');
 assert.equal(context.link({...event,date:'2026-03-29',start:'03:30'}),null);
});
test('overnight and year rollover retain supplied or provisional end times',()=>{
 for(const extra of [{end:'00:30'},{}])assert.equal(params({...event,date:'2026-12-31',start:'23:30',...extra}).get('dates'),'20261231T213000Z/20261231T223000Z');
});
test('missing start is disclosed as all-day; invalid dates and times are not invented',()=>{
 assert.equal(params({...event,date:'2028-02-29',start:''}).get('dates'),'20280229/20280301');
 assert.ok(context.link({...event,start:''}).note.includes('Δεν έχει ανακοινωθεί ώρα'));
 for(const e of [{...event,date:'2026-02-30'},{...event,start:'25:00'},{...event,end:'invalid'}])assert.equal(context.link(e),null);
 assert.equal(params({...event,start:'20:00:00',end:'21:00:00'}).get('dates'),'20261105T180000Z/20261105T190000Z');
 assert.equal(params({...event,start:'20:00',end:'20:00:30'}).get('dates'),'20261105T180000Z/20261105T180030Z');
});
test('action is a safe keyboard-native link and retains exact Greek labels',()=>{
 const html=context.card({...event,title:'"><script>alert(1)</script>'});
 assert.ok(html.includes('target="_blank" rel="noopener noreferrer"'));
 assert.ok(html.includes('\u03a0\u03c1\u03bf\u03c3\u03b8\u03ae\u03ba\u03b7 \u03c3\u03c4\u03bf Google Calendar'));
 assert.ok(!html.includes('<script>'));assert.ok(!html.includes('????'));
});
test('approved application changes only by the new helper/card action and scoped CSS',()=>{
 const previous=p=>execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),'show','3ca0ffeea010055acede9dfe13516d99dcbc1b16:'+p],{cwd:root}).toString();
 const withoutHelper=app.slice(0,app.indexOf('// Google Calendar templates only:'))+app.slice(app.indexOf('function eventInfoCard('));
 assert.equal(withoutHelper.replaceAll('$'+'{eventGoogleCalendarCard(e)}',''),previous('assets/js/app.js'));
 assert.ok(read('assets/css/style.css').toString().startsWith(previous('assets/css/style.css')));
});

test('each upcoming event also includes its own Google Calendar action',()=>{
 let rendered='';
 const scope=vm.createContext({Intl,URL,Date,window:{SYNAXIS_EVENTS:[{date:'2026-11-26',start:'20:00',title:'Upcoming synaxis'}]},main:{querySelector:()=>({})},getAthensDateParts:()=>({year:2026,month:11,day:25}),activeNav(){},escapeHTML:context.escapeHTML,screen(_title,_back,html){rendered=html;}});
 vm.runInContext(app.slice(app.indexOf('const EVENTS_MONTHS='),app.indexOf('function navigate(')),scope);
 vm.runInContext('drawEventsCalendar=()=>{};renderEventDay=()=>{};renderEvents();',scope);
 assert.equal((rendered.match(/class="upcoming-item"/g)||[]).length,1);
 assert.equal((rendered.match(/class="event-google-calendar-link"/g)||[]).length,1);
 assert.ok(rendered.includes('Upcoming+synaxis'));
});
