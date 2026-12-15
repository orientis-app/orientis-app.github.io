"""Prova «Disegno DXF» (v92) su schermo largo e su telefono 390×844.
Uso: python3 test_v92.py <cartella del repository> <cartella per gli screenshot> [un DXF vero, in più]
Servono Playwright ed ezdxf (pip install ezdxf), che qui fa da termine di paragone indipendente: crea il file di prova e ne misura l'ingombro."""
import functools, http.server, os, sys, threading
import ezdxf
from ezdxf import bbox
from PIL import Image
from playwright.sync_api import sync_playwright

REPO, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
VERO = os.path.abspath(sys.argv[3]) if len(sys.argv) > 3 else None
os.makedirs(OUT, exist_ok=True)
TIPI = ('LINE', 'LWPOLYLINE', 'CIRCLE', 'ARC', 'INSERT')


def crea(path, versione='R2018'):
    d = ezdxf.new(versione, setup=True)
    d.units = 4
    for n, c in (('acqua QfreddaQ', 5), ('scarichi', 30), ('apparecchi', 3), ('0 sotto', 1)):
        d.layers.add(n, color=c)
    d.layers.add('spento', color=1).off()
    d.layers.get('scarichi').dxf.linetype = 'DASHED'
    b = d.blocks.new('LAVABO', base_point=(1, 1))
    b.add_lwpolyline([(0, 0), (4, 0), (4, 3), (0, 3)], close=True)
    b.add_circle((2, 1.5), 1)
    b.add_arc((2, 1.5), .5, 30, 200)
    b.add_lwpolyline([(0, 0, .5), (4, 0, -.3), (4, 3, 0)], format='xyb', dxfattribs={'layer': 'scarichi'})
    w = d.blocks.new('BAGNO')
    w.add_blockref('LAVABO', (10, 5), dxfattribs={'rotation': 30, 'layer': 'apparecchi'})
    w.add_line((0, 0), (10, 0))
    m = d.modelspace()
    r = m.add_blockref('LAVABO', (100, 100), dxfattribs={'layer': 'apparecchi', 'rotation': 45, 'xscale': 2, 'yscale': 2})
    r.add_attrib('COD', 'LV1', (100, 110))
    m.add_blockref('LAVABO', (150, 100), dxfattribs={'xscale': -1, 'yscale': 1, 'layer': 'apparecchi'})
    m.add_blockref('LAVABO', (200, 100), dxfattribs={'xscale': 3, 'yscale': 1, 'rotation': 20, 'layer': 'apparecchi'})
    m.add_blockref('BAGNO', (250, 100), dxfattribs={'rotation': 90})
    m.add_blockref('LAVABO', (300, 100), dxfattribs={'column_count': 3, 'row_count': 2, 'column_spacing': 8, 'row_spacing': 6, 'rotation': 10})
    m.add_lwpolyline([(0, 0, 1), (10, 0, 1)], format='xyb', close=True)
    m.add_arc((-50, 20), 5, 300, 60, dxfattribs={'extrusion': (0, 0, -1)})
    m.add_circle((0, 0, 5), 4, dxfattribs={'extrusion': (1, 0, 0)})
    m.add_line((0, 50), (90, 50), dxfattribs={'layer': 'scarichi'})
    m.add_line((0, 50), (90, 50), dxfattribs={'layer': 'acqua QfreddaQ'})
    m.add_line((0, 70), (90, 70), dxfattribs={'layer': 'spento'})
    m.add_text('Perché %%c20 à 45%%d', height=3).set_placement((5, 60))
    m.add_mtext('{\\H0.7x;Sala}\\P250 m{\\H0.7x;\\S3^ ;}/h', dxfattribs={'char_height': 3, 'insert': (120, 60)})
    m.add_ellipse((0, 0), (3, 0), .5)
    d.saveas(path)
    # nome di livello con caratteri da pagina web, che ezdxf non accetta: lo scrivo nel file dopo
    raw = open(path, 'rb').read().replace(b'QfreddaQ', b'<b>fredda</b>')
    open(path, 'wb').write(raw)
    e = bbox.extents([x for x in m if x.dxftype() in TIPI], fast=False)
    return [*e.extmin.vec2, *e.extmax.vec2]


