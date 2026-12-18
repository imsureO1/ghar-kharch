import sys
"""The bug hunt for घर का खर्च.

Runs the app in Chrome at eight phone sizes, puts it through the awkward situations an iPhone produces (safe areas that
arrive late, the page changing height without a resize event, the keyboard, turning the phone) and through every screen
(the dial's four levels, the planet view in all its ways in and out, Settings, Reports, editing an entry), and checks that
nothing is out of step: the sky and the planet drawn for the same screen and camera, layers reaching the bottom, the dial at
the bottom and clear of the typing box, no stuck planet-view state, nothing off screen or cut off, no console errors.

  python3 build.py && (cd site && python3 -m http.server 8766) &
  python3 tools/hunt.py            # all phones;  tools/hunt.py X,XR  for some
Needs: pip install playwright && playwright install chromium (or set CHROME to a Chrome binary).
Screenshots and hunt_report.json go to HUNT_OUT (default ./hunt-out).
"""
import asyncio,json,os,time
from playwright.async_api import async_playwright
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
B=os.environ.get('HUNT_URL','http://localhost:8766/')
OUT=os.environ.get('HUNT_OUT','hunt-out');os.makedirs(OUT,exist_ok=True)
async def browser(p):
    exe=os.environ.get('CHROME')
    return await p.chromium.launch(executable_path=exe,args=ARGS) if exe else await p.chromium.launch(args=ARGS)
