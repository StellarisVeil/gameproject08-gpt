const regions=[
 // 名称、主要产物、掉落池、地图位置、近景编号
 ['灵草庐','灵药',[1,3,5,6,10],3],
 ['藏经阁','心法',[2,4,7,8,10],1],
 ['水月洞','珍宝',[0,7,9,11,8],8],
 ['霜松岭','雪莲',[6,6,6,1,8,11],0,0],
 ['观星台','星辰珠',[11,11,11,0,4,7],2,1],
 ['断云桥','凤羽',[10,10,10,2,7,4],4,2],
 ['试剑峰','寒光剑',[8,8,8,0,4,2],5,3],
 ['幽篁谷','玉葫芦',[5,5,5,1,3,4],6,4],
 ['长生殿','心法卷',[4,4,4,3,6,9],7,5],
 ['飞瀑涧','灵晶',[0,0,0,6,8,11],9,6],
 ['古道关','古钱',[2,2,2,4,8,9],10,7],
 ['丹霞炉','玄天鼎',[9,9,9,0,3,5],11,8],
 ['净莲池','紫灵丹',[3,3,3,6,7,11],13,9],
 ['朱雀门','赤心花',[1,1,1,10,4,3],14,10],
 ['渔隐村','古钱',[2,2,2,5,7,1],15,11],
 ['含珠屿','青玉环',[7,7,7,11,0,9],17,12],
 ['归云渡','水运珍货',[2,7,11,11,5,0],16,14]
]
const places=regions.map(r=>r[0]),pools=regions.map(r=>r[2])
const altar=regions.length,dock=regions.length-1
function makeRoom(i){
 return [6,8,10,12].map((cost,k)=>({cost,x:roll(i,k)}))
}
function expandMap(t){
 if(!t||t.rooms.length>=regions.length)return
 if(t.rooms.length===16&&t.where>=16)t.where=t.where===16?altar:dock
 if(t.rooms.length===3&&t.where>=3)t.where=t.where===3?altar:dock
 while(t.rooms.length<regions.length)t.rooms.push(makeRoom(t.rooms.length))
}
const weights=[[55,84,96,99],[36,71,91,98],[22,55,84,96],[10,38,72,92]]
function roll(i,k){
 const id=pick(pools[i]),n=sizes[id],r=Math.random()*100
 const q=weights[k].filter(v=>r>=v).length
 const w=n===4?2:pick([1,n])
 return {id,q,w,h:n/w}
}
function trip(){
 return {energy:60,opened:0,seen:[],bag:[],hp:0,where:dock,rooms:pools.map((_,i)=>makeRoom(i))}
}
function visit(i){
 const t=s.t
 if(!t.seen.includes(i)){
 if(t.energy<5)return msg('灵力不足，可免费重访或回洞府')
 t.energy-=5
 if(t.seen.length===2&&t.bag.length&&Math.random()<.3-.05*s.skills[0]){
 const lost=t.bag.splice(Math.floor(Math.random()*t.bag.length),1)[0]
 msg('山雾卷走了'+names[lost.id])
 }
 t.seen.push(i)
 if(Math.random()<.1)t.hp=4-s.skills[1]
 }
 t.where=i;t.inside=true;show()
}
function hit(){
 const t=s.t
 if(!--t.hp){t.rooms[t.where].push({cost:0,x:{id:11,q:2,w:1,h:1}});msg('灵狼退散，掉落蓝品星辰珠')}
 render()
}
function pray(){s.t.where=altar;s.t.prayed=true;show();msg('回洞府额外获得 8 灵气')}
function fits(b,x,p){
 if(p%4+x.w>4||p+4*(x.h-1)+x.w>4*s.rows)return false
 return b.every(y=>y===x||p%4+x.w<=y.p%4||y.p%4+y.w<=p%4||(p>>2)+x.h<=(y.p>>2)||(y.p>>2)+y.h<=(p>>2))
}
function auto(b,x){
 for(let d=0;d<2;d++){
 for(let p=0;p<4*s.rows;p++)if(fits(b,x,p)){x.p=p;b.push(x);return true}
 ;[x.w,x.h]=[x.h,x.w]
 }
 return false
}
function sortBag(){
 const b=[]
 for(const x of [...s.t.bag].sort((a,b)=>area(b)-area(a)))if(!auto(b,{...x}))return msg('无法自动整理，可手动调整')
 s.t.bag=b;show()
}
function searchAt(k){
 const t=s.t,r=t.rooms[t.where][k]
 if(!r.x)return
 if(r.cost){
 if(t.energy<r.cost)return msg('灵力不足，可整理或回洞府')
 t.energy-=r.cost;t.opened++;r.cost=0;chime(820);selected=-1;render()
 return
 }
 if(!auto(t.bag,r.x))return msg('空位不足，可调整或放回宝物')
 r.x=null;selected=-1;render()
}
function moveTo(p){
 const t=s.t,x=t.bag[selected]
 if(!x)return
 if(!fits(t.bag,x,p))return msg('此处放不下')
 x.p=p;show()
}
function rotate(){
 const b=s.t.bag,x=b[selected]
 const other=b.filter(y=>y!==x)
 const y={...x,w:x.h,h:x.w}
 for(const p of [x.p,...Array.from({length:s.rows*4},(_,k)=>k)]){
 if(fits(other,y,p)){b[selected]={...y,p};render();return}
 }
 msg('没有足够的旋转空间')
}
function putBack(){
 const t=s.t,x=t.bag.splice(selected,1)[0],a=t.rooms[t.where],empty=a.find(r=>!r.x)
 if(empty)empty.x=x
 else a.push({cost:0,x})
 show()
}
function ring(edit){
 const b=s.t.bag,x=b[selected]
 return `<div class="row"><h3>乾坤袋　${total(b,area)}/${s.rows*4}</h3><small>可卖 ${total(b,value)}　可炼 ${total(b,power)}</small></div>
 <div class="board" style="--rows:${s.rows}">
 ${Array.from({length:4*s.rows},(_,p)=>`<button class="cell" aria-label="第${p+1}格" style="grid-area:${1+(p>>2)}/${1+p%4}" onclick="moveTo(${p})"></button>`).join('')}
 ${b.map((y,j)=>`<button class="block q${y.q} ${selected===j?'chosen':''}" style="grid-area:${1+(y.p>>2)}/${1+y.p%4}/span ${y.h}/span ${y.w}" onclick="${edit?'selected=selected==='+j+'?-1:'+j+';render()':'msg(\''+names[y.id]+' · '+area(y)+'格 · 可卖'+value(y)+'\')'}">${icon(y.id)}<small>${qualities[y.q]}·${area(y)}</small></button>`).join('')}
 </div>${edit?`<div class="tools">${x?`<span>${names[x.id]} · 点空格移动</span><button onclick="rotate()">旋转</button><button onclick="putBack()">放回</button>`:'<span>点宝物收入 · 点戒内宝物调整</span><button onclick="sortBag()">整理</button>'}</div>`:''}`
}
function statusBar(t){
 return `<div class="daybar"><span>第 ${s.date} 天</span><span>灵力 ${t.energy}/60</span><span>灵石 ${s.gold}</span><button onclick="show('help')">手札</button></div>`
}
function localMap(t){
 const i=t.where,a=t.rooms[i],tile=regions[i][4]
 const view=tile==null?"land"+i:"atlas"
 return `<div class="explore" style="--rows:${s.rows}"><div class="vista ${view}" style="--tx:${[16.667,50,83.333][(tile??0)%3]}%;--fix:${((tile??0)%3-1)*(-33.333)}cqw;--ty:${[1.4,26.5,50,73,98][Math.floor((tile??0)/3)]}%"></div>
 ${statusBar(t)}<div class="summary">${places[i]}　·　剩余 ${a.filter(r=>r.cost).length} 箱　·　今日已开 ${t.opened??0} 箱</div>
 <div class="bottom"><div class="treasures">${a.map(({cost,x},k)=>`<button class="cache" onclick="searchAt(${k})" ${x?'':'disabled'}>${!x?'<span>已取</span>':cost?`<span>灵力 ${cost}</span><div class="chest"></div>`:`<span>${qualities[x.q]} · ${names[x.id]}</span><div class="gem q${x.q}">${icon(x.id)}</div><span>${x.w}×${x.h} 卖${value(x)} 炼${power(x)}</span>`}</button>`).join('')}</div>
 <div class="inventory">${ring(true)}<div class="row">${btn('换地点','s.t.inside=false;show()')}${btn('回洞府','leave()','red')}</div></div></div></div>`
}

