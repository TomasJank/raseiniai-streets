"""Gamepad and phone thumbstick: analog steer, throttle, brake and walk. Splices pad.js (wraps driveCar and frame), patches
driveCar0 and carentry's ceKeys to read PADN when an analog source is active (null means the keys, so the keyboard is unchanged).
Runs after carentry.

usage: add_pad.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()

def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:60])
    h = h.replace(a, b)

rep("const up=!c.dead&&!(c.ride&&c.ride.tip)&&down('KeyW','ArrowUp'),dn=down('KeyS','ArrowDown'),hand=down('Space');\n  const st=(down('KeyA','ArrowLeft')?1:0)-(down('KeyD','ArrowRight')?1:0);",
    "const th=PADN.th??(down('KeyW','ArrowUp')?1:0),bk=PADN.bk??(down('KeyS','ArrowDown')?1:0),up=!c.dead&&!(c.ride&&c.ride.tip)&&th>.04,dn=bk>.04,hand=down('Space');\n  const st=PADN.st??((down('KeyA','ArrowLeft')?1:0)-(down('KeyD','ArrowRight')?1:0));")
rep("c.speed+=(c.speed<0?20:P3.A*SF.acc*(1-c.speed/MAX))*dt;", "c.speed+=(c.speed<0?20*th:P3.A*SF.acc*th*(1-c.speed/(MAX*th)))*dt;")
rep("c.speed-=(c.speed>0?P3.brake:6)*dt;", "c.speed-=(c.speed>0?P3.brake:6)*bk*dt;")
rep("function ceKeys(){\n", "function ceKeys(){\n  if(PADN.my!=null)return padWalk();\n")

a = '// ---------- boot ----------'
rep(a, open(os.path.join(here, 'pad.js'), encoding='utf-8').read() + a)
open(path, 'w', encoding='utf-8').write(h)
print('pad ok')
