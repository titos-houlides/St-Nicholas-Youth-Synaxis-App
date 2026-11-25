import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {read} from './helpers.mjs';
import {createHandler} from '../supabase/functions/recording-views/handler.mjs';
const id='11111111-1111-4111-8111-111111111111',ticket='22222222-2222-4222-8222-222222222222',nonce='33333333-3333-4333-8333-333333333333';
const settle=async()=>{await new Promise(resolve=>setImmediate(resolve))};
function browser(shared={cookies:new Map(),storage:new Map()},options={}){
 let clock=100000;const requests=[],timers=new Map();let next=0;
 class Audio extends EventTarget{paused=true;seeking=false;readyState=4;currentTime=0;playbackRate=1;isConnected=true;}
 const audio=new Audio(),number={textContent:'0'},slot={querySelector:()=>number,setAttribute(){}};
 const card={dataset:{recordingId:id,recordingPublic:options.draft?'false':'true'},querySelector:()=>audio};
 const root={querySelectorAll:()=>[card]},document={getElementById:()=>root,querySelectorAll:()=>[slot]};
 Object.defineProperty(document,'cookie',{get:()=>[...shared.cookies].map(([k,v])=>k+'='+v).join('; '),set(value){if(!options.blocked){const [entry]=value.split(';');const at=entry.indexOf('=');shared.cookies.set(entry.slice(0,at),entry.slice(at+1));}}});
 const events={},window={addEventListener:(name,fn)=>events[name]=fn};
 const ctx=vm.createContext({window,document,location:{protocol:'https:',hostname:'example.test'},navigator:{onLine:!options.offline},crypto,performance:{now:()=>clock},Date:{now:()=>clock},Intl,AbortController,
  sessionStorage:{getItem:k=>shared.storage.get(k)||null,setItem(k,v){if(options.blocked)throw Error('blocked');shared.storage.set(k,v)},removeItem:k=>shared.storage.delete(k)},
  setTimeout:(fn,ms)=>{timers.set(++next,{fn,ms});return next},clearTimeout:n=>timers.delete(n),setInterval:()=>++next,clearInterval(){},
  fetch:async(_url,request)=>{const body=JSON.parse(request.body);requests.push(body);if(options.failure)throw Error('offline');return {ok:true,json:async()=>body.action==='start'?{ticket,wait_ms:0,views:0}:{counted:true,views:7}};}});
 vm.runInContext(read('assets/js/recordings/recording-views.js').toString(),ctx);
 const client={from:()=>({select:()=>({in:async()=>options.readFailure?{error:Error('unavailable')}:{data:options.total?[{recording_id:id,views:options.total}]:[]}})})};
 ctx.window.SynaxisRecordingViews.configure({client,url:'https://db.example',key:'public-test-key'});
 return {audio,number,requests,shared,ctx,events,timers,
  play(){audio.paused=false;audio.dispatchEvent(new Event('playing'))},
  pause(){audio.paused=true;audio.dispatchEvent(new Event('pause'))},
  advance(seconds,media=seconds*audio.playbackRate){clock+=seconds*1000;audio.currentTime+=media;audio.dispatchEvent(new Event('timeupdate'))},
  seek(seconds){audio.seeking=true;audio.currentTime+=seconds;audio.dispatchEvent(new Event('seeking'));audio.seeking=false;audio.dispatchEvent(new Event('seeked'))}};
}
test('no view before ten seconds; pauses and seek jumps earn no playback credit',async()=>{
 const b=browser();b.play();await settle();b.advance(4);b.pause();b.advance(100,0);b.play();b.seek(900);b.advance(5.9);await settle();
 assert.equal(b.requests.filter(r=>r.action==='complete').length,0);b.advance(.2);await settle();
 assert.equal(b.requests.filter(r=>r.action==='complete').length,1);assert.equal(b.number.textContent,'7');
 b.advance(100);b.pause();b.play();b.advance(20);await settle();assert.equal(b.requests.filter(r=>r.action==='complete').length,1);
});
test('fast playback, buffering and repeated timeupdate events cannot inflate elapsed listening time',async()=>{
 const b=browser();b.audio.playbackRate=2;b.play();await settle();b.advance(5,10);b.advance(30,0);b.audio.dispatchEvent(new Event('waiting'));b.advance(30,100);b.play();b.advance(4.9,9.8);await settle();
 assert.equal(b.requests.filter(r=>r.action==='complete').length,0);b.advance(.2,.4);await settle();assert.equal(b.requests.filter(r=>r.action==='complete').length,1);
});
test('the same browser session is deduplicated after reload and in another tab',async()=>{
 const first=browser();first.play();await settle();first.advance(10.1);await settle();assert.equal(first.number.textContent,'7');
 const reload=browser(first.shared);reload.play();await settle();reload.advance(12);await settle();assert.equal(reload.requests.length,0);
 const otherTab=browser({cookies:first.shared.cookies,storage:new Map()});otherTab.play();await settle();otherTab.advance(12);await settle();assert.equal(otherTab.requests.length,0);
});
test('drafts, blocked storage and offline playback remain functional without counting',async()=>{
 for(const options of [{draft:true},{blocked:true},{offline:true}]){const b=browser(undefined,options);b.play();b.advance(12);await settle();assert.equal(b.requests.length,0);assert.equal(b.audio.paused,false);assert.equal(b.number.textContent,'0');}
});
test('network failures never invent a count and a reconnect can redeem a qualified play',async()=>{
 const b=browser(undefined,{offline:true});b.play();b.advance(12);await settle();assert.equal(b.number.textContent,'0');
 b.ctx.navigator.onLine=true;b.events.online();await settle();assert.equal(b.number.textContent,'7');
 const failed=browser(undefined,{failure:true,readFailure:true});failed.play();await settle();failed.advance(12);await settle();assert.equal(failed.number.textContent,'0');assert.equal(failed.audio.paused,false);
});
test('published aggregate totals are fetched once and zero remains the honest missing-data default',async()=>{
 const b=browser(undefined,{total:128});await settle();assert.equal(b.number.textContent,'128');const zero=browser();await settle();assert.equal(zero.number.textContent,'0');
});
const origin='https://app.example';
function endpoint(result={status:'ok',counted:true,views:1}){
 const calls=[];const handler=createHandler({url:'https://db.example',serviceKey:'server-only-test-value',hashSecret:'test-only-hmac-material-at-least-32-characters',allowedOrigins:[origin],fetchImpl:async(url,options)=>{calls.push({url,...options});return new Response(JSON.stringify(result));}});
 return {handler,calls};
}
const request=(body,extra={})=>new Request('https://edge.example',{method:'POST',headers:{origin,'content-type':'application/json',...extra},body:JSON.stringify(body)});
test('Edge Function hashes the anonymous session, generates tickets, and never accepts a caller total',async()=>{
 const {handler,calls}=endpoint({status:'ok',counted:false,views:0,ticket,wait_ms:10000});
 const response=await handler(request({action:'start',recordingId:id,session:nonce}));assert.equal(response.status,200);
 const sent=JSON.parse(calls[0].body);assert.match(sent.p_session_hash,/^[0-9a-f]{64}$/);assert.ok(!calls[0].body.includes(nonce));assert.notEqual(sent.p_ticket,ticket);
 assert.equal((await handler(request({action:'start',recordingId:id,session:nonce,views:999}))).status,400);assert.equal(calls.length,1);
 assert.ok(!JSON.stringify(await response.json()).includes('server-only'));
});
test('unapproved origins, malformed IDs, oversized payloads and unknown methods are rejected',async()=>{
 const {handler,calls}=endpoint();assert.equal((await handler(request({action:'start',recordingId:id,session:nonce},{origin:'https://evil.example'}))).status,403);
 assert.equal((await handler(request({action:'start',recordingId:'title-or-array-position',session:nonce}))).status,400);
 assert.equal((await handler(request({action:'start',recordingId:id,session:nonce,large:'a'.repeat(2000)}))).status,400);
 assert.equal((await handler(new Request('https://edge.example',{headers:{origin}}))).status,405);
 assert.equal(calls.length,0);
});
test('Edge failures and rate limits are bounded; secrets never appear in responses',async()=>{
 for(const [status,code] of [['rate_limited',429],['too_early',425],['not_found',404],['expired',409]]){const {handler}=endpoint({status});assert.equal((await handler(request({action:'complete',recordingId:id,session:nonce,ticket}))).status,code);}
 const unavailable=createHandler({allowedOrigins:[origin]});assert.equal((await unavailable(request({action:'start',recordingId:id,session:nonce}))).status,503);
 const {handler}=endpoint();const preflight=await handler(new Request('https://edge.example',{method:'OPTIONS',headers:{origin}}));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
});
test('a stalled download does not discard audio that continues from its buffer',async()=>{
 const b=browser();b.play();await settle();b.advance(4);b.audio.dispatchEvent(new Event('stalled'));b.advance(6.1);await settle();assert.equal(b.number.textContent,'7');
});

test('structured or caller-chosen identity/ticket values fail closed',async()=>{
 const {handler,calls}=endpoint();
 for(const body of [{action:'start',recordingId:[id],session:nonce},{action:'start',recordingId:id,session:[nonce]},{action:'complete',recordingId:id,session:nonce,ticket:[ticket]},{action:'start',recordingId:id,session:nonce,ticket}])assert.equal((await handler(request(body))).status,400);
 assert.equal(calls.length,0);
});
