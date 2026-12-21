"""Prova la v109: regole del DXF, Committente/Progettista nello schema FV, isolanti spessi con più voci nei Costi. Uso: python3 strumenti/test_v109.py <cartella> (dal repository)."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/tmp/v109'); os.makedirs(OUT, exist_ok=True)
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
    base = 'http://127.0.0.1:%d/beta/' % srv.server_port
    g.goto(base + 'index.html'); g.wait_for_timeout(600)
    g.evaluate("localStorage.setItem('orientis.esperto','0'); localStorage.removeItem('orientis.passiVisti')"); g.reload(); g.wait_for_timeout(600)
    ok(any(v in g.locator('.ver').first.inner_text() for v in ('v109', 'v110', 'v111', 'v112', 'v113', 'v114', 'v115', 'v116')), 'etichetta della versione')
    # --- regole del DXF
    g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
    g.evaluate("navGo('dxf')"); g.wait_for_timeout(300)
    t = g.locator('#dxfVuoto').text_content()
    ok('Come preparare il disegno' in t and 'consigli, non obblighi' in t, 'riquadro delle regole nella pagina DXF')
    g.evaluate("document.querySelectorAll('#dxfVuoto details').forEach(d => d.open = true)"); g.wait_for_timeout(100)
    t = g.locator('#dxfVuoto').inner_text()
    ok('FV-FALDA-1' in t and 'Blocchi dentro altri blocchi' in t and ('non c’è ancora' in t or 'si carica nel Fotovoltaico' in t), 'regole: falde su livelli, blocchi non annidati, tetto (dalla v113 caricabile nel Fotovoltaico)', t[:300])
    href = g.locator('#dxfVuoto a[download]').get_attribute('href')
    r = g.request.get(base + href)
    ok(r.status == 200 and b'SECTION' in r.body() and b'FV-FALDA-1' in r.body(), 'il modello DXF si scarica ed è un DXF con i livelli delle falde', r.status)
    g.screenshot(path=OUT + '/regole-dxf.png', full_page=False)
    # --- Committente e Progettista
    g.evaluate("navGo('fvi')"); g.wait_for_timeout(300)
    g.evaluate("FV.mod='ja-440'; FV.inv='hw-l1'; FV.fasi=1; FV.tg=3; FV.bat=false; FV.sup=40; FV.supOk=true; FV.cfg=[{n:8,s:1},{n:8,s:1}]; FV.cv.lDc=20; FV.cv.lAc=15; FV.gs='schema'; fviRender()"); g.wait_for_timeout(300)
    ok(g.locator('#fvScCom').count() == 1 and g.locator('#fvScPro').count() == 1, 'campi Committente e Progettista nel passo Schema')
    g.locator('#fvScCom').fill('Mario Rossi'); g.locator('#fvScPro').fill('Arch. Filippo Tiso'); g.wait_for_timeout(200)
    sv = g.locator('#fvScV').text_content()
    ok('Mario Rossi' in sv and 'Arch. Filippo Tiso' in sv, 'i nomi compaiono nell’anteprima del cartiglio')
    ok(g.locator('#fvScCom').input_value() == 'Mario Rossi', 'scrivendo il campo non perde il testo')
    dx = g.evaluate("FVS.dxf(FVS.modello(fvSchemaDati()))")
    dx = dx if isinstance(dx, str) else bytes(dx).decode('latin-1')
    ok('Mario Rossi' in dx and 'Arch. Filippo Tiso' in dx, 'i nomi sono nel DXF')
    pdf = g.evaluate("(function(){const a=FVS.pdf(FVS.modello(fvSchemaDati())); return typeof a==='string'?a:Array.from(a).map(c=>String.fromCharCode(c)).join('');})()")
    ok('Mario Rossi' in pdf, 'i nomi sono nel PDF')
    ok(g.evaluate("FV.cv.committente") == 'Mario Rossi', 'salvati con i dati dei cavi (cfg.cv)')
    g.locator('#fvScCom').scroll_into_view_if_needed(); g.screenshot(path=OUT + '/schema-nomi.png')
    # --- isolanti spessi: due voci
    g.evaluate("navGo('strat')"); g.wait_for_timeout(500)
    g.evaluate("ST.el='Solaio'; stRender()"); g.wait_for_timeout(1500)
    rows = g.evaluate("""(function(){ if(!CS.D) return 'prezzario non caricato'; const s=stState(); const K=skCalc(s); return K.rows.map(r=>({n:r.x.n,t:r.x.t,lines:r.lines.map(l=>l.c+'x'+l.k),note:r.note.join(' | '),no:r.no})); })()""")
    print(rows)
    eps = [r for r in rows if isinstance(r, dict) and 'più voci' in r['note']] if isinstance(rows, list) else []
    ok(len(eps) >= 1 and len(eps[0]['lines']) >= 2, 'il solaio di partenza (isolante più spesso del prezzario): più voci', rows)
    if eps: ok('Uso più voci' in eps[0]['note'] and not eps[0]['no'], 'nota con le voci usate e nessun «scegli tu»', eps[0])
    g.evaluate("window.scrollTo(0,0)"); g.screenshot(path=OUT + '/costi-due-voci.png')
    ok(not errs, 'nessun errore di JavaScript', errs)
    b.close()
print('\nTUTTO OK' if not ko else '\nDA GUARDARE: ' + '; '.join(ko))
sys.exit(1 if ko else 0)
