# Self-check for Recipe 1 in color-type-worlds.md: sweeps every hue and seed chroma. Run: python3 ramp_contrast.py
# Mirrors the recipe's L/C values by hand; update both together.
import math
def lin(L,C,h):
    a,b=C*math.cos(math.radians(h)),C*math.sin(math.radians(h))
    l=(L+0.3963377774*a+0.2158037573*b)**3; m=(L-0.1055613458*a-0.0638541728*b)**3; s=(L-0.0894841775*a-1.2914855480*b)**3
    return (4.0767416621*l-3.3077115913*m+0.2309699292*s,-1.2684380046*l+2.6097574011*m-0.3413193965*s,-0.0041960863*l-0.7034186147*m+1.7076147010*s)
def clip(x): return [min(1,max(0,v)) for v in x]
def reduce(L,C,h):
    lo,hi=0,C
    if all(-1e-6<=v<=1+1e-6 for v in lin(L,C,h)): return clip(lin(L,C,h))
    for _ in range(30):
        mid=(lo+hi)/2
        if all(-1e-6<=v<=1+1e-6 for v in lin(L,mid,h)): lo=mid
        else: hi=mid
    return clip(lin(L,lo,h))
def Y(c): return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def cr(a,b):
    a,b=Y(a),Y(b); return (max(a,b)+.05)/(min(a,b)+.05)
# (name, fg(L,chroma fn), bg(L,chroma fn), minimum)
def k(f,cap): return lambda c: min(c*f,cap)
bgL=(.985,k(.08,.012)); inkL=(.25,k(.25,.04)); mutL=(.48,k(.25,.04)); acc=(.50,k(1,.19)); on=(.985,k(.08,.012))
bgD=(.17,k(.12,.02)); inkD=(.93,k(.12,.02)); mutD=(.72,k(.2,.03)); accD=(.76,k(.8,.14)); onD=(.17,k(.12,.02))
pairs={'light ink/bg':(inkL,bgL,7),'light muted/bg':(mutL,bgL,4.5),'light accent/bg':(acc,bgL,4.5),'light on-accent':(on,acc,4.5),
'dark ink/bg':(inkD,bgD,7),'dark muted/bg':(mutD,bgD,4.5),'dark accent/bg':(accD,bgD,4.5),'dark on-accent':(onD,accD,4.5)}
for n,(f,b,mn) in pairs.items():
    worst=99
    for h in range(360):
        for c in [i/100 for i in range(0,38)]:
            for g in (reduce,lambda L,C,H:clip(lin(L,C,H))):
                worst=min(worst,cr(g(f[0],f[1](c),h),g(b[0],b[1](c),h)))
    print(f"{n:18s} worst {worst:.2f}  need {mn}")
    assert worst>=mn,n
print("PASS")
