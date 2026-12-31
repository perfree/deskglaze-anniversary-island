import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('./main.js',import.meta.url),'utf8');
function boot(lang='zh',state={}){
  const events={}, ui={};
  const desk={lang,storage:{get:(k,d)=>structuredClone(state[k]??d),set:(k,v)=>{state[k]=structuredClone(v)}},
    on:(k,f)=>events[k]=f,bar:v=>ui.bar=v,panel:v=>ui.panel=v,island:v=>ui.island=v};
  const ctx=vm.createContext({desk,setTimeout:()=>15,clearTimeout:()=>{}});
  vm.runInContext(src,ctx);
  return {act:(act,text='')=>events.act({act,text}),eval:s=>vm.runInContext(s,ctx),state,ui,events};
}
test('bilingual UI, island and panel lifecycle',()=>{
  for(const lang of ['zh','en']){
    const {ui,events}=boot(lang);events.show();
    assert.equal(ui.panel[0].tag,'canvas');
    assert.ok(ui.island.bare&&ui.island.draw.length>0);
    assert.ok(ui.bar.icon);
    events['system.resume']();events.unload();
  }
});
test('handles leap anniversaries and calendar dates across years',()=>{
  const run=boot().eval;
  assert.equal(run('count({date:[2020,2,29],kind:1},[2026,2,28])'),0);
  assert.equal(run('count({date:[2020,2,29],kind:1},[2027,3,1])'),365);
  assert.equal(run('count({date:[2024,1,1],kind:0},[2026,1,1])'),-731);
  assert.equal(run('count({date:[2027,1,1],kind:1},[2026,12,31])'),1);
});
test('interactive month picker, pin, persist and confirm removal',()=>{
  const {state,act,eval:run}=boot();
  act('new');act('save');assert.equal(state.dates,undefined);
  run('setDate(2024,1,31)');act('month+');
  act('mode','每年重复');act('save','生日');
  assert.deepEqual(state.dates[0].date,[2024,2,29]);
  act('new');run('setDate(2026,12,31)');act('pick','76,28');act('save','新家');
  assert.deepEqual(state.dates[1].date,[2026,12,1]);
  act('edit:1');act('pin');assert.equal(state.dates[0].name,'新家');
  assert.match(boot('zh',state).ui.island.text,/新家/);
  act('edit:0');act('delete');assert.equal(state.dates.length,2);
  act('delete');assert.equal(state.dates[0].kind,1);
});
