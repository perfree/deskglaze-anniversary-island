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
    assert.ok(ui.island.bare && ui.island.level==='passive');
    assert.ok(!('draw' in ui.island) && !('w' in ui.island));
    assert.ok(ui.panel[0].draw.some(op=>op.includes(lang==='zh'?'顶栏心形':'top-bar heart')));
    assert.equal(ui.panel[0].act,undefined);
    assert.ok(ui.panel.slice(1).every(item=>item.panel_only));
    events.act({act:'new',text:''});
    assert.ok(ui.panel.slice(1).every(item=>item.panel_only));
    assert.ok(ui.panel.some(item=>item.tag==='canvas' && item.act==='pick'));
    assert.equal(ui.panel.filter(item=>item.tag==='input').length,1);
    assert.ok(ui.panel.some(item=>item.tag==='button' && item.act==='save'));
    const manifest=readFileSync(new URL('./plugin.ini',import.meta.url),'utf8');
    assert.match(manifest,/^island_expanded=1$/m);
    assert.doesNotMatch(manifest,/^island=/m);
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
test('month picker and year buttons clamp days, ignore outside taps and accept leap days',()=>{
  const state={dates:[{date:[2024,1,31],name:'生日',kind:0}]};
  const {act,ui}=boot('zh',state);
  const date=()=>ui.panel.find(item=>item.tag==='title').text;
  act('edit:0');act('month+');
  assert.equal(date(),'2024年02月29日');
  act('year+');assert.equal(date(),'2025年02月28日');
  act('year-');
  for(const xy of ['0,29','180,12','350,170','NaN,21','29,36','210,180']){
    act('pick',xy);assert.equal(date(),'2024年02月28日');
  }
  // 2024-02-29 is Thursday on row 5. Use the logical coordinates of its own label.
  const op=ui.panel.find(c=>c.act==='pick').draw.find(s=>s.endsWith(' 29'));
  const [,x,y]=op.split(' ');
  act('pick',(+x+20)+','+(+y+8));
  assert.equal(date(),'2024年02月29日');
  act('mode','每年重复');act('save');
  assert.deepEqual(state.dates,[{date:[2024,2,29],name:'生日',kind:1}]);
  act('edit:0');act('month-');act('month-');
  assert.equal(date(),'2023年12月29日');
  act('cancel');
  assert.deepEqual(state.dates[0].date,[2024,2,29]);
});
test('save a name and a typed date, validate before writing, and support reload',()=>{
  const {state,act,ui}=boot();
  act('new');act('save');
  assert.equal(state.dates,undefined);
  for(const bad of ['2026-02-29 春节','2027/13/1 测试','1899-01-01 生日','2028-11-31 生日','2200-01-01 X']){
    act('save',bad);
    assert.ok(ui.panel.some(item=>item.text?.includes('有效日期')));
    assert.equal(state.dates,undefined);
  }
  act('save','2028-02-29 生日');
  assert.deepEqual(state.dates,[{date:[2028,2,29],name:'生日',kind:0}]);
  act('edit:0');act('save','2024/3/4');
  assert.equal(state.dates[0].name,'生日');
  assert.deepEqual(state.dates[0].date,[2024,3,4]);
  const restored=boot('en',state);
  assert.match(restored.ui.island.text,/生日/);
  restored.act('edit:0');
  assert.equal(restored.ui.panel.find(item=>item.tag==='title').text,'2024-03-04');
});
test('persist only on save, switch primary date and confirm removal',()=>{
  const {state,act,events}=boot();
  act('new');act('save','生日');
  act('new');act('save','2026-12-01 新家');
  assert.deepEqual(state.dates[1].date,[2026,12,1]);
  act('edit:1');act('pin','1');
  assert.equal(state.dates[0].name,'生日');
  act('save');
  assert.equal(state.dates[0].name,'新家');
  act('edit:0');act('delete');assert.equal(state.dates.length,2);
  events.hide();events.show();
  act('edit:0');act('delete');assert.equal(state.dates.length,2);
  act('delete');assert.equal(state.dates[0].name,'生日');
});
test('all six calendar rows map to the day printed in each cell',()=>{
  const {ui,act}=boot('zh',{dates:[{date:[2028,1,1],name:'Test',kind:0}]});
  act('edit:0');
  for(let m=1;m<=12;m++){
    const days=ui.panel.find(c=>c.act==='pick').draw.filter(op=>/^text .+ \d+$/.test(op));
    assert.equal(days.length,new Date(Date.UTC(2028,m,0)).getUTCDate());
    days.forEach((op,i)=>{
      const [,x,y]=op.split(' ');
      act('pick',(+x+20)+','+(+y+8));
      assert.equal(ui.panel.find(item=>item.tag==='title').text,'2028年'+String(m).padStart(2,'0')+'月'+String(i+1).padStart(2,'0')+'日');
    });
    act('month+');
  }
});