// 地标中心与题字偏移，单位为画面百分比
const anchors=[
 [11,5,4,3.2],[83,9,-2,4.4],[50,16,0,-3.5],
 [14,28,0,-4.5],[32,32.5,2,-3.2],[91,23,-8,-3.5],
 [56,31,1,-3.5],[78,38,0,4.7],[88,50,-3,3.9],
 [14,39,0,-3.6],[16,46.5,-4,3.2],[25,52,6,3.1],
 [37,68,0,-3.2],[59,63,0,-3.8],[85,62,-1,-3.6],
 [18,76,1,5.6],[60,83,-4,-4.2],[88,76,-2,3.7]
]
function world(t){
 const nodes=[...regions,['问道台','参悟',null,12]]
 const sites=nodes.map(([name,feature,_,slot],i)=>{
 const action=i===altar?"show('altar')":'visit('+i+')'
 const visited=t.seen.includes(i),here=t.where===i
 const detail=visited?'余 '+t.rooms[i].filter(r=>r.x).length+' 件':i===altar&&t.prayed?'已参悟':feature
 const [x,y,dx,dy]=anchors[slot]
 return `<button data-node="${i}" aria-label="${name} · ${detail}" class="site ${here?'current':''} ${visited?'visited':''}" style="left:${x}%;top:${y}%;--dx:${dx}cqw;--dy:${dy*.94}cqh" onclick="${action}"><span>${name}</span></button>`
 }).join('')
 return statusBar(t)+`<div class="terrain">${sites}</div><div class="mapline">栖霞谷　${t.seen.length}/${regions.length}　·　初访耗 5 灵力</div><footer>${btn('乾坤袋 <small>'+total(t.bag,area)+'/'+s.rows*4+'</small>',"show('bag')")}${btn('回洞府','leave()','red')}</footer>`
}



