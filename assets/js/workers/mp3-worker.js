/* Νεανική Σύναξη v55 — MP3 encoder in a separate worker.
 * Depends on lamejs 1.2.1 (LGPL-3.0): https://github.com/zhuker/lamejs
 * Network required on first conversion. Audio content stays on this device.
 */
'use strict';
let encoder=null,chunks=[];
self.onmessage=function(event){
 try{
  const m=event.data;
  if(m.action==='init'){
   importScripts('https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js');
   if(!self.lamejs?.Mp3Encoder)throw new Error('Αδυναμία φόρτωσης του κωδικοποιητή MP3. Χρειάζεται σύνδεση στο διαδίκτυο.');
   encoder=new self.lamejs.Mp3Encoder(1,m.sampleRate,m.bitrate);
   chunks=[];self.postMessage({ok:true});return;
  }
  if(!encoder)throw new Error('Ο κωδικοποιητής MP3 δεν είναι έτοιμος.');
  if(m.action==='chunk'){
   const data=m.samples;
   const block=1152;
   for(let i=0;i<data.length;i+=block){
    const source=data.subarray(i,Math.min(i+block,data.length));
    const pcm=new Int16Array(source.length);
    for(let j=0;j<source.length;j++){
     const x=Math.max(-1,Math.min(1,source[j]));pcm[j]=x<0?Math.round(x*32768):Math.round(x*32767);
    }
    const out=encoder.encodeBuffer(pcm);
    if(out?.length)chunks.push(new Uint8Array(out));
   }
   self.postMessage({ok:true});return;
  }
  if(m.action==='finish'){
   const tail=encoder.flush();if(tail?.length)chunks.push(new Uint8Array(tail));
   const blob=new Blob(chunks,{type:'audio/mpeg'});
   chunks=[];encoder=null;self.postMessage({ok:true,blob});return;
  }
  throw new Error('Άγνωστη εντολή μετατροπής.');
 }catch(err){self.postMessage({error:err?.message||'Άγνωστο σφάλμα κωδικοποίησης MP3.'})}
};
