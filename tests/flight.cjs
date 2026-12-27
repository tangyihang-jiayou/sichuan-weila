const test = require('node:test');
const assert = require('node:assert/strict');
require('../engine.js');
const {Flight,chargeAt,perfect,finish,tapsNeeded}=Weila;

test('gold release window works in both directions', () => {
  assert.equal(perfect(chargeAt(.97)),true);
  assert.equal(perfect(chargeAt(1.3)),true);
  assert.equal(perfect(chargeAt(.15)),false);
  assert.equal(perfect(chargeAt(1.13)),false);
});

test('each seed has a stable and navigable route', () => {
  for(let seed=1;seed<=128;seed++){
    const a=new Flight(.82,seed);
    const b=new Flight(.25,seed);
    assert.deepEqual(a.items,b.items);
    const good=a.items.filter(i=>i.type!=='milk');
    for(const [i,item] of good.entries()){
      assert.ok(Math.abs(item.lane)<=2);
      if(i>0) assert.ok(Math.abs(item.lane-good[i-1].lane)<=2);
      const atRow=a.items.filter(x=>x.id===item.id);
      assert.equal(new Set(atRow.map(o=>o.lane)).size,atRow.length);
    }
  }
});

test('crossing into the next lane after a catch cannot hit milk on the same row',()=>{
  const f=new Flight(.4,786);
  f.items=[{id:1,type:'pepper',h:10,lane:0},{id:1,type:'milk',h:10,lane:1}];
  f.step(1/120);
  f.steer(1);
  for(let t=0;t<48;t++)f.step(1/120);
  assert.equal(f.peppers,1);
  assert.equal(f.milk,0);
});

test('mask absorbs milk, collects distant chillies, then expires',()=>{
  const f=new Flight(.6,44);
  f.items=['tile','tile','tile','milk','gold'].map((type,id)=>({type,id,lane:id===4?2:0,h:35*id+15}));
  while(f.alt<170 && f.phase==="flight")f.step(1/120);
  assert.ok(f.mask>0);
  assert.equal(f.masks,1);
  assert.equal(f.milk,0);
  assert.equal(f.peppers,1);
  for(let n=0;n<330;n++)f.step(1/120);
  assert.equal(f.mask,0);
});

test('one rescue, timeout, game over and immutable final time',()=>{
  for(const saved of [false,true]){
    const f=new Flight(.4,487);
    const dt=1/120;
    for(let i=0;i<13000&&f.phase!=='done';i++){
      f.step(dt);
      if(f.phase==='rescue'&&saved)for(let j=0;j<tapsNeeded;j++)f.tap();
    }
    assert.equal(f.phase,'done');
    assert.equal(f.rescued,saved);
    const r=f.result;
    f.step(dt);
    assert.deepEqual(f.result,r);
    assert.equal(r.won,false);
  }
});

test('all landmarks and finish reachable by steering alone',()=>{
  for(let seed=1;seed<=48;seed++){
    const f=new Flight(.85,seed);
    for(let n=0;n<6000&&f.phase==='flight';n++){
      const next=f.items.find(i=>i.h>f.alt+4&&!i.done&&i.type!=='milk');
      if(next)f.steer(next.lane);
      f.step(1/120);
    }
    assert.ok(f.won);
    assert.equal(f.alt,finish);
    assert.equal(f.stage,5);
  }
});

test('shared link restores the flight seed, goal and time',()=>{
  global.location={hash:'#v1-nxq-4096-3377'};
  global.window=global;
  require('../challenge.js');
  const {seed,alt,time}=Challenge.incoming;
  assert.deepEqual([seed,alt,time],[31022,4096,3377]);
  const f=new Flight(.8,seed);
  f.time=33.77;f.alt=4096;
  assert.equal(new URL(Challenge.link(f)).hash,location.hash);
  assert.match(Challenge.score(f),/同时到站/);
});
