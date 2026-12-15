"""Prova i «Tratti» del Disegno DXF (v93) su 1440×900 e su telefono 390×844, con il bagno di esempio_bagno.py.
Uso: python3 test_v93.py <cartella del repository> <cartella per gli screenshot>   (servono Playwright ed ezdxf)"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from esempio_bagno import crea

REPO, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(os.path.join(OUT, 'cambiato'), exist_ok=True)
BAGNO, CAMB = os.path.join(OUT, 'esempio-bagno.dxf'), os.path.join(OUT, 'cambiato', 'esempio-bagno.dxf')
crea(BAGNO, completo=False)
# stesso nome, ma il tubo del lavabo spostato di 10 cm: il tratto che lo contiene deve diventare «da rivedere»
open(CAMB, 'w', encoding='utf-8', newline='').write(open(BAGNO, encoding='utf-8', newline='').read())
import ezdxf
d = ezdxf.readfile(CAMB)
for e in d.modelspace().query('LWPOLYLINE[layer=="acqua fredda"]'):
    p = [tuple(v) for v in e.get_points('xy')]
    if p[-1] == (1.0, 2.7):
        e.set_points([p[0], p[1], (1.1, 2.7)], format='xy')
d.saveas(CAMB)


def main():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=REPO))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d/beta/index.html' % srv.server_port
    ko = []

    def ok(c, m, x=''):
        print(('OK   ' if c else 'NO   ') + m, '' if c else x)
        if not c:
            ko.append(m)

    with sync_playwright() as p:
        b = p.chromium.launch()
        for nome, w, h, tel in (('pc', 1440, 900, False), ('tel', 390, 844, True)):
            print('---', nome)
            c = b.new_context(viewport={'width': w, 'height': h}, has_touch=tel, is_mobile=tel, device_scale_factor=2 if tel else 1)
            g = c.new_page()
            err = []
            g.on('pageerror', lambda e: err.append(str(e)))
            g.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
            premi = (lambda s: g.locator(s).first.tap()) if tel else (lambda s: g.locator(s).first.click())
            testo = lambda s: g.locator(s).text_content()

            def apri(f):
                g.goto(url); g.wait_for_timeout(500)
                g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
                premi('#stTools [data-t="dxf"]')
                g.set_input_files('#dxfFile', f); g.wait_for_timeout(700)

            def tocca(x, y):
                if tel:
                    g.evaluate('$("dxf").scrollTop = $("dxfV").offsetTop - 80'); g.wait_for_timeout(50)
                q = g.evaluate('([x,y])=>{const r=$("dxfCv").getBoundingClientRect();return [r.left+dxX(x),r.top+dxY(y)]}', [x, y])
                (g.touchscreen.tap if tel else g.mouse.click)(*q)
                g.wait_for_timeout(100)
                return testo('#dxfSel')
            apri(BAGNO)
            ok(g.evaluate('DX.prop.da==="file"&&DX.scala===1'), 'scala presa dal file (metri)')
            ok('Tratti · 0' in testo('#dxfTr'), 'elenco dei tratti vuoto')
            y = lambda s: g.locator(s).bounding_box()
            if tel:
                ok(y('#dxfTr')['y'] < y('#dxfV')['y'] < y('#dxfSel')['y'], 'telefono: prima l’elenco, poi il disegno')
            else:
                ok(y('#dxfTr')['x'] > y('#dxfV')['x'] + y('#dxfV')['width'], 'PC: elenco nella colonna di destra')
            ok('Livello' in tocca(0.5, 2.7), 'in «Elementi» il tocco dice cos’è l’elemento')
            premi('.dxMd [data-dxm="t"]')
            t = tocca(0.5, 2.7)
            ok('1,55 m' in t and '1: 1 a 90°' in t and '«LAVABO»' in t and 'T' in t, 'tratto fino al lavabo: 1,55 m, una curva a 90°', t)
            premi('[data-tr="salva"]'); g.wait_for_timeout(100)
            ok('Tratti · 1' in testo('#dxfTr') and 'Tratto 1' in testo('#dxfTr'), 'salvato come Tratto 1')
            t = tocca(1.5, 2.3)
            ok('2,52 m' in t and '3: 2 a 45°, 1 a 90°' in t and '«WC»' in t, 'tratto fino al WC: 2,52 m, due curve a 45° e una a 90°', t)
            premi('[data-tr="al"]')
            t = tocca(0.15, 1.75)
            ok('3,02 m' in t and 'T nel mezzo' in t and 'di solito si divide' in t, 'Allunga oltre la T: 3,02 m con l’avviso', t)
            premi('[data-tr="salva"]'); g.wait_for_timeout(100)
            premi('[data-tr="no"]')
            t = tocca(0.15, 1.75)
            ok('Nome' in t and g.evaluate('TR.cur.t.n') == 'Tratto 2', 'toccando un tubo già salvato si apre il suo tratto')
            premi('[data-tr="al"]') if g.locator('[data-tr="al"]').count() else None
            t = tocca(0.3, 2.2)
            ok('1,64 m' in t and '1: 1 a 90°' in t, 'acqua calda: la curva ad arco conta come curva a 90°', t)
            premi('[data-tr="salva"]'); g.wait_for_timeout(100)
            t = tocca(1.5, 2.2)
            ok('scarichi · tratteggiata' in t and '1,70 m' in t, 'scarichi: rete a parte, tratteggiata', t)
            premi('[data-tr="al"]'); t = tocca(0.5, 2.7)
            ok(g.evaluate('TR.cur.key').startswith('scarichi'), 'Allunga non mescola reti diverse')
            # stato e nome
            premi('#dxfTr [data-tri]')
            premi('[data-trs="calc"]')
            ok('1 calcolato' in testo('#dxfTr'), 'stato «Calcolato»')
            g.fill('#trNome', 'Lavabo freddo'); g.keyboard.press('Enter'); g.wait_for_timeout(100)
            ok('Lavabo freddo' in testo('#dxfTr'), 'nome cambiato')
            # elimina il terzo
            g.evaluate('trVai(TR.lista[2])'); premi('[data-tr="del"]'); ok(len(TR := g.evaluate('TR.lista')) == 3, 'il primo tocco su Elimina chiede conferma')
            premi('[data-tr="del"]'); ok(g.evaluate('TR.lista.length') == 2, 'eliminato')
            g.screenshot(path=os.path.join(OUT, nome + '-tratti.png'))
            # spegnere il livello toglie la scelta
            g.evaluate('trVai(TR.lista[0])')
            premi('#dxfLv [role="switch"]:has-text("acqua fredda")'); g.wait_for_timeout(100)
            ok(g.evaluate('TR.cur') is None, 'livello spento: il tratto scelto si toglie')
            premi('#dxfLv [role="switch"]:has-text("acqua fredda")')
            # il disegno resta uguale: i tratti tornano
            apri(BAGNO)
            ok(g.evaluate('TR.lista.map(t=>t.n+":"+t.st).join()') == 'Lavabo freddo:calc,Tratto 2:fare', 'riaprendo il file i tratti ci sono ancora', g.evaluate('TR.lista.map(t=>t.n+":"+t.st).join()'))
            if tel:
                premi('#dxfTr [data-tri]'); g.wait_for_timeout(600)
                ok(g.evaluate('$("dxf").scrollTop') > 0 and g.evaluate('TR.cur&&TR.cur.t.n') == 'Lavabo freddo', 'dall’elenco si va al tratto sul disegno')
                g.screenshot(path=os.path.join(OUT, nome + '-vai.png'))
            # disegno cambiato con lo stesso nome
            apri(CAMB)
            ok(g.evaluate('TR.lista.map(t=>t.n+":"+t.st).join()') == 'Lavabo freddo:riv,Tratto 2:fare', 'disegno cambiato: solo il tratto spostato diventa «da rivedere»', g.evaluate('TR.lista.map(t=>t.n+":"+t.st).join()'))
            g.wait_for_timeout(500)
            ok('da rivedere' in g.locator('#toast').text_content(), 'e l’app lo dice')
            g.evaluate('trVai(TR.lista[0])')
            ok('non tornava più' in testo('#dxfSel'), 'spiegazione nella scheda del tratto')
            g.keyboard.press('Escape') if not tel else None
            g.screenshot(path=os.path.join(OUT, nome + '-rivedere.png'))
            premi('.dxMd [data-dxm="e"]')
            ok('Elemento' in testo('#dxfSel'), 'si torna a «Elementi»')
            g.evaluate("panoTheme.set('dark')"); g.wait_for_timeout(150); premi('.dxMd [data-dxm="t"]'); g.evaluate('trVai(TR.lista[1])'); g.wait_for_timeout(150)
            g.screenshot(path=os.path.join(OUT, nome + '-scuro.png'))
            ok(not err, 'nessun errore JavaScript', err)
            c.close()
        b.close()
    print('\nTUTTO OK' if not ko else '\nDA CORREGGERE: ' + '; '.join(ko))
    sys.exit(1 if ko else 0)


main()
