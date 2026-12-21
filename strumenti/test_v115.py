"""Prova la v115: lunghezza dei cavi del Fotovoltaico dal DXF del tetto (percorso disegnato, stima dal punto di discesa).
Uso: python3 strumenti/test_v115.py <cartella> (dal repository)."""
import functools, http.server, math, os, subprocess, sys, threading
from playwright.sync_api import sync_playwright
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/tmp/v115'); os.makedirs(OUT, exist_ok=True)
subprocess.run([sys.executable, 'strumenti/make_tetti_prova.py', OUT], check=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=os.getcwd())); threading.Thread(target=srv.serve_forever, daemon=True).start()
ko = []
def ok(c, m, x=''):
    print(('OK   ' if c else 'NO   ') + m, '' if c else x)
    if not c: ko.append(m)
K30 = math.cos(math.radians(30))
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2); g = c.new_page()
    errs = []; g.on('pageerror', lambda e: errs.append(str(e) + ' @ ' + (e.stack or '')[:300]))
    g.goto('http://127.0.0.1:%d/beta/index.html' % srv.server_port); g.wait_for_timeout(600)
    g.evaluate("localStorage.setItem('orientis.esperto','0'); localStorage.removeItem('orientis.passiVisti')"); g.reload(); g.wait_for_timeout(600)
    ok(any(v in g.locator('.ver').first.inner_text() for v in ('v115', 'v116')), 'etichetta della versione')
    # funzioni pure: conti a mano
    r = g.evaluate("""(()=>{ const G=[{pts:[[0,0],[10,0],[10,5],[0,5]],dir:[0,-1],k:Math.cos(Math.PI/6)}];
      const D={livelli:[{n:'C'}]}, T=FVT.tracce(D,[{k:'p',l:0,v:[[0,0,1],[2,0,0]],ch:false}],{m:1,CD:['C']});
      return { su: FVT.lunghezza([[[2,5],[2,0]]],G).vero, lungo: FVT.lunghezza([[[0,1],[10,1]]],G).vero, bordo: FVT.lunghezza([[[10,5],[10,0]]],G).vero,
        fuori: FVT.lunghezza([[[12,0],[12,5]]],G).vero, arco: FVT.lunghezza(T.dc,[]).piano, catene: FVT.lunghezza([[[0,0],[1,0]],[[3,0],[4,0]]],[]).catene,
        st: FVT.stima([{i:0,c:[1,4]},{i:0,c:[9,1]}],[10,0],G).L }; })()""")
    ok(abs(r['su'] - 5 / K30) < 1e-6, '5 m in salita in pianta a 30° = 5,77 m veri', r['su'])
    ok(abs(r['lungo'] - 10) < 1e-6, '10 m lungo la gronda restano 10 m', r['lungo'])
    ok(abs(r['bordo'] - 5 / K30) < 1e-6, 'un cavo sul bordo della falda conta in pendenza', r['bordo'])
    ok(abs(r['fuori'] - 5) < 1e-6, 'fuori dalle falde vale la pianta', r['fuori'])
    ok(abs(r['arco'] - math.pi) / math.pi < 0.002, 'arco di polilinea (bulge 1): mezzo cerchio di raggio 1 = π', r['arco'])
    ok(r['catene'] == 2, 'tratti staccati: 2 gruppi', r['catene'])
    ok(abs(r['st'] - (4 / K30 + 9)) < 1e-6, 'stima: modulo più lontano, 4 m in salita / cos 30° + 9 m lungo la gronda = 13,62 m', r['st'])
    # pagina: percorso disegnato
    g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
    g.evaluate("S.lat=41.15; S.lon=15.09")
    g.evaluate("navGo('fvi'); FV.mod='ja-440'; FV.inv='hw-l1'; FV.fasi=1; FV.tg=3; FV.gs='incl'; FV.ang=30; fviRender()"); g.wait_for_timeout(300)
    g.set_input_files('#fvTFile', OUT + '/cavi-disegnati.dxf'); g.wait_for_timeout(900)
    T = g.evaluate("({CD:FV.tetto.CD, CA:FV.tetto.CA, DS:FV.tetto.DS, nDc:FV.tetto.cav.dc.length, disc:FV.tetto.cav.disc, incl:FV.tetto.falde[0].incl, az:Math.round(ttInfo(0).az)})")
    ok(T['CD'] == ['FV-CAVO-DC'] and T['CA'] == ['FV-CAVO-AC'] and T['DS'] == ['FV-DISCESA'], 'livelli dei cavi riconosciuti dal nome', T)
    ok(T['nDc'] == 2 and T['disc'] == [10, 0] and T['az'] == 0 and T['incl'] == 30, 'percorso DC (2 pezzi), discesa in (10; 0), falda verso sud a 30°', T)
    t = g.locator('#fviBody').inner_text()
    ok('3 dei cavi' in t and 'In rosso il percorso dei cavi DC, in viola quello AC; il pallino è il punto di discesa' in t, 'riquadro del tetto: livelli e legenda dei cavi', t[:1500])
    ok(g.locator('.ttSvg polyline[stroke="#c0392b"]').count() == 2 and g.locator('.ttSvg polyline[stroke="#7a3db8"]').count() == 1 and g.locator('.ttSvg circle[fill="#c0392b"]').count() == 1, 'percorsi e discesa disegnati sulla pianta')
    g.locator('#fviBody .ttSvg').scroll_into_view_if_needed(); g.screenshot(path=OUT + '/tetto-cavi.png')
    vero = 3.5 / K30 + 8 + math.hypot(1, 0.5 / K30); piano = 3.5 + 8 + math.hypot(1, 0.5)
    C = g.evaluate("ttCavi()")
    ok(abs(C['dc']['vero'] - vero) < 1e-6 and abs(C['dc']['piano'] - piano) < 1e-6 and C['dc']['catene'] == 1, 'DC: %.3f m veri (%.3f in pianta), un solo gruppo' % (vero, piano), C['dc'])
    ok(abs(C['ac']['vero'] - 4) < 1e-6, 'AC: 4 m fuori dalle falde', C['ac'])
    g.evaluate("FV.gs='cavi'; fviRender()"); g.wait_for_timeout(300)
    t = g.locator('#fviBody').inner_text()
    ok('Tratto sul tetto, dal percorso disegnato\n13,2 m' in t.replace('\t', '\n') and 'In pianta 12,6 m' in t, 'passo dei cavi: tratto sul tetto 13,2 m (in pianta 12,6)', t[:1500])
    for _ in range(2): g.locator('[data-tc="dh"][data-d="1"]').click(); g.wait_for_timeout(150)
    for _ in range(3): g.locator('[data-tc="in"][data-d="1"]').click(); g.wait_for_timeout(150)
    g.locator('[data-tcs="10"]').click(); g.wait_for_timeout(200)
    tot = math.ceil((vero + 1 + 3) * 1.1 * 10 - 1e-9) / 10
    t = g.locator('#fviBody').inner_text()
    ok(('Lunghezza DC, solo andata\n%s m' % ('%.1f' % tot).replace('.', ',')) in t.replace('\t', '\n'), 'DC: (13,2 + 1 + 3) × 1,10 = %.1f m' % tot, t[:2000])
    g.locator('[data-tc="udc"]').click(); g.wait_for_timeout(300)
    ok(abs(g.evaluate("FV.cv.lDc") - tot) < 1e-9 and g.locator('#fvLdc').input_value() == ('%g' % tot).replace('.', ','), 'tasto «Usa»: la lunghezza DC va nel campo', g.evaluate("FV.cv.lDc"))
    ok('La lunghezza qui sotto è quella del disegno' in g.locator('#fviBody').inner_text(), 'segno di spunta dopo «Usa»')
    for _ in range(2): g.locator('[data-tc="ap"][data-d="1"]').click(); g.wait_for_timeout(150)
    g.locator('[data-tc="uac"]').click(); g.wait_for_timeout(300)
    ok(abs(g.evaluate("FV.cv.lAc") - 6.6) < 1e-9, 'AC: (4 + 2) × 1,10 = 6,6 m nel campo', g.evaluate("FV.cv.lAc"))
    R = g.evaluate("fvCv()")
    ok(R and R['dc']['lOk'] and R['ac']['lOk'], 'il calcolo dei cavi usa le due lunghezze')
    # se cambio il dislivello, la spunta sparisce e torna il tasto
    g.locator('[data-tc="dh"][data-d="1"]').click(); g.wait_for_timeout(200)
    ok(g.locator('[data-tc="udc"]').count() == 1 and abs(g.evaluate("FV.cv.lDc") - tot) < 1e-9, 'cambiato il dislivello: il campo resta, torna il tasto «Usa»')
    g.locator('[data-tc="dh"][data-d="-1"]').click(); g.wait_for_timeout(200)
    # a mano: il campo comanda
    g.locator('#fvLdc').fill('25'); g.wait_for_timeout(200)
    ok(g.evaluate("FV.cv.lDc") == 25, 'si può sempre scrivere la lunghezza a mano')
    ok('Hai scritto la lunghezza a mano' in g.locator('#fviBody').inner_text(), 'scritta a mano: la spunta «dal disegno» sparisce')
    g.evaluate("fviRender()"); g.wait_for_timeout(200)
    ok(g.locator('[data-tc="udc"]').count() == 1, 'ridisegnata la pagina: torna il tasto «Usa»')
    g.locator('#fviBody .ttCv').first.scroll_into_view_if_needed(); g.screenshot(path=OUT + '/passo-cavi.png')
    # salvataggio: il tetto porta con sé i cavi
    s = g.evaluate("JSON.parse(JSON.stringify(FV.tetto))")
    ok(s.get('cav', {}).get('disc') == [10, 0] and s.get('cvx', {}).get('sc') == 10, 'nel progetto si salvano percorsi e scelte', str(s.get('cvx')))
    # modo esperto
    g.evaluate("psSetEsp(true); fviRender()"); g.wait_for_timeout(300)
    ok(g.locator('#fviBody .ttCv').count() == 2, 'modo esperto: i due riquadri dei cavi')
    g.evaluate("psSetEsp(false)")
    # stima dal punto di discesa
    g.evaluate("FV.gs='incl'; fviRender()"); g.wait_for_timeout(200)
    g.set_input_files('#fvTFile', OUT + '/cavi-discesa.dxf'); g.wait_for_timeout(900)
    q = g.evaluate("""(()=>{ const f=FV.tetto.falde[0], d=ttInfo(0), po=FVT.posa(f,f.gi,d.incl,FV.tetto.ost,1.762,1.134,0,0);
      return { quad: po.quad, st: ttCavi().dc, dash: document.querySelectorAll('.ttSvg polyline[stroke-dasharray]').length }; })()""")
    exp = max(abs(0 - (qd[0][1] + qd[2][1]) / 2) / K30 + abs(10 - (qd[0][0] + qd[2][0]) / 2) for qd in q['quad'])
    ok(q['st']['da'] == 'stima' and abs(q['st']['vero'] - exp) < 1e-6 and len(q['quad']) == 25, 'stima: modulo più lontano dei 25, %.2f m' % exp, q['st'])
    ok(q['dash'] == 1, 'stima tratteggiata sulla pianta')
    g.evaluate("FV.gs='cavi'; fviRender()"); g.wait_for_timeout(300)
    t = g.locator('#fviBody').inner_text()
    ok('Tratto sul tetto, stimato' in t and 'È una stima' in t, 'passo dei cavi: tratto stimato', t[:1200])
    ok(g.locator('#fviBody .ttCv').count() == 1, 'senza percorso AC: nessun riquadro AC')
    # niente cavi nel disegno
    g.evaluate("FV.gs='incl'; fviRender()"); g.wait_for_timeout(200)
    g.set_input_files('#fvTFile', OUT + '/falda-sola.dxf'); g.wait_for_timeout(900)
    g.evaluate("FV.gs='cavi'; fviRender()"); g.wait_for_timeout(300)
    ok('non trovo il percorso dei cavi' in g.locator('#fviBody').inner_text(), 'senza cavi nel DXF: lo dice e si scrive a mano')
    # un progetto vecchio (v114, senza cavi salvati)
    g.evaluate("delete FV.tetto.cav; fviRender()"); g.wait_for_timeout(200)
    ok('non trovo il percorso dei cavi' in g.locator('#fviBody').inner_text(), 'progetto della v114: nessun errore, si scrive a mano')
    # livello scelto a mano: MURI del padiglione come cavo DC (12 m sulla gronda della falda 1)
    g.evaluate("FV.gs='incl'; fviRender()"); g.wait_for_timeout(200)
    g.set_input_files('#fvTFile', OUT + '/padiglione.dxf'); g.wait_for_timeout(900)
    g.evaluate("document.querySelector('.ttLiv').open=true")
    g.locator('[data-ttl="MURI"][data-ttk="CD"]').click(); g.wait_for_timeout(400)
    d = g.evaluate("ttCavi().dc")
    ok(g.evaluate("FV.tetto.CD") == ['MURI'] and abs(d['vero'] - 12) < 1e-6, 'livello scelto a mano come cavo DC: 12 m lungo la gronda', d)
    # regole DXF
    g.evaluate("navGo('dxf')"); g.wait_for_timeout(300)
    ok('FV-CAVO-DC' in g.evaluate("document.body.innerHTML") and 'la posa dei moduli arriva dopo' not in g.evaluate("document.body.innerHTML"), 'regole DXF aggiornate')
    ok(not errs, 'nessun errore di JavaScript', errs)
    b.close()
print('\nTUTTO OK' if not ko else '\nDA GUARDARE: ' + '; '.join(ko))
sys.exit(1 if ko else 0)
