"""Prova la v110: Quanto costa del Fotovoltaico e nuovi prezzi (NP) nel computo. Uso: python3 strumenti/test_v110.py <cartella> (dal repository)."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/tmp/v110'); os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=os.getcwd())); threading.Thread(target=srv.serve_forever, daemon=True).start()
ko = []
def ok(c, m, x=''):
    print(('OK   ' if c else 'NO   ') + m, '' if c else x)
    if not c: ko.append(m)
BASE = "FV.mod='ja-440'; FV.bat=false; FV.sup=60; FV.supOk=true; FV.cv.lDc=20; FV.cv.lAc=15; FV.cv.rcd='A'; FV.cv.lps='no'; FV.cv.cl2='si'; FV.cv.m2='no'; FV.cv.idn=0.03; "
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2); g = c.new_page()
    errs = []; g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto('http://127.0.0.1:%d/beta/index.html' % srv.server_port); g.wait_for_timeout(600)
    g.evaluate("localStorage.setItem('orientis.esperto','0'); localStorage.removeItem('orientis.passiVisti'); localStorage.removeItem('orientis.computoBozza')"); g.reload(); g.wait_for_timeout(600)
    ok(any(v in g.locator('.ver').first.inner_text() for v in ('v110', 'v111', 'v112', 'v113', 'v114', 'v115', 'v116')), 'etichetta della versione')
    g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
    g.evaluate("navGo('fvi')"); g.wait_for_timeout(300)
    # monofase: Huawei L1 6 kW, 2 ingressi da 8 moduli
    g.evaluate(BASE + "FV.inv='hw-l1'; FV.fasi=1; FV.tg=3; FV.cfg=[{n:8,s:1},{n:8,s:1}]; FV.gs='ris'; fviRender()"); g.wait_for_timeout(400)
    g.wait_for_function("!!CS.D", timeout=15000); g.wait_for_timeout(400)
    t = g.locator('#fvCo').inner_text()
    ok('Moduli' in t and 'nuovo prezzo' in t and 'L20.010.011.C' in t, 'moduli come nuovo prezzo, con la voce superata come riferimento', t[:600])
    ok('L20.020.010.' in t and '2 conduttori' in t, 'cavo DC dal prezzario con la quantità spiegata')
    ok('L01.020.010.' in t, 'linea AC monofase: dorsale del prezzario')
    ok('L01.030.080.E' in t, 'magnetotermico-differenziale tipo A 30 mA 1P+N (10 kA)', t)
    ok('L20.040.020.A' in t or 'L20.040.020.B' in t, 'sezionatore DC del prezzario')
    ok('L05.040.070.A' in t and 'Scaricatore DC' in t, 'scaricatore AC del prezzario, DC come nuovo prezzo')
    ok('Voci del prezzario' in t and 'Nuovi prezzi da scrivere' in t, 'totale delle voci e conto dei nuovi prezzi')
    g.locator('#fvCo').scroll_into_view_if_needed(); g.screenshot(path=OUT + '/fv-costi.png')
    g.locator('[data-fco="go"]').click(); g.wait_for_timeout(300)
    n = g.evaluate("CS.righe.length"); nnp = g.evaluate("CS.righe.filter(r=>r.np).length")
    ok(n >= 10 and nnp >= 4, 'mandate al computo: righe del prezzario e nuovi prezzi', (n, nnp))
    ok(g.locator('[data-fco="go"]').is_disabled(), 'seconda pressione bloccata')
    q = g.evaluate("(CS.righe.find(r=>/^L20\\.020\\.010/.test(r.c))||{}).q")
    ok(q == 80, 'cavo DC: 2 × 20 m × 2 stringhe = 80 m', q)
    g.locator('[data-fco="open"]').click(); g.wait_for_timeout(500)
    ok(g.locator('.csNpR').count() == nnp, 'nel computo le righe NP hanno la loro scheda')
    tot0 = g.evaluate("csTot().tot")
    ok('ancora senza prezzo' in g.locator('#cstBody').inner_text(), 'avviso: nuovi prezzi senza prezzo, importo incompleto')
    pin = g.locator('[data-cnpp]').first
    pin.fill('150'); pin.dispatch_event('change'); g.wait_for_timeout(300)
    r0 = g.evaluate("CS.righe.find(r=>r.np)")
    tot1 = g.evaluate("csTot().tot")
    ok(abs(tot1 - tot0 - 150 * r0['q']) < 0.01, 'il prezzo scritto entra nell’importo', (tot0, tot1, r0))
    g.evaluate("document.querySelector('[data-cnpd]').scrollIntoView()"); g.screenshot(path=OUT + '/computo-np.png')
    # nuovo prezzo a mano
    k0 = g.evaluate("CS.righe.length"); g.locator('#csNp').click(); g.wait_for_timeout(300)
    ok(g.evaluate("CS.righe.length") == k0 + 1 and g.evaluate("CS.righe[CS.righe.length-1].c").startswith('NP.'), 'tasto «+ Nuovo prezzo» aggiunge una riga NP')
    # salvataggio: i nuovi prezzi restano
    g.evaluate("pjHere && 0"); 
    rec = g.evaluate("(function(){ const r = CS.righe.map(r=>r.np?{c:r.c,q:r.q,np:r.np}:{c:r.c,q:r.q}); csLoadRec({id:'x',n:'prova',righe:r,sq:3}); return CS.righe.filter(r=>r.np).length; })()")
    ok(rec == nnp + 1, 'riaprendo un computo salvato i nuovi prezzi restano', rec)
    g.evaluate("localStorage.setItem('orientis.computoBozza', JSON.stringify({righe:CS.righe,sq:3})); "); g.reload(); g.wait_for_timeout(600)
    ok(g.evaluate("CS.righe.filter(r=>r.np&&r.np.p===150).length") == 1, 'la bozza del computo conserva il prezzo scritto dopo aver chiuso l’app')
    # trifase: Huawei M1 10 kW
    g.evaluate("localStorage.removeItem('orientis.computoBozza'); CS.righe=[]")
    g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300); g.evaluate("navGo('fvi')"); g.wait_for_timeout(300)
    g.evaluate(BASE + "FV.inv='hw-m1'; FV.fasi=3; FV.tg=3; FV.cfg=[{n:10,s:1},{n:10,s:1}]; FV.cv.idn=0.1; FV.gs='ris'; fviRender()"); g.wait_for_timeout(300)
    g.wait_for_function("!!CS.D", timeout=15000); g.wait_for_timeout(300)
    t = g.locator('#fvCo').inner_text()
    ok('Linea AC' in t and '5G' in t, 'trifase: cavo AC 5G come nuovo prezzo', t[:900])
    ok('L01.030.020.N' in t or 'L01.030.030.I' in t, 'trifase: magnetotermico 4P dal prezzario', t)
    ok('Differenziale' in t and 'solo 30 e 300 mA' in t, 'differenziale da 100 mA: nuovo prezzo, con il motivo')
    ok('L20.030.030.A' in t, 'inverter trifase: riferimento alla voce da 10 kVA')
    # modo esperto
    g.evaluate("PS.esp=true; fviRender()"); g.wait_for_timeout(300)
    fe = g.locator('#fs-e').text_content() if g.locator('#fs-e').count() else ''; fn = g.locator('#fs-n').text_content()
    ok('8 · Quanto costa' in fe and fn.strip().startswith('9'), 'modo esperto: sezione 8 Quanto costa, Posa diventa 9', (fe, fn))
    ok(g.locator('[data-fs="e"]').count() == 1, 'pastiglia «Costi» in alto')
    ok(not errs, 'nessun errore di JavaScript', errs)
    b.close()
print('\nTUTTO OK' if not ko else '\nDA GUARDARE: ' + '; '.join(ko))
sys.exit(1 if ko else 0)
