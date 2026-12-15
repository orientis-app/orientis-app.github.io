"""Prova il calcolo dell'adduzione nel Disegno DXF (v94) su 1440×900 e su telefono 390×844, con il bagno di esempio_bagno.py.
I valori attesi (unità di carico, portate, diametri, perdite) si ricalcolano qui in Python, senza usare il codice dell'app.
Uso: python3 test_v94.py <cartella del repository> <cartella per gli screenshot>   (servono Playwright ed ezdxf)"""
import functools, http.server, math, os, sys, threading
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from esempio_bagno import crea

REPO, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(OUT, exist_ok=True)
BAGNO = os.path.join(OUT, 'esempio-bagno.dxf')
crea(BAGNO)


# --- riferimento indipendente: Darcy-Colebrook, viscosità Caleffi, ξ Caleffi (fascia 8-16 mm) ---
def perdita_kpa(L, q_ls, di_mm, xi, t=15, eps_mm=0.007):
    d, q = di_mm / 1000, q_ls / 1000
    v = q / (math.pi * d * d / 4)
    nu = (1.67952 - 0.042328 * t + 0.000499 * t * t - 0.00000214 * t ** 3) * 1e-6
    re = v * d / nu
    lam = 0.02
    for _ in range(100):
        lam = (-2 * math.log10(eps_mm / 1000 / (3.7 * d) + 2.51 / (re * math.sqrt(lam)))) ** -2
    return 9.81 * (lam * L / d + xi) * v * v / (2 * 9.81), v


