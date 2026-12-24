from playwright.sync_api import sync_playwright
from pathlib import Path
SHOTS=Path('_temp/screenshots');SHOTS.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport={'width':1990,'height':844})
 p.goto(Path('index.html').resolve().as_uri())
 p.set_content('<body style="margin:0;background:#e2eeed;display:flex;gap:10px">'+''.join('<img src="'+(SHOTS/(f+'.png')).resolve().as_uri()+'">' for f in ['lobby','map','local','library','cave']))
 p.screenshot(path=str(SHOTS/'qing-preview.png'))

