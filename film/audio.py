import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
import wave
sr=48000;DUR=18.6;n=int(DUR*sr);t=np.arange(n)/sr;rg=np.random.default_rng(5)
Tg,Tk,Tl=1.9,6.4,12.9
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'band',fs=sr,output='sos'),x)
def lp(x,a,o=2):return sosfilt(butter(o,a,'low',fs=sr,output='sos'),x)
def ss(a,b,x):
    u=np.clip((x-a)/(b-a),0,1);return u*u*(3-2*u)
L=np.zeros(n);R=np.zeros(n)
def add(x,g=1,pan=0,at=0):
    i=int(at*sr);m=min(len(x),n-i)
    L[i:i+m]+=x[:m]*g*np.sqrt((1-pan)/2)*1.41;R[i:i+m]+=x[:m]*g*np.sqrt((1+pan)/2)*1.41
N=lambda:rg.standard_normal(n)
# everything of the game is quiet while we are in the room
near=.30+.70*ss(2.6,3.9,t)*(1-.75*ss(14.2,15.4,t))
# run-in: rumble of skis in ice track
run=ss(Tg,Tk,t)*(t<Tk)*ss(Tg-.05,Tg+.1,t)
clk=(np.sin(2*np.pi*np.cumsum(6+22*ss(Tg,Tk,t))/sr)>.9).astype(float)
for p in(-.5,.5):
    add((bp(N(),70,340)*.9+bp(N(),1800,5200)*.28)*run*near*(.8+.35*lp(clk,60)),.55,p)
# wind
sp=ss(Tg,Tk,t)*(1-ss(Tl+.2,14.6,t));gust=1+.35*np.sin(2*np.pi*.43*t)+.25*np.sin(2*np.pi*.97*t+1)
fly=ss(Tk-.02,Tk+.35,t)*(1-ss(Tl-.1,Tl+.4,t))
for p in(-.8,.8):
    w=N();add((bp(w,250,900)*.55+bp(w,900,2600)*.35*gust)*(sp*.35+fly*.8)*gust*near,.42,p)
# take-off whoosh + thump
def env(d,a=.005,k=6):
    x=np.arange(int(d*sr))/sr;return x,np.minimum(1,x/a)*np.exp(-k*x)
x,e=env(1.2,.06,3.2);w=rg.standard_normal(len(x));add(bp(w,300,1400)*e+bp(w,1500,6000)*e*.4,1.5,0,Tk-.04)
def thump(at,f0=95,g=1.):
    x,e=env(.7,.002,8);add(np.sin(2*np.pi*(f0*x*.55+f0*.06*(1-np.exp(-18*x))))*e,g,0,at)
thump(Tk,110,.8);thump(Tl,90,1.25);thump(Tl+.05,70,.7)
x,e=env(1.9,.01,1.9);w=rg.standard_normal(len(x));add(bp(w,900,7000)*e,.55,-.4,Tl);w=rg.standard_normal(len(x));add(bp(w,900,7000)*e,.55,.4,Tl)
# start beeps
for at,f,g in((.775,660,.16),(1.15,660,.16),(1.52,990,.2)):
    x,e=env(.35,.004,9);add(np.sin(2*np.pi*f*x)*e,g,0,at)
# crowd
cr=.10*ss(10.5,Tl,t)+.9*ss(Tl-.05,Tl+.5,t)*(1-.72*ss(14.2,15.4,t))*(1-ss(16.6,18.3,t))
for p in(-.7,-.2,.25,.7):
    w=N();m=1+.45*lp(N(),5)*22;add((bp(w,380,900)*.8+bp(w,1000,1900)*.55+bp(w,2300,3300)*.22)*cr*np.clip(m,.3,1.9),.30,p)
