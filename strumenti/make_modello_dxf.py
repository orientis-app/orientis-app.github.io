"""Crea beta/dati/modello-impianti.dxf: modello di partenza FACOLTATIVO per i disegni degli impianti (1 unità = 1 m).
Contiene solo livelli, un tipo di linea tratteggiato e alcuni simboli (blocchi) di esempio, con una legenda in un angolo.
Le regole dell'app NON lo richiedono: qualsiasi DXF con livelli e blocchi propri si legge lo stesso (vedi «Regole» nella pagina Disegno DXF).
Uso: python3 make_modello_dxf.py <file.dxf>   (serve ezdxf)"""
import ezdxf, sys
def crea(path):
    d = ezdxf.new('R2000'); d.units = 6
    d.linetypes.add('TRATTEGGIO', pattern=[0.15, 0.1, -0.05], description='Tratteggio __ __ __')
    liv = (('IMP-MURI', 7, None), ('IMP-ACQUA-FREDDA', 5, None), ('IMP-ACQUA-CALDA', 1, None), ('IMP-RICIRCOLO', 6, None),
           ('IMP-SCARICO', 30, 'TRATTEGGIO'), ('IMP-APPARECCHI', 3, None), ('IMP-TESTI', 8, None),
           ('FV-FALDA-1', 2, None), ('FV-FALDA-2', 4, None), ('FV-FALDA-3', 3, None), ('FV-FALDA-4', 6, None),
           ('FV-OSTACOLI', 1, None), ('FV-NORD', 7, None), ('FV-QUOTE', 8, None))
    for n, c, lt in liv:
        a = {'color': c}
        if lt: a['linetype'] = lt
        d.layers.add(n, **a)
    def blk(nome, pts, extra):
        b = d.blocks.new(nome, base_point=(0, 0)); b.add_lwpolyline(pts, close=True); extra(b)
    blk('LAVABO', [(-.25, -.2), (.25, -.2), (.25, .2), (-.25, .2)], lambda b: b.add_circle((0, 0), .12))
    blk('WC', [(-.2, -.35), (.2, -.35), (.2, .35), (-.2, .35)], lambda b: b.add_circle((0, .05), .15))
    blk('DOCCIA', [(-.45, -.45), (.45, -.45), (.45, .45), (-.45, .45)], lambda b: (b.add_line((-.45, -.45), (.45, .45)), b.add_circle((0, 0), .05)))
    blk('BOLLITORE', [(-.1, -.1), (.1, -.1), (.1, .1), (-.1, .1)], lambda b: b.add_circle((0, 0), .1))
    blk('COLONNA', [(-.08, -.08), (.08, -.08), (.08, .08), (-.08, .08)], lambda b: b.add_circle((0, 0), .08))
    blk('CONTATORE', [(-.06, -.06), (.06, -.06), (.06, .06), (-.06, .06)], lambda b: b.add_line((-.06, -.06), (.06, .06)))
    m = d.modelspace()
    righe = ['MODELLO DI PARTENZA ORIENTIS (facoltativo, 1 unita = 1 m)',
             'Tubi: linee o polilinee, un livello per tipo di rete (acqua fredda, calda, ricircolo, scarico tratteggiato).',
             'Apparecchi, contatore, bollitore, colonna: blocchi (INSERT), non annidati; il tubo deve finire dentro il simbolo o a meno di 5 cm.',
             'Tetto: una falda = una polilinea chiusa su un livello FV-FALDA-n; ostacoli su FV-OSTACOLI; nord con una freccia su FV-NORD.',
             'Puoi cambiare nomi di livelli e blocchi: l\'app te li fa associare. Cancella questa legenda prima di usare il disegno.']
    for i, r in enumerate(righe):
        m.add_text(r, height=.12, dxfattribs={'layer': 'IMP-TESTI'}).set_placement((0, -0.3 * i))
    for i, (nome, x) in enumerate((('LAVABO', .5), ('WC', 1.2), ('DOCCIA', 2.1), ('BOLLITORE', 3.0), ('COLONNA', 3.6), ('CONTATORE', 4.2))):
        m.add_blockref(nome, (x, -2.2), dxfattribs={'layer': 'IMP-APPARECCHI'})
        m.add_text(nome.lower(), height=.08, dxfattribs={'layer': 'IMP-TESTI'}).set_placement((x - .2, -2.7))
    d.saveas(path)
if __name__ == '__main__':
    crea(sys.argv[1] if len(sys.argv) > 1 else 'modello-impianti.dxf')
