"""On-screen text of the base game (v37) in Lithuanian, and the controls panel grouped under headings with the map loader moved
into it. Later steps write their own text in Lithuanian and put their panel rows into these groups (#hDrive, #hFoot, #hFight,
#hWorld, #hGame, #hTips).

usage: add_lt.py page.html   (edits in place; run right after add_importmap.py)
"""
import sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()


def rep(a, b, n=1):
    global h
    assert h.count(a) == n, (h.count(a), a[:80])
    h = h.replace(a, b)


rep('<!doctype html><html><head>', '<!doctype html><html lang="lt"><head>')

rep('#help{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:10px 12px;font-size:12.5px;line-height:1.55;display:grid;grid-template-columns:auto 1fr;gap:2px 12px}\n'
    '#help kbd{font-family:var(--mono);font-size:11px;color:var(--amber)}\n',
    '#tl .chips{width:max-content;max-width:calc(100vw - 32px)}\n'
    '#tl:has(#help:not([hidden])){z-index:7}\n'
    '#tl{max-height:calc(100vh - 56px);max-height:calc(100dvh - 56px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))}\n'
    '#help{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:4px 14px 6px;font-size:12.5px;line-height:1.45;box-sizing:border-box;'
    'width:min(340px,calc(100vw - 32px));min-height:0;overflow-y:auto}\n'
    '#help section{display:grid;grid-template-columns:auto 1fr;gap:1px 10px;align-items:baseline;padding-bottom:6px}\n'
    '#help h4{grid-column:1/-1;margin:6px 0 2px;padding-bottom:2px;border-bottom:1px solid var(--line);font-family:var(--display);font-weight:700;font-size:15px;letter-spacing:.06em;text-transform:uppercase}\n'
    '#help kbd{font-family:var(--mono);font-size:11px;color:var(--amber);white-space:nowrap}\n'
    '#help .chip{padding:2px 8px;font-size:11px}\n'
    '@media (min-width:1000px){#help{display:grid;grid-template-columns:1fr 1fr;align-items:start;column-gap:24px;width:690px}}\n')

rep('''  <div id="placeSub">Loading…</div>
  <div class="chips click">
    <button class="chip" id="bLoad" type="button">Load map</button>
    <button class="chip" id="bMap" type="button">Map (M)</button>
    <button class="chip" id="bHelp" type="button">Controls (H)</button>
  </div>
  <div id="help" class="click">
    <kbd>W A S D</kbd><span>Drive or walk (arrows work too)</span>
    <kbd>Space</kbd><span>Handbrake: hold while steering to drift</span>
    <kbd>Q</kbd><span>Horn, clears people out of the way</span>
    <kbd>V</kbd><span>Sound on or off</span>
    <kbd>T</kbd><span>Skip ahead 3 hours</span>
    <kbd>Y</kbd><span>Change the weather</span>
    <kbd>E</kbd><span>Get out, or take the nearest car</span>
    <kbd>C</kbd><span>Switch chase / top-down camera</span>
    <kbd>M</kbd><span>Full map, click to set a waypoint</span>
    <kbd>N</kbd><span>New job, or cancel a race or a friend's errand</span>
    <kbd>Rings</kbd><span>Yellow: job · Blue: garage, repairs the car and loses the police · Pink: race</span>
    <kbd>R</kbd><span>Put the car back on the road</span>
    <kbd>Shift</kbd><span>Run on foot</span>
  </div>
''', '''  <div id="placeSub">Kraunama…</div>
  <div class="chips click">
    <button class="chip" id="bMap" type="button">Žemėlapis (M)</button>
    <button class="chip" id="bHelp" type="button">Valdymas (H)</button>
  </div>
  <div id="help" class="click"><div>
    <section id="hDrive"><h4>Vairavimas</h4>
    <kbd>W A S D</kbd><span>Vairuoti (tinka ir rodyklės)</span>
    <kbd>Space</kbd><span>Rankinis; su posūkiu – slydimas</span>
    <kbd>Q</kbd><span>Signalas, žmonės pasitraukia</span>
    <kbd>E</kbd><span>Išlipti</span>
    <kbd>R</kbd><span>Atgal į kelią</span>
    </section>
    <section id="hFoot"><h4>Pėsčiomis</h4>
    <kbd>W A S D</kbd><span>Eiti</span>
    <kbd>Shift</kbd><span>Bėgti</span>
    <kbd>E</kbd><span>Sėsti į artimiausią mašiną</span>
    </section>
    <section id="hFight"><h4>Kova</h4>
    </section>
    </div><div>
    <section id="hWorld"><h4>Pasaulis</h4>
    <kbd>M</kbd><span>Žemėlapis; spustelk – tikslas</span>
    <kbd>N</kbd><span>Naujas darbas / atšaukti užduotį</span>
    <kbd>C</kbd><span>Kamera iš paskos / iš viršaus</span>
    <kbd>T</kbd><span>Laikas +3 val.</span>
    <kbd>Y</kbd><span>Keisti orą</span>
    </section>
    <section id="hGame"><h4>Žaidimas</h4>
    <kbd>V</kbd><span>Įjungti / išjungti garsą</span>
    <kbd>OSM</kbd><span><button class="chip" id="bLoad" type="button">Įkelti žemėlapį</button></span>
    </section>
    <section id="hTips"><h4>Patarimai</h4>
    <kbd>Žiedai</kbd><span>Geltonas – darbas · mėlynas – servisas: sutaiso mašiną, atsikratai policijos · rožinis – lenktynės</span>
    </section>
  </div></div>
''')

