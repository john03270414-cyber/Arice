// All sound is synthesised: war drums, bowstrings, arrows in straw, water, gong, plucked strings.
let A=null,out,noise,muted=false,bgT=0,bgOn=false,heat=0;
export function initAudio(){if(A){A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();out=A.createGain();out.gain.value=muted?0:.8;
  const c=A.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=5;out.connect(c);c.connect(A.destination);
  noise=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;A.resume()}
export const setMute=m=>{muted=m;if(A)out.gain.setTargetAtTime(m?0:.8,A.currentTime,.03)};
export const isMuted=()=>muted;
const env=(v,t,a,d,p=out)=>{const g=A.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+a+d);g.connect(p);return g};
function osc(f,t,d,v,type='sine',f1=f,a=.004){const o=A.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f1!==f)o.frequency.exponentialRampToValueAtTime(f1,t+d*.6);o.connect(env(v,t,a,d));o.start(t);o.stop(t+a+d+.05)}
function hiss(t,d,v,fc,q=1,type='bandpass',f1=fc,a=.003){const s=A.createBufferSource();s.buffer=noise;const f=A.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(fc,t);if(f1!==fc)f.frequency.exponentialRampToValueAtTime(f1,t+d);s.connect(f);f.connect(env(v,t,a,d));s.start(t,Math.random()*1.4);s.stop(t+a+d+.05)}
const N=()=>A.currentTime;let last={};
const gate=(k,ms)=>{const n=performance.now();if(n-(last[k]||0)<ms)return false;last[k]=n;return true};
export const sfx={
  drum(v=1,at=0){if(!A)return;const t=N()+at;osc(128,t,.42,.9*v,'sine',46);osc(210,t,.12,.25*v,'triangle',90);hiss(t,.09,.3*v,900,.8)},
  twang(){if(!A||!gate('tw',60))return;const t=N();osc(330+Math.random()*60,t,.14,.09,'triangle',180)},
  volley(){if(!A)return;const t=N();hiss(t,.75,.16,900,1.1,'bandpass',3200,.18)},
  thunk(){if(!A||!gate('th',26))return;const t=N();osc(170+Math.random()*70,t,.07,.28,'triangle',80);hiss(t,.045,.2,2400,.7)},
  splash(){if(!A||!gate('sp',60))return;const t=N();hiss(t,.2,.09,1500+Math.random()*900,1.4,'bandpass',500)},
  clack(){if(!A||!gate('ck',50))return;const t=N();osc(900+Math.random()*300,t,.04,.12,'square',500);hiss(t,.03,.14,3600,2)},
  creak(){if(!A)return;const t=N();for(let i=0;i<4;i++)osc(150+i*22,t+i*.09,.09,.1,'sawtooth',120+i*20);hiss(t+.1,.5,.14,700,.8,'bandpass',300,.12)},
  gong(v=1){if(!A)return;const t=N();[1,1.48,2.09,2.56,3.4].forEach((k,i)=>osc(148*k,t,2.6-i*.35,.24*v/(1+i*.7),'sine',146*k,.006));hiss(t,.5,.1*v,2600,.6)},
  tap(){if(!A)return;const t=N();osc(780,t,.05,.2,'triangle',420);hiss(t,.03,.12,2600,1.2)},
  slip(i=0){if(!A)return;const t=N()+i*.06;hiss(t,.1,.13,1900+i*160,1.6);osc(560+i*50,t+.07,.05,.13,'triangle',380)},
  good(v=1){if(!A)return;const t=N();(v<1?[587.3,784]:[392,523.3,587.3,784]).forEach((f,i)=>pluck(f,t+i*.075,.32*v))},
  bad(){if(!A)return;const t=N();pluck(220,t,.32);pluck(207.7,t+.16,.3)},
  full(){if(!A)return;const t=N();[523.3,659.3,784,1046.5].forEach((f,i)=>pluck(f,t+i*.06,.26))},
  cheer(){if(!A)return;const t=N();for(let k=0;k<3;k++)for(const f of[190,226,285,340]){const o=A.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f*(1+Math.random()*.05),t+k*.42);o.frequency.linearRampToValueAtTime(f*1.18,t+k*.42+.12);o.frequency.linearRampToValueAtTime(f*.94,t+k*.42+.3);const b=A.createBiquadFilter();b.type='bandpass';b.frequency.value=900;b.Q.value=1.6;o.connect(b);b.connect(env(.07,t+k*.42,.05,.32));o.start(t+k*.42);o.stop(t+k*.42+.5)}}
};
function pluck(f,t,v){const o=A.createOscillator(),o2=A.createOscillator(),l=A.createBiquadFilter();o.type='sawtooth';o2.type='triangle';o.frequency.value=f;o2.frequency.value=f*2.002;l.type='lowpass';l.Q.value=2;l.frequency.setValueAtTime(f*7,t);l.frequency.exponentialRampToValueAtTime(f*1.4,t+.35);const g=env(v,t,.003,.75);o.connect(l);o2.connect(l);l.connect(g);o.start(t);o2.start(t);o.stop(t+.85);o2.stop(t+.85)}
// background: a sparse pentatonic pipa line over a soft drum, thicker when the arrow storm is on
const SC=[146.8,174.6,196,220,261.6,293.7,349.2,392],MEL=[4,-1,3,2,-1,4,5,-1, 3,-1,2,0,-1,2,3,-1, 5,-1,4,3,-1,5,7,-1, 4,3,2,-1,0,-1,-1,-1];let step=0;
export function music(on,h=0){bgOn=on;heat=h;if(on&&A&&bgT<A.currentTime)bgT=A.currentTime+.05}
export function musicTick(){if(!A||!bgOn)return;while(bgT<A.currentTime+.18){const d=heat?.155:.27,n=MEL[step%32];if(n>=0)pluck(SC[n]*(heat?2:1),bgT,heat?.12:.1);
  if(step%8===0||(heat&&step%2===0)){osc(92,bgT,.3,heat?.42:.2,'sine',44)}if(heat&&step%4===2)hiss(bgT,.05,.09,1800,1);step++;bgT+=d}}
