import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { root, read, loadData, loadCalendarPresentation, structureBaseline } from './helpers.mjs';

const previous = p => execFileSync('git', ['-c', `safe.directory=${root.replaceAll('\\', '/')}`,
  'show', `${structureBaseline}:${p}`], { cwd: root }).toString();
const app = read('assets/js/app.js').toString();
const oldApp = previous('assets/js/app.js');
const helper = app.slice(app.indexOf('function calSaintCards('), app.indexOf('function renderCalendarDayOnly('));
const context = vm.createContext({window:{}});
loadCalendarPresentation(context);
vm.runInContext(app.slice(app.indexOf('const CAL_MAJOR_FIXED='),app.indexOf('let calSelection=')),context);
vm.runInContext(helper + ';this.cards=calSaintCards;', context);
const cards = records => context.cards(records);

test('Events, unrelated JavaScript, full hymn page and nameday integration remain byte-identical', () => {
  const calendarBoundary='// Ἑτήσιον Ἑορτολόγιον';
  const withoutRecordingRender=text=>{text=text.replaceAll('$'+'{eventGoogleCalendarCard(e)}','');return text.slice(0,text.indexOf('function renderRecordings('))+text.slice(text.indexOf('function renderEvents('));};
  assert.equal(withoutRecordingRender(app.slice(0,app.indexOf(calendarBoundary))),withoutRecordingRender(oldApp.slice(0,oldApp.indexOf(calendarBoundary))));
  assert.equal(app.slice(app.indexOf('function showSaintHymn(')), oldApp.slice(oldApp.indexOf('function showSaintHymn(')));
  const css = read('assets/css/style.css').toString();
  const oldCSS = previous('assets/css/style.css');
  assert.ok(css.startsWith(oldCSS));
  const added = css.slice(oldCSS.length).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of added.matchAll(/([^{}]+)\{/g)) {
    assert.ok(match[1].trim().split(',').every(selector => (selector.trim().startsWith('.compact-saints')||selector.trim().startsWith('.synaxis-recording-views')||selector.trim().startsWith('.event-google-calendar')||selector.trim()==='body:has(#view .favorite-action) header.site-header')), match[1]);
  }
});

test('every calendar record is represented exactly once, including reviewed records without hymns', () => {
  for (const day of Object.values(loadData().SAINTS_CALENDAR)) {
    const represented = cards(day.saints).flatMap(card => Array.from(card.records)).sort((a,b)=>a-b);
    assert.deepEqual(Array.from(represented), Array.from(day.saints, (_,i)=>i));
  }
  const result = cards([{ name:'Ἁγία Δοκιμή', needs_review:true }]);
  assert.equal(result.length, 1);
  assert.equal(result[0].hymns.length, 0);
});

test('generic or unchecked headings do not establish an individual hymn attribution', () => {
  const generic = [
    { name:'Ἀπολυτίκιον', dedication:'Ἅγιος Σίλβεστρος', hymn:'unchanged', needs_review:true, rubric_checked:true },
    { name:'Ἀπολυτίκιον τοῦ Ἁγίου', dedication:'Ἅγιος Δοκιμή', hymn:'unchanged', needs_review:true, rubric_checked:true },
    { name:'Ἀπολυτίκιον τοῦ Ἁγίου Νικολάου', hymn:'unchanged', needs_review:true }
  ];
  assert.ok(cards(generic).every(card=>card.hymns.length===0));
  const explicit = [{ name:'Ἀπολυτίκιον τοῦ Ἁγίου Νικολάου', hymn:'unchanged', needs_review:true, rubric_checked:true }];
  assert.equal(cards(explicit)[0].hymns[0], 0);
});

test('multiple supported hymns share a card without merging different or compound saints', () => {
  const records = [
    { name:'Saint A', dedication:'Ἅγιος Βασίλειος ὁ Μέγας', dedication_verified:true, hymn:'one' },
    { name:'Saint A second hymn', dedication:'Ἅγιος Βασίλειος ὁ Μέγας', dedication_verified:true, hymn:'two' },
    { name:'Ἅγιος Βασίλειος καὶ ἡ ἀδελφή του', needs_review:true },
    { name:'Ἅγιος Βασίλειος ὁ Νέος' }
  ];
  const result = cards(records);
  assert.equal(result.length, 3);
  assert.deepEqual(Array.from(result[0].hymns), [0,1]);
  assert.deepEqual(Array.from(result[1].records), [2]);
  const october = cards(loadData().SAINTS_CALENDAR['10-27'].saints);
  const nestor = october.find(card=>card.label==='Ἅγιος Νέστωρ ὁ Μάρτυς');
  assert.deepEqual(Array.from(nestor.hymns), [0,5]);
  assert.equal(october.length, 5, 'Nestor has one card; both distinct Demetrius records remain');
});

