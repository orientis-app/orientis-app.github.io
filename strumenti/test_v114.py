"""Prova la v114: tetto dal DXF, tappa 2 (posa dei moduli per falda, impianto su più falde, PVGIS per falda).
Uso: python3 strumenti/test_v114.py <cartella> (dal repository). PVGIS è simulato (nessuna rete)."""
import functools, http.server, json, os, subprocess, sys, threading, urllib.parse
from playwright.sync_api import sync_playwright
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/tmp/v114'); os.makedirs(OUT, exist_ok=True)
subprocess.run([sys.executable, 'strumenti/make_tetti_prova.py', OUT], check=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=os.getcwd())); threading.Thread(target=srv.serve_forever, daemon=True).start()
ko = []; RICH = []
def ok(c, m, x=''):
    print(('OK   ' if c else 'NO   ') + m, '' if c else x)
    if not c: ko.append(m)
def pvfake(url):
    q = dict(urllib.parse.parse_qsl(urllib.parse.urlparse(url).query)); RICH.append(q)
    kwp = float(q['peakpower'])
    if q.get('optimalangles'): ang, asp, e = 35, 0, 1350
    else:
        ang, asp = float(q.get('angle', 35)), float(q.get('aspect', 0)); e = 1300 * (1 - abs(asp) / 400)
    return {'inputs': {'mounting_system': {'fixed': {'slope': {'value': ang}, 'azimuth': {'value': asp}}}}, 'outputs': {'totals': {'fixed': {'E_y': round(e * kwp, 1)}}}}
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2); g = c.new_page()
    errs = []; g.on('pageerror', lambda e: errs.append(str(e) + ' @ ' + (e.stack or '')[:300]))
    g.route('**/pvgis?*', lambda r: r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps(pvfake(r.request.url))))
    g.goto('http://127.0.0.1:%d/beta/index.html' % srv.server_port); g.wait_for_timeout(600)
    g.evaluate("localStorage.setItem('orientis.esperto','0'); localStorage.removeItem('orientis.passiVisti')"); g.reload(); g.wait_for_timeout(600)
    ok(any(v in g.locator('.ver').first.inner_text() for v in ('v114', 'v115', 'v116')), 'etichetta della versione')
    # posa: conti a mano sul rettangolo 10 × 5 m (falda sola), modulo 1762 × 1134 mm
    po = g.evaluate("""(()=>{ const f={pts:[[0,0],[10,0],[10,5],[0,5]],cand:[{a:[0,0],b:[10,0],nx:0,ny:-1}]};
      return [FVT.posa(f,0,0,[],1.762,1.134,0,0), FVT.posa(f,0,30,[],1.762,1.134,0,0), FVT.posa(f,0,30,[],1.762,1.134,0.5,0), FVT.posa(f,0,0,[],1.762,1.134,0,0.02),
        FVT.posa(f,0,0,[{cen:[5,2.5],aP:1,pts:[[4.5,2],[5.5,2],[5.5,3],[4.5,3]]}],1.762,1.134,0,0)].map(x=>[x.n,x.or]); })()""")
    ok(po[0] == [20, 'o'], '10 × 5 m piano: 5 × 4 = 20 moduli in orizzontale', po[0])
    ok(po[1] == [25, 'o'], 'a 30°: 10 × 5,77 m veri → 5 × 5 = 25', po[1])
    ok(po[2] == [20, 'o'], 'con 0,5 m di bordo: 9 × 4,77 → 5 × 4 = 20', po[2])
    ok(po[3] == [20, 'o'], 'con 2 cm tra i moduli: 5 × 4 = 20 (1,782 × 5 = 8,91 m)', po[3])
    ok(po[4][0] < 20, 'un ostacolo in mezzo toglie moduli', po[4])
    g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
    g.evaluate("S.lat=41.15; S.lon=15.09")
    g.evaluate("navGo('fvi'); FV.mod='ja-440'; FV.inv='hw-l1'; FV.fasi=1; FV.tg=3; FV.gs='incl'; FV.ang=30; fviRender()"); g.wait_for_timeout(300)
    g.set_input_files('#fvTFile', OUT + '/padiglione.dxf'); g.wait_for_timeout(900)
    t = g.locator('#fviBody').inner_text()
    cap = g.evaluate("[0,1,2,3].map(i=>ttInfo(i).cap)")
    ok(all(x > 0 for x in cap) and ('Sulla falda 1 ci stanno\n' + str(cap[0]) + ' moduli') in t.replace('\t', '\n'), 'posa per falda mostrata (falda 1: %s moduli)' % cap[0], t[-1500:])
    ok(g.locator('.ttSvg polygon[pointer-events="none"][fill="#1e3550"]').count() == cap[0], 'moduli disegnati sulla falda scelta')
    g.locator('[data-tt="bo"][data-d="1"]').click(); g.wait_for_timeout(300); g.locator('[data-tt="bo"][data-d="1"]').click(); g.wait_for_timeout(300)
    c2 = g.evaluate("ttInfo(0).cap")
    ok(c2 < cap[0] and g.evaluate("FV.tetto.bordo") == 0.2, 'bordo 0,2 m: meno moduli (%d → %d)' % (cap[0], c2))
    g.locator('[data-tt="bo"][data-d="-1"]').click(); g.locator('[data-tt="bo"][data-d="-1"]').click(); g.wait_for_timeout(300)
    # una falda: i controlli usano la posa
    g.evaluate("FV.gs='str'; fviRender()"); g.wait_for_timeout(300)
    tot = g.evaluate("fvTot()")
    ok(0 < tot <= cap[0], 'una falda: la proposta sta nella posa (%d moduli, ne stanno %d)' % (tot, cap[0]))
    g.evaluate("FV.gs='ctrl'; fviRender()"); g.wait_for_timeout(200)
    ok('sulla falda ne stanno ' + str(cap[0]) + ' (posa dal disegno)' in g.locator('#fviBody').inner_text(), 'controllo «I moduli stanno sul tetto» dalla posa')
    # più falde
    g.evaluate("FV.gs='incl'; fviRender()"); g.wait_for_timeout(200)
    g.locator('[data-ttp="1"]').click(); g.wait_for_timeout(400)
    ok(g.evaluate("ttPiu()") and g.locator('.ttSvg polygon[pointer-events="none"][fill="#1e3550"]').count() == sum(cap), 'più falde: moduli disegnati su tutte le falde')
    g.evaluate("FV.gs='str'; fviRender()"); g.wait_for_timeout(300)
    cf = g.evaluate("FV.cfg.map(c=>[c.n,c.s,c.f])")
    ok(cf[0][2] == 0 and cf[0][1] >= 1 and cf[0][0] * cf[0][1] <= cap[0], 'ingresso 1 sulla falda 1 (la più verso sud), dentro la posa', cf)
    ok((cf[1][1] == 0) or (cf[1][2] == 1 and cf[1][0] * cf[1][1] <= cap[1]), 'ingresso 2 sulla falda 2 (−60°) dentro la posa, oppure non usato', cf)
    t = g.locator('#fviBody').inner_text()
    ok('Ingresso 1 · falda 1' in t, 'riepilogo: falda di ogni ingresso')
    g.evaluate("FV.gs='ctrl'; fviRender()"); g.wait_for_timeout(200)
    t = g.locator('#fviBody').inner_text()
    ok('I moduli stanno sulla falda 1' in t, 'controlli per falda', t[:900])
    # produzione per falda
    g.evaluate("FV.gs='prod'; fviRender()"); g.wait_for_timeout(200)
    RICH.clear(); g.locator('#fvPvgis').click(); g.wait_for_timeout(1200)
    pv = g.evaluate("FV.pv")
    usate = [x for x in g.evaluate("fvPerFalda().map(x=>[x.i,x.n,x.info.ang,x.info.asp])") if x[1]]
    per = [q for q in RICH if not q.get('optimalangles')]
    ok(len(per) == len(usate) and sorted((q['angle'], q['aspect']) for q in per) == sorted((str(x[2]), str(x[3])) for x in usate), 'una richiesta PVGIS per falda, con i suoi angoli', (per, usate))
    attesa = sum(round(1300 * (1 - abs(x[3]) / 400) * round(x[1] * 0.44, 2), 1) for x in usate)
    ok(abs(pv['ey'] - attesa) < 0.6 and len(pv['falde']) == len(usate), 'produzione = somma delle falde (%.1f kWh)' % attesa, pv)
    t = g.locator('#fviBody').inner_text()
    ok('Falda per falda' in t and 'una richiesta a PVGIS per falda' in t, 'valutazione falda per falda', t[-1500:])
    g.locator('#fviBody .pvVal').scroll_into_view_if_needed(); g.screenshot(path=OUT + '/produzione-falde.png')
    # schema
    rr = g.evaluate("fvSchemaDati().righe.find(r=>r[0]==='Tetto')[1]")
    ok('falda 1:' in rr and 'moduli (ingresso 1' in rr, 'schema: riga Tetto con le falde', rr)
    pr = g.evaluate("fvSchemaDati().righe.find(r=>r[0]==='Produzione')[1]")
    ok('kWh/anno' in pr, 'schema: produzione valida', pr)
    # cambio di falda di un ingresso: la produzione va ricalcolata
    g.evaluate("FV.gs='str'; fviRender()"); g.wait_for_timeout(200)
    g.evaluate("document.querySelector('details[data-k=\"man\"]').open=true")
    g.locator('[data-ttf="0"][data-ttfi="2"]').click(); g.wait_for_timeout(300)
    ok(g.evaluate("FV.cfg[0].f") == 2, 'falda dell’ingresso 1 cambiata a mano (falda 3)')
    pr = g.evaluate("fvSchemaDati().righe.find(r=>r[0]==='Produzione')[1]")
    ok(pr == 'non calcolata', 'dopo il cambio la produzione non vale più', pr)
    g.evaluate("FV.gs='prod'; fviRender()"); g.wait_for_timeout(200)
    ok('ricalcola' in g.locator('#fviBody').inner_text(), 'la pagina chiede di ricalcolare')
    # salvataggio e riapertura
    g.evaluate("FV.gs='ris'; fviRender()"); g.wait_for_timeout(200)
    g.evaluate("document.getElementById('fvSave') && document.getElementById('fvSave').click()"); g.wait_for_timeout(400)
    rec = g.evaluate("(JSON.parse(localStorage.getItem('orientis.impianti')||'[]').slice(-1)[0]||{})")
    ok(rec.get('cfg', {}).get('tetto', {}).get('piu') is True and rec['cfg']['cfg'][0].get('f') == 2, 'salvati più falde e falda degli ingressi', str(rec.get('cfg', {}))[:300])
    g.evaluate("(r)=>{ fvLoad(r); navGo('fvi'); FV.gs='ctrl'; fviRender(); }", rec); g.wait_for_timeout(300)
    ok('I moduli stanno sulla falda 3' in g.locator('#fviBody').inner_text(), 'riaperto: controlli per falda come prima')
    # modo esperto: falde negli ingressi
    g.evaluate("psSetEsp(true); fviRender()"); g.wait_for_timeout(300)
    ok(g.locator('#fviBody [data-ttf="0"]').count() == 4, 'modo esperto: scelta della falda per ingresso')
    g.evaluate("psSetEsp(false); FV.gs='incl'; fviRender()"); g.wait_for_timeout(300)
    g.locator('#fviBody .ttSvg').scroll_into_view_if_needed(); g.screenshot(path=OUT + '/tetto-piu-falde.png')
    # tornando a una falda, tutto come prima
    g.locator('[data-ttp="0"]').click(); g.wait_for_timeout(300)
    ok(not g.evaluate("ttPiu()") and g.evaluate("fvPvKey()") == '', 'di nuovo una falda')
    # nuovo impianto dai Progetti: niente tetto vecchio
    ok(not errs, 'nessun errore di JavaScript', errs)
    b.close()
print('\nTUTTO OK' if not ko else '\nDA GUARDARE: ' + '; '.join(ko))
sys.exit(1 if ko else 0)
