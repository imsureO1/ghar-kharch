#!/usr/bin/env python3
"""Builds the app.
   • In the workspace (pwa/build.py):  python3 build.py   → pwa/site/ (what goes to GitHub Pages, with a copy of the source)
   • Inside the published repo (source/build.py):  python3 source/build.py   → rebuilds index.html and sw.js in place,
     keeping the repo's config.js (the server's URL and public key), pictures, icons and library as they are.
   The page is one index.html (styles and code inline) plus the Earth pictures (tex/), the Supabase library (vendor/),
   icons and the offline helper (sw.js)."""
import glob, hashlib, os, re, shutil, time

HERE = os.path.dirname(os.path.abspath(__file__))
IN_REPO = os.path.basename(HERE) == 'source' and os.path.isdir(os.path.join(HERE, '..', 'tex'))
SRC, STATIC = HERE + '/src', HERE + '/static'
if IN_REPO:
    OUT = ASSETS = os.path.dirname(HERE)
else:
    OUT, ASSETS = HERE + '/site', HERE
VERSION = '1.0'


def rd(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def wr(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(s)


def main():
    if not IN_REPO:
        if os.path.isdir(OUT):
            for n in os.listdir(OUT):
                if n == '.git':
                    continue
                p = os.path.join(OUT, n)
                shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
        os.makedirs(OUT, exist_ok=True)
        for d in ['tex', 'vendor', 'icons']:
            shutil.copytree(ASSETS + '/' + d, OUT + '/' + d)
        for f in glob.glob(OUT + '/icons/_*'):
            os.remove(f)
        cfg = HERE + '/config.local.js' if os.path.exists(HERE + '/config.local.js') else STATIC + '/config.js'
        shutil.copy(cfg, OUT + '/config.js')
        os.makedirs(OUT + '/supabase', exist_ok=True)
        shutil.copy(HERE + '/supabase/setup.sql', OUT + '/supabase/setup.sql')
        shutil.copy(HERE + '/README.md', OUT + '/README.md')
        # the source travels with the site, so the app can be changed again later from the repo alone
        shutil.copytree(SRC, OUT + '/source/src')
        shutil.copytree(STATIC, OUT + '/source/static')
        shutil.copy(HERE + '/build.py', OUT + '/source/build.py')
        if os.path.isdir(HERE + '/tools'):
            shutil.copytree(HERE + '/tools', OUT + '/source/tools', ignore=shutil.ignore_patterns('__pycache__'))
    elif not os.path.exists(OUT + '/config.js'):
        shutil.copy(STATIC + '/config.js', OUT + '/config.js')
    stamp = os.environ.get('GK_STAMP') or time.strftime('%Y.%m.%d-%H%M')   # (GK_STAMP: tests only)
    head, css, body = rd(SRC + '/head.html'), rd(SRC + '/css.css'), rd(SRC + '/body.html')
    js = ''.join(rd(f) for f in sorted(glob.glob(SRC + '/js/*.js')))
    day_s = rd(SRC + '/day_s.txt').strip()
    splash = []
    for f in sorted(glob.glob(OUT + '/icons/splash-*.png')):
        m = re.match(r'splash-(\d+)x(\d+)-(\d)\.png', os.path.basename(f))
        if m:
            w, h, d = int(m[1]), int(m[2]), int(m[3])
            splash.append(f'<link rel="apple-touch-startup-image" href="icons/{os.path.basename(f)}" media="(device-width: {w // d}px) and (device-height: {h // d}px) and (-webkit-device-pixel-ratio: {d}) and (orientation: portrait)">')
    head = head.replace('__SPLASH__', '\n'.join(splash)).replace(' __EXTRA_CONNECT__', '')
    html = (head + '<style>\n' + css + '</style>\n</head>\n<body>\n' + body.rstrip() + '\n' + day_s +
            '\n<script>\n{\n' + js + '}\n</script>\n</body>\n</html>\n')
    html = html.replace('__BUILD__', f'{VERSION} · {stamp}')
    wr(OUT + '/index.html', html)
    wr(OUT + '/version.json', '{"v": "' + f'{VERSION} · {stamp}' + '"}\n')   # the app asks for this to learn that a newer version exists
    for n in ['manifest.webmanifest', '.nojekyll']:
        shutil.copy(STATIC + '/' + n, OUT + '/' + n)
    # the offline helper gets a fresh name whenever anything it keeps has changed
    h = hashlib.sha256()
    for p in ['index.html', 'config.js', 'manifest.webmanifest', 'vendor/supabase.js'] + sorted(
            os.path.relpath(f, OUT) for f in glob.glob(OUT + '/icons/*')):
        with open(OUT + '/' + p, 'rb') as f:
            h.update(f.read())
    wr(OUT + '/sw.js', rd(STATIC + '/sw.js').replace('__BUILD__', h.hexdigest()[:12]))
    tot = sum(os.path.getsize(f) for f in glob.glob(OUT + '/**/*', recursive=True) if os.path.isfile(f) and '/.git/' not in f)
    print(f'{"repo" if IN_REPO else "site/"} built · index.html {len(html) // 1024} KB · total {tot / 1048576:.1f} MB · {VERSION} · {stamp}')


if __name__ == '__main__':
    main()
