// The top-bar panel owns the editor. Only the read-only summary goes on the island.
const zh = /^zh/i.test(desk.lang);
const t = (cn,en) => zh ? cn : en;
const pad = n => String(n).padStart(2,'0');
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g,' ').trim();
const fit = (s,n) => [...s].length > n ? [...s].slice(0,n-1).join('')+'…' : s;
const button = (text,act,check=false) => ({tag:'button',text,act,check});
const title = (text,right='') => ({tag:'title',text,right});
const row = (text,sub,act,right='') => ({tag:'row',text,sub,act,right});
const label = (x,y,w,size,color,text,align='l') =>
  'text '+[x,y,w,size+8,size,align,color,clean(text).replace(/;/g,'；')].join(' ');

const tint='#321D30', pink='#FFC6C9', pale='#DEC9DA', icon='EB51';
const dayMs=86400000;
const mode=[t('按日期','Once'),t('每年重复','Yearly')];
const manage=t('点顶栏心形管理','Edit via the top-bar heart');
let data=desk.storage.get('dates',[]), draft=null, confirm=false, error='';
const localDay=(now=new Date())=>[now.getFullYear(),now.getMonth()+1,now.getDate()];
const stamp=([y,m,d])=>Date.UTC(y,m-1,d)/dayMs;
const iso=([y,m,d])=>y+'-'+pad(m)+'-'+pad(d);
const fullDate=([y,m,d])=>zh ? y+'年'+pad(m)+'月'+pad(d)+'日' : iso([y,m,d]);
const maxDay=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
const firstDay=(y,m)=>(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;
const valid=([y,m,d])=>[y,m,d].every(Number.isInteger) && y>=1900 && y<=2199 &&
  m>=1 && m<=12 && d>=1 && d<=maxDay(y,m);
function count(item,today=localDay()){
  const [,m,d]=item.date;
  if(item.kind===1){
    // Leap-day anniversaries occur on the last day of February in other years.
    const due=y=>stamp([y,m,Math.min(d,maxDay(y,m))])-stamp(today);
    const n=due(today[0]);return n<0?due(today[0]+1):n;
  }
  return stamp(item.date)-stamp(today);
}
function distance(n){
  return n===0?t('今天','Today'):n>0?t(n+' 天后','in '+n+'d'):t(-n+' 天前',-n+'d ago');
}
function summary(){
  const a=data[0], n=a?count(a):0;
  const heading=a?a.name:t('纪念岛','Anniversaries');
  const lines=['rect 0 0 360 108 15 '+tint,'img 7 14 74 76 0 icon.png',
    label(83,14,110,14,pale,fit(heading,8),'c'),
    label(82,35,114,Math.abs(n)>9999?20:23,pink,!a?t('暂无日期','No dates'):n===0?t('今天','Today'):Math.abs(n)+t(' 天',' days'),'c'),
    label(80,73,118,12,pale,!a?'':n<0?t('已过','Elapsed'):n>0?t('还有','Remaining'):iso(a.date),'c'),
    'line 202 14 202 94 1 #664351'];
  const others=data.slice(1).map(x=>({x,n:count(x)})).sort((a,b)=>
    (a.n<0)-(b.n<0)||Math.abs(a.n)-Math.abs(b.n));
  if(!others.length){
    lines.push(label(211,17,140,13,pink,a?mode[a.kind]:t('记录重要日子','Keep a date'),'c'),
      label(211,42,140,12,pale,a?fullDate(a.date):t('生日、纪念日','Birthdays, milestones'),'c'));
  }
  others.slice(0,2).forEach(({x,n},i)=>{
    const y=4+i*38;
    lines.push(label(214,y,137,12,'#FFFFFF',fit(x.name,10)),label(214,y+17,137,11,pink,distance(n)));
  });
  lines.push(label(209,81,145,11,pale,manage,'c'));
  const caption=a?fit(heading,5)+' '+(n===0?t('今天','Today'):(n<0?'+':'−')+Math.abs(n)+t('天','d')):heading;
  desk.bar({icon,text:''});
  desk.island({text:caption,sub:a?iso(a.date):manage,icon,color:pink,level:'passive',bare:true});
  return {tag:'canvas',w:360,size:108,draw:lines};
}

// Shared logical coordinates for drawing and hit tests. DeskGlaze normalizes
// canvas taps to its declared width, including when the panel is scaled.
const grid={x:5,y:25,w:50,h:26};
function calendar(){
  const [y,m,day]=draft.date, start=firstDay(y,m);
  const draw=(zh?'一二三四五六日'.split(''):['Mo','Tu','We','Th','Fr','Sa','Su'])
    .map((d,i)=>label(grid.x+i*grid.w,1,grid.w,12,'fg2',d,'c'));
  const today=localDay();
  for(let d=1;d<=maxDay(y,m);d++){
    const idx=start+d-1,x=grid.x+idx%7*grid.w,y0=grid.y+Math.floor(idx/7)*grid.h;
    if(d===day)draw.push('rect '+(x+7)+' '+y0+' 36 25 10 #B63566');
    else if(y===today[0]&&m===today[1]&&d===today[2])draw.push('rect '+(x+7)+' '+y0+' 36 25 10 track');
    draw.push(label(x,y0+2,grid.w,13,d===day?'#FFFFFF':'fg',d,'c'));
  }
  return {tag:'canvas',size:grid.y+grid.h*6,w:360,draw,act:'pick'};
}
function pick(text){
  const [x,y0]=String(text).split(',').map(Number);
  if(!(x>=grid.x && x<grid.x+7*grid.w && y0>=grid.y && y0<grid.y+6*grid.h))return;
  const [y,m]=draft.date;
  const d=1+Math.floor((x-grid.x)/grid.w)+7*Math.floor((y0-grid.y)/grid.h)-firstDay(y,m);
  if(valid([y,m,d]))draft.date=[y,m,d];
}
function shiftMonth(delta){
  const [y,m,d]=draft.date;
  const dt=new Date(Date.UTC(y,m-1+delta,1));
  const year=dt.getUTCFullYear(), month=dt.getUTCMonth()+1;
  const date=[year,month,Math.min(d,maxDay(year,month))];
  if(valid(date))draft.date=date;
}
function render(){
  const controls=[];
  if(!draft){
    controls.push(title(t('纪念日','Dates'),t('点选编辑','Tap to edit')));
    if(data.length<80)controls.push(button(t('＋ 添加纪念日','＋ Add a date'),'new',true));
    data.forEach((x,i)=>controls.push(row((i?'':'★ ')+x.name,fullDate(x.date)+' · '+mode[x.kind],'edit:'+i,distance(count(x)))));
  }else{
    controls.push(title(fullDate(draft.date),t('回到今天','Today')),
      {tag:'input',text:draft.name||t('名称，或输入 2028-02-29 生日','Name, or 2028-02-29 Birthday'),act:'save'},
      {tag:'select',options:mode,value:mode[draft.kind],act:'mode'},
      button(t('上一年','− Year'),'year-'),button(t('上个月','− Month'),'month-'),
      button(t('下个月','+ Month'),'month+'),button(t('下一年','+ Year'),'year+'),
      calendar());
    controls[0].act='today';
    if(error)controls.push({tag:'text',color:'#DC526C',text:error});
    controls.push(button(t('保存','Save'),'save',true),button(t('取消','Cancel'),'cancel'));
    if(draft.index>0)controls.push({tag:'switch',text:t('设为主纪念日','Pin first'),act:'pin',check:draft.pin});
    if(draft.index>=0)controls.push({tag:'row',text:confirm?t('再次点击删除','Tap again to delete'):t('删除','Delete'),color:'#DC526C',act:'delete'});
  }
  desk.panel([summary(),...controls.map(c=>({...c,panel_only:true}))]);
}
function finish(next){
  desk.storage.set('dates',next);
  data=next;
  draft=null;
}
function save(value){
  let name=clean(value);
  const match=name.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\s+(.+))?$/);
  if(match){
    const date=match.slice(1,4).map(Number);
    if(!valid(date)){
      error=t('请输入有效日期，年份范围 1900–2199','Use a valid date between 1900 and 2199');
      return;
    }
    draft.date=date;
    name=match[4]||'';
  }
  if(name)draft.name=[...name].slice(0,40).join('');
  if(!draft.name){error=t('请填写纪念日名称','Enter a name');return;}
  const {index,pin,...item}=draft;
  const next=data.slice();
  if(index>=0)next.splice(index,1);
  next.splice(pin?0:index<0?next.length:index,0,item);
  finish(next);
}
desk.on('act',({act,text})=>{
  if(act!=='delete')confirm=false;
  error='';
  if(!draft){
    if(act==='new'&&data.length<80)draft={date:localDay(),name:'',kind:0,index:-1,pin:false};
    else if(/^edit:\d+$/.test(act)){
      const index=Number(act.slice(5));
      if(data[index])draft={...data[index],index,pin:false};
    }
  }else if(act==='cancel')draft=null;
  else if(act==='mode'&&mode.includes(text))draft.kind=mode.indexOf(text);
  else if(act==='pick')pick(text);
  else if(act==='today')draft.date=localDay();
  else if(/^(month|year)[+-]$/.test(act))shiftMonth((act.startsWith('month')?1:12)*(act.endsWith('+')?1:-1));
  else if(act==='pin'&&draft.index>0)draft.pin=text==='1';
  else if(act==='delete'&&draft.index>=0){
    if(confirm)finish(data.filter((_,i)=>i!==draft.index));
    else confirm=true;
  }else if(act==='save')save(text);
  render();
});
let timer;
function tick(){
  render();
  const next=new Date();next.setHours(24,0,0,100);
  timer=setTimeout(tick,Math.min(3600000,Math.max(100,next.getTime()-Date.now())));
}
desk.on('hide',()=>{draft=null;error='';confirm=false;render();});
desk.on('show',render);
desk.on('system.resume',render);
desk.on('unload',()=>clearTimeout(timer));
tick();
