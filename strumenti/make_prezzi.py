# Estratto del Prezzario Regione Campania per la sezione Costi (beta/dati/prezzi-campania-2026.json).
# Ingresso: risposta JSON compressa (gzip) di POST https://gestione-prezzario.regione.campania.it/api/apillppv2-price-list
# con {"year":2026,"addendum":0}. Uso: python3 make_prezzi.py prezzario.json.gz ../beta/dati/prezzi-campania-2026.json
# Tiene i capitoli E01-E23, R02, R03, P01-P04 e alcuni impianti (I01-I03, L01, L03, L05, L07, L20, M07, M11, M12, C08); esclude voci a prezzo zero e i sovrapprezzi in percentuale.
import json,gzip,sys,re
src,out=sys.argv[1],sys.argv[2]
j=json.loads(gzip.decompress(open(src,'rb').read()))['data']
A,P,N=j['articles'],j['prices'],j['analysis']
assert len(A)==len(P) and all(a['c']==p['c'] for a,p in zip(A,P))
PR={p['c']:p for p in P}; AR={a['c']:a for a in A}
CAP=[f'E{n:02d}' for n in range(1,24)]+['R02','R03','P01','P02','P03','P04','I01','I02','I03','L01','L03','L05','L07','L20','M07','M11','M12','C08']
def inc(c):
    k=c[6:]; return any(k==x or k.startswith(x+'.') for x in CAP)
an={}
for r in N: an.setdefault(r['ca'],[]).append((r['ce'],float(r['q'])))
f=lambda x:round(float(x or 0),5)
caps=[];sub=[];voci=[];res={};ridx=[]
for a in A:
    if not inc(a['c']): continue
    k=a['c'][6:]
    if a['l']==1: caps.append([k,a['d'].split(' - ',1)[-1].strip()])
    elif a['l']==2: sub.append([k,a['d'].strip()])
    elif a['l']==4:
        p=PR[a['c']]; z=f(p['z'])
        if z<=0 or a['u'].strip()=='%': continue
        rr=[]
        for ce,q in an.get(a['c'],[]):
            if ce not in res: res[ce]=len(ridx); ridx.append(ce)
            rr.append([res[ce],q])
        name=(a.get('n_it') or '').strip()
        voci.append([k,name,a['d'].strip(),a['u'],z,f(p['m']),f(p['g']),f(p['h']),rr])
R=[]
for ce in ridx:
    a=AR.get(ce); p=PR.get(ce)
    R.append([ce[6:], a['d'].strip() if a else '?', a['u'] if a else '', f(p['m']) if p else 0])
D={'fonte':'Prezzario Regione Campania 2026 (DGR n. 14 del 29/01/2026, BURC n. 6 del 02/02/2026)','sg':0.17,'ut':0.10,'cap':caps,'sub':sub,'voci':voci,'ris':R}
s=json.dumps(D,ensure_ascii=False,separators=(',',':'))
open(out,'w').write(s)
print('cap',len(caps),'sub',len(sub),'voci',len(voci),'con analisi',sum(1 for v in voci if v[8]),'ris',len(R),'bytes',len(s.encode()),'gz',len(gzip.compress(s.encode())))
