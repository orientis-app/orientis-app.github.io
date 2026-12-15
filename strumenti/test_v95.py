"""Prova la fascia sfocata in alto (v95) su 390x844 con un margine di sicurezza simulato.
Chromium non ha il margine sicuro dell'iPhone (env(safe-area-inset-top)): qui si sostituisce con 62 px, come sull'iPhone 16 Pro (402x874 pt).
Per ogni pagina si cerca ogni elemento con testo o fondo (pastiglie, titoli, tasti) che entra nella fascia (i primi 104 px) a pagina ferma
e dopo aver scorso: solo il testo che scorre e la mappa possono starci.
Uso: python3 test_v95.py <cartella del repository> <cartella per gli screenshot> [--solo-elenco]"""
import functools, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright
REPO, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(OUT, exist_ok=True)
INSET, SOGLIA = 62, 104
PAGINE = ['mappa', 'guarda', 'punto', 'archivio', 'studio', 'strat', 'obb', 'fvi', 'guida', 'cst', 'sca', 'adz', 'dxf', 'prj']
JS = """([soglia, scorso]) => {
  const out = [], vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const fisso = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) { const st = getComputedStyle(n), r = n.getBoundingClientRect(); if ((st.position === 'fixed' || st.position === 'sticky') && !/(auto|scroll)/.test(st.overflowY) && !(r.width >= 380 && r.height >= 700)) return n; } return null; };
  const inMappa = (e) => !!e.closest('#map, #miniMap, .leaflet-container, canvas, video, #cam, #vid');
  document.querySelectorAll('body *').forEach((e) => {
    if (!vis(e) || e.closest('[hidden]') || e.closest('svg') && e.tagName !== 'svg') return;
    if (e.closest('#tabs')) return;
    const r = e.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= soglia - 0.5) return;
    const cx = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 1), cy = Math.min(Math.max(r.top + Math.min(r.height / 2, 10), 1), innerHeight - 1), tp = document.elementFromPoint(cx, cy);
    if (!tp || !(e === tp || e.contains(tp))) return;
    const own = Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
    const s = getComputedStyle(e), pill = (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent') && (e.tagName === 'BUTTON' || e.tagName === 'A' || e.tagName === 'INPUT' || e.tagName === 'SELECT' || +s.borderTopLeftRadius.replace('px', '') >= 8) && r.width < 380 && r.height < 120;
    const ico = e.tagName === 'BUTTON' && e.querySelector('svg');
    if (!(own || pill || ico)) return;
    if (inMappa(e) && !pill && !ico) return;
    const f = fisso(e);
    if (scorso && !f) return;               // dopo lo scorrimento il testo che scorre può stare nella fascia
    out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/)[0] : '')) + ' top=' + Math.round(r.top) + ' ' + (f ? 'FISSO' : 'a riposo') + ' «' + (e.textContent || '').trim().slice(0, 28) + '»');
  });
  return Array.from(new Set(out));
}"""

def main():
    solo = '--solo-elenco' in sys.argv
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=REPO))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d/beta/index.html' % srv.server_port
    ko = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
        g = c.new_page(); err = []
        g.on('pageerror', lambda e: err.append(str(e)))
        g.on('console', lambda m: err.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        def css(route):
            r = route.fetch(); t = r.text().replace('env(safe-area-inset-top, 0px)', '%dpx' % INSET).replace('env(safe-area-inset-top,0px)', '%dpx' % INSET)
            route.fulfill(response=r, body=t, headers={**r.headers, 'content-type': 'text/css'})
        g.route('**/stile.css*', css)
        g.goto(url); g.wait_for_timeout(600)
        r = g.evaluate(JS, [SOGLIA, False]); print(('NO  home ' + str(r)) if r else 'OK   home a riposo'); ko += ['home'] if r else []
        g.screenshot(path=os.path.join(OUT, 'f-home.png'))
        g.locator('#start [data-go="studio"]').click(); g.wait_for_timeout(500)
        for pag in PAGINE:
            try:
                g.evaluate("navGo(%r)" % pag)
            except Exception as e:
                print('--', pag, 'non si apre:', str(e)[:80]); continue
            g.wait_for_timeout(450)
            if pag == 'dxf':
                pass
            for scorso in (False, True):
                if scorso:
                    g.evaluate("(()=>{const q=[...document.querySelectorAll('section,#punto,.panel,#studio,#gal')].filter(e=>!e.hidden&&e.scrollHeight>e.clientHeight+50&&getComputedStyle(e).overflowY!=='visible'); q.forEach(e=>e.scrollTop=Math.min(400,e.scrollHeight)); window.scrollTo(0,300)})()")
                    g.wait_for_timeout(200)
                r = g.evaluate(JS, [SOGLIA, scorso])
                tag = 'dopo scorrimento' if scorso else 'a riposo'
                if r:
                    print('NO  ', pag, tag); [print('       ', x) for x in r[:12]]
                    if not solo: ko.append(pag + ' ' + tag)
                else: print('OK  ', pag, tag)
            g.screenshot(path=os.path.join(OUT, 'f-%s.png' % pag))
        print('errori JS:', err)
        if err: ko.append('errori JS')
        b.close()
    print('\nTUTTO OK' if not ko else '\nDA CORREGGERE: ' + '; '.join(ko))
    sys.exit(1 if ko and not solo else 0)
main()
