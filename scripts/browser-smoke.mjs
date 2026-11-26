// Local Chrome DevTools smoke comparison. All application HTTPS requests are blocked.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { spawn, execFileSync } from 'node:child_process';
import { root, baseline, original, read, structureBaseline } from '../tests/helpers.mjs';

const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
assert.ok(fs.existsSync(chromePath), 'Set CHROME_PATH to an installed Chrome executable.');
const compactReview = process.argv.includes('--compact-calendar');
const recordingReview=process.argv.includes('--recording-views');
const originalFiles = compactReview
  ? new Map(execFileSync('git', ['-c', 'safe.directory='+root.replaceAll('\\','/'), 'ls-tree', '-r', '--name-only', (process.env.REVIEW_REF||structureBaseline)], {cwd:root,encoding:'utf8'}).trim().split('\n').map(p=>[p,execFileSync('git',['-c','safe.directory='+root.replaceAll('\\','/'),'show',(process.env.REVIEW_REF||structureBaseline)+':'+p],{cwd:root,maxBuffer:5*1024*1024})]))
  : new Map(baseline.files.map(file => [file.path, original(file.path)]));
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const [, scope, ...parts] = url.pathname.split('/');
  let name = decodeURIComponent(parts.join('/')) || 'index.html';
  try {
    assert.ok(['baseline', 'current'].includes(scope));
    assert.ok(!name.split('/').includes('..'));
    if(recordingReview&&name==='view-counter-test.wav'){
      const samples=8000*45,bytes=Buffer.alloc(44+samples*2);
      bytes.write('RIFF');bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVEfmt ',8);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(8000,24);bytes.writeUInt32LE(16000,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(samples*2,40);
      res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':bytes.length});res.end(bytes);return;
    }
    const bytes = scope === 'baseline' ? originalFiles.get(name) : read(name);
    assert.ok(bytes);
    res.writeHead(200, { 'Content-Type': mime[path.extname(name)] || 'application/octet-stream',
      'Cache-Control': 'no-cache', 'Service-Worker-Allowed': '/' }); res.end(bytes);
  } catch { res.writeHead(404); res.end('Not found'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
fs.mkdirSync(path.join(root, '.local-test'), { recursive: true });
const profile = fs.mkdtempSync(path.join(root, '.local-test/chrome-'));
  const child = spawn(chromePath, ['--headless=new', '--disable-gpu', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--disable-component-update', '--disable-sync',
  '--disable-extensions', '--disable-default-apps', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
let socket;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const report = { externalRequestsBlocked: true, productionWrites: false, comparisons: [], errors: [], missingAssets: [] };
try {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; !fs.existsSync(portFile) && i < 150; i++) await pause(100);
  assert.ok(fs.existsSync(portFile), 'Chrome remote debugging did not start.');
  const [port, endpoint] = fs.readFileSync(portFile, 'utf8').trim().split('\n');
  socket = new WebSocket(`ws://127.0.0.1:${port}${endpoint}`);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve); socket.addEventListener('error', reject); });
  let id = 0; const pending = new Map();
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const entry = pending.get(message.id); if (!entry) return;
      clearTimeout(entry.timer); pending.delete(message.id);
      if (message.error) entry.reject(Error(JSON.stringify(message.error))); else entry.resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') report.errors.push(message.params.exceptionDetails.text);
    else if (message.method === 'Network.responseReceived' && message.params.response.url.startsWith(origin) && message.params.response.status >= 400) {
      report.missingAssets.push(message.params.response.url);
    }
  });
  function command(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const requestId = ++id;
      const timer = setTimeout(() => { pending.delete(requestId); reject(Error('Timeout: ' + method)); }, 20000);
      pending.set(requestId, { resolve, reject, timer });
      socket.send(JSON.stringify({ id: requestId, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }
  report.chromeVersion=(await command('Browser.getVersion')).product;
  report.baselineRef=process.env.REVIEW_REF||structureBaseline;
  const target = await command('Target.createTarget', { url: 'about:blank' });
  let { sessionId } = await command('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  let activeTargetId=target.targetId;
  const send = (method, params) => command(method, params, sessionId);
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.text + ': ' + (result.exceptionDetails.exception?.description || ''));
    return result.result.value;
  }
  async function waitFor(expression) {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expression)) return;
      await pause(100);
    }
    throw Error('Condition timed out: ' + expression);
  }
  const flows = [ ['home', 'renderHome()'], ['small', 'showSmall(false)'],
    ...[0, 1, 2, 3, 4].map(n => ['akathist-' + n, `showAkathist(${n})`]),
    ['prayer', "showPrayer('pater')"], ['calendar', 'renderSaintCalendar(2026,11,24)'],
    ['leap-day', 'renderSaintCalendar(2028,2,29)'], ['events', 'renderEvents()'],
    ['recordings', 'renderRecordings()'], ['favorites', 'renderFavorites()'] ];
  if(compactReview) flows.push(['saints-closed', 'calPickerOpen=false;renderSaintCalendar(2026,10,27)'], ['saints-open','calPickerOpen=true;renderSaintCalendar(2026,10,27)'],['hymn-page',"showSaintHymn('12-06',0)"], ['events-closed','eventView=[2026,11];eventSelected=[2026,11,5];eventPickerOpen=false;renderEvents()'], ['events-open','eventView=[2026,11];eventSelected=[2026,11,5];eventPickerOpen=true;renderEvents()'], ['events-interaction', 'eventView=[2026,11];eventSelected=[2026,11,5];eventPickerOpen=false;renderEvents();document.querySelector("#synaxis-events-toggle").click();document.querySelector("[data-event-month=\\\"1\\\"]").click();document.querySelector("[data-event-day=\\\"6\\\"]").click()']);
  function recordingFixture(id='11111111-1111-4111-8111-111111111111',total=0){
    window.__viewRequests=[];const originalFetch=window.fetch;
    window.fetch=async(url,options)=>{
      if(String(url).endsWith('/functions/v1/recording-views')){
        const body=JSON.parse(options.body);window.__viewRequests.push(body);
        return new Response(JSON.stringify(body.action==='start'?{ticket:'22222222-2222-4222-8222-222222222222',wait_ms:10000,views:total}:{counted:true,views:1}),{headers:{'Content-Type':'application/json'}});
      }
      return originalFetch(url,options);
    };
    window.SYNAXIS_RECORDINGS=[{id,title:'Νεανική Σύναξη – 19 Νοεμβρίου 2026',year:'2026-2027',date:'2026-11-19',file:location.pathname.replace('index.html','')+'view-counter-test.wav',published:true},{id:'88888888-8888-4888-8888-888888888888',title:'Δοκιμή προηγούμενου έτους',year:'2025-2026',file:location.pathname.replace('index.html','')+'view-counter-test.wav',published:true}];
    window.SynaxisRecordingViews?.configure({url:location.origin,key:'local-fixture',client:{from:()=>({select:()=>({in:async()=>({data:total?[{recording_id:id,views:total}]:[]})})})}});
    chosenRecordingsYear='2026-2027';renderRecordings();
  }
  const recordingAction='('+recordingFixture.toString()+')()';
  if(recordingReview)flows.push(['recording-counter-closed',recordingAction],['recording-counter-open',recordingAction+';document.querySelector(".synaxis-recording-details").open=true']);
  const reviewDates=process.env.REVIEW_DATES?process.env.REVIEW_DATES.split(',').map(key=>key.split('-').map(Number)):[[1,10],[11,24],[11,21],[11,25],[11,26],[11,27],[7,12],[2,29]];
  if(compactReview)for(const [m,d] of reviewDates)flows.push([`audit-${m}-${d}`,`calPickerOpen=false;renderSaintCalendar(${m===2?2028:2026},${m},${d})`]);
  const reviewDir=path.join(root,process.env.REVIEW_DIR||'docs/calendar/reviews');
  if(compactReview)fs.mkdirSync(reviewDir,{recursive:true});
  const screenshots={};
  const snapshots = {};
  for (const scope of ['baseline', 'current']) {
    await send('Page.navigate', { url: `${origin}/${scope}/index.html` });
    await waitFor(`location.pathname==='/${scope}/index.html' && document.readyState==='complete' && typeof renderHome==='function' && !document.documentElement.classList.contains('launch-pending')`);
    await pause(300);
    // Both URL scopes share one origin. Reset only this isolated test profile's
    // preferences so each comparison starts from the same state.
    await evaluate("selected.clear();save('prayer-favorites','[]');readerFont='classic';save('prayer-reader-font',readerFont);fontSize=100;save('prayer-font',100);appearance()");
    const result = {};
    for (const [name, action] of flows) {
      await evaluate(action);
      if(compactReview&&scope==='current'&&name.startsWith('audit-')){
        assert.ok(await evaluate("Boolean(document.querySelector('.compact-saints-list'))"));
        assert.equal(await evaluate("Boolean(document.querySelector('.cal-names'))"),false);
        if(name==='audit-11-25'){
          assert.equal(await evaluate("document.querySelectorAll('.compact-saint-card').length"),3);
          assert.equal(await evaluate("document.querySelectorAll('[data-saint]').length"),2);
        }
        if(name==='audit-11-21')assert.equal(await evaluate("document.querySelectorAll('[data-saint]').length"),1);
        if(name==='audit-11-26')assert.equal(await evaluate("document.querySelectorAll('.compact-saint-card').length"),2);
        if(name==='audit-7-12')assert.equal(await evaluate("document.querySelectorAll('.compact-saint-card').length"),3);
        const editorialCounts={'audit-1-2':2,'audit-1-3':3,'audit-1-4':3,'audit-1-5':4,'audit-1-7':2};
        if(editorialCounts[name])assert.equal(await evaluate("document.querySelectorAll('.compact-saint-card').length"),editorialCounts[name]);
      }
      if (name === 'calendar' || name === 'leap-day') {
        await waitFor('!calLoading');
        await evaluate('renderCalendarDayOnly()');
      }
      if(compactReview && (['saints-closed','saints-open','events-closed','events-open'].includes(name)||name.startsWith('audit-')||name.startsWith('recording-counter-'))){
        await evaluate("document.getAnimations().forEach(a=>{if(Number.isFinite(a.effect.getComputedTiming().endTime))a.finish()});window.scrollTo(0,0)");
        for(const width of [390,900]){
          if(width===390){
            // A fresh renderer at the mobile width prevents stale clipped text
            // tiles left by Chromium's repeated wide-to-narrow emulation.
            const fresh=await command('Target.createTarget',{url:'about:blank'});
            const attached=await command('Target.attachToTarget',{targetId:fresh.targetId,flatten:true});
            await command('Target.closeTarget',{targetId:activeTargetId});
            activeTargetId=fresh.targetId;sessionId=attached.sessionId;
            await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
            await send('Network.setBlockedURLs',{urls:['https://*']});
          }
          await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:false});
          // Reload at each size to avoid Chrome's stale text layers after a
          // viewport switch; no screenshot-only application styles are injected.
          await evaluate('window.__smokeOldDocument=true');
          await send('Page.navigate',{url:`${origin}/${scope}/index.html`});
          await waitFor("!window.__smokeOldDocument && document.readyState==='complete' && typeof renderHome==='function' && !document.documentElement.classList.contains('launch-pending')");
          await evaluate(action);
          if(name.startsWith('saints'))await waitFor('!calLoading');
          await evaluate('document.getAnimations().forEach(a=>{if(Number.isFinite(a.effect.getComputedTiming().endTime))a.finish()});window.scrollTo(0,0)');
          await evaluate('document.fonts.ready.then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))');
          await pause(150);
          // Discard a first capture to flush stale compositor text layers after
          // viewport changes; inspect the following fully painted frame.
          await send('Page.captureScreenshot',{format:'png'});
          await pause(200);
          const shot=await send('Page.captureScreenshot',{format:'png'});
          const filename=name+'-'+width+'-'+scope+'.png';
          fs.writeFileSync(path.join(reviewDir,filename),Buffer.from(shot.data,'base64'));
          screenshots[scope+'/'+name+'/'+width]=shot.data;
        }
        await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
      }
      result[name] = await evaluate(`(() => {
        const view = document.querySelector('#view');
        const selectors = ['.prayer-text', '.liturgical-paragraph', '.liturgical-response', '.liturgical-ornate', '.synaxis-photo', '.subpage'];
        const style = (el, pseudo) => { const s=getComputedStyle(el,pseudo); return Object.fromEntries(['fontFamily','fontSize','color','backgroundColor','lineHeight','display','float','textAlign','padding','margin','transform'].map(k=>[k,s[k]])); };
        return { text:view.textContent, prayerMarkup:[...view.querySelectorAll('.prayer-text')].map(el=>el.innerHTML), styles:selectors.map(selector=>{const el=view.querySelector(selector);return [selector,el?style(el):null,el?style(el,'::first-letter'):null];}) };
      })()`);
    }
    await evaluate("toggleFav('prayer:pater'); readerFont='ecclesiastical';save('prayer-reader-font',readerFont);adjust(10)");
    await evaluate('window.__smokeOldDocument=true');
    await send('Page.reload');
    await waitFor("!window.__smokeOldDocument && document.readyState==='complete' && typeof selected!=='undefined' && typeof readerFont!=='undefined'");
    assert.equal(await evaluate("selected.has('prayer:pater') && readerFont==='ecclesiastical' && fontSize===110"), true);
    snapshots[scope] = result;
  }
  const changedScreens=new Set(['calendar','leap-day','saints-closed','saints-open']);
  const mismatches = flows.map(([name]) => name).filter(name => !changedScreens.has(name)&&!name.startsWith('audit-')&&!name.startsWith('recording-counter-')).filter(name => !isDeepStrictEqual(snapshots.current[name], snapshots.baseline[name]));
  if (mismatches.length) fs.writeFileSync(path.join(root, '.local-test/browser-differences.json'), JSON.stringify(snapshots, null, 2));
  assert.deepEqual(mismatches, [], 'rendered Greek content and computed styles must match');
  report.comparisons = flows.map(([name]) => name).filter(name=>!changedScreens.has(name)&&!name.startsWith('audit-')&&!name.startsWith('recording-counter-'));
  if(compactReview)report.auditedDateScreenshots=flows.map(([name])=>name).filter(name=>name.startsWith('audit-'));
  if(compactReview){
    for(const name of ['events-closed','events-open'])for(const width of [390,900])assert.equal(screenshots['current/'+name+'/'+width],screenshots['baseline/'+name+'/'+width], 'Events screenshot unchanged: '+name+' '+width);
    report.eventsScreenshotsPixelIdentical=true;
    if(process.argv.includes('--preserve-calendar')){
      const names=flows.map(([name])=>name).filter(name=>name.startsWith('saints-')||name.startsWith('audit-'));
      for(const name of names)for(const width of [390,900])assert.equal(screenshots['current/'+name+'/'+width],screenshots['baseline/'+name+'/'+width],'approved Saints screenshot unchanged: '+name+' '+width);
      report.saintsScreenshotsPixelIdentical=true;
      report.saintsScreenshotPairsCompared=names.length*2;
    }
    if(screenshots['current/audit-11-25/390']){
      for(const width of [390,900])assert.equal(screenshots['current/audit-11-25/'+width],screenshots['baseline/audit-11-25/'+width],'approved November 25 screenshot unchanged: '+width);
      report.approvedNovember25ScreenshotsPixelIdentical=true;
    }
    report.screenshotDirectory=process.env.REVIEW_DIR||'docs/calendar/reviews';
    const annual=[];
    for(let month=1;month<=12;month++){
      const rows=await evaluate(`(()=>{
        const rows=[];
        for(const key of Object.keys(window.SAINTS_CALENDAR).sort().filter(key=>Number(key.slice(0,2))===${month})){
          const [m,d]=key.split('-').map(Number);renderSaintCalendar(2028,m,d);
          const model=calSaintCards(window.SAINTS_CALENDAR[key].saints,key);
          const visible=model.filter(entry=>entry.status==='identified');
          const elements=[...document.querySelectorAll('.compact-saint-card')];
          const ids=elements.map(el=>el.dataset.commemorationId);
          const buttons=[...document.querySelectorAll('[data-saint]')].map(el=>Number(el.dataset.saint)).sort((a,b)=>a-b);
          const expected=visible.flatMap(entry=>entry.hymns).sort((a,b)=>a-b);
          rows.push({date:key,cards:ids.length,unique:ids.length===new Set(ids).size,
            modelMatches:JSON.stringify(ids)===JSON.stringify(visible.map(entry=>entry.id)),
            namesMatch:JSON.stringify(elements.map(el=>el.querySelector('h4').textContent))===JSON.stringify(visible.map(entry=>entry.displayName)),
            buttonsMatch:JSON.stringify(buttons)===JSON.stringify(expected),
            greyLabelsMatch:document.querySelectorAll('.compact-saint-card .compact-saint-unavailable').length===visible.filter(entry=>!entry.hymns.length).length,
            unresolvedPreserved:document.querySelectorAll('[data-unresolved-source]').length===model.filter(entry=>entry.status==='unresolved').length,
            layoutVisible:elements.every(el=>el.getBoundingClientRect().height>0),
            nativePickerOnly:document.querySelectorAll('.cal-grid,.cal-month-nav,.cal-year-nav').length===0});
        }
        return rows;
      })()`);
      annual.push(...rows);
    }
    assert.equal(annual.length,366);
    for(const day of annual)for(const [name,result] of Object.entries(day))if(!['date','cards'].includes(name))assert.equal(result,true,day.date+' '+name);
    fs.writeFileSync(path.join(reviewDir,'rendered-presentation-audit.json'),JSON.stringify(annual,null,2)+'\n');
    report.annualRenderedDates=annual.length;
    await evaluate('calPickerOpen=false;renderSaintCalendar(2026,10,27)');
    assert.equal(await evaluate("document.querySelector('.compact-saints-list h3').textContent"),'\u1f0d\u03b3\u03b9\u03bf\u03b9 \u1f21\u03bc\u03ad\u03c1\u03b1\u03c2');
    const all=await evaluate("[...document.querySelectorAll('[data-saint-records]')].flatMap(el=>el.dataset.saintRecords.split(',').map(Number)).sort((a,b)=>a-b)");
    const length=await evaluate("window.SAINTS_CALENDAR['10-27'].saints.length");
    assert.deepEqual(all,Array.from({length},(_,i)=>i));
    for(const width of [390,900]){
      await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width===390});
      await evaluate('renderSaintCalendar(2026,11,25)');
      assert.equal(await evaluate("document.querySelectorAll('.cal-grid,.cal-year-nav,.cal-month-nav,#calendar-date-menu,[data-calendar-day]').length"),0);
      assert.equal(await evaluate("document.querySelectorAll('.compact-saints input[type=date]').length"),1);
      assert.ok(await evaluate("document.querySelector('.saints-native-date').getBoundingClientRect().height<=52"));
      await evaluate("document.querySelector('.back').focus()");
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      assert.equal(await evaluate("document.activeElement.id"),'cal-date-input');
      const oldValue=await evaluate("document.activeElement.value");
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowUp',code:'ArrowUp',windowsVirtualKeyCode:38});
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowUp',code:'ArrowUp',windowsVirtualKeyCode:38});
      assert.notEqual(await evaluate("document.activeElement.value"),oldValue);
      await evaluate("(()=>{window.__pickerCalls=0;const i=document.querySelector('#cal-date-input');const native=i.showPicker.bind(i);i.showPicker=()=>{window.__pickerCalls++;native()}})()");
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
      assert.equal(await evaluate('window.__pickerCalls'),1);
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',windowsVirtualKeyCode:27});
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',windowsVirtualKeyCode:27});
      for(const date of ['2026-11-21','2026-11-25','2026-11-26','2028-02-29']){
        const scroll=await evaluate('window.scrollY');
        await evaluate(`(()=>{const i=document.querySelector('#cal-date-input');i.value='${date}';i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
        assert.equal(await evaluate("`${calSelection.year}-${calPad(calSelection.month)}-${calPad(calSelection.day)}`"),date);
        assert.equal(await evaluate('window.scrollY'),scroll);
      }
      await evaluate("window.__savedPicker=HTMLInputElement.prototype.showPicker;HTMLInputElement.prototype.showPicker=undefined;renderSaintCalendar(2026,11,25)");
      assert.equal(await evaluate("document.querySelector('.saints-native-date').classList.contains('native-date-fallback')"),true);
      await evaluate("document.querySelector('#cal-date-input').click()");
      assert.equal(await evaluate("document.activeElement.id"),'cal-date-input');
      await evaluate("(()=>{const i=document.querySelector('#cal-date-input');i.value='2026-11-26';i.dispatchEvent(new Event('change',{bubbles:true}))})()");
      assert.equal(await evaluate("document.querySelectorAll('.compact-saint-card').length"),2);
      await evaluate("HTMLInputElement.prototype.showPicker=window.__savedPicker;renderSaintCalendar(2026,11,25);document.querySelector('#cal-date-input').showPicker=()=>{throw new DOMException('blocked','NotAllowedError')};document.querySelector('#cal-date-input').click()");
      assert.equal(await evaluate("document.querySelector('.saints-native-date').classList.contains('native-date-fallback')"),true);
    }
    report.nativeDateControl={viewports:[390,900],customGridAbsent:true,tabAndArrowKeys:true,enterCallsNativePicker:true,missingAndThrowingApiFallback:true,dateChangesWithoutScroll:true};
    await evaluate("renderSaintCalendar(2026,12,6);document.querySelector('[data-saint]').click()");
    assert.equal(await evaluate('route.page'),'saint-hymn');
    for(const index of [0,5]){
      await evaluate('renderSaintCalendar(2026,10,27);document.querySelector(".compact-saint-hymns summary").click()');
      await evaluate(`document.querySelector('[data-saint="${index}"]').click()`);
      assert.equal(await evaluate('route.index'),index);
    }
    report.saintsInteractions=true;
  }
  if(recordingReview){
    const checks=[];
    for(const width of [390,900]){
      const id=width===390?'11111111-1111-4111-8111-111111111111':'44444444-4444-4444-8444-444444444444';
      await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width===390});
      await send('Page.navigate',{url:origin+'/current/index.html'});
      await waitFor("document.readyState==='complete' && typeof renderRecordings==='function' && !document.documentElement.classList.contains('launch-pending')");
      await evaluate('('+recordingFixture.toString()+')('+JSON.stringify(id)+')');
      assert.equal(await evaluate("document.querySelector('[data-recording-view-count]').textContent"),'0');
      await evaluate("document.querySelector('.synaxis-recording-details').open=true");
      assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth"),true);
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.synaxis-recording-views')).fontSize"),'11px');
      await send('Runtime.evaluate',{expression:"(()=>{const a=document.querySelector('audio');a.muted=true;return a.play()})()",awaitPromise:true,userGesture:true});
      await pause(3100);
      assert.ok(await evaluate("document.querySelector('audio').currentTime>2"));
      assert.equal(await evaluate("__viewRequests.filter(r=>r.action==='complete').length"),0);
      await evaluate("document.querySelector('audio').pause();document.querySelector('audio').currentTime=20");
      await pause(1100);
      assert.equal(await evaluate("__viewRequests.filter(r=>r.action==='complete').length"),0);
      await send('Runtime.evaluate',{expression:"(()=>{const a=document.querySelector('audio');a.playbackRate=2;return a.play()})()",awaitPromise:true,userGesture:true});
      await pause(8100);
      await waitFor("document.querySelector('[data-recording-view-count]').textContent==='1'");
      assert.equal(await evaluate("__viewRequests.filter(r=>r.action==='complete').length"),1);
      await evaluate("document.querySelector('audio').pause();document.querySelector('.synaxis-recording-toggle').focus()");
      assert.equal(await evaluate("document.activeElement.classList.contains('synaxis-recording-toggle')"),true);
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32,text:' '});
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
      await waitFor("!document.querySelector('.synaxis-recording-details').open && document.querySelector('audio').paused");
      const shot=await send('Page.captureScreenshot',{format:'png'});
      fs.writeFileSync(path.join(reviewDir,'recording-counter-counted-'+width+'.png'),Buffer.from(shot.data,'base64'));
      await send('Page.navigate',{url:origin+'/current/index.html'});
      await waitFor("document.readyState==='complete' && typeof renderRecordings==='function' && !document.documentElement.classList.contains('launch-pending')");
      await evaluate('('+recordingFixture.toString()+')('+JSON.stringify(id)+',1)');
      await evaluate("document.querySelector('.synaxis-recording-details').open=true");
      await send('Runtime.evaluate',{expression:"(()=>{const a=document.querySelector('audio');a.muted=true;return a.play()})()",awaitPromise:true,userGesture:true});
      await pause(1200);assert.equal(await evaluate('__viewRequests.length'),0,'same-session reload does not send another ticket');
      await evaluate("document.querySelector('audio').pause();document.querySelector('[data-recording-year]').click()");
      assert.equal(await evaluate("document.querySelector('.synaxis-recording-title').textContent"),'Δοκιμή προηγούμενου έτους');
      checks.push({width,initialZero:true,actualAudioPlayback:true,pauseAndSeekExcluded:true,fastPlaybackUsesWallTime:true,countedOnce:true,reloadDeduplication:true,keyboardCollapsePauses:true,yearSwitchPreserved:true,noHorizontalOverflow:true});
    }
    report.recordingViews={syntheticFixturesOnly:true,productionRequests:false,checks};
  }
  report.preferencePersistence = true;
  await waitFor('Boolean(navigator.serviceWorker.controller)');
  report.serviceWorker = await evaluate(`navigator.serviceWorker.ready.then(r=>({script:r.active.scriptURL,scope:r.scope}))`);
  assert.ok(report.serviceWorker.script.endsWith('/current/sw.js'));
  const cacheName = read('sw.js').toString().match(/const CACHE='([^']+)'/)[1];
  const cacheState = await evaluate(`(async()=>{const c=await caches.open('${cacheName}');const missing=[];for(const u of [...document.scripts].filter(s=>s.src && new URL(s.src).origin===location.origin).map(s=>s.src).concat([...document.querySelectorAll('link[rel="stylesheet"]')].map(s=>s.href))){if(!await c.match(u))missing.push(u)}return {missing,keys:(await c.keys()).map(r=>r.url)}})()`);
  assert.deepEqual(cacheState.missing, [], 'versioned script and CSS requests have warmed the runtime cache: '+JSON.stringify(cacheState));
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await evaluate('window.__smokeOldDocument=true');
  await send('Page.reload');
  await waitFor("!window.__smokeOldDocument && document.readyState==='complete' && typeof renderHome==='function' && !document.documentElement.classList.contains('launch-pending')");
  await evaluate('showAkathist(0)');
  assert.equal(await evaluate("document.querySelectorAll('.prayer-text').length>0"), true);
  report.warmedOfflineReloadAndAkathist = true;
  assert.deepEqual(report.errors, [], 'no unhandled JavaScript exceptions');
  assert.deepEqual(report.missingAssets, [], 'no local asset HTTP failures');
  fs.writeFileSync(path.join(root, '.local-test/browser-results.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
  await command('Browser.close');
} finally {
  socket?.close();
  if (!child.killed) child.kill();
  await new Promise(resolve => server.close(resolve));
}
