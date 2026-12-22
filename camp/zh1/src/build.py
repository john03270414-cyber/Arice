import subprocess,base64,re,glob,os,font
subprocess.run(['node_modules/.bin/esbuild','src/game.js','--bundle','--minify','--format=iife','--charset=utf8','--target=safari14','--outfile=dist/g.js','--log-level=warning'],check=True)
js=open('dist/g.js').read(); sh=open('shell.html').read()
txt=set(js+sh)|set(''.join(chr(c) for c in range(32,127)))|set('，。、：；？！「」『』（）《》…—·／０１２３４５６７８９')
new=''.join(sorted(c for c in txt if ord(c)>31)); old=open('dist/chars.txt').read() if os.path.exists('dist/kai.woff2') else ''
open('dist/chars.txt','w').write(new)
if set(new)-set(old) or not os.path.exists('dist/kai.woff2'): print('missing',font.build(new,'dist/kai.woff2')); [os.remove(p) for p in glob.glob('font/p*.ttf')]
open('dist/latin.txt','w').write(''.join(c for c in new if ord(c)<0x2000))
subprocess.run(['pyftsubset',os.environ.get('LXGW','/tmp/claude-0/s/262446194407/scratchpad/lx/f.ttf'),'--text-file=dist/latin.txt','--flavor=woff2','--output-file=dist/f.woff2','--layout-features=*'],check=True)
k=base64.b64encode(open('dist/kai.woff2','rb').read()).decode()
f=base64.b64encode(open('dist/f.woff2','rb').read()).decode()
out=sh.replace('__KAI__',k).replace('__CAMP__','').replace('__FONT__',f).replace('__JS__',js.replace('</script','<\\/script'))
open('dist/index.html','w').write(out)
# the page for the site: camp/zh1/ (Firebase, the class race, and the teacher-preview gate)
gate='''<link rel="icon" type="image/png" href="../../island/icon-192.png">
<script src="../../lib/preview.js?v=1797020000"></script>
<script>/* 上線時間 2027/1/21（冬令營第一天，台灣時間）；老師開「試玩新版本」可以先玩；老師開的房間（r=1）學生掃 QR code 就能進來 */
(function(){var q=new URLSearchParams(location.search);if(Date.now()<Date.UTC(2027,0,20,16)&&!window.ARPV&&q.get('r')!=='1'&&q.get('play')!=='1')return location.replace('../?t=zh1');
window.CAMP={t:'zh1',lib:'../../lib/',play:q.get('play')==='1',join:true}})();</script>
<style>#ar-pv{left:10px!important;top:calc(env(safe-area-inset-top,0px) + 10px)!important;transform:none!important}.playing #ar-pv,.asking #ar-pv,body:has(#host:not([hidden])) #ar-pv,body:has(#duel:not([hidden])) #ar-pv{display:none!important}</style>
</head>'''
import font
if not os.path.exists('dist/names.woff2'): print('names missing',font.build(open('names.txt').read(),'dist/names.woff2')); [os.remove(p) for p in glob.glob('font/p*.ttf')]
gate=gate.replace('<style>','<style>@font-face{font-family:KaiN;font-weight:400;font-display:swap;src:url(names.woff2) format("woff2");unicode-range:U+4E00-9FFF}')
open('dist/site.html','w').write(out.replace('</head>',gate,1)); print(len(out)//1024,'KB')
# the same page without its own skeleton, for publishing as an artifact
import re
a=re.sub(r'^<!doctype html>\s*<html[^>]*><head><meta charset="utf-8"><meta name="viewport"[^>]*>\s*','',out).replace('</head><body>','').replace('</body></html>','')
a=a.replace('<title>草船借箭</title>','<title>草船借箭</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<meta name="claude:search" content="國語課文〈草船借箭〉的皮影戲遊戲。玩家拖動草船接住曹軍射來的箭，一邊插滿就掉頭，擂鼓時回答課文題目引來箭雨，天亮前借到十萬枝箭。A shadow-puppet arcade and quiz game for a Chinese lesson.">')
open('dist/art.html','w').write(a); print(a[:120])
