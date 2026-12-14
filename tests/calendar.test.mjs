import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHmac, createHash} from 'node:crypto';
const code = readFileSync(new URL('../google/Code.gs', import.meta.url), 'utf8');
const KEY = 'test-secret-with-more-than-thirty-two-characters';
const instant = Date.parse('2026-12-14T12:00:00Z');
function fixture() {
  const props = new Map([['BRIDGE_KEY',KEY]]), cache = new Map(), events = [];
  let created = 0, locked = false, emails = [];
  class Clock extends Date { constructor(...args){ super(...(args.length?args:[instant])); } static now(){return instant;} }
  const cal = {
    getTimeZone:()=> 'Europe/Rome', isOwnedByMe:()=>true,
    getEvents:(s,e)=>events.filter(v=>!v.deleted&&+v.getStartTime()<+e&&+v.getEndTime()>+s),
    getEventById:id=>events.find(v=>v.getId()===id&&!v.deleted)||null,
    createEvent:(title,start,end,options)=>{
      const event={id:'event-'+(++created),description:options.description, start,end,title,
        getId(){return this.id;},getStartTime(){return this.start;},getEndTime(){return this.end;},getDescription(){return this.description;},
        setDescription(d){this.description=d;},getTransparency(){return this.transparent?'transparent':'opaque';},getMyStatus(){return 'owner';},
        setGuestsCanModify(){},setGuestsCanInviteOthers(){},deleteEvent(){this.deleted=true;}};
      events.push(event);return event;
    }
  };
  const context=vm.createContext({Date:Clock, console,
    Utilities:{ Charset:{UTF_8:'UTF-8'},DigestAlgorithm:{SHA_256:'sha256'},
      computeHmacSha256Signature:(m,k)=>[...createHmac('sha256',k).update(m).digest()],
      computeDigest:(a,m)=>[...createHash('sha256').update(m).digest()],
      base64EncodeWebSafe:m=>Buffer.from(m).toString('base64url'),base64DecodeWebSafe:m=>[...Buffer.from(m,'base64url')],newBlob:b=>({getDataAsString:()=>Buffer.from(b).toString()}),
      formatDate:(d,z,f)=>{
        const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'longOffset'}).formatToParts(d).map(p=>[p.type,p.value]));
        if(f==='Z')return parts.timeZoneName.replace('GMT','').replace(':','')||'+0000';
        if(f==='yyyy-MM-dd')return `${parts.year}-${parts.month}-${parts.day}`;
        if(f==='HH:mm')return `${parts.hour}:${parts.minute}`;
        return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
      }
    },
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v),getProperties:()=>Object.fromEntries(props),deleteProperty:k=>props.delete(k)})},
    CacheService:{getScriptCache:()=>({get:k=>cache.get(k)||null,put:(k,v)=>cache.set(k,v)})},
    LockService:{getScriptLock:()=>({tryLock:()=>{if(locked)return false;locked=true;return true;},releaseLock:()=>{locked=false;}})},
    CalendarApp:{getCalendarById:id=>id==='giuseppepozzani001@gmail.com'?cal:null,EventTransparency:{TRANSPARENT:'transparent'},GuestStatus:{NO:'no'}},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:t=>({setMimeType:()=>t})},
    MailApp:{sendEmail:message=>emails.push(message)}
  });
  vm.runInContext(code,context);
  const call=(action,input)=>{
    const payload=JSON.stringify({action,input,ts:instant,client:'a'.repeat(64)});
    return JSON.parse(context.doPost({postData:{contents:JSON.stringify({payload,signature:createHmac('sha256',KEY).update(payload).digest('hex')})}}));
  };
  return {context,call,cal,events,props,emails,created:()=>created};
}
const booking={date:'2026-12-15',time:'08:30',name:'Test cliente',phone:'+39 320 1234567',email:'',privacy:true,requestId:'12345678-1234-1234-1234-123456789abc'};
test('Rome conversion is independent of host timezone, including DST changes',()=>{
  const {context:c}=fixture();
  assert.equal(c.local_('2026-12-15',510).toISOString(),'2026-12-15T07:30:00.000Z');
  assert.equal(c.local_('2027-03-30',510).toISOString(),'2027-03-30T06:30:00.000Z');
  assert.equal(c.local_('2027-10-26',510).toISOString(),'2027-10-26T06:30:00.000Z');
  assert.equal(c.local_('2027-11-02',510).toISOString(),'2027-11-02T07:30:00.000Z');
});
test('30-minute slots, lunch break, 12:30 and 19:30 included; Monday/Sunday closed',()=>{
  const {call}=fixture(), result=call('slots',{date:'2026-12-15'});
  assert.equal(result.ok,true);assert.equal(result.slots.length,19);
  assert(result.slots.some(s=>s.time==='12:30'));assert(result.slots.some(s=>s.time==='19:30'));
  assert(!result.slots.some(s=>s.time==='13:00'||s.time==='14:30'));
  result.slots.forEach(s=>assert.equal(Date.parse(s.end)-Date.parse(s.start),1800000));
  assert.equal(call('slots',{date:'2026-12-20'}).slots.length,0);
  assert.equal(call('slots',{date:'2026-12-21'}).slots.length,0);
});
test('January 1–7 inclusive, horizon and invalid dates are enforced on server',()=>{
  const {call}=fixture();for(let day=1;day<=7;day++)assert.equal(call('slots',{date:`2027-01-0${day}`}).slots.length,0);
  assert.equal(call('slots',{date:'2027-01-08'}).slots.length,19);
  assert.equal(call('slots',{date:'2027-02-13'}).slots.length,0);
  assert.equal(call('slots',{date:'2027-02-30'}).status,400);
  assert.equal(call('create',{...booking,date:'2027-01-05'}).status,409);
  assert.equal(call('create',{...booking,time:'20:00'}).status,409);
});
test('calendar busy events block slots; adjacency and transparent events do not',()=>{
  const {call,cal}=fixture();
  cal.createEvent('Existing',new Date('2026-12-15T07:30Z'),new Date('2026-12-15T08:00Z'),{description:''});
  const available=call('slots',{date:booking.date}).slots;
  assert(!available.some(s=>s.time==='08:30'));assert(available.some(s=>s.time==='09:00'));
  assert.equal(call('create',booking).status,409);
  cal.getEventById('event-1').transparent=true;
  assert.equal(call('create',booking).ok,true);
});
test('idempotent retries create one event and one optional confirmation',()=>{
  const f=fixture(), input={...booking,email:'test@example.com'}, a=f.call('create',input), b=f.call('create',input);
  assert.equal(a.ok,true);assert.equal(b.ok,true);assert.equal(a.token,b.token);assert.equal(f.created(),1);assert.equal(f.emails.length,1);
  assert(f.emails[0].body.includes('15/12/2026 08:30'));assert(f.emails[0].body.includes('/prenota/#gestisci='));
  assert.equal(f.call('create',{...input,name:'Other'}).status,409);
  assert.equal(f.call('create',{...input,requestId:'aaaaaaaa-1234-1234-1234-123456789abc'}).status,409);
});
test('recover createEvent success before properties write or response failure',()=>{
  const f=fixture();f.call('create',booking);f.props.delete('r:'+booking.requestId);
  assert.equal(f.call('create',booking).ok,true);assert.equal(f.created(),1);
});
test('only signed management links cancel; cancellation frees the slot',()=>{
  const f=fixture(),result=f.call('create',booking);
  assert.equal(f.call('manage',{token:result.token}).start,'2026-12-15T07:30:00.000Z');
  assert.equal(f.call('cancel',{token:result.token+'x'}).status,403);
  assert.equal(f.call('cancel',{token:result.token}).cancelled,true);
  assert.equal(f.call('cancel',{token:result.token}).cancelled,true);
  assert(f.call('slots',{date:booking.date}).slots.some(s=>s.time==='08:30'));
  assert.equal(f.call('create',booking).status,410);
});
test('forged requests, honeypot, missing consent and Google errors fail closed',()=>{
  const f=fixture();assert.equal(JSON.parse(f.context.doPost({postData:{contents:'{"payload":"{}","signature":"bad"}'}})).status,403);
  assert.equal(f.call('create',{...booking,website:'spam'}).status,400);
  assert.equal(f.call('create',{...booking,privacy:false}).status,400);
  f.cal.getEvents=()=>{throw new Error('sensitive Google error');};
  const result=f.call('slots',{date:booking.date});assert.equal(result.status,503);assert(!result.error.includes('sensitive'));
});
