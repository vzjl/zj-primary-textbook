"""Build only from the public project tree. No signing material is an input."""
from pathlib import Path, PurePosixPath
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import re, json, tempfile, hashlib

root = Path(__file__).resolve().parents[1]
out = root/'delivery'
skill = 'skills/shijie-content-studio/'
version = json.loads((root/'package.json').read_bytes())['version']
html = out/'拾阶数学·2027新高考全国Ⅰ卷完整版.html'
assert json.loads((root/'package-lock.json').read_bytes())['packages']['']['version'] == version
assert ('ShiJie Content Studio · v'+version) in (root/skill/'SKILL.md').read_text(encoding='utf-8')
assert ('name="version" content="'+version+'"').encode() in html.read_bytes()
assert ('android:versionName="'+version+'"').encode() in (root/'android-app/AndroidManifest.xml').read_bytes()
top = {'.gitignore','README.md','LICENSE','THIRD_PARTY_NOTICES.md','assets.mjs','index.html','offline.mjs',
       'package-lock.json','package.json','playwright.config.ts','server.mjs','tsconfig.json','vite.config.ts','启动学习网页.cmd'}
dirs = ('src/','skills/','scripts/','curriculum/','guides/','media/','research/reuse/gaoshu/','research/reuse/math-viz-demos/',
        'tests/','public/','android-app/src/','android-app/res/','.github/workflows/','.github/ISSUE_TEMPLATE/')
android = {'android-app/AndroidManifest.xml','android-app/build-apk.ps1','android-app/APK更新与打包说明.md'}
extras = {'AGENTS.md','CLAUDE.md','START_HERE_AI.md','新手使用说明书.md','拾阶跨学科创作套件使用教程.md',
          'scripts/build-offline.mjs','my-materials/README.md','output/README.md'}
extensions = {'.ts','.tsx','.css','.js','.mjs','.mts','.json','.txt','.html','.md','.py','.ps1','.woff2','.webp','.png','.gif','.svg','.jpg','.jpeg','.java','.xml','.yml','.cmd'}
def audit(name, data):
    if ('\\' in name or ':' in name or name.startswith('/') or any(part.startswith('.env') for part in name.split('/')) or any(s in ('','.','..','.git','docs','knowledge','node_modules','.local') or s.endswith((' ','.')) for s in name.split('/'))
        or re.search(r'(?i)(?:\.keystore|\.jks|\.p12|\.pfx|\.pem|\.key|\.env|\.apk|\.zip|\.idsig|\.pyc|\.dpapi)$',name)):
        raise ValueError('Non-public path: '+name)
    if re.search(rb'(?i)-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:[A-Z]:[\\/]+(?:users|AI|deepseek|documents and settings)[\\/])|/[Uu]sers/[^/]+/|(?:storepass|keypass)\s+["\x27]?[^\s$-]+|pass:[A-Za-z0-9]{6,}\b|gh[pousr]_[A-Za-z0-9]{30,}',data):
        raise ValueError('Review sensitive content: '+name)

audit(html.name, html.read_bytes())
for asset in (root/'web').rglob('*'):
    if asset.is_file():
        audit(asset.relative_to(root).as_posix(),asset.read_bytes())

apk = out/'ShiJieMath-v2027.5.apk'
if apk.exists():
    with ZipFile(apk) as application:
        if application.testzip() or application.read('assets/index.html') != html.read_bytes():
            raise ValueError('APK ZIP integrity or packaged HTML mismatch')
        for name in application.namelist():
            audit(name,application.read(name))

def put(z, name, data):
    # Stable ZIP metadata regardless of OS or checkout time.
    info = ZipInfo(name)
    info.create_system = 3
    info.external_attr = 0o100644 << 16
    z.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)

source = {}
# Directory allowlist also works inside an extracted source ZIP without .git.
for name in top | android:
    source[name] = root/name
for prefix in dirs+('creator/',):
    for p in (root/prefix).rglob('*'):
        name = p.relative_to(root).as_posix()
        if prefix=='creator/' and name[8:] not in extras and not name.startswith('creator/templates/'): continue
        if not p.is_file() or (p.suffix not in extensions and p.name!='LICENSE'): continue
        if p.is_symlink() or p.resolve()!=p.absolute(): raise ValueError(name)
        source[name] = p
def package(label, files):
    dest = out/(label+'.zip')
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        archive=Path(tmp)/dest.name
        with ZipFile(archive,'w',ZIP_DEFLATED,compresslevel=9) as z:
            for name,p in sorted(files.items()):
                if p.is_symlink() or p.resolve()!=p.absolute(): raise ValueError(name)
                data=p.read_bytes()
                full=label+'/'+name
                audit(full,data)
                put(z,full,data)
            put(z,label+'/VERSION.txt',version+'\n')
        with ZipFile(archive) as z:
            if z.testzip() or len(set(i.orig_filename.casefold() for i in z.infolist())) != len(files)+1:
                raise ValueError('ZIP integrity: '+label)
            for i in z.infolist():
                if i.orig_filename!=i.filename or str(PurePosixPath(i.filename))!=i.filename: raise ValueError(i.filename)
            z.extractall(tmp)
            for name,p in files.items():
                if (Path(tmp)/label/name).read_bytes()!=p.read_bytes(): raise ValueError(name)
        archive.replace(dest)
    print(label,len(files)+1,hashlib.sha256(dest.read_bytes()).hexdigest())
shared = {n:p for n,p in source.items() if n in ('LICENSE','THIRD_PARTY_NOTICES.md')}
studio = {n[len(skill):]:p for n,p in source.items() if n.startswith(skill)}
kit = {n:p for n,p in source.items() if not n.startswith(('web/','.github/'))}
for n,p in source.items():
    if n.startswith('creator/'): kit[n[8:]]=p
    if n.startswith(skill+'scripts/') or n.startswith(skill+'examples/'): kit[n[len(skill):]]=p
dev = {**shared, **{'shijie-content-studio/'+n:p for n,p in studio.items()},
       **{n:p for n,p in kit.items() if n.startswith('templates/') or n.endswith('使用教程.md')}}
package('ShiJieMath-Source',source)
package('ShiJie-Creator-Kit',kit)
package('ShiJie-Dev-Resources',dev)
package('shijie-content-studio',studio)

