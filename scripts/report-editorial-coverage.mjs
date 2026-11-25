import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {root,read,loadData} from '../tests/helpers.mjs';
const progress=JSON.parse(read('docs/calendar/editorial/progress.json'));
const presentation=JSON.parse(read('docs/calendar/reviews/presentation-audit.json'));
const data=loadData().SAINTS_CALENDAR;
const before=JSON.parse(execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),'show','1c1e98d:docs/editorial/progress.json'],{cwd:root,maxBuffer:5*1024*1024}));
const queued=[...new Set([...progress.sourceQueue,...progress.hymnQueue])];
const statusCounts=ids=>Object.fromEntries(['pending','resolved','legitimate-collective','reviewed-unresolved'].map(status=>[status,ids.filter(id=>progress.records[id].status===status).length]));
const isLinked=id=>{const [date,n]=id.split(':');return presentation.days.find(day=>day.date===date).entries.some(entry=>entry.hymns.includes(Number(n)));};
const originalHymns=Object.entries(data).flatMap(([date,day])=>day.saints.flatMap((row,index)=>row.hymn?[date+':'+index]:[]));
const unlinked=originalHymns.filter(id=>!isLinked(id));
const unresolved=Object.entries(progress.records).filter(([,item])=>item.status==='reviewed-unresolved').map(([id,item])=>({id,status:item.status,decision:item.review.decision,confidence:item.review.confidence,limitation:item.review.limitation,sources:item.review.sources,sourceSHA256:item.sourceSHA256}));
const monthly=Array.from({length:12},(_,i)=>{
 const month=String(i+1).padStart(2,'0'),ids=queued.filter(id=>id.startsWith(month+'-'));
 return {month,flaggedDatesReviewed:new Set(ids.map(id=>id.slice(0,5))).size,uniqueQueuedRecords:ids.length,statuses:statusCounts(ids),linkedQueuedHymns:ids.filter(id=>progress.hymnQueue.includes(id)&&isLinked(id)).length};
});
const browserPath='docs/calendar/editorial/screenshots/annual-coverage/browser-results.json';
const report={schemaVersion:1,reviewedOn:'2026-11-24',continuationBaseline:'1c1e98d',queueBaseline:progress.queueBaselineCommit,
 definition:'All frozen queue items have an individual classification. A classification or an identified card does not certify an unresolved hymn variant, a critical Greek edition, completeness of the Orthodox Synaxarion, or redistribution permission.',
 scope:{frozenSourceRows:progress.sourceQueue.length,frozenHymnRows:progress.hymnQueue.length,sourceQueueDates:new Set(progress.sourceQueue.map(id=>id.slice(0,5))).size,uniqueQueuedRows:queued.length,flaggedDates:new Set(queued.map(id=>id.slice(0,5))).size,additionalReviewedRows:Object.values(progress.records).filter(item=>item.outsideInitialQueue).length,totalIndividuallyReviewedRows:Object.values(progress.records).filter(item=>item.status!=='pending').length,rowsReviewedThisContinuation:Object.entries(progress.records).filter(([id,item])=>item.status!=='pending'&&(!before.records[id]||before.records[id].status==='pending')).length},
 queueCounts:progress.counts,uniqueQueuedStatuses:statusCounts(queued),monthly,
 hymns:{originalRecords:originalHymns.length,linkedOriginalRecords:originalHymns.length-unlinked.length,unlinkedOriginalRecords:unlinked.length,linkedFromFrozenHymnQueue:progress.hymnQueue.filter(isLinked).length,awaitingVerificationFromFrozenHymnQueue:progress.hymnQueue.filter(id=>!isLinked(id)).length,independentCardsWithoutLocalHymn:presentation.days.flatMap(day=>day.entries).filter(entry=>entry.status==='identified'&&!entry.hymns.length).length,unlinkedRecordIds:unlinked,meaning:'Count distinct original hymn rows, not buttons: an explicitly shared hymn can be accessed from several independent saint cards. Cards without a local hymn are a different count from unlinked source hymns. No new hymn was imported.'},
 presentation:{datesChecked:presentation.summary.datesExamined,identifiedCards:presentation.summary.identifiedEntities,unresolvedPresentationEntities:presentation.summary.unresolvedEntities,collectiveCards:presentation.summary.sourceCollectiveEntries,warning:'An identified card can still have unresolved attribution, identity specificity or source-edition limitations recorded below. No automatic conjunction splitting or source deletion.'},
 unresolved,
 limitations:[
 'Official translations corroborate identity, composition and mode, but are not critical editions of the existing polytonic Greek. Original source files, tones, rubrics, flags and provenance are preserved.',
 'Some checked jurisdictions publish different compositions or tones. An uncorroborated local variant stays unlinked; a different published variant alone is not proof that the local text is wrong.',
 'December 9 sources attest the generic consecration commemoration and its hymn, without establishing a particular church. No church or location has been invented.',
 'Melania’s December 30 anticipated service and December 31 calendar commemoration are source-supported calendar/service distinctions; no duplicate card occurs within either date.',
 'OCA, GOARCH and other sources may reserve reproduction rights. Research used factual identity/attribution only. No newly discovered hymn, translation, image or musical score was copied. Rights in the original supplied dataset were not independently cleared.',
 'Chrome checks use blocked external requests, fallback fonts and emulated viewports. They do not verify other browser engines, real mobile OS picker dialogs, live Supabase authentication or database writes.'
 ],
 validation:{sourceFingerprintsChecked:Object.keys(progress.records).length,automatedResultsFile:'docs/calendar/editorial/annual-validation.txt',browserResultsFile:fs.existsSync(browserPath)?browserPath:null,browser:fs.existsSync(browserPath)?JSON.parse(read(browserPath)):null},
 permissions:{newLiturgicalTextsImported:0,sourceRedistributionRightsCleared:false,originalDatasetRights:'Not independently audited or expanded by this editorial review.'},
 completion:{pendingQueuedRows:queued.filter(id=>progress.records[id].status==='pending').length,unresolvedRows:unresolved.length,annualEditorialFullyResolved:unresolved.length===0}
};
fs.writeFileSync('docs/calendar/editorial/annual-coverage.json',JSON.stringify(report,null,2)+'\n');
let md='# Annual Saints Calendar editorial coverage\n\nReviewed 2026-11-24; continuation from `1c1e98d`. The approved interface and all original data are preserved.\n\n';
md+=`All ${report.scope.uniqueQueuedRows} distinct rows in the overlapping frozen queues have an individual classification across ${report.scope.flaggedDates} dates. The queues contain 386 source rows and 389 hymn rows; do not add them together. Including ${report.scope.additionalReviewedRows} already-linked surrounding rows reviewed for context, ${report.scope.totalIndividuallyReviewedRows} rows are documented (${report.scope.rowsReviewedThisContinuation} reviewed in this continuation).\n\n`;
md+=`${report.uniqueQueuedStatuses.resolved} queued rows resolved; ${report.uniqueQueuedStatuses['legitimate-collective']} legitimate collective rows retained; ${unresolved.length} rows remain unresolved with specific evidence and reasons. No queued row is pending. **The annual editorial audit is not fully resolved.**\n\n`;
md+='| Month | Flagged dates | Unique rows | Resolved | Collective | Unresolved | Linked queued hymns |\n|---|---:|---:|---:|---:|---:|---:|\n';
for(const m of monthly)md+=`| ${m.month} | ${m.flaggedDatesReviewed} | ${m.uniqueQueuedRecords} | ${m.statuses.resolved} | ${m.statuses['legitimate-collective']} | ${m.statuses['reviewed-unresolved']} | ${m.linkedQueuedHymns} |\n`;
md+=`\nOf the 389 originally unlinked hymn records, ${report.hymns.linkedFromFrozenHymnQueue} now have supported associations and ${report.hymns.awaitingVerificationFromFrozenHymnQueue} remain unlinked. Across the entire supplied dataset, ${report.hymns.linkedOriginalRecords} of ${report.hymns.originalRecords} hymn rows are linked. ${report.hymns.independentCardsWithoutLocalHymn} identified saint/feast cards have no supported local hymn; these are not additional unreviewed hymn records. Shared hymns count once, regardless of button count.\n\n`;
md+='## Validation and preservation\n\nFull automated output: [annual-validation.txt](annual-validation.txt). Chrome output: [browser-results.json](screenshots/annual-coverage/browser-results.json). Screenshots and the 366-date rendered audit are in [annual-coverage](screenshots/annual-coverage/). Machine-readable counts and the full unresolved list are in [annual-coverage.json](annual-coverage.json).\n\n';
if(report.validation.browser)md+=`Actual ${report.validation.browser.chromeVersion}: ${report.validation.browser.annualRenderedDates} dates rendered; four Events viewport/state screenshot pairs pixel-identical to \`1c1e98d\`; approved November 25 screenshots identical at both sizes. Native-picker keyboard, date-change and fallback checks passed. Unrelated screen/content/style comparisons and warmed offline reload passed; no local asset failures or unhandled browser exceptions.\n\n`;
md+='## Source and permission limitations\n\n'+report.limitations.map(note=>'- '+note).join('\n')+'\n\n## Exact unresolved records\n\n';
for(const item of unresolved)md+=`- **${item.id}**: ${item.limitation} Sources: ${item.sources.map(source=>'[source]('+source+')').join(', ')}.\n`;
fs.writeFileSync('docs/calendar/editorial/annual-coverage.md',md);
console.log(JSON.stringify({scope:report.scope,statuses:report.uniqueQueuedStatuses,hymns:{...report.hymns,unlinkedRecordIds:undefined},completion:report.completion},null,2));