async def ctx(b,**kw):
    c=await b.new_context(viewport={'width':414,'height':896},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1',**kw)
    return c
def watch(pg,tag,errs):
    pg.on('console',lambda m:errs.append(f'[{tag}] console.{m.type}: {m.text}') if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e:errs.append(f'[{tag}] PAGEERROR: {e}'))
async def until(pg,expr,ms=15000,step=250):
    t=0
    while t<ms:
        try:
            if await pg.evaluate(expr):return True
        except Exception as e:pass
        await asyncio.sleep(step/1000);t+=step
    raise TimeoutError('until: '+expr)
async def no_intro(pg,ms=15000):
    await until(pg,'!!(window.__t&&!__t.intro)',ms)

PAGE_HELPERS=r"""
window.__pt=(type,id,x,y,el)=>{const t=el?document.querySelector(el):document.elementFromPoint(x,y);
  t.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===11,clientX:x,clientY:y,bubbles:true,cancelable:true,composed:true}))};
window.__pinch=async(el,cx,cy,d0,d1,steps,ang)=>{ang=ang||0;const c=Math.cos(ang),s=Math.sin(ang);
  const P=d=>[[cx-c*d/2,cy-s*d/2],[cx+c*d/2,cy+s*d/2]];let p=P(d0);__pt('pointerdown',11,p[0][0],p[0][1],el);await new Promise(r=>setTimeout(r,30));__pt('pointerdown',12,p[1][0],p[1][1],el);
  for(let i=1;i<=steps;i++){await new Promise(r=>requestAnimationFrame(r));p=P(d0+(d1-d0)*i/steps);__pt('pointermove',11,p[0][0],p[0][1],el);__pt('pointermove',12,p[1][0],p[1][1],el)}
  await new Promise(r=>setTimeout(r,40));__pt('pointerup',11,p[0][0],p[0][1],el);__pt('pointerup',12,p[1][0],p[1][1],el)};
window.__drag=async(el,x0,y0,x1,y1,steps,fast)=>{__pt('pointerdown',21,x0,y0,el);for(let i=1;i<=steps;i++){await new Promise(r=>requestAnimationFrame(r));__pt('pointermove',21,x0+(x1-x0)*i/steps,y0+(y1-y0)*i/steps,el)}
  if(!fast)await new Promise(r=>setTimeout(r,160));__pt('pointerup',21,x1,y1,el)};
window.__cam=()=>{const S=__t.Earth.S;return {R:Math.round(S.Rs),ox:Math.round(S.ox),cy:Math.round(S.oy+S.cy),lam:+(S.lam/Math.PI*180).toFixed(1),phi:+(S.phi/Math.PI*180).toFixed(1),fixed:S.fixed,ev:!!S.evOn,cls:document.body.className}};
"""
DEV=[('SE1',320,568),('A640',360,640),('A760',360,760),('SE2',375,667),('X',375,812),('i12',390,844),('XR',414,896),('ProMax',430,932)]
if len(sys.argv)>1:DEV=[d for d in DEV if d[0] in sys.argv[1].split(',')]
INIT=r"""
localStorage.setItem('hx_me','"me"');localStorage.setItem('gk_insttip','true');localStorage.setItem('gk_localok','true');localStorage.setItem('hx_peek','true');localStorage.setItem('hx_ehint','5');
(()=>{const add=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t,f,o){
  if(this===window&&t==='resize'&&typeof f==='function'){const g=function(e){if(e.isTrusted&&window.__noResize)return;return f.call(this,e)};return add.call(this,t,g,o)}
  return add.call(this,t,f,o)}})();
"""
HELP=PAGE_HELPERS+r"""
window.__drag2=async(el,x0,y0,x1,y1,steps,fast)=>{__pt('pointerdown',41,x0,y0,el);for(let i=1;i<=steps;i++){await new Promise(r=>setTimeout(r,fast?8:30));__pt('pointermove',41,x0+(x1-x0)*i/steps,y0+(y1-y0)*i/steps,el)}
  if(!fast)await new Promise(r=>setTimeout(r,160));__pt('pointerup',41,x1,y1,el)};
window.__throw=(x,y0,y1)=>{__pt('pointerdown',61,x,y0,'#eg');for(let i=1;i<=6;i++)__pt('pointermove',61,x+i,y0+(y1-y0)*i/6,'#eg');__pt('pointerup',61,x+6,y1,'#eg')};
window.__check=(state)=>{const F=[],E=__t.Earth,S=E.S,iw=innerWidth,ih=innerHeight,b=document.body;
  const ec=document.getElementById('earth'),sc=document.getElementById('stars'),er=ec.getBoundingClientRect(),sr=sc.getBoundingClientRect();
  const sk=__t.SKY.check(),r1=v=>Math.round(v);
  if(Math.abs(sk.bw-sk.cw*sk.dpr)>2||Math.abs(sk.bh-sk.ch*sk.dpr)>2)F.push(`sky canvas stretched: buffer ${sk.bw}x${sk.bh}, box ${sk.cw}x${sk.ch}@${sk.dpr}`);
  if(Math.abs(er.top-sr.top)>1||Math.abs(er.height-sr.height)>1||Math.abs(er.width-sr.width)>1)F.push(`planet and sky layers differ: ${r1(er.top)}/${r1(er.height)} vs ${r1(sr.top)}/${r1(sr.height)}`);
  if(er.bottom<ih-1)F.push(`planet layer stops above the bottom: ${r1(er.bottom)} < ${ih}`);
  if(sr.bottom<ih-1)F.push(`sky layer stops above the bottom: ${r1(sr.bottom)} < ${ih}`);
  const c=E.cam();if(sk.cx!=null&&(Math.abs(sk.cx-c.cx)>1.5||Math.abs(sk.cy-c.cy)>1.5))F.push(`sky camera ≠ planet camera: ${r1(sk.cx)},${r1(sk.cy)} vs ${r1(c.cx)},${r1(c.cy)}`);
  const ew=document.getElementById('earthWrap').getBoundingClientRect();if(Math.abs(ew.bottom-ih)>1.5)F.push(`dial stage not at the bottom: ${r1(ew.bottom)} vs ${ih}`);
  if(document.documentElement.scrollWidth>iw+1)F.push(`page wider than the screen: ${document.documentElement.scrollWidth} > ${iw}`);
  const cls=b.className;
  if(state==='dial'){
    if(/\b(eon|ezoom|emode)\b/.test(cls))F.push('planet-view classes left on: '+cls);
    if(S.fixed)F.push('camera frozen outside the planet view');if(Math.abs(S.ox)>.5)F.push('sideways offset left: '+r1(S.ox));
    const d=getComputedStyle(document.getElementById('deck'));if(!/^none$|^matrix\(1, 0, 0, 1, 0, 0\)$/.test(d.transform))F.push('page moved: '+d.transform);if(+d.opacity<.99)F.push('page faded: '+d.opacity);
    for(const sel of ['#mBtn','#total','#q','.go','#svg']){const el=document.querySelector(sel);if(!el){F.push('missing '+sel);continue}const r=el.getBoundingClientRect();
      if(r.width<1||r.left<-1||r.right>iw+1||r.top<-1||r.bottom>ih+1)F.push(`${sel} off screen: ${r1(r.left)},${r1(r.top)} ${r1(r.right)},${r1(r.bottom)}`)}
    const g=document.getElementById('gest').getBoundingClientRect(),q=document.querySelector('.go').getBoundingClientRect();
    if(q.bottom>g.top+4&&!document.querySelector('#page')?.scrollTop)F.push(`mic overlaps the dial: mic bottom ${r1(q.bottom)} > dial top ${r1(g.top)}`);
    const sg=E.S;if((Math.abs(sg.cy-sg.tcy)>2||Math.abs(sg.Rs-sg.tRs)>2)&&!sg.hm)F.push(`planet not where the dial wants it: R ${r1(sg.Rs)}→${r1(sg.tRs)}, y ${r1(sg.cy)}→${r1(sg.tcy)}`);
  }
  if(state==='earth'){if(!/\beon\b/.test(cls))F.push('planet view not marked');if(!S.fixed)F.push('planet view camera not held');
    const d=getComputedStyle(document.getElementById('deck'));if(+d.opacity>.05)F.push('page still showing in planet view: '+d.opacity)}
  if(state==='sheet'){const sh=document.querySelector('.sheet.on, .sheet.open, .sheet[aria-hidden="false"]')}
  for(const el of document.querySelectorAll('.val,.lnk,.mi span,.sh b,.ct b,.chips button,.fl>span:first-child')){if(!el.offsetParent)continue;const cs=getComputedStyle(el);
    if(cs.whiteSpace==='nowrap'&&el.scrollWidth>el.clientWidth+2)F.push('text cut off: “'+el.textContent.trim().slice(0,28)+'”')}
  return F};
0;"""
async def main():
    report={};t0=time.time()
    async with async_playwright() as p:
        br=await browser(p)
        for name,w,h in DEV:
            errs=[];fails=[]
            c=await br.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
            await c.add_init_script(INIT)
            pg=await c.new_page();watch(pg,name,errs);cdp=await c.new_cdp_session(pg)
            async def chk(tag,state):
                await pg.wait_for_timeout(250)
                if state=='dial':   # give the planet's springs time to settle (slow on this test machine), up to 5 s
                    for _ in range(25):
                        if await pg.evaluate("(()=>{const S=__t.Earth.S;return Math.abs(S.cy-S.tcy)<=2&&Math.abs(S.Rs-S.tRs)<=2||!!S.hm})()"):break
                        await pg.wait_for_timeout(200)
                F=await pg.evaluate(f"__check('{state}')");fails.extend(f'[{tag}] {x}' for x in F)
            async def shot(tag):await pg.screenshot(path=os.path.join(OUT,f'h_{name}_{tag}.png'))
            await pg.goto(B+'?test&nosw');await no_intro(pg,90000);await pg.evaluate(HELP)
            for t in ['doodh 60 cash','petrol 500 upi','papa ne bijli ka bill 1450 diya']:
                await pg.fill('#q',t);await pg.press('#q','Enter');await pg.wait_for_timeout(250)
            # the note after a save (with Undo) must not cover the typing box — a tap on the mic would undo what was just saved
            await pg.wait_for_timeout(600)
            ov=await pg.evaluate("""(()=>{const t=document.querySelector('.toast.on');if(!t)return '';const r=t.getBoundingClientRect(),hit=b=>r.left<b.right&&b.left<r.right&&r.top<b.bottom&&b.top<r.bottom;
              return [document.querySelector('.go'),document.getElementById('q')].some(e=>hit(e.getBoundingClientRect()))?`the note after a save covers the typing box: ${Math.round(r.top)}-${Math.round(r.bottom)}`:''})()""")
            if ov:fails.append('[save] '+ov)
            await pg.evaluate("document.activeElement.blur()");await pg.wait_for_timeout(1200)
            await chk('start','dial');await shot('dial')
            # the mic, pressed: it swells where it is (it once borrowed the dial's .lens class and jumped to the middle), and settles when let go
            F=await pg.evaluate("""(async()=>{const F=[],g=document.querySelector('.go'),r0=g.getBoundingClientRect(),x=r0.x+r0.width/2,y=r0.y+r0.height/2;
              __pt('pointerdown',81,x,y,'.go');await new Promise(r=>setTimeout(r,320));const r1=g.getBoundingClientRect(),cs=getComputedStyle(g);
              if(Math.abs(r1.x+r1.width/2-x)>2||Math.abs(r1.y+r1.height/2-y)>2)F.push(`moves when pressed: ${Math.round(x)},${Math.round(y)} -> ${Math.round(r1.x+r1.width/2)},${Math.round(r1.y+r1.height/2)}`);
              if(cs.position==='absolute'||cs.position==='fixed')F.push('pressed, it is '+cs.position);
              if(!g.classList.contains('knob'))F.push('no lens when pressed');
              __pt('pointerup',81,x,y,'.go');   // (the springs step at most 32 ms a frame, so on this slow test machine they take longer: wait up to 6 s)
              for(let i=0;i<30&&(g.classList.contains('knob')||g.style.scale);i++)await new Promise(r=>setTimeout(r,200));
              if(g.classList.contains('knob')||g.style.scale)F.push('still pressed after letting go: '+g.className+' '+g.style.scale);return F})()""")
            fails.extend('[mic press] '+x for x in F)
            # late safe areas (an iPhone reports them after the page is up) — no resize event
            try:
                await cdp.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':44,'topMax':44,'left':0,'leftMax':0,'bottom':34,'bottomMax':34,'right':0,'rightMax':0}})
                await pg.wait_for_timeout(1600);await chk('late insets','dial')
            except Exception as e:fails.append('[setup] no inset emulation')
            # the page height changes and the phone does not say so (no resize event)
            await pg.evaluate("window.__noResize=true");await pg.set_viewport_size({'width':w,'height':h-44});await pg.wait_for_timeout(1700);await chk('silent shrink','dial')
            await pg.set_viewport_size({'width':w,'height':h});await pg.wait_for_timeout(1700);await chk('silent grow','dial');await pg.evaluate("window.__noResize=false")
            # keyboard up and down
            await pg.focus('#q');await pg.set_viewport_size({'width':w,'height':h-300});await pg.wait_for_timeout(500)
            await pg.evaluate("document.activeElement.blur()");await pg.set_viewport_size({'width':w,'height':h});await pg.wait_for_timeout(1200);await chk('keyboard','dial')
            # the dial's levels: pull down three times, push back up
            gy=await pg.evaluate("(()=>{const r=document.getElementById('gest').getBoundingClientRect();return r.top+r.height*.55})()")
            for i in range(3):
                await pg.evaluate(f"__drag2('#gest',{w/2},{gy-60},{w/2},{gy+60},8,false)");await pg.wait_for_timeout(900);await chk(f'level {i+1}','dial')
            for i in range(3):
                await pg.evaluate(f"__drag2('#gest',{w/2},{gy+40},{w/2},{gy-80},8,false)");await pg.wait_for_timeout(900)
            await chk('back to days','dial')
            # the planet: pinch out, turn, throw back; rise, pull back; pinch in, escape
            await pg.evaluate(f"__pinch('#gest',{w/2},{gy},80,220,10)");await pg.wait_for_timeout(1300);await chk('pinch out','earth');await shot('earth')
            await pg.evaluate(f"__drag2('#eg',{w*.7},{h*.55},{w*.3},{h*.6},10,false)");await pg.wait_for_timeout(700);await chk('turned','earth')
            await pg.evaluate(f"__throw({w/2},{h*.4},{h*.4+h*.33})");await pg.wait_for_timeout(1500);await chk('thrown back','dial')
            await pg.evaluate(f"__drag2('#gest',{w/2},{gy+60},{w/2},{gy-140},10,false)");await pg.wait_for_timeout(1500);await chk('risen','earth');await shot('ball')
            await pg.evaluate(f"__drag2('#eg',{w/2},{h*.08},{w/2},{h*.6},12,false)");await pg.wait_for_timeout(1500);await chk('pulled back','dial')
            await pg.evaluate(f"__pinch('#gest',{w/2},{gy},220,60,10)");await pg.wait_for_timeout(1300);await chk('pinch in','earth')
            # the page changes size while the planet is out, then it goes back
            await pg.evaluate("window.__noResize=true");await pg.set_viewport_size({'width':w,'height':h-44});await pg.wait_for_timeout(1500);await chk('planet + silent shrink','earth')
            await pg.set_viewport_size({'width':w,'height':h});await pg.wait_for_timeout(1500);await pg.evaluate("window.__noResize=false")
            await pg.keyboard.press('Escape');await pg.wait_for_timeout(1500);await chk('escape','dial')
            # sheets and the menu
            for m in ['set','rep']:
                await pg.evaluate(f"document.querySelector('#menu [data-m={m}]').click()");await pg.wait_for_timeout(1100);await chk('sheet '+m,'sheet');await shot('sheet_'+m)
                if m=='rep':
                    # Reports' categories: a row grows into a page that exactly covers the sheet; ‹ shrinks it back; the sheet scrolls again
                    F=await pg.evaluate("""(async()=>{const F=[],rep=document.getElementById('rep'),G=__t.GROW,w=ms=>new Promise(r=>setTimeout(r,ms));
                      const g=document.querySelector('#rCat .gr');if(!g)return F;g.click();await w(900);
                      const p=G.top(rep);if(!p){F.push('no page after tapping '+g.innerText.split('\\n')[0]);return F}
                      const a=p.getBoundingClientRect(),b=rep.getBoundingClientRect();
                      if(Math.abs(a.top-b.top)>3||Math.abs(a.height-rep.clientHeight)>3||Math.abs(a.width-rep.clientWidth)>3)F.push(`page ${a.top|0}/${a.height|0}x${a.width|0} vs sheet ${b.top|0}/${rep.clientHeight}x${rep.clientWidth}`);
                      const n=p.querySelector('.gr');if(n){n.click();await w(900);if(G.depth(rep)!==2)F.push('second level did not open')}
                      for(let i=0;i<3&&G.depth(rep);i++){G.top(rep).querySelector('.gpb').click();await w(900)}
                      if(G.depth(rep))F.push('pages left open: '+G.depth(rep));if(rep.classList.contains('grown')||getComputedStyle(rep).overflowY==='hidden')F.push('sheet left unable to scroll');
                      return F})()""")
                    fails.extend('[report pages] '+x for x in F)
                await pg.evaluate("__t.closeSheet(true)");await pg.wait_for_timeout(800);await chk('closed '+m,'dial')
            await pg.evaluate(f"(()=>{{__pt('pointerdown',71,{w/2},{gy},'#gest');__pt('pointerup',71,{w/2},{gy},'#gest');__pt('pointerdown',72,{w/2},{gy},'#gest');__pt('pointerup',72,{w/2},{gy},'#gest')}})()");await pg.wait_for_timeout(1200)
            ok=await pg.evaluate("(()=>{const r=[...document.querySelectorAll('.row')].find(e=>e.getBoundingClientRect().height>0);if(!r)return false;r.click();return true})()")
            if ok:
                await pg.wait_for_timeout(1100);await chk('edit','sheet');await shot('edit')
                # choosing a category by going inside: Category › a group › a category; the pages close into the row
                F=await pg.evaluate("""(async()=>{const F=[],sh=document.getElementById('sheet'),G=__t.GROW,w=ms=>new Promise(r=>setTimeout(r,ms));
                  const row=document.querySelector('#eC .cpk');if(!row){F.push('no category row');return F}row.click();await w(900);
                  if(G.depth(sh)!==1){F.push('chooser did not open');return F}
                  const grp=[...G.top(sh).querySelectorAll('.pr')].find(b=>b.querySelector('u')&&b.dataset.gk!=='pg:give');grp.click();await w(900);
                  if(G.depth(sh)!==2)F.push('group did not open');const pick=G.top(sh).querySelector('.pr');const want=pick.dataset.gk.slice(3);pick.click();await w(1200);
                  if(G.depth(sh))F.push('chooser left open');if(sh.classList.contains('grown'))F.push('edit sheet left unable to scroll');
                  if(__t.ed&&__t.ed.cat!==want)F.push('chose '+want+' but the entry has '+(__t.ed&&__t.ed.cat));return F})()""")
                fails.extend('[edit chooser] '+x for x in F)
                await pg.evaluate("__t.closeSheet(true)");await pg.wait_for_timeout(800);await chk('closed edit','dial')
            else:fails.append('[edit] no visible entry row to tap — '+str(await pg.evaluate("({pos:__t.pos,level:__t.level,rows:document.querySelectorAll('.row').length,data:__t.rows.length,today:__t.rows.filter(r=>r.d===new Date().toISOString().slice(0,10)).length,face:__t.filt})")))
            # turned sideways and back
            await pg.set_viewport_size({'width':h,'height':w});await pg.wait_for_timeout(1300);await shot('landscape')
            await pg.set_viewport_size({'width':w,'height':h});await pg.wait_for_timeout(1500);await chk('back upright','dial')
            await c.close()
            bad=[e for e in errs if 'GPU stall' not in e and 'TUNNEL' not in e and 'ERR_FAILED' not in e]
            report[name]={'fails':fails,'errors':bad}
            print(f'{name:7} {w}x{h}: {len(fails)} problems, {len(bad)} console errors  ({int(time.time()-t0)}s)',flush=True)
            for f in fails:print('   ',f,flush=True)
            for e in bad[:6]:print('    ERR',e[:200],flush=True)
        await br.close()
    json.dump(report,open(os.path.join(OUT,'hunt_report.json'),'w'),indent=1)
asyncio.run(main())
