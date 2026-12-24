const arts=['御风','剑诀','凝气','雷法']
const effect=['第三处遗失概率降低 5 个百分点','灵狼气血减少 1 点','修炼所得提高 10%','每次带宝回洞府多得 3 灵石']
const prices=[12,16,20,24]
const medal=n=>`<span class="medal" style="background-position:${n%3*50}% ${Math.floor(n/3)*50}%"></span>`
const cost=i=>prices[i]*(1+s.skills[i])
const today=()=>new Date().toLocaleDateString()
function hall(){
 const ready=s.qi>=need[s.lv]
 const menu=['签到','悬赏','图鉴','乾坤袋','修行','设置']
 return `<div class="hall">
 <div class="hud"><button class="portrait" aria-label="修行手札" onclick="show('help')"></button><span>${levels[s.lv]}境</span>
 <span class="purse"><u></u>${s.gold}</span><span class="purse"><u></u>${s.herbs}</span>
 <button aria-label="设置音效" onclick="show('设置')">${medal(5)}</button></div>
 <div class="scroll"><span>修为</span><div class="track"><div style="width:${Math.min(100,100*s.qi/(need[s.lv]||1))}%"></div><strong>${s.qi} ${need[s.lv]?'/ '+need[s.lv]:'· 圆满'}</strong></div>
 <button onclick="${ready?'s.bolt=0;thunder()':'train()'}">${ready?'突破渡劫':'凝神修炼'}</button></div>
 ${menu.map((name,i)=>`<button class="side" style="${i<3?'left':'right'}:1%;top:${16+i%3*9.6}%" onclick="show('${i===5?"手札":name}')">${medal(i===5?2:i)}<span>${i===5?'手札':name}</span>${(i===0&&s.day!==today()||i===1&&s.task===1)?'<sup></sup>':''}</button>`).join('')}
 <button class="start" onclick="start()"><span>${s.lv===4?"飞升圆满":s.rest?(s.date>=s.deadline?"期限已至":"次日出发"):"进入秘境"}</span></button>
 <div class="cycle"><span>第 ${s.date} 天 · ${s.lv===4?"已飞升":s.deadline===s.date?"今日须渡劫":"第 "+s.deadline+" 天内渡劫"}</span><button onclick="show('sell')">理宝 ${s.store.length}</button></div><div class="shelf"><h3>功法阁</h3>
 ${arts.map((name,i)=>`<button class="skill" onclick="show('skill${i}')">${medal([6,7,4,8][i])}<span>${name} <small>${s.skills[i]?'· '+s.skills[i]+'重':''}</small><div><u></u>${s.skills[i]===3?'已圆满':cost(i)}</div></span><strong>${s.skills[i]===3?'✓':'+'}</strong></button>`).join('')}
 </div></div>`
}
function learn(i){
 if(s.skills[i]>=3)return
 if(s.gold<cost(i))return msg('还差 '+(cost(i)-s.gold)+' 灵石')
 s.gold-=cost(i);s.skills[i]++;show();msg(arts[i]+'已提升至'+s.skills[i]+'重')
}
function pages(m){
 const close=btn('返回洞府','show()')
 const page=(title,body,action='')=>'<h2>'+title+'</h2><hr>'+body+'<hr><div class="row">'+close+action+'</div>'
 if(m==='签到')return page('每日签到','<p>今日可得 12 灵石</p>',s.day===today()?'今日已领':btn('领取','s.day=today();s.gold+=12;show();msg("灵石 +12")'.replaceAll('"',"'"),'red'))
 if(m==='悬赏')return page('寻宝悬赏','<p>一次带回三件或更多宝物<br>赏金 18 灵石</p>',s.task?btn('领取','s.gold+=18;s.task=0;show()','red'):'尚未完成')
 if(m==='图鉴')return page('珍宝图鉴',`<p>已带回 ${s.found.length} / 12</p><div class="catalog">${names.map((n,i)=>`<div style="opacity:${s.found.includes(i)?1:.5}">${icon(i)}<br>${n}</div>`).join('')}</div>`)
 if(m==='乾坤袋')return page('乾坤袋','<p>当前容量 '+s.rows*4+' 格<br>每次扩容增加 4 格</p>',s.rows<6?btn('扩容 · '+60*(s.rows-3)+' 灵石','upgrade()','red'):'已满级')
 if(m==='修行')return page('修行录','<p>'+levels.join(' → ')+'</p><p>当前境界 · '+levels[s.lv]+'<br>累计回洞府 '+s.runs+' 次<br>可炼灵气 '+s.herbs+'　灵石 '+s.gold+'</p>',btn('凝神修炼','train()'))
 if(m==='设置')return page('洞府设置','<p>进度自动保存在当前浏览器</p>',btn(s.quiet?'开启音效':'关闭音效','s.quiet=!s.quiet;render()'))
 if(m.startsWith('skill')){
 const i=+m.at(-1)
 return page(arts[i]+' · '+s.skills[i]+'重','<p>每升一重，'+effect[i]+'。<br>最高三重</p>',s.skills[i]<3?btn('修习 · '+cost(i)+' 灵石','learn('+i+')','red'):'已圆满')
 }
 return ''
}



