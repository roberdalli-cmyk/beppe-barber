import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
const env={BOOKING_ENABLED:'true',BOOKING_BRIDGE_URL:'https://script.google.com/macros/s/test/exec',BOOKING_BRIDGE_KEY:'test-secret-with-at-least-thirty-two-characters'};
function request(body={},origin='https://beppebarber.com'){return new Request('https://beppebarber.com/api/booking/create',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});}
test('requires configuration, same-origin JSON, and bounded request size',async()=>{
  assert.equal((await worker.fetch(request(),{})).status,503);
  assert.equal((await worker.fetch(request({},'https://evil.example'),env)).status,403);
  assert.equal((await worker.fetch(request({data:'x'.repeat(5000)}),env)).status,413);
  assert.equal((await worker.fetch(new Request('https://beppebarber.com/api/booking/create'),env)).status,405);
});
test('proxy signs backend payload and never exposes bridge credentials',async()=>{
  const original=globalThis.fetch;let sent;
  globalThis.fetch=async (url,options)=>{sent={url,body:JSON.parse(options.body)};return Response.json({ok:true,timeZone:'Europe/Rome',slots:[]});};
  try{
    const result=await worker.fetch(request({date:'2026-12-15'}),env), body=await result.text();
    assert.equal(result.status,200);assert.equal(result.headers.get('Cache-Control'),'no-store');
    assert.equal(sent.url,env.BOOKING_BRIDGE_URL);assert.equal(sent.body.signature.length,64);assert(!body.includes(env.BOOKING_BRIDGE_KEY));
    assert.equal(JSON.parse(sent.body.payload).action,'create');
  }finally{globalThis.fetch=original;}
});
test('Google backend failure never returns successful confirmation',async()=>{
  const original=globalThis.fetch;globalThis.fetch=async()=>{throw new Error('secret');};
  try{const response=await worker.fetch(request(),env);assert.equal(response.status,503);assert(!(await response.text()).includes('secret'));}finally{globalThis.fetch=original;}
});
