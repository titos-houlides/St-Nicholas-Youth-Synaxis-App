import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {read} from './helpers.mjs';
const modulePath=process.env.SYNAXIS_PGLITE_MODULE;
test('prepared migration enforces permissions, timing, idempotency and quotas in isolated PostgreSQL',{skip:!modulePath?'Set SYNAXIS_PGLITE_MODULE for the optional local PostgreSQL engine.':false},async t=>{
 const {PGlite}=await import(pathToFileURL(modulePath));const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
   create table public.synaxis_recordings(id uuid primary key,published boolean not null);
   insert into public.synaxis_recordings values('11111111-1111-4111-8111-111111111111',true),('22222222-2222-4222-8222-222222222222',false);
   grant select on public.synaxis_recordings to anon,authenticated,service_role;
   alter table public.synaxis_recordings enable row level security;
   create policy published on public.synaxis_recordings for select to anon,authenticated using(published);`);
  const migration=fs.readdirSync('supabase/migrations').find(name=>name.endsWith('_recording_views.sql'));
  await db.exec(read('supabase/migrations/'+migration).toString());
  const id='11111111-1111-4111-8111-111111111111',draft='22222222-2222-4222-8222-222222222222',ticket='33333333-3333-4333-8333-333333333333';
  const hash=n=>n.toString(16).padStart(64,'0');
  const rpc=async(action='start',session=hash(1),recording=id,ticketId=ticket)=>(await db.query('select public.synaxis_recording_view($1,$2::uuid,$3,$4::uuid) as result',[action,recording,session,ticketId])).rows[0].result;
  const reset=()=>db.exec('reset role;truncate public.synaxis_recording_views,synaxis_view_private.attempts,synaxis_view_private.rate_windows;');
  const age=()=>db.exec("update synaxis_view_private.attempts set started_at=clock_timestamp()-interval '11 seconds';");
  await t.test('starts at zero; anonymous and authenticated users can only read published aggregates',async()=>{
   assert.equal((await db.query('select count(*)::int as n from public.synaxis_recording_views')).rows[0].n,0);
   await db.exec(`insert into public.synaxis_recording_views values('${id}',7),('${draft}',9);`);
   for(const role of ['anon','authenticated']){await db.exec('set role '+role);const rows=(await db.query('select * from public.synaxis_recording_views')).rows;assert.equal(rows.length,1);assert.equal(rows[0].recording_id,id);
    for(const sql of [`update public.synaxis_recording_views set views=999`,`insert into public.synaxis_recording_views values('${id}',999)`,`delete from public.synaxis_recording_views`,'select * from synaxis_view_private.attempts'])await assert.rejects(db.exec(sql),/permission denied/);
    await assert.rejects(rpc(),/permission denied/);await db.exec('reset role');}
  });
  await t.test('server refuses completion before ten seconds, then increments exactly once',async()=>{
   await reset();const start=await rpc();assert.equal(start.counted,false);assert.ok(start.wait_ms>0);assert.equal((await rpc('complete')).status,'too_early');await age();
   assert.equal((await rpc('complete')).views,1);
   const replies=await Promise.all(Array.from({length:6},()=>rpc('complete')));assert.ok(replies.every(reply=>reply.views===1));
   assert.equal((await rpc()).counted,true);await rpc('start',hash(2));await age();assert.equal((await rpc('complete',hash(2))).views,2);
  });
  await t.test('service role can count; unpublished IDs and forged/expired tickets cannot',async()=>{
   await reset();await db.exec('set role service_role');assert.equal((await rpc('start',hash(1),draft)).status,'not_found');assert.equal((await rpc('start',hash(1),'99999999-9999-4999-8999-999999999999')).status,'not_found');
   await rpc();assert.equal((await rpc('complete',hash(1),id,'44444444-4444-4444-8444-444444444444')).status,'invalid');await db.exec('reset role');
   await db.exec("update synaxis_view_private.attempts set started_at=clock_timestamp()-interval '16 minutes';");assert.equal((await rpc('complete')).status,'expired');
   assert.equal((await db.query('select count(*)::int as n from public.synaxis_recording_views')).rows[0].n,0);
  });
  await t.test('per-session and global request budgets reject excess calls',async()=>{
   await reset();for(let i=0;i<20;i++)assert.equal((await rpc()).status,'ok');assert.equal((await rpc()).status,'rate_limited');
   await reset();for(let i=0;i<120;i++)assert.equal((await rpc('start',hash(i+1))).status,'ok');assert.equal((await rpc('start',hash(999))).status,'rate_limited');
  });
  await t.test('per-recording and global increment caps cannot be bypassed with new sessions',async()=>{
   await reset();await rpc();await age();
   await db.exec(`insert into synaxis_view_private.rate_windows values('recording:${id}',date_trunc('minute',clock_timestamp()),10);`);
   assert.equal((await rpc('complete')).status,'rate_limited');
   await reset();await rpc();await age();await db.exec("insert into synaxis_view_private.rate_windows values('global:counts',date_trunc('minute',clock_timestamp()),40);");
   assert.equal((await rpc('complete')).status,'rate_limited');assert.equal((await db.query('select count(*)::int as n from public.synaxis_recording_views')).rows[0].n,0);
  });
  await t.test('expired pseudonymous attempt data is pruned without resetting totals',async()=>{
   await reset();await rpc();await age();await rpc('complete');await db.exec("update synaxis_view_private.attempts set expires_at=clock_timestamp()-interval '1 second';");
   await rpc('start',hash(2));assert.equal((await db.query('select count(*)::int as n from synaxis_view_private.attempts')).rows[0].n,1);
   assert.equal((await db.query('select views from public.synaxis_recording_views')).rows[0].views,1);
  });
 }finally{await db.close();}
});