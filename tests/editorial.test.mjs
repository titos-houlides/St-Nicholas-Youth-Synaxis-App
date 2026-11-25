import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import vm from 'node:vm';
import fs from 'node:fs';
import {loadData,read,loadCalendarPresentation} from './helpers.mjs';
const progress=JSON.parse(read('docs/calendar/editorial/progress.json'));
const app=read('assets/js/app.js').toString();
const data=loadData().SAINTS_CALENDAR;
const context=vm.createContext({window:{}});
loadCalendarPresentation(context);
vm.runInContext(app.slice(app.indexOf('const CAL_MAJOR_FIXED='),app.indexOf('let calSelection=')),context);
vm.runInContext(app.slice(app.indexOf('function calSaintCards('),app.indexOf('function renderCalendarDayOnly('))+';this.model=calSaintCards;this.editorial=calEditorialSubjects;',context);
test('editorial ledger preserves frozen queues, fingerprints and individually documented decisions',()=>{
 assert.equal(progress.sourceQueue.length,386);assert.equal(progress.hymnQueue.length,389);
 for(const [id,item] of Object.entries(progress.records)){
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(data[item.date].saints[item.index])).digest('hex'),item.sourceSHA256,id);
  if(item.status==='pending'){assert.equal(item.review,null);continue;}
  assert.ok(['resolved','legitimate-collective','reviewed-unresolved'].includes(item.status));
  for(const field of ['sources','decision','correction','confidence','limitation','copyright'])assert.ok(item.review[field]?.length,id+' '+field);
 }
});
test('verified editorial batches use guarded original records and preserve exactly-once source accounting',()=>{
 for(const name of fs.readdirSync('docs/calendar/editorial/batches').filter(name=>name.endsWith('.json'))){
  const batch=JSON.parse(read('docs/calendar/editorial/batches/'+name));
  for(const [key,day] of Object.entries(batch.days)){
   if(!day.subjects)continue;
   const entries=context.model(data[key].saints,key);
   assert.equal(entries.filter(entry=>entry.status==='unresolved').length,day.subjects.filter(subject=>subject.kind==='unresolved').length,key);
   assert.equal(entries.length,day.subjects.length,key);
   assert.deepEqual(Array.from(entries.flatMap(entry=>Array.from(entry.records)).sort((a,b)=>a-b)),Array.from(data[key].saints,(_,i)=>i),key);
   const altered=JSON.parse(JSON.stringify(data[key].saints));altered[0].hymn='wrong hymn';
   assert.equal(context.editorial(altered,key),null,'guard fails closed: '+key);
  }
 }
});
test('January queue is reviewed; independently named subjects retain only source-supported shared or personal hymns',()=>{
 for(const queue of [progress.sourceQueue,progress.hymnQueue])for(const id of queue.filter(id=>id.startsWith('01-'))){
  assert.ok(['resolved','legitimate-collective','reviewed-unresolved'].includes(progress.records[id].status),id);
 }
 const expected={
  '01-08':[[],[],[0]],'01-09':[[],[0]],'01-10':[[0],[0],[1]],
  '01-11':[[],[0]],'01-12':[[],[0]],'01-13':[[],[],[0],[1]],'01-14':[[0]],
  '01-16':[[0]],'01-18':[[0],[0]],'01-19':[[0]],'01-20':[[0]],
  '01-21':[[0],[1]],'01-22':[[0],[1]],'01-23':[[0],[]],'01-24':[[0]],
  '01-25':[[0]],'01-26':[[0],[0],[0],[0]],'01-27':[[0]],'01-28':[[0]],
  '01-29':[[0]],'01-31':[[0],[0]]
 };
 for(const [date,hymns] of Object.entries(expected)){
  const entries=Array.from(context.model(data[date].saints,date));
  assert.deepEqual(entries.map(entry=>Array.from(entry.hymns)),hymns,date);
  assert.equal(new Set(entries.map(entry=>entry.label)).size,entries.length,date);
 }
 const jan13=Array.from(context.model(data['01-13'].saints,'01-13'));
 assert.equal(jan13[2].type,'collective');
 assert.equal(context.model(data['01-14'].saints,'01-14')[0].type,'apodosis');
 assert.match(context.model(data['01-24'].saints,'01-24')[0].label,/Ῥωμαία/);
});

test('annual frozen work queues are individually classified, without claiming all variants are verified',()=>{
 for(const id of new Set([...progress.sourceQueue,...progress.hymnQueue])){
  const item=progress.records[id];
  assert.notEqual(item.status,'pending',id);
  assert.ok(item.review.sources.every(source=>/^https:\/\//.test(source)),id);
 }
 assert.equal(progress.counts.nextSourceRecord,null);
 assert.ok(Object.values(progress.records).some(item=>item.status==='reviewed-unresolved'),'unverified variants remain explicitly unresolved');
 for(const [date,day] of Object.entries(data)){
  const cards=Array.from(context.model(day.saints,date));
  const names=cards.map(card=>card.label.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim());
  assert.equal(new Set(names).size,cards.length,'no duplicate display identity: '+date);
 }
});

test('major feasts, independent saints and unverified variants retain specific, supported associations',()=>{
 const expected={
  '02-29':[[0]],'03-31':[[0]],'05-04':[[0]],'07-12':[[0],[0],[]],
  '08-02':[[0]],'11-09':[[0,1]],'11-21':[[0]],
  '12-04':[[],[]],'12-09':[[0],[1]],'12-10':[[0],[0],[0]],
  '12-13':[[0],[0],[0],[0],[0],[]],
  '12-17':[[0],[0],[0],[0],[1]],'12-24':[[],[0]],
  '12-26':[[0]],'12-27':[[0],[1],[2]],'12-28':[[],[1]],
  '12-29':[[0],[1],[2]],'12-30':[[],[],[0]],'12-31':[[],[0]]
 };
 for(const [date,hymns] of Object.entries(expected))assert.deepEqual(Array.from(context.model(data[date].saints,date),entry=>Array.from(entry.hymns)),hymns,date);
 const nov25=context.model(data['11-25'].saints,'11-25');
 assert.deepEqual(Array.from(nov25,entry=>Array.from(entry.hymns)),[[1],[],[0]],'approved November 25 cards preserved');
 assert.equal(context.model(data['12-31'].saints,'12-31')[1].type,'apodosis');
});
