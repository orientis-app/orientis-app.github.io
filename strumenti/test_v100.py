"""Prova «I passi» (v100) in Scarichi, Adduzione (perdite di carico), Fotovoltaico e Obbligo rinnovabili su 390x844. Uso: python3 strumenti/test_v100.py (dal repository)."""
import functools, http.server, threading
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=__import__('os').getcwd()))
threading.Thread(target=srv.serve_forever,daemon=True).start()
ko=[]
def ok(c,m,x=''):
    print(('OK   ' if c else 'NO   ')+m, '' if c else x)
    if not c: ko.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2); g=c.new_page()
    errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.route('**/stile.css*',lambda r:r.fulfill(response=r.fetch(),body=r.fetch().text().replace('env(safe-area-inset-top, 0px)','62px'),headers={'content-type':'text/css'}))
    g.goto('http://127.0.0.1:%d/beta/index.html'%srv.server_port); g.wait_for_timeout(600)
    g.evaluate("localStorage.setItem('orientis.esperto','0')"); g.reload(); g.wait_for_timeout(600)
    g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
    T=lambda: g.evaluate("Array.from(document.querySelectorAll('.psElL button:not([hidden])')).filter(b=>b.offsetParent).map(b=>b.dataset.psto+':'+b.querySelector('.tg').textContent).join(', ')")
    # scarichi
    g.evaluate("navGo('sca')"); g.wait_for_timeout(400)
    g.evaluate("SC.g='r'; SC.t='d'; SC.gs='cosa'; SC.n.d={}; SC.vt.d=0; scRender()"); g.wait_for_timeout(200)
    ok(g.locator('#sca .psEl[open]').count()==1, 'scarichi: al primo passo «I passi» è aperto')
    print(T())
    g.screenshot(path='/tmp/passi-sca-1.png')
    g.locator('#sca .psN').tap(); g.wait_for_timeout(150); g.locator('#sca .psN').tap(); g.wait_for_timeout(150)
    ok(g.evaluate("SC.gs")=='app' and g.locator('#sca .psEl[open]').count()==0, 'dopo, la scheda è chiusa')
    # salto al risultato senza apparecchi: si resta su app
    g.evaluate("document.querySelector('#sca [data-psto=ris]').click()"); g.wait_for_timeout(150)
    ok(g.evaluate("SC.gs")=='app', 'salto al risultato senza apparecchi: resta sugli apparecchi')
    g.evaluate("SC.n.d={wc9:4, dsn:2}; scRender()"); g.wait_for_timeout(100)
    g.evaluate("document.querySelector('#sca [data-psto=ris]').click()"); g.wait_for_timeout(150)
    ok(g.evaluate("SC.gs")=='ris', 'con gli apparecchi il salto al risultato funziona')
    t=T(); print(t)
    ok('cosa:Fatto' in t and 'app:Fatto' in t and 'vent:Da fare' in t and 'ris:Fatto' in t, 'stati: visti = Fatto, saltato = Da fare, risultato Fatto', t)
    g.evaluate("SC.n.d={wc9:30}; scRender()"); g.wait_for_timeout(100)
    ok('ris:Non va' in T(), 'troppi WC: il risultato «Non va»', T())
    g.evaluate("SC.n.d={wc9:2}; SC.vt.d=1; scRender()"); g.wait_for_timeout(100)
    ok('ris:Da riscontrare' in T(), 'ventilata: tabelle dei manuali, «Da riscontrare»', T())
    g.evaluate("document.querySelector('#sca .psEl').open=true"); g.screenshot(path='/tmp/passi-sca-ris.png')
    g.evaluate("SC.vt.d=0; scRender()")
    # adduzione perdite
    g.evaluate("navGo('adz')"); g.wait_for_timeout(300)
    g.evaluate("AD.met='p'; AD.gs='ris'; adRender()"); g.wait_for_timeout(150)
    t=T(); print(t)
    ok(('ris:Non va' in t) == (g.evaluate("adPEsito().k")!='ok'), 'adduzione, perdite di carico: il risultato segue la verifica di pressione', (t, g.evaluate("adPEsito().k")))
    # fotovoltaico
    g.evaluate("navGo('fvi')"); g.wait_for_timeout(400)
    g.evaluate("FV.gs='incl'; fviRender()"); g.wait_for_timeout(150)
    ok(g.locator('#fvi .psEl[open]').count()==1, 'fotovoltaico: «I passi» al primo passo')
    g.evaluate("document.querySelector('#fvi [data-psto=str]').click()"); g.wait_for_timeout(150)
    ok(g.evaluate("FV.gs") in ('sup','str'), 'fotovoltaico: salto alle stringhe, o alla superficie se manca', g.evaluate("FV.gs"))
    # obbligo
    g.evaluate("navGo('obb')"); g.wait_for_timeout(300)
    ok(g.locator('#obb .psEl').count()==1, 'obbligo rinnovabili: «I passi» c’è')
    g.screenshot(path='/tmp/passi-obb.png')
    g.evaluate("panoTheme.set('dark')"); g.evaluate("navGo('sca')"); g.wait_for_timeout(300); g.evaluate("document.querySelector('#sca .psEl').open=true"); g.wait_for_timeout(100)
    g.screenshot(path='/tmp/passi-scuro.png')
    ok(not errs,'nessun errore JS',errs)
print('\nTUTTO OK' if not ko else '\nDA CORREGGERE: '+'; '.join(ko))
