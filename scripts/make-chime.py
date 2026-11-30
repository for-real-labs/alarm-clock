import math, struct, wave
from pathlib import Path
rate=22050
with wave.open(str(Path(__file__).resolve().parents[1]/'modules/morning/ios/chime.wav'),'wb') as sound:
    sound.setparams((1,2,rate,0,'NONE','not compressed'))
    notes=[(0,523.25),(.38,659.25),(.78,783.99),(1.65,659.25),(2.05,783.99),(2.45,1046.50)]
    for n in range(rate*5):
        t=n/rate
        v=sum(math.sin(2*math.pi*freq*(t-on))*min((t-on)*50,1)*math.exp(-3*(t-on)) for on,freq in notes if t>=on)
        sound.writeframesraw(struct.pack('<h',int(8500*v)))