def misura_vero(path):
    m = ezdxf.readfile(path).modelspace()
    e = bbox.extents([x for x in m if x.dxftype() in TIPI], fast=False)
    n = {}
    for x in m:
        n[x.dxftype()] = n.get(x.dxftype(), 0) + 1
    return [*e.extmin.vec2, *e.extmax.vec2], n


def main():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=REPO))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d/beta/index.html' % srv.server_port
    prova, vecchio = os.path.join(OUT, 'prova.dxf'), os.path.join(OUT, 'vecchio.dxf')
    rif = crea(prova)
    crea(vecchio, 'R2000')
    for n, t in (('finto.dwg', b'AC1032\0\0\0\0\0\0'), ('foto.dxf', b'\x89PNG\r\n\x1a\n' + bytes(range(256))), ('binario.dxf', b'AutoCAD Binary DXF\r\n\x1a\0\0\0'), ('vuoto.dxf', b'0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF\n')):
        open(os.path.join(OUT, n), 'wb').write(t)
    ko = []

    def ok(c, m, x=''):
        print(('OK   ' if c else 'NO   ') + m, '' if c else x)
        if not c:
            ko.append(m)

    with sync_playwright() as p:
        b = p.chromium.launch()
        for nome, w, h, tel in (('pc', 1440, 900, False), ('laptop', 1280, 640, False), ('tel', 390, 844, True)):
            print('---', nome)
            c = b.new_context(viewport={'width': w, 'height': h}, has_touch=tel, is_mobile=tel, device_scale_factor=2 if tel else 1)
            g = c.new_page()
            err = []
            g.on('pageerror', lambda e: err.append(str(e)))
            g.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
            cdp = c.new_cdp_session(g)
            if tel:
                cdp.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 59, 'bottom': 34}})
            g.goto(url)
            g.wait_for_timeout(600)
            g.locator('#start [data-go="studio"]').click()
            g.wait_for_timeout(500)
            premi = (lambda s: g.locator(s).tap()) if tel else (lambda s: g.locator(s).click())
            premi('#stTools [data-t="dxf"]')
            ok(g.locator('#dxfVuoto').is_visible() and not g.locator('#dxfWork').is_visible(), 'si apre da Studio, ancora senza disegno')
            ok(g.evaluate("getComputedStyle(document.querySelector('#tabs button[data-tab=studio]')).color===getComputedStyle(document.querySelector('#dxfBack')).color"), 'voce Studio accesa nella barra')
            g.screenshot(path=os.path.join(OUT, nome + '-vuoto.png'))

            def apri(f):
                g.set_input_files('#dxfFile', f)
                g.wait_for_timeout(700)
            px = lambda: g.evaluate("""()=>{const c=$('dxfCv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n}""")
            testo = lambda s: g.locator(s).inner_text()

            def tocca(x, y):
                q = g.evaluate('([x,y])=>{const r=$("dxfCv").getBoundingClientRect();return [r.left+dxX(x),r.top+dxY(y)]}', [x, y])
                (g.touchscreen.tap if tel else g.mouse.click)(*q)
                g.wait_for_timeout(80)
                return testo('#dxfSel')
            for f, t in (('finto.dwg', 'DWG'), ('foto.dxf', 'Non riesco'), ('binario.dxf', 'binario'), ('vuoto.dxf', 'non contiene')):
                apri(os.path.join(OUT, f))
                ok(t in testo('#dxfErr') and not g.locator('#dxfWork').is_visible(), 'errore chiaro per ' + f, testo('#dxfErr'))

            # disegno di prova: blocchi dentro blocchi, specchiati, schiacciati, ripetuti, testi, livello spento
            for f in (vecchio, prova):
                apri(f)
                bb = g.evaluate('DX.z.tutto')
                ok(all(abs(x - y) < 0.02 for x, y in zip(bb, rif)), 'ingombro uguale a ezdxf: ' + os.path.basename(f), [bb, rif])
                ok(g.evaluate("DX.d.ent.filter(e=>e.t==='TEXT')[0].s") == 'Perché Ø20 à 45°', 'accenti e simboli: ' + os.path.basename(f))
            ok(g.locator('#dxfErr').is_hidden(), 'il messaggio di errore sparisce')
            ok(g.locator('#dxfLv b').count() == 0 and 'acqua <b>fredda</b>' in testo('#dxfLv'), 'i nomi dei livelli non diventano codice')
            ok('1 ellissi' in testo('#dxfInfo'), 'dichiara ciò che non disegna', testo('#dxfInfo'))
            ok(g.locator('[aria-checked="false"]').count() == 1, 'il livello spento nel CAD parte spento')
            g.evaluate('dxZoom(3, dxX(45), dxY(50))'); g.wait_for_timeout(60)
            s1, s2 = tocca(45, 50), tocca(45, 50)
            ok('scarichi' in s1 and 'tratteggiata' in s1 and 'acqua' in s2 and '2 elementi' in s1, 'linee sovrapposte: il secondo tocco passa all’altra', [s1, s2])
            ok('Elemento' in (t := tocca(45, 70)).capitalize() and 'spento' not in t, 'il livello spento non si tocca', t)
            g.evaluate('dxInquadra(); dxZoom(6, dxX(100), dxY(100))'); g.wait_for_timeout(60)
            t = tocca(*g.evaluate("(()=>{const q=DX.pz.find(p=>p.k==='a'&&DX.d.ent[p.e].nome==='LAVABO');return [q.x+q.r*Math.cos(q.a1+1),q.y+q.r*Math.sin(q.a1+1)]})()"))
            ok('Blocco «LAVABO»' in t and 'apparecchi' in t and 'LV1' in t, 'blocco: nome, livello e attributo', t)
            g.screenshot(path=os.path.join(OUT, nome + '-blocchi.png'))
            g.evaluate('dxInquadra()'); g.wait_for_timeout(60)
            t = tocca(126, 53.6)
            ok('Testo su più righe' in t and '250 m³/h' in t, 'testo su più righe con apice', t)

            # scala
            ok('≈' in testo('#dxfRg'), 'scala ancora da confermare')
            premi('[data-dxs="altro"]')
            g.fill('#dxfAl', '0,5'); g.keyboard.press('Enter'); g.wait_for_timeout(80)
            ok(g.evaluate('DX.scala') == 0.5 and 'confermata' in testo('#dxfSc'), 'scala libera 0,5 m')
            g.fill('#dxfAl', 'x'); g.keyboard.press('Enter')
            ok(g.evaluate('DX.scala') == 0.5, 'un valore sbagliato non cambia la scala')
            premi('[data-dxs="0.01"]')
            larg = (rif[2] - rif[0]) * 0.01
            ok(('%.2f' % larg).replace('.', ',') + ' m' in testo('#dxfSc'), 'misura con 1 unità = 1 cm', testo('#dxfSc'))
            # livelli (senza alone dell'elemento scelto, che falserebbe il conto)
            premi('[data-dx="nosel"]'); g.wait_for_timeout(80)
            a = px(); premi('#dxfLv [role="switch"]:has-text("apparecchi")'); g.wait_for_timeout(80); z = px()
            ok(z < a, 'spegnere un livello toglie linee', [a, z])
            premi('[data-dx="nessuno"]'); g.wait_for_timeout(80)
            ok(px() == 0, 'Nessuno: foglio bianco'); premi('[data-dx="tutti"]'); g.wait_for_timeout(80)
            ok(px() > a, 'Tutti: anche il livello spento nel CAD'); premi('#dxfLv [role="switch"]:has-text("scarichi")')
            # ricordo dopo il ricarico
            g.reload(); g.wait_for_timeout(500); g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300); premi('#stTools [data-t="dxf"]'); apri(prova)
            ok(g.evaluate('DX.conf&&DX.scala') == 0.01 and g.locator('[aria-checked="false"]').inner_text().startswith('scarichi'), 'scala e livelli ricordati per nome di file')

            if VERO:
                ref, n = misura_vero(VERO)
                apri(VERO)
                bb = g.evaluate('DX.z.tutto')
                ok(all(abs(x - y) < 0.02 for x, y in zip(bb, ref)), 'file vero: ingombro uguale a ezdxf', [bb, ref])
                m = g.evaluate("(()=>{const n=Object.assign({},DX.d.saltati);DX.d.ent.forEach(e=>n[e.t]=(n[e.t]||0)+1);return n})()")
                ok(m == n, 'file vero: stesso numero di elementi di ezdxf, tipo per tipo', [m, n])
                r = g.evaluate('[dxX(DX.z.bb[0]),dxX(DX.z.bb[2]),DX.W,dxY(DX.z.bb[3]),dxY(DX.z.bb[1]),DX.H]')
                ok(r[0] >= 0 and r[1] <= r[2] and r[3] >= 0 and r[4] <= r[5] and (r[1] - r[0] > r[2] * .85 or r[4] - r[3] > r[5] * .85), 'file vero: inquadrato da solo', r)
                g.screenshot(path=os.path.join(OUT, nome + '-vero.png'))
                # un testo scelto dal file: lo inquadro e lo tocco
                k = g.evaluate("(()=>{const i=DX.d.ent.findIndex(e=>e.t==='MTEXT'&&e.s.includes('\\n')&&e.s.includes('m³'));if(i<0)return null;const p=DX.pz.find(q=>q.e===i);DX.cx=p.x;DX.cy=p.y;DX.k=90;DX.intero=false;dxFrame();dxRighe($('dxfCv').getContext('2d'),p);const q=p.rq,u=(q[0]+q[2])/2,v=(q[1]+q[3])/2,c=Math.cos(p.a),s=Math.sin(p.a);return [p.x+u*c-v*s,p.y+u*s+v*c,DX.d.ent[i].s,DX.d.livelli[DX.d.ent[i].l].n]})()")
                if k:
                    t = tocca(k[0], k[1])
                    for _ in range(6):
                        if 'm³' in t:
                            break
                        t = tocca(k[0], k[1])
                    ok(all(r in t for r in k[2].split('\n')) and k[3] in t, 'file vero: testo e livello giusti al tocco', [t, k])
                    g.screenshot(path=os.path.join(OUT, nome + '-tocco.png'))
                ms = g.evaluate('(()=>{dxInquadra();const t=performance.now();for(let i=0;i<10;i++)dxFrame();return (performance.now()-t)/10})()')
                print('     disegno completo: %.1f ms a fotogramma' % ms)

            # movimento
            g.evaluate('dxInquadra(); $("dxf").scrollTop=0'); g.wait_for_timeout(60)
            v = lambda: g.evaluate('[DX.cx,DX.cy,DX.k]')
            q = g.locator('#dxfCv').bounding_box(); X, Y = q['x'] + q['width'] / 2, q['y'] + q['height'] / 2
            v0 = v()
            if tel:
                T = lambda t, P: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(P)]})
                T('touchStart', [(X, Y)]); T('touchMove', [(X + 30, Y + 20)]); T('touchMove', [(X + 60, Y + 40)]); T('touchEnd', []); v1 = v()
                ok(abs((v0[0] - v1[0]) * v0[2] - 60) < 1 and abs((v1[1] - v0[1]) * v0[2] - 40) < 1, 'un dito sposta', [v0, v1])
                T('touchStart', [(X - 30, Y)]); T('touchStart', [(X - 30, Y), (X + 30, Y)])
                for i in range(1, 7):
                    T('touchMove', [(X - 30 - 10 * i, Y), (X + 30 + 10 * i, Y)])
                T('touchEnd', []); v2 = v()
                ok(2.7 < v2[2] / v1[2] < 3.3, 'due dita ingrandiscono tre volte', [v1, v2])
                ok(abs(v2[0] - v1[0]) * v1[2] < 3, 'e il centro resta fermo')
                ok(g.evaluate('$("dxf").scrollTop') == 0, 'sul disegno la pagina non scorre')
                g.evaluate('$("dxf").scrollTop=600'); g.wait_for_timeout(80)
                y = g.locator('#dxfBack').bounding_box()['y']
                ok(abs(y - 101) < 1, 'tasto indietro fisso sotto la zona sfocata (v95: margine 59 + 42 px)', y)
                f = os.path.join(OUT, nome + '-scorso.png')
                g.screenshot(path=f)
                im = Image.open(f).convert('RGB')
                ok(len({im.getpixel((x, y)) for x in range(0, 780, 3) for y in range(0, 146, 3)}) == 1, 'niente si vede scorrere sopra il tasto indietro')
                ok(g.evaluate('document.elementFromPoint(195,60)&&$("dxf").scrollWidth<=390'), 'niente scorrimento di lato')
            else:
                g.mouse.move(X, Y); g.mouse.down(); g.mouse.move(X + 50, Y + 20, steps=4); g.mouse.up(); v1 = v()
                ok(abs((v0[0] - v1[0]) * v0[2] - 50) < 1, 'il mouse trascina', [v0, v1])
                P = g.evaluate('[DX.cx+100/DX.k,DX.cy]'); g.mouse.move(X + 100, Y); g.mouse.wheel(0, -300); g.wait_for_timeout(60); v2 = v()
                ok(v2[2] > v1[2] and abs(g.evaluate('x=>dxX(x)', P[0]) - g.evaluate('DX.W/2+100')) < 1, 'la rotella ingrandisce dove sta il puntatore')
                g.evaluate('DX.sel=null'); g.mouse.move(X, Y); g.mouse.down(); g.mouse.move(X + 30, Y); g.mouse.up()
                ok(g.evaluate('DX.sel') is None, 'trascinare non sceglie elementi')
                g.focus('#dxfCv'); g.keyboard.press('0'); g.wait_for_timeout(60)
                ok(abs(v()[2] - v0[2]) < 1e-9, 'tasto 0: di nuovo tutto inquadrato')
                ok(g.evaluate('$("dxf").scrollHeight<=$("dxf").clientHeight'), 'al computer sta tutto in una schermata')
                k0 = v()[2]; g.set_viewport_size({'width': 1000, 'height': h}); g.wait_for_timeout(200)
                ok(v()[2] < k0 and g.evaluate('DX.W===Math.round($("dxfV").getBoundingClientRect().width)'), 'finestra più stretta: si riadatta'); g.set_viewport_size({'width': w, 'height': h})
            g.evaluate("panoTheme.set('dark')"); g.evaluate('dxInquadra(); $("dxf").scrollTop=0'); g.wait_for_timeout(200)
            g.screenshot(path=os.path.join(OUT, nome + '-scuro.png'))
            premi('#dxfBack'); g.wait_for_timeout(200)
            ok(g.locator('#studio').is_visible() and not g.locator('#dxf').is_visible(), 'indietro torna a Studio')
            premi('#stTools [data-t="dxf"]'); g.wait_for_timeout(200)
            ok(g.locator('#dxfWork').is_visible() and px() > 0, 'rientrando il disegno è ancora lì')
            premi('#dxfBack'); g.wait_for_timeout(100); premi('#stTools [data-t="adz"]'); g.wait_for_timeout(150)
            ok(g.locator('#adz').is_visible() and not g.locator('#dxf').is_visible(), 'gli altri strumenti si aprono come prima')
            ok(not err, 'nessun errore JavaScript', err)
            c.close()
        b.close()
    print('\nTUTTO OK' if not ko else '\nDA CORREGGERE: ' + '; '.join(ko))
    sys.exit(1 if ko else 0)


main()