rep('<div class="lbl" id="mLbl">Delivery to</div>', '<div class="lbl" id="mLbl">Pristatymas</div>')
rep('<small>KM/H</small>', '<small>km/h</small>')

for a, b in [('aria-label="Steer left"', 'aria-label="Sukti kairėn"'), ('aria-label="Steer right"', 'aria-label="Sukti dešinėn"'),
             ('aria-label="Accelerate"', 'aria-label="Greitinti"'), ('aria-label="Brake or reverse"', 'aria-label="Stabdyti ar atbulinė"'),
             ('aria-label="Get in or out"', 'aria-label="Sėsti ar išlipti"'), ('aria-label="Horn">HORN<', 'aria-label="Signalas">SIGNALAS<'),
             ('aria-label="Switch camera">CAM<', 'aria-label="Keisti kamerą">KAMERA<')]:
    rep(a, b)

rep('<b>Map</b> &nbsp;Click to set a waypoint. Drag to move, scroll to zoom.',
    '<b>Žemėlapis</b> &nbsp;Spustelk – tikslas · tempk – judinti · ratukas – mastelis')
rep('aria-label="Zoom in"', 'aria-label="Priartinti"')
rep('aria-label="Zoom out"', 'aria-label="Atitolinti"')
rep('id="bMapClose" type="button">Close (M)<', 'id="bMapClose" type="button">Uždaryti (M)<')

# the map loader
rep('<p class="lede">Raseiniai is built in. To drive a fresher copy of the map, or a different town, load an OpenStreetMap export:</p>',
    '<p class="lede">Raseiniai jau yra žaidime. Jei nori naujesnio žemėlapio ar kito miesto, įkelk OpenStreetMap eksportą:</p>')
rep('<li><div>Open the <a id="turboLink" href="#" target="_blank" rel="noopener">prepared Raseiniai map query</a> on Overpass Turbo. It runs by itself and covers the whole town.',
    '<li><div>Atidaryk <a id="turboLink" href="#" target="_blank" rel="noopener">paruoštą Raseinių užklausą</a> Overpass Turbo svetainėje. Ji pasileis pati ir apims visą miestą.')
rep('id="bCopy" type="button">Copy<', 'id="bCopy" type="button">Kopijuoti<')
rep('<li><div>Click <b>Export</b>, then <b>Download</b> next to “raw OSM data”. You get a file called <span',
    '<li><div>Spausk <b>Export</b>, tada <b>Download</b> prie „raw OSM data“. Gausi failą <span')
rep('<li><div>Drop that file below. Any OpenStreetMap <span style="font-family:var(--mono);font-size:12.5px">.osm</span> export works, including the <a href="https://www.openstreetmap.org/export#map=16/55.3800/23.1200" target="_blank" rel="noopener">Export button on openstreetmap.org</a> for a smaller area.</div></li>',
    '<li><div>Nutempk tą failą žemiau. Tinka bet koks OpenStreetMap <span style="font-family:var(--mono);font-size:12.5px">.osm</span> eksportas, ir iš <a href="https://www.openstreetmap.org/export#map=16/55.3800/23.1200" target="_blank" rel="noopener">openstreetmap.org mygtuko Export</a> mažesniam plotui.</div></li>')
