import {quantum} from './quantum.js'
import {atom} from './atom.js'
import {heat} from './heat.js'
import {sounds} from './sounds.js'
import {water} from './water.js'
import {sky} from './sky.js'
import {images} from './image-labs.js'
import {rays} from './rays.js'
import {magnetLab} from './magnet.js'
import {simple} from './simple.js'
import {charge} from './charge.js'
export const labs=[...simple,...charge,...magnetLab,...rays,...images,...sky,...water,...sounds,...heat,...atom,...quantum]
export const labById=new Map(labs.map(d=>[d.id,d]))
