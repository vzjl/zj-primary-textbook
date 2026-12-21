from sympy import I, Rational as R, simplify, solve, symbols, sqrt, Eq, pi, Matrix
from public_scores import papers, parents
for year in (2024, 2025, 2026):
 assert any(item.startswith(str(year)+'-') for item in papers)
assert parents['2024-15']['score']==13 and parents['2025-16']['score']==15
print(parents)
x,a,b,c,z,r,n=symbols('x a b c z r n')
assert {i for i in [-3,-1,0,2,3] if -5<i**3<5}=={-1,0}
assert len(set(range(1,9))-{1,3,5})==5
assert solve(z/(z-1)-1-I,z)==[1-I]
v=3+2*I
assert v.conjugate()==3-2*I and abs(v)==sqrt(13) and (v**2).expand()==5+12*I and simplify((v+3)/(v-I))==2
assert R(180,200)==R(9,10)
assert Matrix([-3,-1])+Matrix([1,3])==Matrix([-2,2])
assert (Matrix([-3,-1])+Matrix([1,3])).norm()==2*sqrt(2)
assert 5-2*(R(3,4)+2)==-R(1,2)
assert simplify(n*(n+1)*(a/n-b/(n+1)-1/(n*(n+1)))-((n+1)*a-n*b-1))==0
assert simplify((1+2/(n+1))/n-(1+2/n)/(n+1)-1/(n*(n+1)))==0
assert simplify((n**2+2*n)-((n-1)**2+2*(n-1))-(2*n+1))==0
assert (1**2+1)==2 and (3**2+1)-(2**2+1)==5
assert 9+(2*sqrt(3))**2-2*3*(2*sqrt(3))*sqrt(3)/3==9
assert R(9+9-12,2*3*3)==R(1,3)
h=sqrt(3)
l=solve(2*pi*r*h-pi*r*x,x)[0]
assert (l*l-h*h)*pi*h/3==3*sqrt(3)*pi
A=Matrix([0,0,0]); B=Matrix([0,sqrt(3),0]); C=Matrix([1,sqrt(3),0]); D=Matrix([r,0,0]); P=Matrix([0,0,2])
assert (A-C).norm()==2 and (B-C).norm()==1 and (P-B).dot(A-D)==0
assert (B-A).dot(C-B)==0 and (A-D).cross(B-C)==Matrix([0,0,0])
assert (D-A).dot((P-B).cross(C-B))==0
assert solve([9/b-1,9/a+R(9,4)/b-1],[a,b],dict=True)==[{a:12,b:9}]
assert sqrt(1-R(9,12))==R(1,2)
assert solve([a+b-10,b/a-(1-R(8,9))],[a,b],dict=True)==[{a:9,b:1}]
assert 1/R(1,2)==2 and 2**2-1==3
assert sqrt(1+sqrt(7)**2)==2*sqrt(2)
assert simplify(sqrt(1+R(1,6)/R(1,5))-sqrt(66)/6)==0
p=8**2/(2*R(4));q=4**2/(2*R(8))
assert p==8 and q==1 and sqrt((p/2)**2+(q/2)**2)==sqrt(65)/2
print('PASS: fundamentals and first-step equations')
from sympy import log,exp,diff,cos,sin,tan,solve_univariate_inequality,Interval,expand
assert expand(-(x+a)**2+a**2-a)==-x*x-2*a*x-a
assert solve_univariate_inequality(x/(2-x)>0,x,relational=False)==Interval.open(0,2)
y=5*x+8*log(x)
assert y.subs(x,1)==5 and y.diff(x).subs(x,1)==13
assert expand(y.subs(x,1)+y.diff(x).subs(x,1)*(x-1))==13*x-8
y=exp(x)+x+a
assert solve(y.diff(x)-2,x)==[0] and solve(y.subs(x,0)-5,a)==[4]
assert sin(7*pi/6)==-R(1,2) and cos(5*pi/3)==R(1,2) and tan(5*pi/4)==1
assert solve(sin(pi/4)-sqrt(2)*cos(x),x)[0]==pi/3
assert expand(x*(x-4)+4-(x-2)**2)==0
assert 5-2*R(11,4)==-R(1,2)
assert solve(8*x-64,x)==[8]
assert ((2*sqrt(3))**2).simplify()==12
assert solve(2*x-(-6),x)==[-3]
assert simplify(log(8)-log(2)-2*log(2))==0
assert R(2**(2-2))==1 and R(3)**(2-3)==R(1,3) and R(5)**(2-5)==R(1,125)
t1=(3*log(3)-2*log(2))/log(R(3,2))
t2=(5*log(5)-3*log(3))/log(R(5,3))
assert float(t1)<4.72 and float(t1)>4.70 and float(t2)>9.29 and float(t2)<9.31 and float(t1)<float(t2)
assert R(4,16)==R(1,4) and 5*(2+14)//2==40 and 2*(1-2**4)//(1-2)==30
assert expand(3*x**2+4*(x+a)**2-12)==7*x**2+8*a*x+4*a**2-12
assert R(1,3)+2*R(2,9)+3*R(4,27)+4*R(8,27)==R(65,27)
assert R(1000*(20*20-180*780)**2,200*800*800*200)==R(6125,8)
assert sqrt(1+1)*sqrt(4**2-4*1)==2*sqrt(6)
assert R(1,2)+R(1,6)+R(1,12)+R(1,20)==R(4,5)
assert (2-1)*(2**(2+1))+2==1*2+2*4
assert diff(log(x)/x,x).subs(x,exp(1))==0
assert solve(x**2-3*x-4,x)==[-1,4]
assert 1-2*R(1,9)==R(7,9)
assert (exp(x)+x).diff(x).subs(x,0)==2
assert sqrt(2**2+3**2+6**2)==7
print('PASS: derivatives, constraints, angles, algebra')
