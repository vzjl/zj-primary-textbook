import sympy as s
from public_scores import by_id, parents
from fractions import Fraction as F
for key,pts in {'2026-15.1':5,'2026-15.2':8,'2026-16.1':6,'2026-16.2':9,'2026-17.1':6,'2026-17.2i':3,'2026-17.2ii':6,'2026-18.1':3}.items():
 assert by_id[key]['points']==pts
assert parents['2024-15']['score']==13
pi,sin,cos,sqrt=s.pi,s.sin,s.cos,s.sqrt
A,B,C=5*pi/12,pi/3,pi/4
a,b,c=[4*sin(t) for t in (A,B,C)]
assert s.simplify(a*a+b*b-c*c-sqrt(2)*a*b)==0
assert sin(C)==sqrt(2)*cos(B) and c==2*sqrt(2)
assert s.simplify(a*b*sin(C)/2-3-sqrt(3))==0
assert (sin(7*pi/6),cos(5*pi/3),s.tan(5*pi/4))==(-s.Rational(1,2),s.Rational(1,2),1)
assert min(pi/3+k*pi/2 for k in range(-10,11) if pi/3+k*pi/2>0)==pi/3
assert all(2*sin(n*2*pi/3+3*pi/2)==1 for n in [1,2,-1,-2])
A,B,C,D,E=map(s.Matrix,[(0,0),(1,2*sqrt(2)),(3,0),(-sqrt(2),-4),(0,-6)])
assert (C-B).norm()==2*sqrt(3) and (B-A).norm()==3 and (C-A).norm()==3
assert (A-B).dot(C-B)/((A-B).norm()*(C-B).norm())==sqrt(3)/3
assert (D-A)==-sqrt(2)*(B-A) and (E-D)==(C-B)/sqrt(2)
assert (E-D).norm()==sqrt(6) and (C-A).dot(E-A)==0 and (E-C).norm()==3*sqrt(5)
for p in (F(1,3),F(2,5)):
 for n in range(2,10):
  P=[p*(1-p)**i for i in range(n-1)]+[(1-p)**(n-1)]
  for k in range(n):
   assert sum(P[k:])==(1-p)**k
   for m in range(n-k):assert sum(P[k+m:])/sum(P[k:])==sum(P[m:])
print('PASS: score references; trigonometry, coordinates, stopping probabilities')
