import fs from 'node:fs';
import vm from 'node:vm';
import {read,loadData,loadCalendarPresentation} from '../tests/helpers.mjs';
const app=read('assets/js/app.js').toString();
const context=vm.createContext({window:{}});
loadCalendarPresentation(context);
vm.runInContext(app.slice(app.indexOf('const CAL_MAJOR_FIXED='),app.indexOf('let calSelection=')),context);
vm.runInContext(app.slice(app.indexOf('function calSaintCards('),app.indexOf('function renderCalendarDayOnly('))+';this.cards=calSaintCards;',context);
const data=loadData().SAINTS_CALENDAR;
const days=Object.entries(data).map(([date,day])=>{
 const cards=context.cards(day.saints,date);
 return {date,source:day.source,commemoration:day.commemoration||'',
  records:day.saints.length,cards:cards.map(c=>({label:c.label,kind:c.kind||'not-independently-classified',records:Array.from(c.records),hymns:Array.from(c.hymns)})),
  unavailableCards:cards.filter(c=>!c.hymns.length).length,
  sourceReviewFlags:day.saints.filter(s=>s.needs_review).length,
  unresolvedCombinedCandidates:cards.filter(c=>c.status==='unresolved').flatMap(c=>c.provenance.map(p=>p.originalDedication||p.originalName).filter(Boolean)),
  unsupportedHymnLinks:day.saints.map((s,i)=>s.hymn&&!cards.some(c=>c.hymns.includes(i))?i:null).filter(i=>i!==null)};
});
const fixedContext=vm.createContext({window:{}});
loadCalendarPresentation(fixedContext);
vm.runInContext(app.slice(app.indexOf('const CAL_MAJOR_FIXED='),app.indexOf('let calSelection='))+';this.fixed=CAL_MAJOR_FIXED;',fixedContext);
const fixedAudit=Object.entries(fixedContext.fixed).map(([date,label])=>({date,label,available:days.find(d=>d.date===date)?.cards.some(c=>c.hymns.length)||false}));
const report={scope:'366-key source and presentation audit, not an independently verified annual Synaxarion',
 correctedDates:['07-12','11-25','11-26'],
 totals:{days:days.length,records:days.reduce((n,d)=>n+d.records,0),cards:days.reduce((n,d)=>n+d.cards.length,0),
 unavailableCards:days.reduce((n,d)=>n+d.unavailableCards,0),combinedCandidateDays:days.filter(d=>d.unresolvedCombinedCandidates.length).length,
 unlinkedHymnRecords:days.reduce((n,d)=>n+d.unsupportedHymnLinks.length,0)},fixedAudit,days};
fs.writeFileSync('docs/calendar/reviews/annual-coverage.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report.totals,null,2));
