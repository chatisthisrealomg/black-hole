"""Recomputes every worked example on math.html from constants and compares it with the text shown."""
import re, math as m, pathlib, sys
G,c,h,k=6.67430e-11,2.99792458e8,1.054571817e-34,1.380649e-23; S,E=1.98841e30,5.9722e24; rs=lambda M:2*G*M/c**2; isco9=2.320883
sup=str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹','0123456789')
want=dict(vesc=m.sqrt(2*G*E/6.371e6)/1e3,rsun=rs(S)/1e3,rearth=rs(E)*1e3,dil2=m.sqrt(.5)*100,earthus=(1-m.sqrt(1-rs(E)/6.371e6))*86400e6,sgra=3*m.sqrt(3)*rs(4.297e6*S)/(8277*3.0857e16)*206264.806e6,viscospeed=.5,eff0=(1-m.sqrt(8/9))*100,msun=G*S/c**2/1e3,tsun=G*S/c**3*1e6,
 mercury=6*m.pi*G*S/(c**2*5.7909e10*(1-.20563**2))*206264.806*36525/87.9691,sunbend=4*G*S/(6.957e8*c**2)*206264.806,rp9=1+m.sqrt(.19),ergo9=2,omega9=.9/(2*(1+m.sqrt(.19))),revs=.9/(2*(1+m.sqrt(.19)))*c**3/(G*10*S)/(2*m.pi),isco9=isco9,eff9=(1-m.sqrt(1-2/(3*isco9)))*100,
 chirp=(36*29)**.6/65**.2,gwE=3*S*c*c/1e47,Tsun=h*c**3/(8*m.pi*G*S*k)*1e9,life=5120*m.pi*G*G*S**3/(h*c**4)/3.15576e7,Ssun=4*m.pi*rs(S)**2*c**3/(4*G*h))
t=(pathlib.Path(__file__).parent.parent/'math.html').read_text(); found=dict(re.findall(r'data-check="(\w+)">([^<]+)<',t)); bad=0
for key,v in want.items():
    s=found.pop(key); x=.5 if s=='half' else None
    if x is None:
        q=s.replace(',','').replace('× ','').split(); x=1
        for w in q: x*= 10**int(w[2:].translate(sup)) if re.match(r'10[⁰-⁹]',w) or re.match('10[¹²³]',w) else float(w)
    digits=len(re.sub(r'\D','',s.split('×')[0]).lstrip('0')); tol=.08 if key in('life','Ssun') else .6*10**(-max(0,digits-1)) if digits>1 else .06
    ok=abs(x/v-1)<=tol; bad+=not ok; print('ok  ' if ok else 'FAIL',key,'shown',s,'computed',f'{v:.5g}')
print('unchecked:',list(found) or 'none'); sys.exit(bool(bad or found))
