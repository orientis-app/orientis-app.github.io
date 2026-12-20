"""Crea i DXF di prova per il tetto del Fotovoltaico (v113; v115: cavi). Uso: python3 strumenti/make_tetti_prova.py <cartella>."""
import ezdxf, math, sys
out = sys.argv[1]
def doc_new(units):
    d = ezdxf.new('R2000'); d.header['$INSUNITS'] = units; return d
# 1) padiglione 12 x 8 m, in cm; nord a 120° (in alto a sinistra); camino 60x60 sulla falda sud
d = doc_new(5); m = d.modelspace(); S = 100
A,B,C,D = (0,0),(12,0),(12,8),(0,8); R1,R2 = (4,4),(8,4)
falde = {'FV-FALDA-1':[A,B,R2,R1], 'FV-FALDA-2':[B,C,R2], 'FV-FALDA-3':[C,D,R1,R2], 'FV-FALDA-4':[D,A,R1]}
for n,p in falde.items():
    d.layers.add(n); m.add_lwpolyline([(x*S,y*S) for x,y in p], close=True, dxfattribs={'layer':n})
d.layers.add('FV-OSTACOLI'); m.add_lwpolyline([(x*S,y*S) for x,y in [(5,1),(5.6,1),(5.6,1.6),(5,1.6)]], close=True, dxfattribs={'layer':'FV-OSTACOLI'})
d.layers.add('FV-NORD'); a = math.radians(120); cx,cy = 15*S, 6*S; L = 1.5*S
tip = (cx+L*math.cos(a), cy+L*math.sin(a)); tail = (cx-L*math.cos(a), cy-L*math.sin(a))
m.add_line(tail, tip, dxfattribs={'layer':'FV-NORD'})
for s in (-1,1):
    b = a + math.pi + s*math.radians(25); m.add_line(tip, (tip[0]+0.4*S*math.cos(b), tip[1]+0.4*S*math.sin(b)), dxfattribs={'layer':'FV-NORD'})
d.layers.add('MURI'); m.add_lwpolyline([(0,0),(1200,0)], dxfattribs={'layer':'MURI'})
d.saveas(out + '/padiglione.dxf')
# 2) falda sola, in metri, senza nord, rettangolo 10 x 5 con lato lungo in basso
d = doc_new(6); m = d.modelspace(); d.layers.add('FV-FALDA-1')
m.add_lwpolyline([(0,0),(10,0),(10,5),(0,5)], close=True, dxfattribs={'layer':'FV-FALDA-1'}); d.saveas(out + '/falda-sola.dxf')
# 3) due falde (capanna) in mm, livello con nome diverso, ultimo punto ripetuto invece di "chiusa"
d = doc_new(0); m = d.modelspace(); d.layers.add('COPERTURA')
m.add_lwpolyline([(0,0),(9000,0),(9000,3500),(0,3500),(0,0)], dxfattribs={'layer':'COPERTURA'})
m.add_lwpolyline([(0,3500),(9000,3500),(9000,7000),(0,7000)], close=True, dxfattribs={'layer':'COPERTURA'})
d.saveas(out + '/capanna-mm.dxf')
# 4) v115: falda sola 10 x 5 m (in m) con percorso DC disegnato (polilinea a L, lato in salita), cavo AC e discesa
d = doc_new(6); m = d.modelspace()
for n in ('FV-FALDA-1','FV-CAVO-DC','FV-CAVO-AC','FV-DISCESA','FV-NORD'): d.layers.add(n)
m.add_lwpolyline([(0,0),(10,0),(10,5),(0,5)], close=True, dxfattribs={'layer':'FV-FALDA-1'})
m.add_lwpolyline([(1,4),(1,0.5),(9,0.5)], dxfattribs={'layer':'FV-CAVO-DC'})
m.add_line((9,0.5),(10,0), dxfattribs={'layer':'FV-CAVO-DC'})
m.add_line((10,0),(14,0), dxfattribs={'layer':'FV-CAVO-AC'})
m.add_circle((10,0), 0.2, dxfattribs={'layer':'FV-DISCESA'})
m.add_line((12,3),(12,4.5), dxfattribs={'layer':'FV-NORD'})
d.saveas(out + '/cavi-disegnati.dxf')
# 5) v115: la stessa falda con solo il punto di discesa (stima)
d = doc_new(6); m = d.modelspace()
for n in ('FV-FALDA-1','FV-DISCESA','FV-NORD'): d.layers.add(n)
m.add_lwpolyline([(0,0),(10,0),(10,5),(0,5)], close=True, dxfattribs={'layer':'FV-FALDA-1'})
m.add_circle((10,0), 0.2, dxfattribs={'layer':'FV-DISCESA'})
m.add_line((12,3),(12,4.5), dxfattribs={'layer':'FV-NORD'})
d.saveas(out + '/cavi-discesa.dxf')
