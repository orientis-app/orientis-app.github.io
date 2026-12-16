"""Prova lo schema unifilare del Fotovoltaico (v105): anteprima, PDF e DXF. Uso: python3 strumenti/test_v105.py <cartella per i file> (dal repository)."""
import functools, http.server, os, sys, threading, base64
from playwright.sync_api import sync_playwright
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/tmp/v105'); os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=os.getcwd())); threading.Thread(target=srv.serve_forever, daemon=True).start()
ko = []
def ok(c, m, x=''):
    print(('OK   ' if c else 'NO   ') + m, '' if c else x)
    if not c: ko.append(m)
CASI = [('base', "FV.inv='sma-sb'; FV.tg=4; FV.bat=false; FV.sup=40"),
        ('batteria', "FV.inv='hw-l1'; FV.tg=3; FV.bat=true; FV.sup=40"),
        ('quattro', "FV.inv='sma-sb'; FV.tg=4; FV.bat=false; FV.sup=80")]
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2); g = c.new_page()
    errs = []; g.on('pageerror', lambda e: errs.append(str(e)))
    g.goto('http://127.0.0.1:%d/beta/index.html' % srv.server_port); g.wait_for_timeout(600)
    g.evaluate("localStorage.setItem('orientis.esperto','0')"); g.reload(); g.wait_for_timeout(600)
    g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
    g.evaluate("navGo('fvi')"); g.wait_for_timeout(300)
    for nome, js in CASI:
        g.evaluate(js + "; FV.supOk=true; fvProponi(); " + ("FV.cfg=[{n:7,s:2},{n:7,s:2}];" if nome == 'quattro' else "") + " FV.gs='schema'; fviRender()"); g.wait_for_timeout(250)
        ok(g.locator('#fvScV svg').count() == 1, nome + ': anteprima dello schema nel passo Schema')
        r = g.evaluate("""(()=>{const d=fvSchemaDati(), el=FVS.modello(d); const b64=(u)=>{let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)};
          return {svg:FVS.svg(el), pdf:b64(FVS.pdf(el,'prova')), dxf:b64(FVS.dxf(el)), n:el.length}})()""")
        open(os.path.join(OUT, nome + '.svg'), 'w').write(r['svg'])
        open(os.path.join(OUT, nome + '.pdf'), 'wb').write(base64.b64decode(r['pdf']))
        open(os.path.join(OUT, nome + '.dxf'), 'wb').write(base64.b64decode(r['dxf']))
        # testi fuori dal foglio o sovrapposti
        bad = g.evaluate("""(()=>{const s=document.querySelector('#fvScV svg'); const t=[...s.querySelectorAll('text')].map(e=>{const r=e.getBBox();return [r.x,r.y,r.x+r.width,r.y+r.height,e.textContent]});
          const out=t.filter(a=>a[0]<10.5||a[2]>409.5||a[1]<10.5||a[3]>286.5).map(a=>'fuori: '+a[4]);
          for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++){const a=t[i],b=t[j]; const ox=Math.min(a[2],b[2])-Math.max(a[0],b[0]), oy=Math.min(a[3],b[3])-Math.max(a[1],b[1]); if(ox>0.4&&oy>1.1) out.push(a[4]+' / '+b[4]);}
          return out})()""")
        ok(not bad, nome + ': nessun testo fuori dal foglio o sovrapposto a un altro', bad[:8])
    # tema scuro e modo esperto
    g.emulate_media(color_scheme='dark'); g.evaluate("psSetEsp(true); fviRender()"); g.wait_for_timeout(250)
    ok(g.locator('#fvScV svg').count() == 1, 'modo esperto: schema nella sezione 6')
    g.evaluate("document.getElementById('fvScV').scrollIntoView()"); g.wait_for_timeout(100); g.screenshot(path=os.path.join(OUT, 'pagina-scuro.png'))
    g.locator('#fvScV').tap(); g.wait_for_timeout(150)
    ok(g.evaluate("document.getElementById('fvScV').classList.contains('big')"), 'tocco: il disegno si ingrandisce')
    with g.expect_download() as dl:
        g.evaluate("matchMedia=()=>({matches:false}); document.getElementById('fvScPdf').click()")
    ok(dl.value.suggested_filename.endswith('kWp.pdf'), 'il tasto scarica il PDF', dl.value.suggested_filename)
    ok(not errs, 'nessun errore JavaScript', errs)
    b.close()
print('\nTUTTO OK' if not ko else '\nDA CORREGGERE: ' + '; '.join(ko)); raise SystemExit(1 if ko else 0)
