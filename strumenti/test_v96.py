"""Prova il calcolo degli scarichi nel Disegno DXF (v96) su 1440×900 e su telefono 390×844, con il bagno di esempio_bagno.py.
I valori attesi (DU, portate, DN) si ricalcolano qui in Python con le tabelle della UNI EN 12056-2 già scritte nell'app.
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
                return J('''(()=>{const t=TR.lista.find(t=>t.n==="%s"), r=t&&CA.tt.get(t.id), s=r&&r.a&&r.a.sd; return r ? {st:t.st, ok:r.ok, err:r.err, sum:s&&s.sum, q:s&&s.q, dn:s&&s.dn, dn0:s&&s.dn0, vent:s&&s.vent} : {st:t&&t.st}})()''' % n)

            def dn(*nomi):
                return [ris(n)['dn'] for n in nomi]


            apri(BAGNO)
            premi('[data-dx="conf"]'); g.wait_for_timeout(100)
            premi('.dxMd [data-dxm="t"]')
            # solo gli scarichi accesi, per toccare i tubi senza ambiguità
            J('DX.d.livelli.filter(l=>/acqua/.test(l.n)).forEach(l=>DX.off.add(l.i)), dxCambiaLiv()'); g.wait_for_timeout(200)
            for xy in ((1.0, 2.45), (3.0, 2.2), (2.2, 2.4), (3.45, 0.9), (3.8, 2.55)):
                salva(*xy)
            J('DX.off.clear(), dxCambiaLiv()'); g.wait_for_timeout(200)
            n = J('TR.lista.map(t=>t.n+"|"+t.key.split("\\u0001")[0]+"|"+t.L.toFixed(2)).join(",")')
            ok(n == 'Tratto 1|scarichi|1.70,Tratto 2|scarichi|1.60,Tratto 3|scarichi|0.45,Tratto 4|scarichi|1.79,Tratto 5|scarichi|0.70', 'cinque tratti di scarico salvati', n)
            ok('Scarico' in testo('#dxfCa') and 'Che rete è?' in testo('#dxfCa'), 'la rete si può segnare «Scarico»')
            premi('#dxfCa [data-car="0"][data-v="sc"]'); g.wait_for_timeout(100)
            t = testo('#dxfCa')
            ok('Manca la fine dello scarico' in t, 'senza colonna associata: manca la fine dello scarico', t[:400])
            g.locator('#dxfCa select[data-cab="COLONNA"]').select_option('col'); g.wait_for_timeout(100)
            t = testo('#dxfCa')
            ok('Scarico di ogni simbolo' in t and 'Associa i simboli' in t and '«Scarico di ogni simbolo»' in t, 'con la colonna: chiede lo scarico degli apparecchi', t[:600])
            ok(g.locator('#dxfCa select[data-sdb="COLONNA"]').count() == 0, 'la colonna non compare tra gli apparecchi di scarico')
            for blk, v in (('LAVABO', 'lav'), ('WC', 'wc6'), ('DOCCIA', 'dsn')):
                g.locator('#dxfCa select[data-sdb="%s"]' % blk).select_option(v); g.wait_for_timeout(80)
            ok(J('JSON.parse(localStorage.getItem("orientis.dxfBlocchiSc")).WC') == 'wc6', 'lo scarico dei simboli si ricorda per tutti i file')
            t = testo('#dxfCa')
            ok('Tratti calcolati: 5 di 5' in t and J('TR.lista.every(t=>t.st==="calc")'), 'sistema I: tutto calcolato da solo', t[:900])
            # valori ricalcolati qui: sistema I, K 0,5; DU lavabo 0,5, WC 6 l 2,0, doccia senza tappo 0,6
            q = lambda s, m: max(0.5 * math.sqrt(s), m)
            r1, r2, r3, r4, r5 = ris('Tratto 1'), ris('Tratto 2'), ris('Tratto 3'), ris('Tratto 4'), ris('Tratto 5')
            ok(r1['sum'] == 0.5 and abs(r1['q'] - q(0.5, 0.5)) < 1e-9 and r1['dn'] == 40, 'lavabo: 0,5 DU → 0,50 l/s (la DU più grande) → DN 40', r1)
            ok(abs(r3['q'] - 2.0) < 1e-9 and r3['dn'] == 90, 'WC: 2,0 l/s, con un WC salta DN 80 (solo senza WC) → DN 90', r3)
            ok(r2['sum'] == 2.5 and r2['dn'] == 90, 'lavabo e WC: 2,5 DU → DN 90', r2)
            ok(abs(r4['q'] - 0.6) < 1e-9 and r4['dn'] == 50, 'doccia: 0,6 l/s → DN 50', r4)
            ok(abs(r5['sum'] - 3.1) < 1e-9 and r5['dn'] == 90, 'verso la colonna: 3,1 DU → DN 90', r5)
            ok('3,1 DU, portata 2,00 l/s' in t and 'Percorso più lungo: 4,00 m' in t and 'limite 4,00 m' in t, 'riepilogo: portata del piano e percorso più lungo (lavabo, 4,00 m)', t[:900])
            ok('pendenza minima 1%' in t, 'la pendenza si segnala da controllare')
            ok('DN 90' in testo('#dxfTr'), 'nell’elenco dei tratti c’è il DN')
            s = J('(trVai(TR.lista.find(t=>t.n==="Tratto 2")), $("dxfSel").textContent)')
            ok('Calcolo dello scarico' in s and 'DN 90 · tubo Ø 90' in s and 'WC, cassetta 6 l' in s and 'Calcolato in automatico' in s, 'scheda del tratto: apparecchi a monte, DN, tubo', s)
            # sistema II
            g.locator('#sdSis').select_option('1'); g.wait_for_timeout(120)
            ok(dn('Tratto 1', 'Tratto 3', 'Tratto 4') == [30, 80, 30], 'sistema II: lavabo DN 30, WC DN 80, doccia 0,4 l/s DN 30', dn('Tratto 1', 'Tratto 3', 'Tratto 4'))
            g.locator('#sdSis').select_option('0'); g.wait_for_timeout(120)
            # percorso troppo lungo (limite abbassato solo per la prova): serve la ventilazione
            J('(SD_LIM.n[0].L = 3.5, caDopo())'); g.wait_for_timeout(100)
            t = testo('#dxfCa')
            ok('Dal simbolo «LAVABO» alla colonna ci sono 4,00 m' in t and ris('Tratto 1')['st'] == 'fare', 'percorso oltre il limite: calcolo incompleto', t[:900])
            premi('#dxfCa [data-sdv="0"]'); g.wait_for_timeout(120)
            ok(ris('Tratto 1')['st'] == 'calc' and dn('Tratto 1', 'Tratto 3') == [50, 70] and ris('Tratto 3')['vent'] == 50, 'ventilate: limiti più larghi, lavabo DN 50, WC DN 70 con ventilazione DN 50', (ris('Tratto 1'), ris('Tratto 3')))
            premi('#dxfCa [data-sdv="0"]'); g.wait_for_timeout(120)
            J('(SD_LIM.n[0].L = 4, caDopo())'); g.wait_for_timeout(100)
            # tipo non ammesso nel sistema
            J('(SD.blk.WC = "wc4", caDopo())'); g.wait_for_timeout(100)
            ok('non è ammesso nel sistema I' in testo('#dxfCa'), 'WC 4 l nel sistema I: non ammesso')
            J('(SD.blk.WC = "wc6", sdSalvaBlk(), caDopo())'); g.wait_for_timeout(100)
            # uscita: i tratti diventano collettori
            g.locator('#dxfCa select[data-cab="COLONNA"]').select_option('usc'); g.wait_for_timeout(120)
            t = testo('#dxfCa')
            ok('collettori' in t and dn('Tratto 1', 'Tratto 2', 'Tratto 5') == [100, 100, 100] and J('TR.lista.every(t=>t.st==="calc")'), 'uscita: collettori, tutti DN 100 (la tabella parte da 100)', t[:600])
            premi('#dxfCa [data-sdi="0"][data-ppd="1"]'); g.wait_for_timeout(80)
            premi('#dxfCa [data-sdh="0"][data-v="0.7"]'); g.wait_for_timeout(80)
            ok(J('(()=>{const o=caImp(CA.keys[0]);return o.i===1.5&&o.h===0.7})()'), 'pendenza e riempimento del collettore si ricordano con la rete')
            g.locator('#dxfCa select[data-cab="COLONNA"]').select_option('col'); g.wait_for_timeout(120)
            g.screenshot(path=os.path.join(OUT, nome + '-scarichi.png'))
            # riaprendo
            apri(BAGNO)
            ok(J('TR.lista.length') == 5 and J('TR.lista.every(t=>t.st==="calc")'), 'riaprendo il file tutto è ancora calcolato', J('TR.lista.map(t=>t.n+":"+t.st).join()'))
            if tel:
                ok(J('getComputedStyle(document.querySelector("#dxfCa select[data-sdb]")).fontSize') == '16px', 'telefono: menu degli scarichi a 16 px')
                J('$("dxf").scrollTop = $("dxfCa").offsetTop - 60'); g.wait_for_timeout(200)
                g.screenshot(path=os.path.join(OUT, nome + '-scheda.png'))
            g.evaluate("panoTheme.set('dark')"); g.wait_for_timeout(150)
            g.screenshot(path=os.path.join(OUT, nome + '-scuro.png'))
            ok(not err, 'nessun errore JavaScript', err)
            c.close()
        b.close()
    print('\nTUTTO OK' if not ko else '\nDA CORREGGERE: ' + '; '.join(ko))
    sys.exit(1 if ko else 0)


main()
