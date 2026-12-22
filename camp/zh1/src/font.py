# Build one small Kai font (Taiwan standard glyph shapes) holding just the characters the game uses.
import re,glob,sys,os
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger
D=os.environ.get('TWKAI','/tmp/claude-0/s/262446194407/scratchpad/font/twk/package/')
def build(chars,out):
    css=open(D+'tw-kai.css').read(); need={ord(c) for c in chars if ord(c)>0x2000}; files={}
    for m in re.finditer(r'url\("\./(woff2/[^"]+)"\).*?unicode-range: ([^;]+);',css,re.S):
        S=set()
        for r in m[2].split(','):
            r=r.strip()[2:]; a,*b=r.split('-'); S|=set(range(int(a,16),int(b[0] if b else a,16)+1))
        hit=S&need
        if hit: files[m[1]]=hit; need-=hit
    parts=[]
    for i,(f,h) in enumerate(files.items()):
        o=subset.Options(); o.layout_features=[]; o.name_IDs=['*']; o.notdef_outline=True; o.hinting=False
        t=TTFont(D+f); t.flavor=None; s=subset.Subsetter(o); s.populate(unicodes=h); s.subset(t); 
        for k in ('GSUB','GPOS','GDEF','vhea','vmtx','VORG','BASE'): 
            if k in t: del t[k]
        p=f'font/p{i}.ttf'; t.save(p); parts.append(p)
    m=Merger(); t=m.merge(parts); t.flavor='woff2'; t.save(out); return need
if __name__=='__main__':
    miss=build(open('dist/chars.txt').read(),'dist/kai.woff2'); print('missing',''.join(chr(c) for c in miss))
    t=TTFont('dist/kai.woff2'); gs=t.getGlyphSet(); cm=t.getBestCmap(); upm=t['head'].unitsPerEm
    from fontTools.pens.boundsPen import BoundsPen
    for c in '，。、？！：「為':
        p=BoundsPen(gs); gs[cm[ord(c)]].draw(p); print(c,p.bounds,upm,t['hmtx'][cm[ord(c)]], t['hhea'].ascent, t['hhea'].descent)
