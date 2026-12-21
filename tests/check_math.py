"""Run from project root with SymPy and Node 24+."""
import json
import subprocess
from math import isclose
from sympy import symbols, diff, solve, limit, simplify, sympify, Rational

script = """
import {features} from './src/quadratic.ts'
import {courses} from './src/content.ts'
const points=[]
for(let a=-2;a<=2;a++)for(let b=-4;b<=4;b++)for(let c=-4;c<=4;c++)
 points.push([a,b,c,features(a,b,c)])
console.log(JSON.stringify({points,answers:courses.map(c=>Object.fromEntries(c.steps.filter(s=>s.quiz).map(s=>[s.id,s.quiz.answer])))}))
"""
data = json.loads(subprocess.check_output(['node','--input-type=module','-e',script]))
x,h=symbols('x h', real=True)
for a,b,c,got in data['points']:
    f=a*x*x+b*x+c
    if a:
        vertex=solve(diff(f,x),x)[0]
        assert isclose(float(vertex),got['t'])
        assert isclose(float(f.subs(x,vertex)),got['top'])
    roots=sorted(map(float,solve(f,x))) if a or b else []
    assert len(roots)==len(got['roots']) and all(isclose(u,v) for u,v in zip(roots,got['roots']))
assert len(data['points'])==405
sets,q,d=data['answers']
assert sets['common']==[v-1 for v in sorted({1,2,3,5}&{3,4,5,6})]
assert sets['combine']==[0] and sets['symbols']==len({1,2,4}|{2,3,4})
assert sets['test-common']==[i for i,v in enumerate([1,2,5,7,9]) if v in ({2,5,7}&{1,5,7,9})]
assert sets['test-union']==len({1,3,6}|{3,6,8})
assert q['input']==(-3)**2 and q['test-value']==(2*x**2-x+3).subs(x,2)
assert q['vertex']==solve(diff(x*x-4*x+1,x),x)[0]
assert q['predict']==q['explore']==[1] and q['see']==[2] and q['test-shape']==[0,2]
s=simplify(((x+h)**2-x**2)/h)
assert s==2*x+h and limit(s,h,0)==diff(x*x,x)
for base in [-3,-1,0,1,3]:
    for delta in [Rational(1,100),Rational(-1,10),1]:
        assert s.subs({x:base,h:delta})==base+(base+delta)
assert d['rise']==6/3 and d['secant']==limit(s,h,0).subs(x,1)
assert d['rules']==diff(x*x,x).subs(x,3) and d['test-rate']==diff(x*x+3*x+1,x).subs(x,2)
for t,id_ in [(1,'line'),(2,'test-line')]:
    # Only trusted, locally authored answers from content.ts.
    expr=sympify(d[id_].replace('x','*x'),locals={'x':x})
    assert expr.subs(x,t)==t*t and diff(expr,x)==diff(x*x,x).subs(x,t)
print('PASS: 405 graph configurations, 18 configured answer keys, 15 secants, limit and 2 tangents.')

