# Original upbeat pop/afro-house bed for the Fys recap (procedural, royalty-free). 112 BPM.
import numpy as np, sys
SR=48000; BPM=112; BT=60/BPM; NB=int(sys.argv[2]) if len(sys.argv)>2 else 52
N=int((NB*BT+2.5)*SR); L=np.zeros(N); R=np.zeros(N)
rng=np.random.default_rng(7)
def put(sig,t,pan=0.0,g=1.0):
    i=int(t*SR); j=min(N,i+len(sig)); s=sig[:j-i]*g
    L[i:j]+=s*np.sqrt(0.5*(1-pan)); R[i:j]+=s*np.sqrt(0.5*(1+pan))
def env(n,a,d):
    t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/d)
def kick():
    n=int(.35*SR); t=np.arange(n)/SR; f=48+110*np.exp(-t/.035); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-t/.16)*1.0+ np.sin(ph*2)*np.exp(-t/.02)*.2
def clap():
    n=int(.25*SR); x=rng.standard_normal(n); t=np.arange(n)/SR
    e=sum(np.exp(-np.maximum(0,t-o)/.012)*(t>=o) for o in (0,.009,.018))*.4+np.exp(-t/.09)*.6
    X=np.fft.rfft(x*e); fr=np.fft.rfftfreq(n,1/SR); X*=np.exp(-((fr-1500)/1400)**2); return np.fft.irfft(X,n)*3
def hat(op=False):
    n=int((.18 if op else .05)*SR); x=rng.standard_normal(n); X=np.fft.rfft(x); fr=np.fft.rfftfreq(n,1/SR); X*=(fr>7000)
    return np.fft.irfft(X,n)*np.exp(-np.arange(n)/SR/(.06 if op else .012))*.5
def shaker():
    n=int(.07*SR); x=rng.standard_normal(n); X=np.fft.rfft(x); fr=np.fft.rfftfreq(n,1/SR); X*=(fr>5000)
    t=np.arange(n)/SR; return np.fft.irfft(X,n)*np.sin(np.pi*t/.07)**2*.25
def note(f,dur,kind='pluck'):
    n=int(dur*SR); t=np.arange(n)/SR
    if kind=='bass':
        s=np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)+.12*np.sign(np.sin(2*np.pi*f*t))
        return s*env(n,.004,dur*.7)*(t<dur*.9)
    if kind=='pad':
        s=sum(np.sin(2*np.pi*f*d*t+k) for k,d in enumerate((0.996,1,1.004)))/3
        return s*np.minimum(1,t/.25)*np.minimum(1,(dur-t)/.3)
    s=sum(np.sin(2*np.pi*f*h*t)/h**1.3*np.exp(-t*h*3) for h in range(1,7))
    return s*env(n,.002,.18)
m2f=lambda m:440*2**((m-69)/12)
# progression (A major): A  E  F#m  D  — 2 beats... 1 bar (4 beats) each
prog=[(57,[64,69,73]),(52,[64,68,71]),(54,[66,69,73]),(50,[66,69,74])]
lead=[76,78,80,76, 78,80,81,83, 81,80,78,76, 78,76,73,76]  # marimba-ish hook, 8ths
for b in range(NB):
    t=b*BT; bar=b//4; bib=b%4; root,ch=prog[bar%4]
    intro = b<8; outro = b>=NB-4
    if not intro or bib in (0,2): put(kick(),t,0,.95 if not intro else .55)
    if not intro and bib in (1,3): put(clap(),t,0,.55)
    put(hat(),t+BT/2,.25,.5 if not intro else .3)
    if b%8==7: put(hat(True),t+BT*0.75,-.2,.35)
    for k in range(4): put(shaker(),t+k*BT/4,-.3,.6 if k%2 else .35)
    if not intro:
        for off,dd,o in ((0,.4,0),(.75,.22,12),(1.5,.4,0)):
            if bib in (0,2) and off<1 or bib in (1,3) and off>=.75:
                put(note(m2f(root-12+o),dd*BT*2,'bass'),t+(off%1)*BT,0,.55)
    if bib==0: 
        for c in ch: put(note(m2f(c),4*BT,'pad'),t,0,.07)
    if bib in (1,3) or (bib==2 and not intro):
        for c in ch: put(note(m2f(c),.3,'pluck'),t+BT/2,.15,.13)
    if not intro and b>=16:
        for k in range(2):
            m=lead[(b*2+k)%16]
            if (b*2+k)%4!=3: put(note(m2f(m),.4,'pluck'),t+k*BT/2,-.2,.16)
# final hit + tail
tE=NB*BT
put(kick(),tE,0,1); put(clap(),tE,0,.6)
for c in prog[0][1]: put(note(m2f(c),2.2,'pad'),tE,0,.12); put(note(m2f(c),1,'pluck'),tE,0,.2)
x=np.stack([L,R],1); x/=np.abs(x).max()*1.12
x.astype(np.float32).tofile(sys.argv[1]); print('ok', N/SR)
