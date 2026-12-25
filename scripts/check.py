from playwright.sync_api import sync_playwright
from pathlib import Path
SHOTS=Path('_temp/screenshots');SHOTS.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 for width,height,file in [(390,844,'index.html'),(360,640,'_temp/build/Qixia.html')]:
  p=b.new_page(viewport=dict(width=width,height=height))
  errors=[]
  p.on("pageerror",lambda e: errors.append(str(e)))
  p.goto(Path(file).resolve().as_uri())
  ev=p.evaluate
  def shot(n):
   p.wait_for_timeout(350)
   p.screenshot(path=str(SHOTS/(n+('' if width==390 else '-sm')+'.png')))
  def click(t):p.get_by_text(t,exact=False).first.click(timeout=2400)
  def tap(q):p.locator(q).first.click(timeout=2400)
  ev('window.rolls=[0,.2,.4,.5,.8,.9,.94,.8,.99,.2];Math.random=()=>rolls.shift()??.55')
  shot('lobby')
  click('进入秘境')
  ev('rolls=[0,.2,.4,.5,.5,.9,.94,.8,.99,.2];s.t=trip();Math.random=()=>.55;render()')
  shot('map')
  click('灵草庐')
  shot('local')
  for i in range(4):
   tap('.cache:nth-child('+str(i+1)+')')
   if i<3:tap('.cache:nth-child('+str(i+1)+')')
  shot('search')
  assert ev('s.t.bag.map(area).join()')=='1,2,3'
  assert ev('s.t.energy')==19
  tap('.block.q1')
  click('旋转')
  tap('.cell:nth-child(9)')
  assert ev('s.t.bag[1].p===8')
  click('换地点')
  ev('Math.random=()=>0')
  click('水月洞')
  for _ in range(4): click('点击出剑')
  p.wait_for_timeout(2000)
  shot('cave')
  click('换地点')
  ev('Math.random=()=>.2')
  click('藏经阁')
  assert ev('s.t.bag.length')==2
  p.wait_for_timeout(2000)
  shot('library')
  click('回洞府')
  shot('sell')
  tap('.wares .btn')
  click('全炼')
  click('返回洞府')
  click('凝神修炼')
  click('次日出发')
  assert ev('s.date===2&&s.t.energy===60&&s.gold>0&&s.qi>0')
  ev('s.date=7;leave();show()')
  click('期限已至')
  click('返回洞府')
  ev('s.qi=420;render()')
  click('突破渡劫')
  click('引雷入体')
  click('引雷入体')
  click('返回洞府')
  p.reload()
  assert ev('s.deadline===14&&s.lv===1')
  ev('s.date=14;render()')
  click('期限已至')
  click('转世重修')
  assert ev('s.round===2&&s.date===1&&s.found.length>0')
  assert not errors,errors
  print(file,'ok')