test('source-backed November mappings separate saints and apodosis without rewriting hymns',()=>{
 const data=loadData().SAINTS_CALENDAR;
 const result=context.cards(data['11-25'].saints,'11-25');
 assert.equal(result.length,3);
 assert.deepEqual(Array.from(result,card=>card.kind),['saint','saint','apodosis']);
 assert.deepEqual(Array.from(result[0].hymns),[1]);
 assert.equal(result[1].hymns.length,0);
 assert.deepEqual(Array.from(result[2].hymns),[0]);
 assert.equal(context.cards(data['11-26'].saints,'11-26').length,2);
 assert.ok(context.cards(data['07-12'].saints,'07-12').some(card=>card.label.includes('Παΐσιος')&&!card.hymns.length));
 for(const key of ['11-21','11-25','11-26','11-27','07-12','02-29']){
  const represented=context.cards(data[key].saints,key).flatMap(card=>Array.from(card.records)).sort((a,b)=>a-b);
  assert.deepEqual(Array.from(represented),Array.from(data[key].saints,(_,i)=>i));
 }
});

test('Saints renders exactly one native date field and no custom calendar grid/navigation',()=>{
 const render=app.slice(app.indexOf('function renderSaintCalendar('),app.indexOf('function selectCalDay('));
 assert.equal((render.match(/type="date"/g)||[]).length,1);
 for(const obsolete of ['cal-grid','cal-year-nav','cal-month-nav','calendar-date-menu','data-calendar-day'])assert.ok(!render.includes(obsolete),obsolete);
 assert.ok(render.includes('input.showPicker()'));
 assert.ok(render.includes('catch{fallback()}'));
 assert.ok(render.includes("input.focus({preventScroll:true})"));
 const prior=execFileSync('git',['-c',`safe.directory=${root.replaceAll('\\','/')}`,'show','7ac9bea:assets/js/app.js'],{cwd:root}).toString();
 assert.equal(render,prior.slice(prior.indexOf('function renderSaintCalendar('),prior.indexOf('function selectCalDay(')));
 assert.equal(app.slice(app.indexOf('function selectCalDay('),app.indexOf('// Presentation-only grouping:')),prior.slice(prior.indexOf('function selectCalDay('),prior.indexOf('// Presentation-only grouping:')));
 const approvedCSS=execFileSync('git',['-c',`safe.directory=${root.replaceAll('\\','/')}`,'show','7ac9bea:assets/css/style.css'],{cwd:root});
 assert.equal(read('assets/css/style.css').toString().split('/* Recording view counter:')[0].trimEnd(),approvedCSS.toString().trimEnd());
});

test('annual presentation entities have unique stable identities and explicit source provenance',()=>{
 for(const [date,day] of Object.entries(loadData().SAINTS_CALENDAR)){
  const model=context.cards(day.saints,date);
  assert.equal(new Set(model.map(entry=>entry.id)).size,model.length,date);
  assert.deepEqual(Array.from(model,entry=>entry.id),Array.from(context.cards(day.saints,date),entry=>entry.id));
  for(const entry of model){
   assert.equal(entry.date,date);
   assert.ok(['saint','feast','collective','forefeast','afterfeast','apodosis','unresolved'].includes(entry.type));
   assert.ok(entry.provenance.length);
   if(entry.status==='unresolved')assert.equal(entry.hymns.length,0);
   for(const index of entry.hymns)assert.ok(day.saints[index]?.hymn);
  }
  assert.deepEqual(Array.from(model.flatMap(entry=>Array.from(entry.records)).sort((a,b)=>a-b)),Array.from(day.saints,(_,index)=>index));
 }
});

test('mandatory independent subjects are separated; generic feast evidence is never a duplicate card',()=>{
 const data=loadData().SAINTS_CALENDAR;
 for(const date of ['11-24','01-10']){
  const model=context.cards(data[date].saints,date);
  assert.equal(model.filter(entry=>entry.type==='saint').length,2,date);
  assert.equal(model.filter(entry=>entry.type==='afterfeast').length,1,date);
  assert.ok(model.every(entry=>!entry.label.startsWith('Μνήμη')&&!entry.label.startsWith('Μνήμη')&&!entry.label.startsWith('Ἑορτὴ τῆς ἡμέρας')));
  for(const entry of model.filter(entry=>entry.type==='saint')){
   assert.deepEqual(Array.from(entry.hymns),[0],'explicit OCA attribution permits the shared hymn for each bishop');
  }
 }
 const three=context.cards(data['01-30'].saints,'01-30');
 assert.equal(three.length,1);assert.equal(three[0].hymns.length,2);
 const nile=context.cards(data['11-12'].saints,'11-12');
 assert.equal(nile.filter(entry=>entry.label==='Ὅσιος Νεῖλος').length,1);
 for(let month=1;month<=12;month++)assert.ok(context.cards(data[`${String(month).padStart(2,'0')}-01`].saints,`${String(month).padStart(2,'0')}-01`).length);
});