for i in range(46):
    at=Tl+.15+rg.random()*2.6;d=.35+rg.random()*.5;x=np.arange(int(d*sr))/sr;f=330+rg.random()*380;ph=2*np.pi*np.cumsum(f*(1+.22*np.sin(np.pi*x/d)+.012*np.sin(2*np.pi*6*x)))/sr
    v=sum(np.sin(k*ph)/k*(1 if k in(2,3) else .5) for k in range(1,7));add(v*np.sin(np.pi*x/d)**.7,.022,rg.uniform(-.9,.9),at)
# music
def note(f,d,a,r,bright=5,det=.004):
    x=np.arange(int(d*sr))/sr;y=0
    for dt in(-det,0,det):
        for k in range(1,bright+1):y=y+np.sin(2*np.pi*f*(1+dt)*k*x+k*dt*900)/k**1.5
    return y/3*np.minimum(1,x/a)*np.clip((d-x)/r,0,1)
m=lambda k:440*2**((k-69)/12)
wet=np.zeros(n);wetR=np.zeros(n);oL,oR=L.copy(),R.copy();L[:]=0;R[:]=0
beat=.5
def chord(ns,at,d,g,a=.12,r=.5,b=5):
    for i,k in enumerate(ns):add(note(m(k),d,a,r,b),g,(-.5,.0,.5,-.2,.3)[i%5],at)
chord([57,64,69],0,2.0,.045,.4,.5,3)
bars=[(1.9,[45,57,60,64]),(3.4,[41,57,60,65]),(4.9,[43,55,59,62])]
for at,ns in bars:chord(ns,at,1.55,.05,.05,.2,4)
at=1.9;i=0
while at<Tk-.03:
    k=[45,45,41,41,43,43][min(5,int((at-1.9)/.75))];add(note(m(k-12),.2,.004,.12,6),.16+.10*(at-1.9)/4.5,0,at);at+=.25
x=np.arange(int(1.5*sr))/sr;w=rg.standard_normal(len(x));add(bp(w,2000,9000)*(x/1.5)**3,.16,0,Tk-1.5)
for at,ns,d in((Tk+.05,[41,53,60,65,69,72],2.3),(Tk+2.25,[48,55,64,67,72,76],2.25),(Tk+4.4,[43,55,62,67,71,74],2.1)):chord(ns,at,d,.062,.35,.5,5)
arp=[72,76,79,84,79,76];
for j in range(24):
    at=Tk+.3+j*.25;base=[[65,69,72,77],[67,72,76,79],[67,71,74,79]][min(2,int((at-Tk)/2.2))];add(note(m(base[j%4]+12),.45,.004,.4,2,.001),.05,(-1)**j*.5,at)
chord([48,55,60,64,67,72],Tl+.05,3.9,.075,.02,1.2,6);thump(16.95,70,.9)
chord([45,57,64,69,72],15.4,1.6,.04,.1,.4,4);chord([48,55,60,64,67,76],16.95,1.6,.075,.01,1.2,6)
for j,k in enumerate((72,76,79,84)):add(note(m(k),1.0,.004,.8,2,.001),.07,(-1)**j*.4,16.95+j*.09)
# reverb on music
ir=rg.standard_normal((2,int(1.8*sr)))*np.exp(-np.arange(int(1.8*sr))/sr*3.2);ir/=np.sqrt((ir**2).sum(1,keepdims=True))
mu=[c+.55*fftconvolve(c,ir[i])[:n] for i,c in enumerate((L,R))]
L=oL+mu[0];R=oR+mu[1]
S=np.stack([L,R],1);S*=(ss(0,.15,t)*(1-ss(18.1,18.58,t)))[:,None]
S=np.tanh(S/np.percentile(np.abs(S),99.7)*.85)*.86
w=wave.open('film/out/a.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((S*32767).astype('<i2').tobytes());w.close()
for a in np.arange(0,18.6,1.2):q=S[int(a*sr):int((a+1.2)*sr)];print(round(a,1),round(20*np.log10(np.sqrt((q**2).mean())+1e-9),1),end=' | ')