rep('<strong>Drop export.osm here</strong>', '<strong>Nutempk export.osm čia</strong>')
rep('id="fileLbl">Choose file<', 'id="fileLbl">Pasirinkti failą<')
rep('id="bDemo" type="button">Back to Raseiniai<', 'id="bDemo" type="button">Atgal į Raseinius<')
rep('<p class="fine">The built-in map is OpenStreetMap data from 19 October 2026. A file you load stays in this browser.</p>',
    '<p class="fine">Žaidimo žemėlapis – 2026 m. spalio 19 d. OpenStreetMap duomenys. Įkeltas failas lieka tik šioje naršyklėje.</p>')
rep("$('#bCopy').textContent='Copied';setTimeout(()=>$('#bCopy').textContent='Copy',1500);",
    "$('#bCopy').textContent='Nukopijuota';setTimeout(()=>$('#bCopy').textContent='Kopijuoti',1500);")
rep("throw new Error('This file is not valid OpenStreetMap XML.')", "throw new Error('Tai ne OpenStreetMap XML failas.')")
rep("throw new Error('No buildings or drivable roads were found in this file. Export a larger area that includes streets.')",
    "throw new Error('Šiame faile nėra nei pastatų, nei kelių. Eksportuok didesnį plotą su gatvėmis.')")
rep("const BUILTIN={osm:true,name:'OpenStreetMap, 19 Oct 2026',builtin:true};", "const BUILTIN={osm:true,name:'OpenStreetMap, 2026-10-19',builtin:true};")
rep("$('#place').textContent=meta.osm?(near?'Raseiniai':'Custom map'):'Test town';",
    "$('#place').textContent=meta.osm?(near?'Raseiniai':'Kitas žemėlapis'):'Bandomasis miestas';")
rep("`${W.nb.toLocaleString('en')} buildings · ${W.roadKm.toFixed(1)} km of road · ${meta.name}`",
    "`Pastatų: ${W.nb.toLocaleString('lt')} · kelių: ${W.roadKm.toFixed(1).replace('.',',')} km · ${meta.name}`")
rep("'Made-up street grid, not Raseiniai. Load the real map to drive Raseiniai.'",
    "'Išgalvotos gatvės, ne Raseiniai. Įkelk tikrą žemėlapį ir važinėk po Raseinius.'")
rep("toast(meta.osm?(near?'Welcome to Raseiniai':'Map loaded'):'Test town','Press E to get out. Walk up to any car and press E to take it.');",
    "toast(meta.osm?(near?'Sveikas atvykęs į Raseinius':'Žemėlapis įkeltas'):'Bandomasis miestas','E – išlipti. Prieik prie bet kurios mašinos ir spausk E.');")
rep("showErr(e.message||'This file could not be read.')", "showErr(e.message||'Šio failo nepavyko perskaityti.')")
rep("showErr('That file is over 120 MB. Export a smaller area around the town.')",
    "showErr('Failas didesnis nei 120 MB. Eksportuok mažesnį plotą aplink miestą.')")
rep("$('#drop strong').textContent='Building '+f.name+'…';", "$('#drop strong').textContent='Kuriamas miestas: '+f.name+'…';")
rep("$('#drop strong').textContent='Drop export.osm here';", "$('#drop strong').textContent='Nutempk export.osm čia';")
rep("showErr('The browser could not read that file.')", "showErr('Naršyklė negalėjo perskaityti šio failo.')")