L_WC = 0.75 + math.hypot(0.3, 0.3) + 1.0 + 0.35          # dalla T (0.15, 2.0) al WC
L_DOC = 0.9 + 2.85 + math.hypot(0.25, 0.25) + 0.2         # dalla T (0.15, 1.2) alla doccia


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
            J = lambda s: g.evaluate(s)

            def apri(f):
                g.goto(url); g.wait_for_timeout(500)
                g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(300)
                premi('#stTools [data-t="dxf"]')
                g.set_input_files('#dxfFile', f); g.wait_for_timeout(700)

            def tocca(x, y):
                if tel:
                    J('$("dxf").scrollTop = $("dxfV").offsetTop - 80'); g.wait_for_timeout(50)
                q = g.evaluate('([x,y])=>{const r=$("dxfCv").getBoundingClientRect();return [r.left+dxX(x),r.top+dxY(y)]}', [x, y])
                (g.touchscreen.tap if tel else g.mouse.click)(*q)
                g.wait_for_timeout(100)
                return testo('#dxfSel')

            def salva(x, y):
                tocca(x, y)
                if g.locator('[data-tr="salva"]').count():
                    premi('[data-tr="salva"]'); g.wait_for_timeout(80)
                premi('[data-tr="no"]')

            def ris(n):   # risultato del tratto di nome n
                return J('''(()=>{const t=TR.lista.find(t=>t.n==="%s"), r=t&&CA.tt.get(t.id); return r ? {st:t.st, ok:r.ok, err:r.err, uc:r.a&&r.a.uc, q:r.a&&r.a.q, di:r.a&&r.a.di, xi:r.a&&r.a.xi, dp:r.a&&9.81*(r.a.hd+r.a.hc), v:r.a&&r.a.v, pd:r.a&&r.a.pd, pu:r.a&&r.a.pu} : {st:t&&t.st}})()''' % n)

            apri(BAGNO)
            premi('[data-dx="conf"]'); g.wait_for_timeout(100)
            premi('.dxMd [data-dxm="t"]')
            ok('Salva almeno un tratto' in testo('#dxfCa'), 'senza tratti la scheda del calcolo spiega cosa fare')
            # acqua fredda: contatore, lavabo, WC, doccia, bollitore; acqua calda: dal bollitore, lavabo, doccia
            for xy in ((0, 1.5), (0.15, 1.75), (0.5, 2.7), (1.5, 2.3), (0.15, 1.35), (0.15, 0.8), (0.4, 1.2), (0.4, 1.5), (0.3, 2.2), (0.3, 1.0)):
                salva(*xy)
            n = J('TR.lista.map(t=>t.n+"|"+t.key.split("\\u0001")[0]+"|"+t.L.toFixed(2)).join(",")')
            ok(n == 'Tratto 1|acqua fredda|0.30,Tratto 2|acqua fredda|0.50,Tratto 3|acqua fredda|1.55,Tratto 4|acqua fredda|2.52,Tratto 5|acqua fredda|0.30,Tratto 6|acqua fredda|4.30,Tratto 7|acqua fredda|0.65,Tratto 8|acqua calda|0.20,Tratto 9|acqua calda|1.64,Tratto 10|acqua calda|4.30', 'dieci tratti salvati sulle due reti', n)
            ok('Di che acqua è questa rete?' in testo('#dxfCa'), 'la scheda chiede di che acqua è ogni rete')
            ok(J('TR.lista.every(t=>t.st==="fare")'), 'finché la rete non è detta, i tratti restano «da fare»')
            # rete fredda
            premi('#dxfCa [data-car="0"][data-v="af"]'); g.wait_for_timeout(100)
            t = testo('#dxfCa')
            ok('Manca l’ingresso' in t and 'Associa i simboli' in t, 'senza simboli associati: manca l’ingresso', t[:400])
            for blk, v in (('CONTATORE', 'ing'), ('BOLLITORE', 'acs'), ('LAVABO', 'lav'), ('WC', 'vcs'), ('DOCCIA', 'dcc')):
                g.locator('#dxfCa select[data-cab="%s"]' % blk).select_option(v); g.wait_for_timeout(80)
            ok(J('JSON.parse(localStorage.getItem("orientis.dxfBlocchi")).WC') == 'vcs', 'i simboli si ricordano per tutti i file')
            t = testo('#dxfCa')
            ok('Manca il coefficiente delle curve a 45° (4 curve)' in t, 'curve a 45° senza coefficiente: calcolo incompleto', t[:500])
            ok(ris('Tratto 4')['st'] == 'fare', 'e il tratto resta «da fare»')
            ok('Calcolo incompleto' in J('(trVai(TR.lista[3]), $("dxfSel").textContent)'), 'la scheda del tratto dice che il calcolo è incompleto')
            # coefficiente scritto dal catalogo (valore di prova)
            g.fill('#dxfCa [data-cax="0"]', '0,5'); g.keyboard.press('Enter'); g.wait_for_timeout(150)
            t = testo('#dxfCa')
            ok('va bene' in t and 'Tratti calcolati: 6 di 7' in t and 'nessuna rete di acqua calda parte da lì' in ris('Tratto 7')['err'][0], 'rete fredda calcolata, tranne il tubo del bollitore: manca la rete calda', t[:600])
            # rete calda: parte dalla pressione che arriva al bollitore
            premi('#dxfCa [data-car="1"][data-v="ac"]'); g.wait_for_timeout(100)
            ok('Manca il coefficiente delle curve a 45° (2 curve)' in testo('#dxfCa'), 'anche la rete calda chiede il suo coefficiente')
            g.fill('#dxfCa [data-cax="1"]', '0,5'); g.keyboard.press('Enter'); g.wait_for_timeout(150)
            t = testo('#dxfCa')
            ok('va bene' in t and 'Tratti calcolati: 7 di 7' in t and 'Tratti calcolati: 3 di 3' in t, 'con le due reti si calcola tutto', t[:900])
            ok(J('TR.lista.every(t=>t.st==="calc")'), 'i tratti diventano «calcolati» da soli')
            # valori: unità di carico, portate, diametri
            r1, r2, r3, r4, r7 = ris('Tratto 1'), ris('Tratto 2'), ris('Tratto 3'), ris('Tratto 4'), ris('Tratto 7')
            ok(r1['uc'] == 6 and abs(r1['q'] - 0.30) < 1e-9 and r1['di'] == 14, 'dal contatore: 6 UC (lavabo e doccia con la colonna «totale», WC) → 0,30 l/s, Ø 14', r1)
            ok(r2['uc'] == 3.75 and abs(r2['q'] - 0.20) < 1e-9 and r2['di'] == 11.5, 'verso lavabo e WC: 3,75 UC, sotto tabella → somma delle portate minime 0,20 l/s, Ø 11,5', r2)
            ok(r7['uc'] == 2.25 and abs(r7['q'] - 0.25) < 1e-9, 'al bollitore: l’acqua calda di lavabo e doccia, 2,25 UC → 0,25 l/s', r7)
            ok(r3['uc'] == 0.75 and abs(r3['q'] - 0.1) < 1e-9, 'al lavabo, solo fredda: 0,75 UC → 0,10 l/s', r3)
            # perdita del tratto del WC ricalcolata qui: T 1,0 + 2 curve a 45° (0,5) + 1 curva normale a 90° (1,5)
            dp, v = perdita_kpa(L_WC, 0.1, 11.5, 1 + 0.5 * 2 + 1.5)
            ok(abs(r4['xi'] - 3.5) < 1e-9 and abs(r4['dp'] - dp) < 0.01 and abs(r4['v'] - v) < 1e-6, 'perdita del tratto del WC uguale al calcolo indipendente (%.2f kPa)' % dp, (r4, dp))
            # pressione: 300 kPa meno contatore DN 15 (63 kPa a 2,5 m³/h, al quadrato)
            p0 = 300 - 63 * (0.30 / (2.5 / 3.6)) ** 2
            ok(abs(r1['pu'] - p0) < 1e-6, 'pressione dopo il contatore %.1f kPa' % p0, r1)
            rd = ris('Tratto 6'); dpd, _ = perdita_kpa(L_DOC, 0.15, 11.5, 1 + 0.5 * 2 + 1.5)
            ok(abs(rd['dp'] - dpd) < 0.01, 'perdita del tratto della doccia uguale al calcolo indipendente', (rd, dpd))
            ok(('arrivano %d kPa' % round(rd['pd'] - 9.81 * 6)) in testo('#dxfCa') and '«Doccia»' in testo('#dxfCa'), 'la doccia è l’apparecchio più sfavorito, con 6 m di salita')
            # scheda del tratto
            s = J('(trVai(TR.lista.find(t=>t.n==="Tratto 4")), $("dxfSel").textContent)')
            ok('Calcolato in automatico' in s and '0,10 l/s' in s and '16×2,25 / 16×2' in s and 'WC con cassetta' in s, 'scheda del tratto: apparecchi, portata, tubo', s)
            ok(g.locator('#dxfSel [data-trs]').count() == 0 or 'Ho controllato' in s, 'sulle reti calcolate lo stato non si segna a mano')
            # curve a 45° contate come larghe a 90°
            premi('#dxfCa [data-cal="0"]'); g.wait_for_timeout(100)
            r4b = ris('Tratto 4')
            ok(abs(r4b['xi'] - (1 + 1.0 * 2 + 1.5)) < 1e-9 and g.locator('#dxfCa [data-cax="0"]').is_disabled(), 'interruttore: le curve a 45° pesano come larghe a 90° (ξ 1,0)', r4b)
            premi('#dxfCa [data-cal="0"]'); g.wait_for_timeout(100)
            r8 = ris('Tratto 8')
            ok(r8['ok'] and abs(r8['pu'] - r7['pd']) < 1e-6 and r8['uc'] == 2.25, 'l’acqua calda parte dalla pressione al bollitore della rete fredda', (r8, r7))
            r9 = ris('Tratto 9'); dpa, _ = perdita_kpa(0.95 + math.pi * 0.15 / 2 + 0.45, 0.1, 11.5, 1 + 1.5, t=50)
            ok(abs(r9['dp'] - dpa) < 0.01, 'acqua calda a 50 °C: perdita del tratto ad arco uguale al calcolo indipendente', (r9, dpa))
            g.wait_for_timeout(100)
            g.screenshot(path=os.path.join(OUT, nome + '-calcolo.png'))
            # pressione bassa: si ingrandiscono i tubi del percorso peggiore
            for _ in range(5):
                premi('#dxfCa [data-cap="pa"][data-ppd="-1"]'); g.wait_for_timeout(40)
            ok(J('AD_P.pa') == 175, 'pressione della rete portata a 175 kPa')
            x = J('(()=>{const x=CA.R.get(CA.keys[0]);return {giri:x.giri, ok:x.ok, w:x.w&&x.w.p, d:x.tr.map(t=>t.di)}})()')
            t = testo('#dxfCa')
            ok(x['giri'] > 0 and (('Ho ingrandito' in t and x['w'] >= 100) or 'gruppo di pressione' in t), 'con poca pressione il calcolo ingrandisce i tubi del percorso peggiore', (x, t[:500]))
            for _ in range(3):
                premi('#dxfCa [data-cap="pa"][data-ppd="-1"]'); g.wait_for_timeout(40)
            ok('serve un gruppo di pressione' in testo('#dxfCa') and ris('Tratto 1')['st'] == 'fare', 'a 100 kPa con 6 m di salita: serve un gruppo di pressione, tratti di nuovo da fare')
            for _ in range(8):
                premi('#dxfCa [data-cap="pa"][data-ppd="1"]'); g.wait_for_timeout(40)
            ok(J('AD_P.pa') == 300 and ris('Tratto 1')['st'] == 'calc', 'tornando a 300 kPa si torna calcolati')
            # tipo di edificio: cambiano le unità di carico
            g.locator('#caEd').select_option('c'); g.wait_for_timeout(120)
            ok(ris('Tratto 1')['uc'] == 2 + 5 + 4, 'edificio collettivo: lavabo 2, WC 5, doccia 4 UC', ris('Tratto 1'))
            g.locator('#caEd').select_option('a'); g.wait_for_timeout(120)
            # simbolo tolto: incompleto
            g.locator('#dxfCa select[data-cab="WC"]').select_option(''); g.wait_for_timeout(120)
            ok('Associa il simbolo «WC»' in testo('#dxfCa') and ris('Tratto 4')['st'] == 'fare', 'simbolo senza associazione: calcolo incompleto')
            g.locator('#dxfCa select[data-cab="WC"]').select_option('vcs'); g.wait_for_timeout(120)
            # sul disegno e nell'elenco il diametro
            ok('Ø 14 mm' in testo('#dxfTr'), 'nell’elenco dei tratti c’è il diametro')
            # tratto non ancora salvato: anteprima del calcolo
            J('(TR.lista=TR.lista.filter(t=>t.n!=="Tratto 5"), trSalva(), TR.cur=null, trRender(), dxInquadra())')
            s = tocca(0.15, 1.35)
            ok('Salva tratto' in s and 'Calcolo dell’adduzione' in s and 'l/s' in s, 'anche un tratto non salvato mostra il suo calcolo', s)
            premi('[data-tr="salva"]'); g.wait_for_timeout(80)
            # riaprendo: reti, coefficienti e stati restano
            apri(BAGNO)
            ok(J('TR.lista.length') == 10 and J('TR.lista.every(t=>t.st==="calc")'), 'riaprendo il file tutto è ancora calcolato', J('TR.lista.map(t=>t.n+":"+t.st).join()'))
            ok(J('Object.values(TR.imp).map(o=>o.r+o.x).sort().join()') == 'ac0.5,af0.5', 'reti e coefficienti ricordati con il file', J('JSON.stringify(TR.imp)'))
            if tel:
                y = lambda s: g.locator(s).bounding_box()
                J('trVai(TR.lista[0])'); g.wait_for_timeout(400)
                ok(y('#dxfV')['y'] < y('#dxfSel')['y'] < y('#dxfCa')['y'] < y('#dxfSc')['y'], 'telefono: disegno, tratto, calcolo, poi scala')
                ok(J('getComputedStyle(document.querySelector("#dxfCa select")).fontSize') == '16px', 'telefono: i menu a tendina non fanno zoomare iOS (16 px)')
                J('$("dxf").scrollTop = $("dxfCa").offsetTop - 60'); g.wait_for_timeout(200)
                g.screenshot(path=os.path.join(OUT, nome + '-scheda.png'))
            else:
                J('trVai(TR.lista.find(t=>t.n==="Tratto 4"))'); g.wait_for_timeout(200)
                g.screenshot(path=os.path.join(OUT, nome + '-tratto.png'))
            g.evaluate("panoTheme.set('dark')"); g.wait_for_timeout(150)
            g.screenshot(path=os.path.join(OUT, nome + '-scuro.png'))
            ok(not err, 'nessun errore JavaScript', err)
            c.close()
        b.close()
    print('\nTUTTO OK' if not ko else '\nDA CORREGGERE: ' + '; '.join(ko))
    sys.exit(1 if ko else 0)


main()
