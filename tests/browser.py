from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':390,'height':830},has_touch=True,is_mobile=True)
 p.set_default_timeout(4500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda msg:print(msg.text[:130]) if msg.type=='error' else None)
 p.goto('http://127.0.0.1:8210')
 p.wait_for_timeout(1200)
 print(p.locator('body').inner_text()[:250],errors)
 p.screenshot(path='/tmp/studio.png')
 def tap(s):p.locator(s).tap()
 def named(t):p.get_by_text(t,exact=True).last.tap()
 tap('#two');tap('#build');named('Стена');named('Добавить')
 def project():return p.evaluate('JSON.parse(localStorage[localStorage.current])')
 assert len(project()['items'])==30
 tap('#undo');assert len(project()['items'])==29
 tap('#redo');p.reload();p.wait_for_timeout(500);assert len(project()['items'])==30
 tap('#level');named('＋ Добавить этаж');assert project()['levels']==2
 tap('#cost');assert '₽' in p.locator('#body').inner_text();tap('#close')
 tap('#projects')
 with p.expect_download() as dl:named('Экспорт для Pascal')
 dl.value.save_as('/tmp/mobile-scene.json')
 p.set_input_files('#file','/tmp/mobile-scene.json')
 p.wait_for_timeout(600);assert len(project()['items'])==30
 assert not errors,errors
 print('PASS')
