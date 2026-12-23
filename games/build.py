# 打包寒假國語遊戲：python3 games/build.py sun   （需要 hb-subset、woff2_compress、全字庫正楷體 TW-Kai）
# 產出 <資料夾>/index.html（單一檔案）、lib/（Firebase 和 QR code 的副本）、names.woff2（學生名字用的字）
import sys, os, re, json, base64, shutil, subprocess, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIT = os.path.join(ROOT, 'games', 'kit')
TWKAI = os.environ.get('TWKAI', '/usr/share/fonts/truetype/cns11643/TW-Kai-98_1.ttf')
TWKAI_B = os.environ.get('TWKAI_B', '/usr/share/fonts/truetype/cns11643/TW-Kai-Ext-B-98_1.ttf')
def rd(p): return open(p, encoding='utf-8').read()
def old_css(css):   # 舊平板（iOS 13）不認得 inset
    return re.sub(r'(?<![-\w])inset:([^;}\s]+)(?=[;}])', r'top:\1;right:\1;bottom:\1;left:\1', css)
def build(name):
    L = os.path.join(ROOT, 'games', name); M = json.loads(rd(os.path.join(L, 'meta.json'))); out = os.path.join(ROOT, M['dir'])
    qs = json.loads(rd(os.path.join(L, 'q.json')))
    for q in qs: assert len(q) == 2 and len(q[1]) == 4 and len(set(q[1])) == 4, q
    assert len(qs) <= 28, 'firestore ans map holds 30 keys'
    js = '(function(){"use strict";\n' + rd(os.path.join(L, 'conf.js')) + '\nconst QS=' + json.dumps(qs, ensure_ascii=False) + ';\n'
    # games/<課>/img/ 裡的圖（生圖工具畫的）內嵌成 IMGS
    D = os.path.join(L, 'img'); MIME = {'.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png'}
    imgs = {os.path.splitext(f)[0]: f'data:{MIME[os.path.splitext(f)[1]]};base64,' + base64.b64encode(open(os.path.join(D, f), 'rb').read()).decode() for f in sorted(os.listdir(D)) if os.path.splitext(f)[1] in MIME} if os.path.isdir(D) else {}
    js += 'const IMGS=' + json.dumps(imgs) + ';\n'
    for f in ['core.js', 'quiz.js', 'net.js', 'race.js']: js += rd(os.path.join(KIT, f)) + '\n'
    js += ''.join(rd(os.path.join(L, f)) + '\n' for f in M.get('src', ['scene.js'])) + rd(os.path.join(KIT, 'flow.js')) + '\n})();'
    bad = re.findall(r'\|\|=|\?\?=|\.at\(|structuredClone|\.findLast\(', js)
    assert not bad, f'舊 Safari 不支援：{bad}'
    css = old_css(rd(os.path.join(KIT, 'kit.css')) + '\n' + rd(os.path.join(L, 'theme.css')))
    theme = M.get('theme', '')
    sh = rd(os.path.join(KIT, 'shell.html'))
    extra = rd(os.path.join(L, 'extra.html')) if os.path.exists(os.path.join(L, 'extra.html')) else ''
    page = sh.replace('__TITLE__', M['title']).replace('__THEME__', theme).replace('__CSS__', css).replace('__LOADING__', M['loading']).replace('__TAGLINE__', M['tagline']).replace('__EXTRA__', extra)
    chars = set(page + js) | set(chr(c) for c in range(32, 127)) | set('，。、：；？！「」『』（）《》…—·０１２３４５６７８９〇')
    txt = ''.join(sorted(c for c in chars if ord(c) > 31 and c not in '\ufeff'))
    tmp = tempfile.mkdtemp()
    open(os.path.join(tmp, 'c.txt'), 'w', encoding='utf-8').write(txt)
    subprocess.run(['hb-subset', TWKAI, f'--text-file={tmp}/c.txt', f'--output-file={tmp}/k.ttf', '--layout-features=*', '--no-hinting'], check=True)
    subprocess.run(['woff2_compress', f'{tmp}/k.ttf'], check=True, stdout=subprocess.DEVNULL)
    kai = base64.b64encode(open(f'{tmp}/k.woff2', 'rb').read()).decode()
    head = f'''<link rel="icon" type="image/png" href="icon.png"><link rel="apple-touch-icon" href="icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="{M['title']}"><meta name="theme-color" content="{M['color']}">
<meta property="og:title" content="{M['title']}"><meta property="og:description" content="{M['og']}"><meta property="og:image" content="https://john03270414-cyber.github.io/Arice/{M['dir']}/og.jpg">
<script>window.CAMP={{t:'{M['t']}',lib:'lib/',play:/[?&]play=1/.test(location.search),join:true}}</script>
<style>@font-face{{font-family:KaiN;font-weight:400;font-display:swap;src:url(names.woff2) format("woff2");unicode-range:U+4E00-9FFF}}</style>
</head>'''
    page = page.replace('__KAI__', kai).replace('__JS__', js.replace('</script', '<\\/script'))
    # 預覽版（claude.ai 頁面）：沒有 Firebase，所以沒有全班比賽
    os.makedirs('/home/claude/preview', exist_ok=True)
    open(f'/home/claude/preview/{name}.html', 'w', encoding='utf-8').write(page.replace('<title>' + M['title'] + '</title>', '<title>' + M['title'] + '</title>\n<meta name="claude:search" content="' + M['search'] + '">', 1))
    page = page.replace('</head>', head, 1)
    os.makedirs(out, exist_ok=True); open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)
    lib = os.path.join(out, 'lib'); os.makedirs(lib, exist_ok=True)
    if os.path.abspath(out) != os.path.abspath(os.path.join(ROOT, 'boat')):  # 第 1 課自己就是 boat/，不用複製
        for f in os.listdir(os.path.join(ROOT, 'boat', 'lib')): shutil.copy(os.path.join(ROOT, 'boat', 'lib', f), lib)
        shutil.copy(os.path.join(ROOT, 'boat', 'names.woff2'), out)
    shutil.rmtree(tmp)
    print(name, '->', M['dir'], f'{len(page)//1024} KB, font {len(kai)*3//4//1024} KB, {len(txt)} chars')
if __name__ == '__main__':
    for n in sys.argv[1:]: build(n)
