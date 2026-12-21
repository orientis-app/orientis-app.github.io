"""Prova la v112 (ritocchi della revisione del 19/12/2026): «sotto il solaio c'è…» (Rse 0,17 o 0,04) e nota sui cavi DC. Uso: python3 strumenti/test_v112.py <cartella> (dal repository)."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/tmp/v112'); os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=os.getcwd())); threading.Thread(target=srv.serve_forever, daemon=True).start()
ko = []
def ok(c, m, x=''):
    print(('OK   ' if c else 'NO   ') + m, '' if c else x)
    if not c: ko.append(m)
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2); g = c.new_page()
    errs = []; g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto('http://127.0.0.1:%d/beta/index.html' % srv.server_port); g.wait_for_timeout(600)
    g.evaluate("localStorage.setItem('orientis.esperto','1'); localStorage.removeItem('orientis.passiVisti')"); g.reload(); g.wait_for_timeout(600)
    ok(any(v in g.locator('.ver').first.inner_text() for v in ('v112', 'v113', 'v114', 'v115', 'v116')), 'etichetta della versione')
    g.evaluate("navGo('strat')"); g.wait_for_timeout(500)
    g.evaluate("ST.sotto=null; ST.el='Solaio'; ST.tipo='A'; stRender()"); g.wait_for_timeout(300)
    r0 = g.evaluate("stState().rTot"); U0 = g.evaluate("stState().U")
    t = g.locator('#sRes').inner_text()
    ok('Sotto il solaio' in t and 'Un locale chiuso' in t and '0,17' in t, 'domanda «sotto il solaio c’è…» con locale chiuso scelto', t[:400])
    g.locator('[data-ssot="ext"]').click(); g.wait_for_timeout(300)
    r1 = g.evaluate("stState().rTot")
    ok(abs((r0 - r1) - 0.13) < 1e-9, 'aria aperta: la resistenza totale scende di 0,13 (Rse 0,04)', (r0, r1))
    ok('0,04' in g.locator('#sRes').inner_text(), 'la spiegazione dice 0,04')
    g.locator('[data-ssot="nr"]').click(); g.wait_for_timeout(300)
    ok(abs(g.evaluate("stState().rTot") - r0) < 1e-9, 'si torna a 0,17')
    g.evaluate("ST.el='Parete'; stRender()"); g.wait_for_timeout(200)
    ok('Sotto il solaio' not in g.locator('#sRes').inner_text(), 'la domanda c’è solo per il solaio')
    g.evaluate("ST.el='Solaio'; ST.sotto='ext'; stRender()"); g.wait_for_timeout(200)
    rec = g.evaluate("(function(){ const s=stState(); return {sotto: ST.sotto}; })()")
    ok(rec['sotto'] == 'ext', 'la scelta resta nello stato')
    g.locator('#sRes').scroll_into_view_if_needed(); g.screenshot(path=OUT + '/solaio-sotto.png')
    # nota cavi DC
    g.evaluate("navGo('studio')"); g.wait_for_timeout(200)
    g.evaluate("navGo('fvi'); FV.mod='ja-440'; FV.inv='hw-l1'; FV.fasi=1; FV.tg=3; FV.cfg=[{n:8,s:1},{n:8,s:1}]; FV.gs='cavi'; fviRender()"); g.wait_for_timeout(500)
    h = g.evaluate("fvCvDomCavi(true)")
    ok('già per il + e il − della stessa stringa' in h, 'nota sui cavi DC: la portata vale già per + e −')
    ok(not errs, 'nessun errore di JavaScript', errs)
    b.close()
print('\nTUTTO OK' if not ko else '\nDA GUARDARE: ' + '; '.join(ko))
sys.exit(1 if ko else 0)
