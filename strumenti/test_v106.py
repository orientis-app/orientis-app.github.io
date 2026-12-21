"""Prova cavi e protezioni del Fotovoltaico (v106). Uso: python3 strumenti/test_v106.py <cartella per le immagini> (dal repository)."""
import functools, http.server, os, sys, threading, base64
from playwright.sync_api import sync_playwright
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/tmp/v106'); os.makedirs(OUT, exist_ok=True)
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
    g.evaluate("localStorage.setItem('orientis.esperto','0'); localStorage.removeItem('orientis.passiVisti')"); g.reload(); g.wait_for_timeout(600)
    ok(any(v in g.locator('.ver').first.inner_text() for v in ('v106', 'v107', 'v108', 'v109', 'v110', 'v111', 'v112', 'v113', 'v114', 'v115', 'v116')), 'etichetta della versione (dalla v107 servono anche classe dei moduli e contatore)')
    g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
    g.evaluate("navGo('fvi')"); g.wait_for_timeout(300)
    # caso base: Huawei L1 6 kW monofase, JA 440, due ingressi da 8
    g.evaluate("FV.mod='ja-440'; FV.inv='hw-l1'; FV.fasi=1; FV.tg=3; FV.bat=false; FV.sup=40; FV.supOk=true; FV.cfg=[{n:8,s:1},{n:8,s:1}]; FV.gs='cavi'; fviRender()"); g.wait_for_timeout(250)
    ok(g.locator('.psQt b').inner_text() == 'Che cavi servono?', 'passo Cavi')
    ok(g.locator('.psN').is_disabled(), 'Avanti spento senza lunghezze')
    ok('lunghezze' in g.locator('.psWhy').inner_text(), 'il motivo dice di scrivere le lunghezze')
    ok('da fare' in g.locator('#fvCvRc').inner_text().lower(), 'senza lunghezze: «Da fare»')
    g.locator('#fvLdc').fill('20'); g.locator('#fvLac').fill('15'); g.wait_for_timeout(150)
    ok(not g.locator('.psN').is_disabled(), 'Avanti acceso dopo aver scritto (senza ridisegnare)')
    t = g.locator('#fvCvRc').inner_text()
    ok('H1Z2Z2-K 1×4 mm²' in t, 'cavo DC 4 mm² (Ib 17,9 A, Iz 44×0,92×0,8 = 32,4 A, caduta 1,35%)', t[:300])
    ok('FG16OR16 3G6 mm²' in t, 'cavo AC 6 mm²: 4 mm² darebbe caduta 2,15% oltre il 2%', t[:400])
    ok('non servono' in t, 'fusibili: non servono con una stringa per ingresso')
    g.locator('#fvCvRc details[data-k="cv-dc"] summary').tap(); g.wait_for_timeout(100)
    ct = g.locator('#fvCvRc details[data-k="cv-dc"]').inner_text()
    ok('1,25 × 14,31 = 17,9 A' in ct and '1,35%' in ct, 'spiegazione DC con i numeri', ct[:500])
    g.screenshot(path=os.path.join(OUT, 'cavi.png'), full_page=False)
    # il tocco su Avanti subito dopo aver scritto arriva
    g.locator('#fvLac').fill('16'); g.locator('.psN').tap(); g.wait_for_timeout(250)
    ok(g.evaluate("FV.gs") == 'prot', 'Avanti porta al passo Protezioni')
    ok(g.locator('.psN').is_disabled(), 'Protezioni: Avanti spento senza risposte')
    g.locator('[data-cvrcd="B"]').tap(); g.wait_for_timeout(100); g.locator('[data-cvlps="no"]').tap(); g.wait_for_timeout(100)
    if g.locator('[data-cvcl2]').count(): g.locator('[data-cvcl2="si"]').tap(); g.locator('[data-cvm2="no"]').tap()
    g.wait_for_timeout(150)
    ok(not g.locator('.psN').is_disabled(), 'Protezioni: Avanti acceso dopo le risposte')
    tp = g.locator('#fvCvRp').inner_text()
    ok('32 A · potere di interruzione ≥ 6 kA' in tp, 'magnetotermico 32 A, Icn ≥ 6 kA (CEI 0-21 monofase)', tp[:500])
    ok('tipo B' in tp, 'differenziale tipo B')
    ok('tipo 2 · almeno 389 V' in tp, 'SPD DC oltre 1,25 × 8 × 38,9 = 389 V', tp[:600])
    ok('Uc ≥ 253 V' in tp, 'SPD AC Uc ≥ 253 V')
    # corrente dalla scheda
    g.locator('details[data-k="cvman"] summary').tap(); g.locator('#fvIac').fill('27,3'); g.wait_for_timeout(150)
    ok('32 A' in g.locator('#fvCvRp').inner_text(), 'con 27,3 A dalla scheda resta 32 A')
    g.screenshot(path=os.path.join(OUT, 'protezioni.png'), full_page=False)
    # schema
    g.locator('.psN').tap(); g.wait_for_timeout(300)
    ok(g.evaluate("FV.gs") == 'schema', 'poi il passo Schema')
    d = g.evaluate("(()=>{const d=fvSchemaDati(); return {cDc:d.cDc,cAc:d.cAc,icn:d.icn,rcd:d.rcd,mt:d.mt,note:d.note.join(' '),righe:d.righe.map(r=>r.join(': ')).join(' | ')}})()")
    ok(d['cDc'] == 'H1Z2Z2-K 1×4 mm²' and 'FG16OR16 3G6' in d['cAc'] and d['icn'] == 'Icn ≥ 6 kA' and d['rcd'] == 'tipo B', 'schema: cavi e protezioni calcolati', d)
    ok('tipo e sezione dei cavi da riscontrare' not in d['cAc'], 'schema: niente più «da riscontrare» sul cavo AC')
    svg = g.locator('#fvScV svg').inner_html()
    ok('FG16OR16 3G6' in svg and 'Icn ≥ 6 kA' in svg, 'il disegno mostra cavo e Icn')
    bad = g.evaluate("""(()=>{const s=document.querySelector('#fvScV svg'); const t=[...s.querySelectorAll('text')].map(e=>{const r=e.getBBox();return [r.x,r.y,r.x+r.width,r.y+r.height,e.textContent]});
      const out=t.filter(a=>a[0]<10.5||a[2]>409.5||a[1]<10.5||a[3]>286.5).map(a=>'fuori: '+a[4]);
      for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++){const a=t[i],b=t[j]; const ox=Math.min(a[2],b[2])-Math.max(a[0],b[0]), oy=Math.min(a[3],b[3])-Math.max(a[1],b[1]); if(ox>0.4&&oy>1.1) out.push(a[4]+' / '+b[4]);}
      return out})()""")
    ok(not bad, 'schema: nessun testo fuori o sovrapposto', bad[:8])
    r = g.evaluate("""(()=>{const el=FVS.modello(fvSchemaDati()); let s=''; const u=FVS.pdf(el,'prova'); for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]); return btoa(s)})()""")
    pdf = base64.b64decode(r); open(os.path.join(OUT, 'schema.pdf'), 'wb').write(pdf)
    ok(b'Icn >= 6 kA' in pdf, 'PDF: «≥» scritto come «>=» (WinAnsi)')
    # trifase con 4 stringhe in parallelo: fusibili e 10 kA
    g.evaluate("FV.inv='hw-m1'; FV.fasi=3; FV.tg=3; FV.cfg=[{n:8,s:4},{n:7,s:0}]; FV.cv.lDc=60; FV.cv.lAc=40; FV.cv.grDc=0; FV.gs='cavi'; fviRender()"); g.wait_for_timeout(250)
    R = g.evaluate("(()=>{const r=fvCv(); return {fus:r.fus[0].serve, sdc:r.dc.s, sac:r.ac.s, icc:r.icc, sig:r.ac.sigla}})()")
    ok(R['fus'] and R['icc'] == 10 and R['sig'].startswith('FG16OR16 5G'), 'trifase, 4 stringhe in parallelo: fusibili, 10 kA, cavo 5G', R)
    # numero di stringhe insieme e posa
    g.evaluate("FV.cv.grDc=1; FV.cv.posaDc='aria'; fviRender()"); g.wait_for_timeout(150)
    ok(g.evaluate("fvCv().dc.kG") == 1, 'una stringa da sola: fattore di gruppo 1')
    # modo esperto e salvataggio della scelta
    g.emulate_media(color_scheme='dark'); g.evaluate("psSetEsp(true); fviRender()"); g.wait_for_timeout(250)
    ok(g.locator('#fs-k').count() == 1 and g.locator('#fvCvRc .cvR').count() >= 3 and g.locator('#fvCvRp .cvR').count() in (5, 7), 'modo esperto: sezione 6 con cavi e protezioni')
    ok(g.locator('[data-fs="k"]').count() == 1, 'modo esperto: pastiglia «Cavi» nei passi in alto')
    g.locator('#fvLdc').fill('5'); g.wait_for_timeout(150)
    ok(g.evaluate("FV.cv.lDc") == 5, 'modo esperto: la lunghezza si aggiorna scrivendo')
    g.evaluate("document.getElementById('fs-k').scrollIntoView()"); g.wait_for_timeout(100); g.screenshot(path=os.path.join(OUT, 'esperto-scuro.png'))
    ok(g.evaluate("(()=>{FV.edit=null; const n=JSON.parse(localStorage.getItem('orientis.impianti')||'[]').length; document.getElementById('fvSave').click(); const L=JSON.parse(localStorage.getItem('orientis.impianti')||'[]'); return L.length>=n && L.some(x=>x.cfg&&x.cfg.cv&&x.cfg.cv.lDc===5)})()"), 'il salvataggio tiene i dati dei cavi')
    ok(not errs, 'nessun errore JavaScript', errs)
    b.close()
print('\nTUTTO OK' if not ko else '\nDA CORREGGERE: ' + '; '.join(ko)); raise SystemExit(1 if ko else 0)
