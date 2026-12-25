from playwright.sync_api import sync_playwright
from pathlib import Path
SHOTS=Path('_temp/screenshots');SHOTS.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for w,h in [(390,844),(360,640)]:
  p=b.new_page(viewport=dict(width=w,height=h))
  p.goto(Path("index.html").resolve().as_uri())
  p.evaluate("Math.random=()=>.5;start()")
  p.wait_for_timeout(450)
  p.screenshot(path=str(SHOTS/f"valley{w}.png"))
  assert p.locator('.site').count()==18
  for i in range(17):
   p.evaluate('s.t.energy=60')
   p.locator(f'[data-node="{i}"]').click(timeout=1800)
   assert p.evaluate('s.t.where')==i
   if i>=3 and w==390:
    p.wait_for_timeout(100)
    p.screenshot(path=str(SHOTS/f"site{i}.png"),clip=dict(x=0,y=0,width=w,height=340))
   p.locator('.cache').first.click()
   p.locator('.cache').first.click()
   assert p.evaluate("s.t.bag.length")==1
   p.evaluate("s.t.bag=[]")
   p.get_by_text('换地点').click()
  p.evaluate("s.t.rooms.length=3;s.t.where=4;s.t.seen=[0];render()")
  p.reload()
  assert p.evaluate("s.t.rooms.length===17 && s.t.where===16 && s.t.rooms[0][0].x===null")
  p.evaluate("s.t.rooms.length=16;s.t.where=16;render()")
  p.reload()
  assert p.evaluate('s.t.where===17 && s.t.rooms.length===17')
  p.get_by_text('乾坤袋').click()
  p.get_by_text('继续探索').click()
  p.get_by_text('回洞府',exact=True).click()
  assert p.evaluate('s.t===null&&s.rest')
  print(w,'ok')

