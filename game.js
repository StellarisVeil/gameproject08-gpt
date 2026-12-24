const $=q=>document.querySelector(q), key='qixia.cycle1'
const levels=['炼气','筑基','金丹','元婴','飞升'],need=[420,580,760,920]
const names='灵晶 赤心花 古钱 紫灵丹 心法卷 玉葫芦 雪莲 青玉环 寒光剑 玄天鼎 凤羽 星辰珠'.split(' ')
const sizes=[1,1,1,1,2,2,2,1,3,4,3,1]
const qualities=['白','绿','蓝','紫','橙'],perQi=[6,10,15,22,32],perGold=[3,5,8,12,18]
const pick=a=>a[Math.floor(Math.random()*a.length)]
const total=(a,f)=>a.reduce((v,x)=>v+f(x),0)
const area=x=>x.w*x.h
const value=x=>perGold[x.q]*area(x)
const power=x=>perQi[x.q]*area(x)
const bonus=()=>1+s.skills[2]/10
function fresh(){return {lv:0,gold:0,qi:0,herbs:0,rows:4,t:null,skills:[0,0,0,0],runs:0,found:[],date:1,deadline:7,rest:false,store:[],round:1}}
let s=fresh()
try{const data=localStorage.getItem(key);if(data)s=JSON.parse(data)}catch{}
expandMap(s.t)
let modal='',timer,ctx,selected=-1
const icon=n=>'<i style="--x:'+n%4*100/3+'%;--y:'+Math.floor(n/4)*100/3+'%"></i>'
const btn=(label,action,cl='')=>'<button class="btn '+cl+'" onclick="'+action+'">'+label+'</button>'
function msg(t){clearTimeout(timer);$('output').textContent=t;timer=setTimeout(()=>$('output').textContent='',2100)}
function chime(f=520){
 if(s.quiet||!window.AudioContext)return
 ctx??=new AudioContext()
 const o=ctx.createOscillator(),g=ctx.createGain()
 o.frequency.value=f;g.gain.value=.08;g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.55)
 o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.6)
}
document.addEventListener('click',e=>{if(e.target.closest('button'))chime()},true)
function show(m=''){modal=m;selected=-1;render()}
function start(){
 if(s.lv===4||s.rest&&s.date>=s.deadline)return show('end')
 if(s.rest)s.date++
 s.rest=false;s.t=trip();show()
}
function leave(){
 const t=s.t
 s.herbs+=t.prayed?8:0;s.gold+=t.bag.length?3*s.skills[3]:0
 s.runs++;if(t.bag.length>=3)s.task=1
 s.store.push(...t.bag);s.found=[...new Set([...s.found,...t.bag.map(x=>x.id)])]
 s.t=null;s.rest=true;show('sell')
}
function dispose(j,sell){
 const items=j<0?s.store.splice(0):s.store.splice(j,1)
 if(sell)s.gold+=total(items,value)
 else s.herbs+=total(items,power)
 render();msg((sell?'灵石 +':'待炼灵气 +')+total(items,sell?value:power))
}
function market(){
 const a=s.store
 return `<h2>回洞府理宝</h2><p>第 ${s.date} 天　灵石 ${s.gold}　待炼灵气 ${s.herbs}</p>
 <div class="wares">${a.map((x,j)=>`<div class="row"><div class="gem q${x.q}">${icon(x.id)}</div><span>${qualities[x.q]} · ${names[x.id]}<br><small>${area(x)}格</small></span>${btn('卖 '+value(x),'dispose('+j+',true)')}${btn('炼 '+power(x),'dispose('+j+',false)','red')}</div>`).join('')||'<p>宝物已整理完毕</p>'}</div>
 ${a.length?`<div class="row">${btn('全卖 '+total(a,value),'dispose(-1,true)')}${btn('全炼 '+total(a,power),'dispose(-1,false)','red')}</div>`:''}
 <p>炼化所得灵气，在洞府凝神修炼后计入修为。</p>${btn('返回洞府','show()')}`
}
function train(){
 if(!s.herbs)return s.store.length?show('sell'):msg('探索后炼化宝物获得灵气')
 const n=Math.round(s.herbs*bonus());s.qi+=n;s.herbs=0;chime(784);render();msg('修为 +'+n)
}
function upgrade(){
 const cost=(s.rows-3)*60
 if(s.rows>=6)return
 if(s.gold<cost)return msg('还差 '+(cost-s.gold)+' 灵石')
 s.gold-=cost;s.rows++;render();msg('乾坤袋已扩充四格')
}
function thunder(){
 if(++s.bolt>=3){
 s.qi-=need[s.lv++];s.deadline=s.date+7;s.bolt=0;show('win')
 }else render()
 chime(190);$('#art').animate([{filter:'brightness(3)'},{filter:'none'}],450)
}
function rebirth(){
 const {quiet,found,skills,round,day}=s
 s={...fresh(),quiet,found,skills,round:round+1,day};show()
}
function overlay(){
 const t=s.t,m=modal
 if(t?.hp)return '<h2>灵狼拦路</h2><button onclick="hit()">'+icon(13)+'</button><p>气血　'+ '◆ '.repeat(t.hp)+'</p>'+btn('点击出剑','hit()','red')
 if(s.bolt)return '<h2>三重雷劫</h2>'+icon(14)+'<p>已接下 '+s.bolt+' 道天雷</p>'+btn('引雷入体','thunder()','red')
 if(m==='win')return '<h2>'+levels[s.lv]+' · 大成</h2>'+icon(15)+'<p>'+(s.lv===4?'霞举飞升，与天地同寿。':'渡劫成功，获得新的七天。下次期限为第 '+s.deadline+' 天。')+'</p>'+btn('返回洞府','show()')
 if(m==='end')return '<h2>'+(s.lv===4?'飞升圆满':'七日将尽')+'</h2><p>第 '+s.round+' 世 · '+levels[s.lv]+'境 · 回洞府 '+s.runs+' 次</p><p>'+(s.lv===4?'已修成正果。':'今日仍可炼化、修炼并渡劫，不能再出发。')+'开启新一世将保留功法和图鉴，重置境界、灵石、宝物和乾坤袋。</p><div class="row">'+btn('返回洞府','show()')+btn('转世重修','rebirth()','red')+'</div>'
 if(m==='sell')return market()
 if(m==='手札'||m==='help')return '<h2>寻仙手札</h2><p>七天内修满并渡劫，成功续七天。每日一次入谷，灵力 60。新地点耗 5，固定一成遇敌，重访免费。第三处有 '+(30-5*s.skills[0])+'% 概率遗失一件袋中宝物。</p><p>点箱搜宝，再点宝物收入。选中袋中宝物后点空格移动，也可以旋转或放回。点底部回洞府立即结束当天探索，带回乾坤袋中的宝物。</p><p>白、绿、蓝、紫、橙每格可炼 6、10、15、22、32 灵气，或卖 3、5、8、12、18 灵石。</p>'+btn('知道了','show()')
 if(m==='altar')return '<h2>问道台</h2><p>'+(t.prayed?'已参悟，回洞府额外获得 8 灵气。':'静心参悟，回洞府额外获得 8 灵气。每日限一次。')+'</p><div class="row">'+btn('返回山谷','show()')+(t.prayed?'':btn('静心参悟','pray()','red'))+'</div>'
 if(m==='bag')return '<h2>乾坤袋</h2><p>进入地点可调整宝物位置。</p>'+ring(false)+btn('继续探索','show()')
 return pages(m)
}
function render(){
 try{localStorage.setItem(key,JSON.stringify(s))}catch{}
 const t=s.t,local=t?.inside,offset=$('.treasures')?.scrollLeft||0
 $('#art').className=t?(local?'':'overview'):'home'
 const html=t?(local?localMap(t):world(t)):hall()
 const body=overlay(),scroll=$('.wares')?.scrollTop||0
 $('#ui').innerHTML=html+(body?'<div class="veil"><div class="panel">'+body+'</div></div>':'')
 if($('.treasures'))$('.treasures').scrollLeft=offset
 if($('.wares'))$('.wares').scrollTop=scroll
}
$('#dust').innerHTML=Array.from({length:8},()=>'<span style="left:'+Math.random()*100+'%;top:'+Math.random()*112+'%;animation-delay:-'+Math.random()*7+'s"></span>').join('')
render()




