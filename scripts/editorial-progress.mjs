import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {root,loadData,loadCalendarPresentation} from '../tests/helpers.mjs';
const dir='docs/calendar/editorial';fs.mkdirSync(dir,{recursive:true});
const file=path.join(dir,'progress.json');
const data=loadData().SAINTS_CALENDAR;
const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
let progress;
if(fs.existsSync(file))progress=JSON.parse(fs.readFileSync(file));
else{
 const audit=JSON.parse(execFileSync('git',['-c',`safe.directory=${root.replaceAll('\\','/')}`,'show','d731422:docs/reviews/compact-saints-calendar/presentation-audit.json'],{cwd:root,maxBuffer:8*1024*1024}));
 const sourceQueue=audit.days.flatMap(day=>day.entries.filter(entry=>entry.status==='unresolved').flatMap(entry=>entry.records.map(index=>`${day.date}:${index}`)));
 const hymnQueue=audit.days.flatMap(day=>day.unlinkedHymns.map(row=>`${day.date}:${row.index}`));
 const ids=[...new Set([...sourceQueue,...hymnQueue])].sort();
 progress={schemaVersion:1,queueBaselineCommit:'d731422',sourceQueue,hymnQueue,records:Object.fromEntries(ids.map(id=>{
  const [date,n]=id.split(':');const index=Number(n),row=data[date].saints[index];
  return [id,{date,index,sourceSHA256:digest(row),originalSource:row.source,sourceFile:row.source_file||'',status:'pending',review:null}];
 })),batches:[]};
}
for(const [id,item] of Object.entries(progress.records))if(digest(data[item.date].saints[item.index])!==item.sourceSHA256)throw Error('Source changed: '+id);
const batchDir=path.join(dir,'batches');fs.mkdirSync(batchDir,{recursive:true});
const files=fs.readdirSync(batchDir).filter(name=>name.endsWith('.json')).sort();
for(const name of files){
 const batch=JSON.parse(fs.readFileSync(path.join(batchDir,name)));
 for(const [date,day] of Object.entries(batch.days))for(const review of day.reviews){
  const id=`${date}:${review.index}`;
  if(!progress.records[id]){const row=data[date].saints[review.index];progress.records[id]={date,index:review.index,sourceSHA256:digest(row),originalSource:row.source,sourceFile:row.source_file||'',outsideInitialQueue:true};}
  progress.records[id].status=review.status;
  progress.records[id].review={...review,batch:batch.id,sources:day.sources,copyright:day.copyright};
 }
 progress.batches=progress.batches.filter(item=>item.id!==batch.id);
 progress.batches.push({id:batch.id,file:path.join(batchDir,name).replaceAll('\\','/'),status:batch.status,validation:batch.validation||null,dates:Object.keys(batch.days),reviewedRows:Object.values(batch.days).reduce((n,day)=>n+day.reviews.length,0)});
}
const counts=queue=>({total:queue.length,pending:queue.filter(id=>progress.records[id].status==='pending').length,resolved:queue.filter(id=>['resolved','legitimate-collective'].includes(progress.records[id].status)).length,reviewedUnresolved:queue.filter(id=>progress.records[id].status==='reviewed-unresolved').length});
const pending=progress.sourceQueue.filter(id=>progress.records[id].status==='pending').sort();
progress.counts={sourceQueue:counts(progress.sourceQueue),hymnQueue:counts(progress.hymnQueue),nextSourceRecord:pending[0]||null,reviewedOutsideInitialQueue:Object.values(progress.records).filter(row=>row.outsideInitialQueue&&row.status!=='pending').length};
fs.writeFileSync(file,JSON.stringify(progress,null,2)+'\n');
// Runtime mappings have one canonical owner. Batch subjects are retained audit
// snapshots; they are never compiled into app.js or used by the application.
const snapshots={};
for(const name of files){const batch=JSON.parse(fs.readFileSync(path.join(batchDir,name)));for(const [date,day] of Object.entries(batch.days))if(day.subjects){
 snapshots[date]=day.subjects;
}}
const editorial=loadCalendarPresentation(vm.createContext({window:{}}));
for(const [date,subjects] of Object.entries(snapshots)){
 const current=editorial.days[date];
 const guards=data[date].saints.map(row=>({sourceFile:row.source_file||'',incipit:(row.hymn||'').slice(0,48),tone:row.tone||''}));
 if(!current||JSON.stringify(current.guards)!==JSON.stringify(guards)||JSON.stringify(current.subjects)!==JSON.stringify(subjects))throw Error('Canonical runtime mapping differs from the latest evidence snapshot: '+date);
}
console.log(JSON.stringify(progress.counts,null,2));
