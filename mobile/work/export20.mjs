// Reuse the full school export. Run after export19.mjs (npm run web).
import {readFileSync as file,writeFileSync as write,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='../outputs/TykLab-23/'
mkdirSync(dir,{recursive:true})
const html=file('../outputs/TykLab-19/ТыкЛаб-Школа.html','utf8')
const pilot=html.replace('<script>',()=>'<script>if(!location.hash)history.replaceState(null,"","#/?school=BY8-five");')
assert(pilot!==html)
write(dir+'ТыкЛаб-10.html',pilot)
write(dir+'TykLab-Optics-23.html',pilot.replace('school=BY8-five','school=BY8-optics'))
