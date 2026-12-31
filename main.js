// The standard island owns navigation. Our publisher owns its compact view and panel.
const zh = /^zh/i.test(desk.lang);
const t = (cn,en) => zh ? cn : en;
const pad = n => String(n).padStart(2,'0');
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
const fit = (s,n) => [...s].length > n ? [...s].slice(0,n-1).join('')+'…' : s;
const button = (text,act,check=false) => ({tag:'button',text,act,check});
const title = (text,right='') => ({tag:'title',text,right});
const row = (text,sub,act,right='') => ({tag:'row',text,sub,act,right});
const label = (x,y,w,size,color,text,align='l') =>
  'text '+[x,y,w,size+8,size,align,color,clean(text).replace(/;/g,'；')].join(' ');
function publish(caption,sub,icon,color,lines) {
  desk.bar({icon,text:''});
  desk.island({text:caption,sub,icon,color,level:'active',bare:true,w:158,
    draw:['img 7 2 22 22 0 icon.png',label(34,2,117,13,'#FFFFFF',caption)]});
  return {tag:'canvas',w:360,size:108,draw:['rect 0 0 360 108 15 '+tint, ...lines]};
}
const tint='#321D30', pink='#FFC6C9', pale='#DEC9DA';
const dayMs=86400000;
const mode=[t('按日期','Once'),t('每年重复','Yearly')];
let data=desk.storage.get('dates',[]), draft=null, confirm=false, error='';
const localDay=(now=new Date())=>[now.getFullYear(),now.getMonth()+1,now.getDate()];
const stamp=([y,m,d])=>Date.UTC(y,m-1,d)/dayMs;
const iso=([y,m,d])=>y+'-'+pad(m)+'-'+pad(d);
const maxDay=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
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
  const lines=['img 7 14 74 76 0 icon.png', label(83,17,110,14,pale,heading,'c'),
    label(82,40,114,25,pink,!a?t('＋ 添加','＋ Add'):n===0?t('今天','Today'):Math.abs(n)+t(' 天',' days'),'c'),
    label(80,77,118,11,pale,!a?'':n<0?t('已过','Elapsed'):n>0?t('还有','Remaining'):iso(a.date),'c'),
    'line 202 16 202 92 1 #664351'];
  const others=data.slice(1).map(x=>({x,n:count(x)})).sort((a,b)=>
    (a.n<0)-(b.n<0)||Math.abs(a.n)-Math.abs(b.n));
  if(!others.length){
    lines.push(label(211,32,140,13,pink,a?mode[a.kind]:t('记录重要日子','Keep a date'),'c'),
      label(211,55,140,12,pale,a?iso(a.date):t('从顶栏添加','Open the top bar'),'c'));
  }
  others.slice(0,2).forEach(({x,n},i)=>{
    const y=7+i*49;
    lines.push(label(214,y,137,13,'#FFFFFF',x.name),label(214,y+19,137,12,pink,distance(n)));
  });
  return publish(a?fit(heading,5)+' '+(n===0?t('今天','Today'):(n<0?'+':'−')+Math.abs(n)+t('天','d')):heading,
    a?iso(a.date):t('添加纪念日','Add a date'),'EB51',pink,lines);
}
function calendar(){
  const [y,m,day]=draft.date, start=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;
  const draw=(zh?'一二三四五六日'.split(''):['Mo','Tu','We','Th','Fr','Sa','Su'])
    .map((d,i)=>label(i*50,0,50,12,'fg2',d,'c'));
  for(let d=1;d<=maxDay(y,m);d++){
    const idx=start+d-1,x=idx%7*50,y0=22+Math.floor(idx/7)*25;
    if(d===day)draw.push('rect '+(x+7)+' '+y0+' 36 24 10 #B63566');
    draw.push(label(x,y0+1,50,13,d===day?'#FFFFFF':'fg',d,'c'));
  }
  return {tag:'canvas',size:173,w:350,draw,act:'pick'};
}
function render(){
  const panel=[summary()];
  if(!draft){
    panel.push(title(t('纪念日','Dates'),t('点选编辑','Tap to edit')));
    if(data.length<80)panel.push(button(t('＋ 添加纪念日','＋ Add a date'),'new',true));
    data.forEach((x,i)=>panel.push(row((i?'':'★ ')+x.name,iso(x.date)+' · '+mode[x.kind],'edit:'+i,distance(count(x)))));
  }else{
    panel.push({tag:'input',text:draft.name||t('纪念日名称','Event name'),act:'save'},
      {tag:'select',options:mode,value:mode[draft.kind],act:'mode'},
      title(iso(draft.date),t('点击日期选择','Choose a day')),
      button('« '+t('年','Year'),'year-'),button('‹ '+t('月','Month'),'month-'),
      button(t('月','Month')+' ›','month+'),button(t('年','Year')+' »','year+'),calendar());
    if(error)panel.push({tag:'text',color:'#E06571',text:error});
    panel.push(button(t('保存','Save'),'save',true),button(t('取消','Cancel'),'cancel'));
    if(draft.index>0)panel.push({tag:'row',text:t('设为主纪念日','Pin first'),act:'pin'});
    if(draft.index>=0)panel.push({tag:'row',text:confirm?t('再次点击删除','Tap again to delete'):t('删除','Delete'),color:'#E06571',act:'delete'});
  }
  desk.panel(panel);
}
function setDate(y,m,d){
  if(y<1900||y>2199)return;
  draft.date=[y,m,Math.min(d,maxDay(y,m))];
}
function finish(){desk.storage.set('dates',data);draft=null;}
desk.on('act',({act,text})=>{
  if(act!=='delete')confirm=false;
  error='';
  if(act==='new'&&data.length<80)draft={date:localDay(),name:'',kind:0,index:-1};
  else if(act.startsWith('edit:')&&data[+act.slice(5)])draft={...data[+act.slice(5)],index:+act.slice(5)};
  else if(draft){
    const [y,m,d]=draft.date;
    if(act==='cancel')draft=null;
    else if(act==='mode'&&mode.includes(text))draft.kind=mode.indexOf(text);
    else if(act==='pick'){
      const [x,y0]=text.split(',').map(Number);
      const first=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;
      const day=1+Math.floor(x/50)+7*Math.floor((y0-22)/25)-first;
      if(x>=0&&x<350&&y0>=22&&day>=1&&day<=maxDay(y,m))setDate(y,m,day);
    }else if(/^(month|year)[+-]$/.test(act)){
      const dt=new Date(Date.UTC(y,m-1+(act.startsWith('month')?1:12)*(act.endsWith('+')?1:-1),1));
      setDate(dt.getUTCFullYear(),dt.getUTCMonth()+1,d);
    }else if(act==='delete'&&draft.index>=0){
      if(confirm){data.splice(draft.index,1);finish();}else confirm=true;
    }else if(act==='save'||act==='pin'){
      const {index,...item}=draft;
      item.name=clean(text).slice(0,40)||item.name;
      if(!item.name)error=t('请填写名称','Enter a name');
      else {
        if(index>=0)data.splice(index,1);
        data.splice(act==='pin'?0:index<0?data.length:index,0,item);
        finish();
      }
    }
  }
  render();
});
let timer;
function tick(){
  render();
  const next=new Date();next.setHours(24,0,0,100);
  timer=setTimeout(tick,Math.min(3600000,Math.max(100,next.getTime()-Date.now())));
}
desk.on('hide',()=>{draft=null;error='';render();});
desk.on('show',render);
desk.on('system.resume',render);
desk.on('unload',()=>clearTimeout(timer));
tick();
