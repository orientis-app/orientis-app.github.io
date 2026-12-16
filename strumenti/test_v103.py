"""Prova la valutazione della produzione del Fotovoltaico (v103) con PVGIS finto. Uso: python3 strumenti/test_v103.py (dal repository)."""
import functools, http.server, json, os, threading, urllib.parse
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=os.getcwd())); threading.Thread(target=srv.serve_forever,daemon=True).start()
ko=[]
def ok(c,m,x=''):
    print(('OK   ' if c else 'NO   ')+m, '' if c else x)
    if not c: ko.append(m)
calls=[]
def pvfake(u):
    q={k:v[0] for k,v in urllib.parse.parse_qs(urllib.parse.urlparse(u).query).items()}; calls.append(q); kw=float(q['peakpower'])
    if q.get('optimalangles'): sl,az,f=34,-7,1500
    else:
        az=float(q.get('aspect',0)); sl=34 if q.get('optimalinclination') else float(q['angle'])
        f=1500*(1-0.00012*(sl-34)**2)*(1-0.00008*az*az*0.2)
    return {'inputs':{'mounting_system':{'fixed':{'slope':{'value':sl},'azimuth':{'value':az if not q.get('optimalangles') else -7}}}},'outputs':{'totals':{'fixed':{'E_y':round(f*kw,1)}}}}
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2); g=c.new_page()
    errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.route('**/pvgis?*',lambda r:r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps(pvfake(r.request.url))))
    g.route('**/stile.css*',lambda r:r.fulfill(response=r.fetch(),body=r.fetch().text().replace('env(safe-area-inset-top, 0px)','62px'),headers={'content-type':'text/css'}))
    g.goto('http://127.0.0.1:%d/beta/index.html'%srv.server_port); g.wait_for_timeout(600)
    g.evaluate("localStorage.setItem('orientis.esperto','0')"); g.reload(); g.wait_for_timeout(600)
    g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
    g.evaluate("S.lat=41.15; S.lon=15.09"); g.evaluate("navGo('fvi')"); g.wait_for_timeout(300)
    def prova(nome, ang, asp, sup):
        calls.clear()
        g.evaluate("FV.ang=%d; FV.asp=%d; FV.sup=%d; FV.supOk=true; FV.pv=null; fvProponi(); FV.gs='prod'; fviRender()"%(ang,asp,sup)); g.wait_for_timeout(200)
        g.locator('#fvPvgis').tap(); g.wait_for_timeout(900)
        t=g.evaluate("(document.querySelector('#fvi .pvVal')||{}).innerText||''"); s=g.evaluate("(document.querySelector('#fvi .pvSug')||{}).innerText||''")
        g.screenshot(path='/tmp/v103-%s.png'%nome); print('  ',nome,'|',t.replace('\n',' '),'|',s.replace('\n',' ')[:420])
        return t,s
    t,s=prova('falda30sud',30,0,40)
    ok(len(calls)==3, 'tre richieste a PVGIS (così com\'è, ideale, solo inclinazione)', len(calls))
    ok('su 10' in t and 'Produci il' in t, 'voto e percentuale presenti')
    ok('Sul tetto ci stanno ancora' in s or 'già tutta la superficie' in s, 'suggerimento sui moduli')
    t,s=prova('piano',0,0,40)
    ok('Il tetto è piano' in s and 'da riscontrare' in s, 'tetto piano: suggerisce di inclinare con supporti e dice «da riscontrare»')
    ok('discreto' in t.lower() or 'da migliorare' in t.lower(), 'tetto piano: voto più basso', t)
    t,s=prova('est',30,-90,40)
    ok('lato migliore qui è sud' in s, 'falda a est: suggerisce il lato sud', s)
    t,s=prova('ideale',34,-7,12)
    ok('ottimo' in t.lower(), 'impianto ideale: Ottimo', t)
    # salvato senza confronto: chiede di ricalcolare
    g.evaluate("FV.pv.ideal=null; fviRender()"); g.wait_for_timeout(150)
    ok('serve il confronto' in g.locator('#fvi').inner_text().replace('\n',' ').lower() or 'ricalcola' in g.locator('#fvi').inner_text().lower() or 'Calcola la produzione' in g.locator('#fvi').inner_text(), 'senza confronto: invita a ricalcolare')
    # riepilogo con voto
    g.evaluate("FV.pv=null"); 
    ok(not errs, 'nessun errore JavaScript', errs)
    b.close()
print('\nTUTTO OK' if not ko else '\nDA CORREGGERE: '+'; '.join(ko)); raise SystemExit(1 if ko else 0)
