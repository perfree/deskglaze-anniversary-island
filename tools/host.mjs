import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const id='anniversary-island';
const app=spawn(process.argv[2],['--plugin-host'],{windowsHide:true,cwd:root,timeout:12000});
const close=once(app,'close'),rows=[];
let ui=[];
createInterface({input:app.stdout}).on('line',s=>{
  const out=JSON.parse(s);
  rows.push(out);
  if(out.t!=='out')return;
  if(out.ui)ui=out.ui.slice();
  for(const {index,row} of out.patch||[])ui[index]=row;
});
function send(m){app.stdin.write(JSON.stringify({id,...m})+'\n');}
const event=(name,data={})=>send({t:'event',name,data});
const wait=async check=>{
  for(let i=0;i<100;i++){
    if(rows.some(e=>e.t==='error'))throw Error(JSON.stringify(rows.slice(-2)));
    if(check())return;
    await sleep(20);
  }
  throw Error('Timed out: '+JSON.stringify(rows.slice(-2)).slice(0,1800));
};
try{
  await wait(()=>rows.some(r=>r.t==='ready'));
  send({t:'load',rev:1,lang:'zh',level:10,api:12,perms:[],dir:root,data:path.join(root,'dist','.host-'+Date.now()),file:'main.js',sets:{}});
  await wait(()=>rows.some(r=>r.t==='out'&&r.bar));
  event('show');
  const page=()=>ui;
  const click=async (act,text,seen)=>{
    const before=rows.length;
    event('act',{act,text});
    await wait(()=>rows.length>before && seen(page()));
  };
  const hasDate=date=>ui=>ui.some(e=>e.tag==='title'&&e.text===date);
  const hidden=ui=>ui.length>0 && ui[0].tag==='canvas' && !ui[0].act && ui.slice(1).every(e=>e.panel_only);
  await wait(()=>page().some(e=>e.act==='new'));
  const island=rows.find(r=>r.t==='out'&&r.island)?.island;
  assert.ok(island?.bare&&island.level==='passive'&&!island.draw&&!island.w);
  assert.ok(hidden(page()));
  await click('new','',ui=>ui.some(e=>e.act==='pick'));
  assert.ok(hidden(page()));
  await click('save','2027-02-29 周年',ui=>ui.some(e=>e.text?.includes('有效日期')));
  await click('save','2028-01-31 周年',ui=>ui.some(e=>e.sub?.includes('2028年01月31日')));
  await click('edit:0','',hasDate('2028年01月31日'));
  await click('month+','',hasDate('2028年02月29日'));
  await click('year+','',hasDate('2029年02月28日'));
  await click('year-','',hasDate('2028年02月28日'));
  const op=page().find(e=>e.act==='pick').draw.find(s=>s.endsWith(' 29'));
  const [,x,y]=op.split(' ');
  await click('pick',(+x+23)+','+(+y+9),hasDate('2028年02月29日'));
  await click('mode','每年重复',ui=>ui.some(e=>e.value==='每年重复'));
  await click('save','',ui=>ui.some(e=>e.sub==='2028年02月29日 · 每年重复'));
  assert.ok(page().some(e=>e.text?.includes('周年')));
  await click('edit:0','',hasDate('2028年02月29日'));
  await click('month-','',hasDate('2028年01月29日'));
  await click('cancel','',ui=>ui.some(e=>e.sub==='2028年02月29日 · 每年重复'));
  assert.ok(hidden(page()));
  event('hide');send({t:'unload'});await sleep(120);
  assert.deepEqual(rows.filter(e=>e.t==='error'),[]);
}finally{app.stdin.end();await close;}
console.log(id+' OK');
