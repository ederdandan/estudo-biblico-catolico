// uso: node scripts/ctx-dist.mjs "A|B" "C|D" ...  (friendly_id do OpenBible)
import {readFileSync} from 'fs';
const ob=readFileSync('scripts/vendor/contexto/openbible/ancient.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l));
const m=new Map(ob.map(x=>{const r=x.identifications?.[0]?.resolutions?.[0];const [lon,lat]=(r?.lonlat||'').split(',').map(Number);return [x.friendly_id,{lat,lon}]}));
const R=6371,rad=x=>x*Math.PI/180;
for(const p of process.argv.slice(2)){const [a,b]=p.split('|').map(s=>m.get(s));if(!a||!b){console.log(p,'??');continue}
const dLat=rad(b.lat-a.lat),dLon=rad(b.lon-a.lon);const h=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;console.log(p,(2*R*Math.asin(Math.sqrt(h))).toFixed(1).replace('.',','),'km')}
