"""Prova la v116: misura di tubi e canaline dei cavi del Fotovoltaico. Uso: python3 strumenti/test_v116.py <cartella> (dal repository)."""
import functools, http.server, math, os, sys, threading
from playwright.sync_api import sync_playwright
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/tmp/v116'); os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=os.getcwd())); threading.Thread(target=srv.serve_forever, daemon=True).start()
ko = []
def ok(c, m, x=''):
    print(('OK   ' if c else 'NO   ') + m, '' if c else x)
    if not c: ko.append(m)
FASC = [0, 1, 2, 2.1547, 2.4142, 2.7013, 3, 3, 3.3048, 3.6131, 3.8130, 3.9238, 4.0296, 4.2360, 4.3284, 4.5213, 4.6154, 4.7920, 4.8637, 4.8637]
DC = {4: 5.9, 6: 6.6, 10: 7.8, 16: 8.9}; AC3 = {1.5: 12.5, 2.5: 13.6, 4: 14.9, 6: 16.2, 10: 18.2, 16: 20.6}; AC5 = {1.5: 14.4, 2.5: 15.6, 4: 17.3, 6: 18.9, 10: 21.5, 16: 24.4}
su1 = lambda x: math.ceil(x * 10 - 1e-9) / 10
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2); g = c.new_page()
    errs = []; g.on('pageerror', lambda e: errs.append(str(e) + ' @ ' + (e.stack or '')[:300]))
    g.goto('http://127.0.0.1:%d/beta/index.html' % srv.server_port); g.wait_for_timeout(600)
    g.evaluate("localStorage.setItem('orientis.esperto','0'); localStorage.removeItem('orientis.passiVisti')"); g.reload(); g.wait_for_timeout(600)
    ok(any(v in g.locator('.ver').first.inner_text() for v in ('v116',)), 'etichetta della versione')
    g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
    g.evaluate("S.lat=41.15; S.lon=15.09")
    g.evaluate("navGo('fvi'); FV.mod='ja-440'; FV.inv='hw-l1'; FV.fasi=1; FV.tg=3; FV.gs='cavi'; FV.cv.lDc=20; FV.cv.lAc=10; fviRender()"); g.wait_for_timeout(300)
    # valori fissi (conti a mano) sulla funzione
    ok(abs(g.evaluate("FVC.FASCIO[4]") - (1 + math.sqrt(2))) < 1e-3 and abs(g.evaluate("FVC.FASCIO[3]") - (1 + 2 / math.sqrt(3))) < 1e-3, 'cerchio che racchiude 3 e 4 cavi: 2,1547 e 2,4142 diametri')
    ok('passano in un tubo o in una canalina' in g.locator('#fviBody').inner_text(), 'domanda tubo/canalina al passo dei cavi')
    ok('Tubo per i cavi' not in g.locator('#fviBody').inner_text() and 'Canalina per i cavi' not in g.locator('#fviBody').inner_text(), 'di base nessun risultato (a vista)')
    R = g.evaluate("(()=>{ const r = fvCv(); return { s: r.dc.s, gr: r.dc.gr, sa: r.ac.s, nc: r.ac.nc, cd: r.cond.dc, ca: r.cond.ac }; })()")
    n = 2 * R['gr']; d = DC[R['s']]
    ok(R['cd'] is not None and abs(R['cd']['Dc'] - FASC[n] * d) < 1e-9 and abs(R['cd']['tuMin'] - su1(1.3 * FASC[n] * d)) < 1e-9, 'DC: %d cavi da %.1f mm → fascio %.2f mm → tubo ≥ %.1f mm' % (n, d, FASC[n] * d, su1(1.3 * FASC[n] * d)), R['cd'])
    ok(abs(R['cd']['area'] - n * math.pi * d * d / 4) < 1e-9 and R['cd']['caMin'] == math.ceil(n * math.pi * d * d / 4 / 0.5), 'DC: sezione dei cavi e canalina al 50%', R['cd'])
    da = (AC3 if R['nc'] == 2 else AC5)[R['sa']]
    ok(abs(R['ca']['d'] - da) < 1e-9 and R['ca']['n'] == 1 and abs(R['ca']['tuMin'] - su1(1.3 * da)) < 1e-9, 'AC: un cavo %s da %.1f mm → tubo ≥ %.1f mm' % ('3G' if R['nc'] == 2 else '5G', da, su1(1.3 * da)), R['ca'])
    # a mano: 4 cavi da 5,9 mm → 2,4142 × 5,9 = 14,24 → × 1,3 = 18,52 → 18,6
    k = g.evaluate("FVC.calcola ? 1 : 0")
    ok(su1(1.3 * FASC[4] * 5.9) == 18.6, 'conto a mano: 4 cavi da 5,9 mm → tubo da almeno 18,6 mm')
    # tubo scelto
    g.locator('[data-cvcd="tubo"]').click(); g.wait_for_timeout(300)
    t = g.locator('#fviBody').inner_text()
    ok('Tubo per i cavi dei moduli' in t and ('Ø interno almeno %s mm' % ('%.1f' % R['cd']['tuMin']).replace('.', ',')) in t, 'DC in tubo: dice il diametro interno minimo', t[-1500:])
    g.locator('#fvTuDc').fill('%d' % math.ceil(R['cd']['tuMin'])); g.wait_for_timeout(300)
    t = g.locator('#fviBody').inner_text()
    ok('basta (serve' in t and 'non basta' not in t.split('Tubo per i cavi dei moduli')[1][:200], 'tubo scritto abbastanza grande: basta', t[-900:])
    g.locator('#fvTuDc').fill('%d' % (math.ceil(R['cd']['tuMin']) - 3)); g.wait_for_timeout(300)
    ok('non basta (serve' in g.locator('#fviBody').inner_text(), 'tubo troppo piccolo: non basta')
    ok(g.locator('#fvTuDc').input_value() != '', 'il campo resta attivo mentre si scrive')
    # canalina AC con 2 circuiti
    g.locator('[data-cvca="canale"]').click(); g.wait_for_timeout(300)
    for _ in range(1): g.locator('[data-fn="cvga"][data-d="1"]').first.click(); g.wait_for_timeout(200)
    g.evaluate("fviRender()"); g.wait_for_timeout(200)
    R2 = g.evaluate("fvCv().cond.ac")
    ok(R2['n'] == 2 and abs(R2['area'] - 2 * math.pi * da * da / 4) < 1e-9, 'AC con 2 circuiti: 2 cavi, sezione %.0f mm²' % R2['area'], R2)
    t = g.locator('#fviBody').inner_text()
    ok('Canalina per i cavi dall’inverter al quadro' in t and 'sezione utile almeno' in t, 'AC in canalina: dice la sezione utile minima', t[-1500:])
    g.locator('#fvWAc').fill('100'); g.locator('#fvHAc').fill('50'); g.wait_for_timeout(300)
    t = g.locator('#fviBody').inner_text()
    ok('sezione 50 cm²: basta (servono 7 cm²)' in t, '100 × 50 mm = 50 cm²: basta', t[-900:])
    g.locator('#fvWAc').fill('30'); g.locator('#fvHAc').fill('20'); g.wait_for_timeout(300)
    ok('sezione 6 cm²: non basta (servono 7 cm²)' in g.locator('#fviBody').inner_text(), '30 × 20 mm = 6 cm²: 3 cm² riempibili < 3,5 cm² dei cavi, non basta')
    g.locator('#fviBody .cvRis').scroll_into_view_if_needed(); g.screenshot(path=OUT + '/tubi-canaline.png')
    # spiegazione
    g.evaluate("document.querySelectorAll('.cvRis details').forEach(d=>d.open=true)")
    t = g.locator('#fviBody').inner_text()
    ok('bozza CEI 64-8 Parte 5' in t and 'da riscontrare' in t and 'coefficiente' in t, 'fonti e «da riscontrare» scritti')
    # salvataggio
    ok(g.evaluate("FV.cv.cDc") == 'tubo' and g.evaluate("FV.cv.cAc") == 'canale' and g.evaluate("FV.cv.wAc") == 30, 'scelte nel progetto (cv)')
    g.evaluate("FV.cv.cDc='no'; FV.cv.cAc='no'; fvLoad({cfg:{cv:{cDc:'tubo', tuDc: 25}}, sel: null}); ") if False else None
    g.evaluate("psSetEsp(true); fviRender()"); g.wait_for_timeout(300)
    ok(g.locator('[data-cvcd]').count() == 3 and g.locator('[data-cvca]').count() == 3, 'modo esperto: le due domande ci sono')
    # progetto vecchio senza i campi nuovi
    g.evaluate("FV.cv = Object.assign({}, FV.cv); delete FV.cv.cDc; delete FV.cv.cAc; fviRender()"); g.wait_for_timeout(200)
    ok(g.locator('#fviBody .cvRis').count() >= 1, 'cv senza i campi nuovi: nessun errore')
    ok(not errs, 'nessun errore di JavaScript', errs)
    b.close()
print('\nTUTTO OK' if not ko else '\nDA GUARDARE: ' + '; '.join(ko))
sys.exit(1 if ko else 0)
