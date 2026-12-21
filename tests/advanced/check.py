"""Run from project root with SymPy. No student input is executed."""
from pathlib import Path
from sympy import symbols, Rational, S, Interval, solve, diff, simplify, log, oo, Union, expand, solve_univariate_inequality as region
import subprocess,json
script="""
import {models,skills,sequence,knowledge} from './src/advanced/data.ts'
console.log(JSON.stringify({models,skills,steps:models.slice(0,2).map(sequence),knowledge}))
"""
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',script]))
t,x=symbols('t x',real=True)
known=set()
for k in data['knowledge']:
    assert k['id'] not in known and set(k['requires'])<=known
    known.add(k['id'])
assert [s['answer'] for s in data['skills']]==[1,2,0,2]
assert [s['quiz']['answer'] for s in data['skills']]==[4,4,[0],[1]]
assert [s['quiz']['check']['right'] for s in data['skills']]==[1,0,0,0]
assert simplify(9**x-(3**x)**2)==0 and 2*3**0!=1 and 3**2!=1
assert solve(diff((t-3)**2+2,t),t)==[3] and ((t-3)**2+2).subs(t,3)==2
assert region(Rational(1,2)**x>Rational(1,2)**3,x,relational=False)==Interval.open(-oo,3)
assert region((t-1)*(t-4)>=0,t,relational=False)==Union(Interval(-oo,1),Interval(4,oo))
assert 2**4==16 and solve(diff((t-4)**2+1,t),t)==[4]
assert region(2**x<=4,x,relational=False)==Interval(-oo,2)
assert region((t-2)*(t-5)<0,t,relational=False)==Interval.open(2,5)
# Independent transcription of the problem statements. No parsing arbitrary strings.
expected=[
 ('4^x-3\\cdot 2^x+3',4**x-3*2**x+3,1,7),
 ('4^x-6\\cdot 2^x+9',4**x-6*2**x+9,1,25),
 ('4^x-5\\cdot 2^x+4',4**x-5*2**x+4,0,28),
 ('(\\tfrac19)^x-4(\\tfrac13)^x+4',Rational(1,9)**x-4*Rational(1,3)**x+4,1,49),
 ('2\\cdot4^x-5\\cdot2^x+2',2*4**x-5*2**x+2,0,14)]
def intervals(text):
    out=S.EmptySet
    def val(v):
        if v=='-∞': return -oo
        if v=='+∞': return oo
        return Rational(v)
    for piece in text.split('∪'):
        a,b=map(val,piece[1:-1].split(','))
        out|=Interval(a,b,left_open=piece[0]=='(',right_open=piece[-1]==')')
    return out
def inv(z,base):
    if z==0:return -oo if base>1 else oo
    return simplify(log(z)/log(base))
assert len(expected)==len(data['models'])
print('SymPy: 4 diagnostic questions, 4 L0 questions and check keys; knowledge graph acyclic.')
for i,(m,(latex,orig,low,high)) in enumerate(zip(data['models'],expected)):
    assert (latex,low,high)==(m['formula'],m['low'],m['high'])
    base=Rational(str(m['base'])).limit_denominator(100)
    f=m['a']*t**2+m['b']*t+m['c']
    assert simplify(f.subs(t,base**x)-orig)==0
    roots=solve(f-low,t);bounds=solve(f-high,t)
    assert roots==list(map(lambda v:Rational(str(v)),m['roots']))
    assert bounds==list(map(lambda v:Rational(str(v)),m['bound']))
    assert expand(m['a']*(t-roots[0])*(t-roots[1]))==f-low
    assert expand(m['a']*(t-bounds[0])*(t-bounds[1]))==f-high
    domain=Interval.open(0,oo)
    lower=region(f>=low,t,relational=False); upper=region(f<=high,t,relational=False)
    valid=domain&lower&upper
    image=S.EmptySet
    for b in valid.args:
        ends=[inv(b.start,base),inv(b.end,base)]
        if base<1:ends.reverse()
        image|=Interval(*ends)
    assert image==intervals(m['answer']),m
    for n in range(-72,73):
        v=Rational(n,12)
        assert bool(image.contains(v))==bool(Interval(low,high).contains(orig.subs(x,v)))
    if i<2:
        ans=[a['answer'] for a in data['steps'][i]]
        assert int(ans[0])==f.coeff(t)
        assert list(map(int,ans[1].split(',')))==roots and ans[2]=='1'
        assert list(map(int,ans[3].split(',')))==bounds and intervals(ans[4])==valid and intervals(ans[5])==image
    if i==0:
        assert expand((t-Rational(3,2))**2+Rational(3,4))==f
        assert f.subs(t,1)==f.subs(t,2)==1 and f.subs(t,4)==7
        assert (domain&lower)==Union(Interval.Lopen(0,1),Interval(2,oo))
        assert (domain&upper)==Interval.Lopen(0,4)
        assert [4**k for k in range(4)]==[1,4,16,64]
    print(m['id'],' f(t)=',f,' roots=',roots,bounds,'t in',valid,'x in',image)
print('PASS: symbolic bounds, substitution, inverse intervals, 12 guided keys, 725 samples.')

