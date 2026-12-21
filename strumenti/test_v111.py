"""Prova la v111 (correzioni della revisione del 19/12/2026): fusibili di stringa come la fonte ABB e limiti di U di tutte le zone
nella Stratigrafia. Uso: python3 strumenti/test_v111.py <cartella> (dal repository)."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/tmp/v111'); os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=os.getcwd())); threading.Thread(target=srv.serve_forever, daemon=True).start()
ko = []
def ok(c, m, x=''):
    print(('OK   ' if c else 'NO   ') + m, '' if c else x)
    if not c: ko.append(m)
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2); g = c.new_page()
    errs = []; g.on('pageerror', lambda e: errs.append(str(e) + ' @ ' + (e.stack or '')[:300]))
    g.goto('http://127.0.0.1:%d/beta/index.html' % srv.server_port); g.wait_for_timeout(600)
    g.evaluate("localStorage.setItem('orientis.esperto','1'); localStorage.removeItem('orientis.passiVisti')"); g.reload(); g.wait_for_timeout(600)
    ok(any(v in g.locator('.ver').first.inner_text() for v in ('v111', 'v112', 'v113', 'v114', 'v115', 'v116')), 'etichetta della versione')
    # --- fusibili: calcolo puro
    F = """(function(s, iz){ const m={isc:14.31,imp:13.55,vmp:32.47,voc:38.9,fus:null};
      const cv={lDc:20,lAc:15,posaDc:'aria',tDc:60,grDc:1,posaAc:'tubo',tAc:30,grAc:1,dvDc:2,dvAc:2,izMan:0,iacMan:0,rcd:'A',oltre33:false,iccMan:0,idn:0.1};
      const R=FVC.calcola({cv:cv,m:m,ins:[{k:0,n:10,s:s,voc:420}],fasi:1,pac:6000}); return [R.fus[0].serve, R.dc.izc, R.fus[0].lim]; })"""
    r4 = g.evaluate(F + "(4)"); r3 = g.evaluate(F + "(3)"); r6 = g.evaluate(F + "(6)"); r2 = g.evaluate(F + "(2)")
    ok(r4[1] >= r4[2] and r4[0] is False, '4 stringhe, cavo che regge la corrente di ritorno: fusibili non servono', r4)
    ok(r3[0] is False and r2[0] is False, '2 e 3 stringhe con cavo che regge: non servono', (r2, r3))
    ok(r6[1] < r6[2] and r6[0] is True, '6 stringhe, cavo che non regge: servono', r6)
    # --- Stratigrafia: zone
    g.evaluate("navGo('strat')"); g.wait_for_timeout(500)
    g.evaluate("ST.zona=null; ST.tipo='A'; ST.el='Parete'; stRender()"); g.wait_for_timeout(300)
    t = g.locator('#sRes').inner_text()
    ok('zona E' in t and 'Usa la E' not in t and ('per ora uso la e' in t.lower()), 'senza Luogo: zona E proposta e detta', t)
    ok(g.locator('[data-szn]').count() == 6, 'sei tasti di zona A–F')
    g.locator('[data-szn="C"]').click(); g.wait_for_timeout(300)
    t = g.locator('#sRes').inner_text()
    ok('zona C' in t and '0,34' in t and 'scelta a mano' in t, 'zona C, nuova costruzione, parete: 0,34', t)
    g.evaluate("ST.tipo='B'; stRender()"); g.wait_for_timeout(200)
    ok('0,36' in g.locator('#sRes').inner_text(), 'zona C, riqualificazione, parete: 0,36')
    g.evaluate("ST.el='Copertura'; stRender()"); g.wait_for_timeout(200)
    ok('0,32' in g.locator('#sRes').inner_text(), 'zona C, riqualificazione, copertura: 0,32')
    g.evaluate("ST.el='Solaio'; stRender()"); g.wait_for_timeout(200)
    t = g.locator('#sRes').inner_text()
    ok('0,38' in t and 'pavimenti' in t, 'zona C, solaio: limite dei pavimenti 0,38', t)
    g.evaluate("ST.zona='E'; ST.tipo='A'; ST.el='Copertura'; stRender()"); g.wait_for_timeout(200)
    ok('0,22' in g.locator('#sRes').inner_text(), 'zona E, nuova, copertura: 0,22 come prima')
    g.locator('[data-szn="luogo"]').click(); g.wait_for_timeout(200)
    ok(g.evaluate("ST.zona") is None, 'tasto «Usa la zona del Luogo»')
    # zona dal Luogo: Comune finto in zona D
    g.wait_for_function("SITO.d && SITO.d.c", timeout=20000)
    ki = g.evaluate("Object.keys(SITO.d.c).find(k=>SITO.d.c[k][1]==='D')")
    g.evaluate("S.lat=41.15; S.lon=15.09; COM.cur={i:%s,n:'Prova',p:'AV'}; PU.view='qui'; ST.el='Parete'; ST.tipo='A'; stRender()" % repr(ki)); g.wait_for_timeout(200)
    t = g.locator('#sRes').inner_text()
    ok('zona D' in t and 'Prova' in t and '0,29' in t, 'zona letta dal Comune del Luogo (D, parete nuova 0,29)', t)
    g.locator('#sRes').scroll_into_view_if_needed(); g.screenshot(path=OUT + '/strat-zone.png')
    ok(not errs, 'nessun errore di JavaScript', errs)
    b.close()
print('\nTUTTO OK' if not ko else '\nDA GUARDARE: ' + '; '.join(ko))
sys.exit(1 if ko else 0)
