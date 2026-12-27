import subprocess as sp,time,re,xml.etree.ElementTree as ET,base64
def adb(*args):return sp.check_output(['adb',*args])
def tree():
 adb('shell','uiautomator','dump','/sdcard/view.xml')
 return ET.fromstring(adb('exec-out','cat','/sdcard/view.xml'))
def node(t):
 root=tree()
 for n in root.iter():
  if t.casefold() in (n.get('text','')+' '+n.get('content-desc','')).casefold():return n
 print([n.get('text','')[:50] for n in root.iter() if n.get('text')][:48])
 raise ValueError(t)
def tap(t):
 l,u,r,b=map(int,re.findall('[0-9]+',node(t).get('bounds')))
 adb('shell','input','tap',str((l+r)//2),str((u+b)//2));time.sleep(.65)
def screen(name):
 raw=base64.b64encode(adb('exec-out','screencap','-p')).decode()
 for i in range(0,len(raw),5000):print(name+'_'+raw[i:i+5000])
def start():
 adb('shell','am','start','-W','-n','ru.djalka.design/.MainActivity');time.sleep(6)
start()
screen('SCENE')
node('Дом на склоне')
tap('План');tap('Строить');tap('Стена');tap('Добавить')
node('Изменить')
tap('Смета');node('₽');screen('COST')
adb('shell','input','keyevent','4');time.sleep(1)
tap('этаж');tap('Добавить этаж')
adb('shell','am','force-stop','ru.djalka.design')
start();node('2 этаж')
tap('Дом на склоне')
adb('shell','input','swipe','500','1700','500','540','450')
tap('Движок')
print('ENGINE', [n.get('text') for n in tree().iter() if 'WebGPU' in n.get('text','')])
print('PASS launch, edit, estimate, reopen')
