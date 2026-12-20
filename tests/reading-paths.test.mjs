import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolvePage, paths, isStoreHost, contribution, orderData } from '../src/reading/routes.js';
import { paidReadingEvent, readingSource } from '../api/_reading-source.js';
import metrics from '../api/metrics.js';

test('bookmarked and promotional links go straight to the requested title',()=>{
  const cases={
    '/':'home','/bens-story?utm_source=instagram':'ben','/bens-story.html':'ben',
    '/nested-dolls/':'nested','/18-21':'west','/what-lies-in-the-fog':'fog','/library':'library',
    '/?open=archive&entry=18-21':'west','/?open=archive&entry=entry1':'fog',
    '/?play=what-lies-in-the-fog':'fog','/?open=journal':'study','/?open=study':'study',
    '/?archive=restored':'library','/?checkout=complete&artifact=entry1&session_id=test':'library',
    '/?checkout=complete&artifact=soundtrack-bundle':'study'
  };
  for (const [path,result] of Object.entries(cases)) assert.equal(resolvePage('https://fogboundstories.com'+path),result,path);
  for(const name of Object.keys(paths)) assert.equal(resolvePage('file:///private/Fogbound.html#'+name,true),name);
  assert.equal(resolvePage('file:///private/Fogbound.html?checkout=complete',true),'home');
});
test('offline reviews and staging hosts never select production mode',()=>{
  for(const value of ['null','http://localhost','https://preview.vercel.app','https://fogboundstories.com.example.com','http://fogboundstories.com'])
    assert.equal(isStoreHost(value),false);
  assert.ok(isStoreHost('https://fogboundstories.com'));
});
test('the adjustable price passes integer cents, while the existing server prices the collection',()=>{
  for (const [v,c] of [['1',100],['4.99',499],['2,75',275],['100.00',10000]])assert.equal(contribution(v),c);
  for (const v of ['0.99','100.01','-2','4.999','2e1','','abc','5.'])assert.equal(contribution(v),null);
  const first=orderData('entry1','2.75','visitor','ben');
  assert.equal(first.amountCents,275);assert.equal(first.readingSource,'ben');
  assert.equal(orderData('18-21','1','visitor','nested').amountCents,undefined);
  assert.equal(orderData('18-21','4.99','','nested').readingSource,undefined);
  assert.throws(()=>orderData('entry1','0.2',''));assert.throws(()=>orderData('other','2',''));
});
test('verified sales are separated by checkout origin, with no public sale events', async()=>{
  assert.equal(readingSource('entry1','nested'),'');
  assert.equal(readingSource('18-21','noncatalog'),'');
  for(const [artifactId,source,code] of [['entry1','ben','ben'],['18-21','nested','nested'],['entry1','catalog','fog'],['18-21','catalog','west']]){
    const metadata={artifactId,readingSource:source};
    assert.equal(paidReadingEvent({payment_status:'unpaid',metadata}),'');
    assert.equal(paidReadingEvent({payment_status:'paid',metadata}),'verified_sale_'+code);
  }
  const res={status(n){this.code=n;return this},setHeader(){},end(){}};
  await metrics({method:'POST',body:{visitorId:'test',eventType:'verified_sale_ben'}},res);
  assert.equal(res.code,400);
});
test('free texts include the final paragraphs and no accidentally pasted passages',()=>{
  const get=n=>JSON.parse(readFileSync('src/reading/'+n+'.json','utf8'));
  assert.equal(get('ben').at(-1),'Two steps…');
  assert.equal(get('nested-dolls').at(-1),'“Nested dolls….”');
  const old=readFileSync('public/bens-story.html','utf8').split('class="prose">')[1].split('</article>')[0];
  assert.deepEqual([...old.matchAll(/<p>(.*?)<\/p>/g)].map(m=>m[1]),get('ben').filter(p=>p!=='§'));
  for (const name of ['ben','nested-dolls','1821','mother']){
    const text=get(name).join(' ').toLowerCase().match(/[a-z]+/g);
    const blocks=new Set();
    for(let i=0;i+26<=text.length;i++){
      const block=text.slice(i,i+26).join(' ');
      assert.ok(!blocks.has(block),name+' repeats text at word '+i);blocks.add(block);
    }
  }
});
test('the offline file contains the sample and a static fallback, with no checkout service or paid files',()=>{
  const temp=mkdtempSync(join(tmpdir(),'reading-'));
  try{
    const out=join(temp,'offline.html');
    execFileSync(process.execPath,['scripts/reading-preview.mjs',out]);
    const page=readFileSync(out,'utf8');
    assert.ok(page.includes('data:audio/mpeg;base64,'));
    assert.ok(page.includes('connect-src \'none\''));
    assert.ok(page.includes('form-action \'none\''));
    assert.ok(page.includes('<div id="root"><header'));
    for (const item of ['js.stripe.com','/api/create-checkout-session','/api/archive-session','/api/metrics','/Full%201821.pdf','%20Veil.pdf','fog%20audio%20.mp3']){
      assert.ok(!page.includes(item),item+' leaked into review build');
    }
  }finally{rmSync(temp,{recursive:true,force:true})}
});