# pop-ups, prompts and the job panel
for a, b in [
    ("toast('Slow down first','Stop the car to get out.')", "toast('Pirma sulėtink','Sustok, tada išlipsi.')"),
    ("toast('Car taken','The driver ran off.')", "toast('Mašina paimta','Vairuotojas pabėgo.')"),
    ("toast('Stuck?','Press R to get back on the road.')", "toast('Įstrigai?','Spausk R ir grįši į kelią.')"),
    ("toast('Back on the road','')", "toast('Vėl kelyje','')"),
    ("toast('Sunk','Cars can’t swim.')", "toast('Nuskendo','Mašinos neplaukia.')"),
    ("toast(H?'Raseinių ligoninė':'Back on dry land',(bill?'Hospital bill −€'+bill+'. ':'')+(H?'Your car was towed outside.':'The police lost you.'))",
     "toast(H?'Raseinių ligoninė':'Vėl ant kranto',(bill?'Gydymas −€'+bill+'. ':'')+(H?'Mašina atitempta prie ligoninės.':'Policija tave pametė.'))"),
    ("name=world.street(pick.x,pick.z)||'Unnamed street'", "name=world.street(pick.x,pick.z)||'Bevardė gatvė'"),
    ("$('#mTarget').textContent='No roads in this map'", "$('#mTarget').textContent='Šiame žemėlapyje nėra kelių'"),
    ("toast((mission.kind==='taxi'?'Fare paid +€':'Delivered +€')+pay.toLocaleString('en'),streak>1?mission.name+' · streak ×'+streak:mission.name)",
     "toast((mission.kind==='taxi'?'Kelionė apmokėta +€':'Pristatyta +€')+pay.toLocaleString('en'),streak>1?mission.name+' · serija ×'+streak:mission.name)"),
    ("toast('Too late',streak?'Streak lost.':'The delivery to '+mission.name+' failed.')",
     "toast('Per vėlu',streak?'Serija nutrūko.':'Nespėjai pristatyti: '+mission.name+'.')"),
    ("`Streak ×${streak} · ${mission&&(mission.kind==='taxi'||mission.pax)?'Comfort':'Cargo'} ${Math.round(cargo*100)}%`",
     "`Serija ×${streak} · ${mission&&(mission.kind==='taxi'||mission.pax)?'Komfortas':'Krovinys'} ${Math.round(cargo*100)}%`"),
    ("toast('Lost the police','They gave up the chase.')", "toast('Pabėgai nuo policijos','Jie nustojo vytis.')"),
    ("toast('Busted',fine?`Fined €${fine.toLocaleString('en')}. Streak lost.`:'Streak lost.')",
     "toast('Policija sugavo',fine?`Bauda €${fine.toLocaleString('en')}. Serija nutrūko.`:'Serija nutrūko.')"),
    ("toast({clear:'Clear skies',rain:'Rain',snow:'Snow'}[weather.kind])", "toast({clear:'Giedra',rain:'Lietus',snow:'Sniegas'}[weather.kind])"),
    ("(weather.kind==='rain'?'Rain':'Snow')", "(weather.kind==='rain'?'Lietus':'Sniegas')"),
    ("toast('Engine dead','Get out (E) and take another car.')", "toast('Variklis neveikia','Išlipk (E) ir imk kitą mašiną.')"),
    ("sign('Garage','garage'", "sign('Servisas','garage'"),
    ("const name=(world.street(s.x,s.z)||'Town')+' sprint';", "const name=(world.street(s.x,s.z)||'Miesto')+' sprintas';"),
    ("sign('Race · '+name", "sign('Lenktynės · '+name"),
    ("$('#mLbl').textContent='Race · get ready'", "$('#mLbl').textContent='Lenktynės · pasiruošk'"),
    ("toast('3','Race through '+r.cps.length+' checkpoints.')", "toast('3','Kontrolinių taškų: '+r.cps.length+'.')"),
    ("toast(rec?(first?'Finished ':'New record ')+t.toFixed(1)+' s':'Finished '+t.toFixed(1)+' s',", "toast(rec?(first?'Finišas ':'Naujas rekordas ')+t.toFixed(1)+' s':'Finišas '+t.toFixed(1)+' s',"),
    (":'Best '+best.toFixed(1)+' s')", ":'Geriausias '+best.toFixed(1)+' s')"),
    ("toast('Race cancelled')", "toast('Lenktynės atšauktos')"),
    ("toast('Go!')", "toast('Pirmyn!')"),
    ("$('#mLbl').textContent='Race · checkpoint 1/'+race.cps.length", "$('#mLbl').textContent='Lenktynės · taškas 1/'+race.cps.length"),
    ("$('#mLbl').textContent='Race · checkpoint '+(race.i+1)+'/'+race.cps.length", "$('#mLbl').textContent='Lenktynės · taškas '+(race.i+1)+'/'+race.cps.length"),
    ("toast('Passenger in','“'+mission.name+', please.”')", "toast('Keleivis įlipo','„'+mission.name+', prašau.“')"),
    ("toast('You need a car','Pull up next to the passenger.')", "toast('Reikia mašinos','Privažiuok prie keleivio.')"),
    ("toast('The passenger gave up',streak?'Streak lost.':'')", "toast('Keleivis nesulaukė',streak?'Serija nutrūko.':'')"),
    ("toast('Too hot','Lose the police nearby first.')", "toast('Policija per arti','Pirma atsikratyk policijos.')"),
    ("toast(near.name+' garage','Nothing to fix.')", "toast('Servisas · '+near.name,'Nėra ką taisyti.')"),
    ("toast(near.name+' garage','Repair and respray cost €'+cost+'.')", "toast('Servisas · '+near.name,'Remontas ir dažai kainuoja €'+cost+'.')"),
    ("toast('Repaired and resprayed','−€'+cost+(stars()?'':' · the police lost you'))", "toast('Suremontuota ir perdažyta','−€'+cost+(stars()?'':' · policija tave pametė'))"),
    ("toast(all?'Every landmark found':'Landmark '+n+' of '+landmarks.length,", "toast(all?'Visos lankytinos vietos rastos':'Lankytina vieta '+n+' / '+landmarks.length,"),
    ("toast(up<0?'On its roof':'On its side','Press R to put it back on the road.')", "toast(up<0?'Ant stogo':'Ant šono','Spausk R ir grįši į kelią.')"),
    ("toast('Roadblock ahead','Find another way round.')", "toast('Priekyje užtvara','Ieškok kito kelio.')"),
    ("(n>1?'Aivaras laimėjo jau '+n+' kartus iš eilės.':'Gal kitą kartą.')", "(n>1?'Aivaro pergalių iš eilės: '+n+'.':'Gal kitą kartą.')"),
    ("toast('Ran a red light','The police saw it.')", "toast('Važiavai per raudoną','Policija matė.')"),
    ("toast(mission&&mission.kind==='taxi'?'New fare':'New delivery',mission&&mission.name)", "toast(mission&&mission.kind==='taxi'?'Naujas keleivis':'Naujas pristatymas',mission&&mission.name)"),
    ("toast(muted?'Sound off':'Sound on')", "toast(muted?'Garsas išjungtas':'Garsas įjungtas')"),
    ("toast(grassOn?'Grass on':'Grass off','G switches it.')", "toast(grassOn?'Žolė įjungta':'Žolė išjungta','Perjungi su G.')"),
    ("`Landmarks found: ${landmarks.filter(m=>m.found).length} of ${landmarks.length} · Blue: garage · Pink: race`",
     "`Rasta vietų: ${landmarks.filter(m=>m.found).length} / ${landmarks.length} · Mėlyna: servisas · Rožinė: lenktynės`"),
    ("pr.innerHTML='<kbd>E</kbd> '+(c.ai?'Take this car':'Get in')", "pr.innerHTML='<kbd>E</kbd> '+(c.ai?'Paimti šią mašiną':'Sėsti')"),
]:
    rep(a, b)
