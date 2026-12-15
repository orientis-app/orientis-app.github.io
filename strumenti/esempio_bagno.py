"""Crea un piccolo DXF di prova (bagno 4 x 3 m, 1 unità = 1 m): acqua fredda e calda su livelli diversi, scarichi tratteggiati, apparecchi come blocchi.
Dalla v94 il bollitore è un simbolo (blocco) e riceve l'acqua fredda da una T; dalla v96 anche la colonna di scarico è un simbolo; con completo=False si ha il bagno della v93.
Uso: python3 esempio_bagno.py <file.dxf>   (serve ezdxf). Lo usano test_v93.py, test_v94.py e test_v96.py."""
import ezdxf, sys
def crea(path, completo=True):
    d = ezdxf.new('R2000'); d.units = 6
    d.linetypes.add('TRATTEGGIO', pattern=[0.15, 0.1, -0.05], description='Tratteggio __ __ __')
    for n, c in (('muri', 7), ('acqua fredda', 5), ('acqua calda', 1), ('scarichi', 30), ('apparecchi', 3), ('testi', 8)):
        d.layers.add(n, color=c)
    def blk(nome, pts, extra):
        b = d.blocks.new(nome, base_point=(0, 0)); b.add_lwpolyline(pts, close=True); extra(b)
    blk('LAVABO', [(-.25, -.2), (.25, -.2), (.25, .2), (-.25, .2)], lambda b: b.add_circle((0, 0), .12))
    blk('WC', [(-.2, -.35), (.2, -.35), (.2, .35), (-.2, .35)], lambda b: b.add_circle((0, .05), .15))
    blk('DOCCIA', [(-.45, -.45), (.45, -.45), (.45, .45), (-.45, .45)], lambda b: (b.add_line((-.45, -.45), (.45, .45)), b.add_circle((0, 0), .05)))
    blk('BOLLITORE', [(-.1, -.1), (.1, -.1), (.1, .1), (-.1, .1)], lambda b: b.add_circle((0, 0), .1))
    blk('COLONNA', [(-.08, -.08), (.08, -.08), (.08, .08), (-.08, .08)], lambda b: b.add_circle((0, 0), .08))
    blk('CONTATORE', [(-.06, -.06), (.06, -.06), (.06, .06), (-.06, .06)], lambda b: b.add_line((-.06, -.06), (.06, .06)))
    m = d.modelspace(); L = lambda n: {'layer': n}
    m.add_lwpolyline([(0, 0), (4, 0), (4, 3), (0, 3)], close=True, dxfattribs={'layer': 'muri', 'const_width': .1})
    for nome, x, y, tx, ty in (('LAVABO', 1.0, 2.7, .8, 2.3), ('WC', 2.2, 2.65, 2.4, 2.75), ('DOCCIA', 3.45, 0.55, 3.2, 1.1)):
        m.add_blockref(nome, (x, y), dxfattribs=L('apparecchi'))
        m.add_text(nome.lower(), height=.1, dxfattribs=L('testi')).set_placement((tx, ty))
    m.add_blockref('CONTATORE', (-.15, 1.5), dxfattribs=L('apparecchi'))
    # acqua fredda: dal contatore, T a (0.15, 1.5) e a (0.15, 2.0); curve a 90° e a 45°
    m.add_line((-.15, 1.5), (.15, 1.5), dxfattribs=L('acqua fredda'))
    m.add_lwpolyline([(.15, 1.5), (.15, 2.7), (1.0, 2.7)], dxfattribs=L('acqua fredda'))
    m.add_lwpolyline([(.15, 2.0), (.9, 2.0), (1.2, 2.3), (2.2, 2.3), (2.2, 2.65)], dxfattribs=L('acqua fredda'))
    m.add_lwpolyline([(.15, 1.5), (.15, .3), (3.0, .3), (3.25, .55), (3.45, .55)], dxfattribs=L('acqua fredda'))
    # acqua calda: dal bollitore, con una curva ad arco
    if completo:
        m.add_blockref('BOLLITORE', (.6, 1.5), dxfattribs=L('apparecchi'))
        m.add_lwpolyline([(.15, 1.2), (.6, 1.2), (.6, 1.4)], dxfattribs=L('acqua fredda'))   # acqua fredda al bollitore, con una T
    else:
        m.add_circle((.6, 1.5), .1, dxfattribs=L('apparecchi'))
    m.add_text('bollitore', height=.08, dxfattribs=L('testi')).set_placement((.45, 1.65))
    m.add_line((.5, 1.5), (.3, 1.5), dxfattribs=L('acqua calda'))
    m.add_lwpolyline([(.3, 1.5, 0), (.3, 2.45, -0.41421356), (.45, 2.6, 0), (.9, 2.6, 0)], format='xyb', dxfattribs=L('acqua calda'))
    m.add_lwpolyline([(.3, 1.5), (.3, .45), (3.0, .45), (3.25, .7), (3.45, .7)], dxfattribs=L('acqua calda'))
    # scarichi: stesso livello, tratteggiati, fino alla colonna
    sc = {'layer': 'scarichi', 'linetype': 'TRATTEGGIO'}
    for pts in ([(1.0, 2.7), (1.0, 2.2), (3.8, 2.2)], [(2.2, 2.65), (2.2, 2.2)], [(3.45, .55), (3.45, 1.2), (3.8, 1.55), (3.8, 2.2)], [(3.8, 2.2), (3.8, 2.9)]):
        m.add_lwpolyline(pts, dxfattribs=sc)
    if completo: m.add_blockref('COLONNA', (3.8, 2.9), dxfattribs=L('apparecchi'))   # v96: la colonna è un simbolo
    else: m.add_circle((3.8, 2.9), .08, dxfattribs=L('scarichi'))
    m.add_text('colonna', height=.08, dxfattribs=L('testi')).set_placement((3.45, 2.75))
    m.add_text('Bagno di prova - 1 unita = 1 m', height=.15, dxfattribs=L('testi')).set_placement((0, -.4))
    d.saveas(path)
if __name__ == '__main__': crea(sys.argv[1])
