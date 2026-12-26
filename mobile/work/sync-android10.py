from pathlib import Path
import shutil
root=Path(__file__).resolve().parent
src=root/'TykLab-iOS/Web'
dst=root/'TykLab-Android/Web'
shutil.copytree(src,dst,ignore=shutil.ignore_patterns('node_modules'),dirs_exist_ok=True)
# Preserve the line endings of the five generated files in the signed Android 19 package on all OSes.
for f in ['museum-client.js','museum-build.mjs','museum-mobile.css']:
 p=dst/f
 p.write_text(''.join(line for line in p.read_text(encoding='utf-8').splitlines(True) if 'onlineGuide' not in line),encoding='utf-8',newline='\r\n')
p=dst/'museum-host.js'
s=p.read_text(encoding='utf-8')
p.write_text(s[:s.index("  if(data.lab==='online'")]+s[s.index("  if(data.lab==='csv'"):],encoding='utf-8',newline='\r\n')
p=dst/'build.mjs'
p.write_text(p.read_text(encoding='utf-8').replace('../TykLab/Laboratory','../app/src/main/assets'),encoding='utf-8',newline='\r\n')