rep("$('#mLbl').textContent=mission.kind==='taxi'?(mission.stage==='pickup'?'Pick up a passenger':'Drive passenger to'):'Delivery to'",
    "$('#mLbl').textContent=mission.kind==='taxi'?(mission.stage==='pickup'?'Paimk keleivį':'Nuvežk keleivį'):'Pristatymas'")
rep("$('#mLbl').textContent='Pick up a passenger'", "$('#mLbl').textContent='Paimk keleivį'")
rep("$('#mLbl').textContent='Drive passenger to'", "$('#mLbl').textContent='Nuvežk keleivį'")
rep("$('#mLbl').textContent='Delivery to'", "$('#mLbl').textContent='Pristatymas'")

# best times are saved under the race's name
rep("try{Object.assign(save,JSON.parse(localStorage.getItem(SAVE_KEY))||{});}catch(e){}",
    "try{Object.assign(save,JSON.parse(localStorage.getItem(SAVE_KEY))||{});}catch(e){}\n"
    "for(const o of[save.races,save.rsp])if(o)for(const k in o)if(k.endsWith(' sprint')){o[k+'as']=o[k];delete o[k];}")

# the busted bar sits in #tr's flex column (align-items:flex-end) with no width of its own, so it was 0 px wide since it was added
rep('#bustWrap{height:6px;', '#bustWrap{align-self:stretch;height:6px;')

open(path, 'w', encoding='utf-8').write(h)
print('lt ok')
