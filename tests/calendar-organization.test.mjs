import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {root,read,loadData,loadCalendarPresentation} from './helpers.mjs';

const approvedRef='54a5a16';
const previous=file=>execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),'show',approvedRef+':'+file],{cwd:root,maxBuffer:5*1024*1024});
const before=previous('assets/js/app.js').toString(),after=read('assets/js/app.js').toString();
const between=(text,start,end)=>{const a=text.indexOf(start);assert.ok(a>=0,start);const b=text.indexOf(end,a+start.length);assert.ok(b>=0,end);return text.slice(a+start.length,b);};
const plain=value=>JSON.parse(JSON.stringify(value));
const priorValue=expression=>plain(vm.runInNewContext('('+expression+')'));
const context=vm.createContext({window:{}}),current=loadCalendarPresentation(context);

test('calendar data is relocated verbatim from the approved app, with one runtime mapping owner',()=>{
 const expressions={monthNames:between(before,'const CAL_MONTHS=',';\n'),weekdays:between(before,'const CAL_WEEKDAYS=',';\n'),majorFixed:between(before,'const CAL_MAJOR_FIXED=',';\nlet calSelection='),movableFeasts:between(before,' const mov=',';\n mov.forEach'),namedayURLs:between(before,'const CAL_NAMEDAYS_URLS=',';\nconst CAL_MOVING_URLS='),movingNamedayURLs:between(before,'const CAL_MOVING_URLS=',';\nasync function calDownloadJSON'),displayAliases:between(before,' const relationships=',';\n const source='),headingAliases:between(before,' const aliases=',';\n const cards=[];'),genericHeadingWords:between(before,'  const generic=new Set(',');\n  const namedHeading='),days:between(before.slice(before.indexOf('// BEGIN GENERATED EDITORIAL DECISIONS')),' const days=',';\n const day=days[key]')};
 for(const [key,expression] of Object.entries(expressions)){
  const expected=priorValue(expression);
  if(key==='days')expected['11-26']={guards:loadData().SAINTS_CALENDAR['11-26'].saints.map(row=>({sourceFile:row.source_file||'',incipit:(row.hymn||'').slice(0,48),tone:row.tone||''})),subjects:priorValue(between(before,' const curated=',';\n const checked=curated[key]'))['11-26']};
  assert.deepEqual(plain(current[key]),plain(expected),key);
 }
 assert.ok(!after.includes('GENERATED EDITORIAL DECISIONS'));
 for(const obsolete of ['const subjects={','const curated={','const relationships={'])assert.ok(!after.includes(obsolete),obsolete);
 assert.ok(!fs.existsSync('docs/editorial'));
 assert.ok(!fs.existsSync('docs/reviews/compact-saints-calendar'));
});

test('all 366 approved presentation models remain identical after extracting their data',()=>{
 function model(source,editorial){
  const scope=vm.createContext({window:{}});if(editorial)loadCalendarPresentation(scope);
  vm.runInContext(source.slice(source.indexOf('const CAL_MAJOR_FIXED='),source.indexOf('let calSelection=')),scope);
  vm.runInContext(source.slice(source.indexOf('function calSaintCards('),source.indexOf('function renderCalendarDayOnly('))+';this.model=calSaintCards;',scope);
  return scope.model;
 }
 const originalModel=model(before,false),currentModel=model(after,true),data=loadData().SAINTS_CALENDAR;
 assert.equal(Object.keys(data).length,366);
 for(const [date,day] of Object.entries(data))assert.deepEqual(plain(currentModel(day.saints,date)),plain(originalModel(day.saints,date)),date);
});

test('four source layers, styles, native control and card markup retain approved bytes',()=>{
 for(const name of ['saints.js','saints-additional.js','saints-bulk.js','saints-rubrics.js'])assert.deepEqual(read('assets/js/data/calendar/'+name),previous('assets/js/data/calendar/'+name),name);
 assert.equal(read('assets/css/style.css').toString().split('/* Recording view counter:')[0].trimEnd(),previous('assets/css/style.css').toString().trimEnd());
 for(const [start,end] of [['function renderSaintCalendar(','// Presentation-only grouping:'],['function renderCalendarDayOnly(','function showSaintHymn(']]){
  assert.equal(before.slice(before.indexOf(start),before.indexOf(end)),after.slice(after.indexOf(start),after.indexOf(end)),start);
 }
});

test('HTML and service worker change only to load and precache the calendar data script',()=>{
 const line='<script src="assets/js/data/calendar/saints-editorial.js"></script>\n';
 assert.equal(read('index.html').toString().replace(line,'').replace('<script src="assets/js/recordings/recording-views.js"></script>\n',''),previous('index.html').toString());
 const old="'./assets/js/data/calendar/saints-rubrics.js',";
 const withoutCacheVersion=text=>text.replace(/^const CACHE='[^']+';/,"const CACHE='<release-version>';");
 assert.equal(withoutCacheVersion(read('sw.js').toString().replace("'./assets/js/recordings/recording-views.js',",'')),withoutCacheVersion(previous('sw.js').toString().replace(old,old+"'./assets/js/data/calendar/saints-editorial.js',")));
});
