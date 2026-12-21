// Convierte los horarios oficiales de la EMT de Málaga (GTFS) en dos archivos pequeños para la página.
// Uso: node generar.mjs <carpeta con los .txt> <carpeta de salida>
import fs from "node:fs";import readline from "node:readline";
const [,,I,O]=process.argv;
const row=l=>{if(!l.includes('"'))return l.split(",");const o=[];let c="",q=false;for(let i=0;i<l.length;i++){const x=l[i];if(q){if(x==='"'){if(l[i+1]==='"'){c+='"';i++}else q=false}else c+=x}else if(x==='"')q=true;else if(x===","){o.push(c);c=""}else c+=x}o.push(c);return o};
async function each(f,cb){const r=readline.createInterface({input:fs.createReadStream(`${I}/${f}`),crlfDelay:Infinity});let h;for await(const l of r){if(!l)continue;const a=row(l);if(!h){h=Object.fromEntries(a.map((x,i)=>[x.replace(/^\ufeff/,"").trim(),i]));continue}cb(a,h)}}
const R={},stops={},T=new Map(),sh={};let ver="";
await each("feed_info.txt",(a,h)=>{ver=a[h.feed_version]||""});
await each("routes.txt",(a,h)=>{R[a[h.route_id]]=[a[h.route_short_name],a[h.route_long_name]]});
await each("stops.txt",(a,h)=>{stops[a[h.stop_id]]=[a[h.stop_code]||a[h.stop_id],a[h.stop_name],+(+a[h.stop_lat]).toFixed(5),+(+a[h.stop_lon]).toFixed(5)]});
await each("trips.txt",(a,h)=>T.set(a[h.trip_id],{r:a[h.route_id],d:+a[h.direction_id]||0,h:a[h.trip_headsign],s:a[h.shape_id],p:-1}));
const P=[],key=new Map(),SI={},S=[];
const si=id=>{if(!(id in SI)){SI[id]=S.length;S.push(stops[id])}return SI[id]};
let cur=null,q=[];
const flush=()=>{const t=T.get(cur);if(!t||q.length<2)return;q.sort((x,y)=>x[0]-y[0]);if(q.some(x=>!stops[x[1]]))return;const k=[t.r,t.d,t.s,q.map(x=>x.join(":"))].join("|");let i=key.get(k);if(i===undefined){i=P.length;key.set(k,i);let c=0;const m=q.map((x,j)=>{if(j){const a=stops[q[j-1][1]],b=stops[x[1]];c+=Math.hypot((a[2]-b[2])*111320,(a[3]-b[3])*89250)*1.25}return Math.round(c)});P.push({r:t.r,d:t.d,h:t.h,s:q.map(x=>si(x[1])),q:q.map(x=>x[0]),m,g:t.s,n:0})}P[i].n++;t.p=i};
await each("stop_times.txt",(a,h)=>{const id=a[h.trip_id];if(id!==cur){flush();cur=id;q=[]}q.push([+a[h.stop_sequence],a[h.stop_id]])});flush();
if(P.length<40||S.length<500)throw new Error(`Datos incompletos: ${P.length} recorridos, ${S.length} paradas`);
await each("shapes.txt",(a,h)=>(sh[a[h.shape_id]]??=[]).push([+a[h.shape_pt_sequence],+a[h.shape_pt_lat],+a[h.shape_pt_lon]]));
const rdp=(p,e)=>{if(p.length<3)return p;const[a,b]=[p[0],p.at(-1)],X=(b[2]-a[2])*89250,Y=(b[1]-a[1])*111320,L=Math.hypot(X,Y);let m=0,k=0;for(let i=1;i<p.length-1;i++){const x=(p[i][2]-a[2])*89250,y=(p[i][1]-a[1])*111320,d=L?Math.abs(X*y-Y*x)/L:Math.hypot(x,y);if(d>m){m=d;k=i}}return m>e?[...rdp(p.slice(0,k+1),e).slice(0,-1),...rdp(p.slice(k),e)]:[a,b]};
const G={};for(const p of P)if(sh[p.g]&&!G[p.g]){const v=sh[p.g].sort((x,y)=>x[0]-y[0]);const k=v.length>>1;G[p.g]=[...rdp(v.slice(0,k+1),6).slice(0,-1),...rdp(v.slice(k),6)].flatMap(x=>[Math.round(x[1]*1e5),Math.round(x[2]*1e5)])}
const V={};for(const[id,t]of T){if(t.p<0)continue;const i=id.lastIndexOf("_"),b=id.slice(0,i),n=+id.slice(i+1);if(!Number.isInteger(n))continue;(V[b]??={})[n]=t.p}
const W={};for(const b in V){const n=Object.keys(V[b]).map(Number).sort((x,y)=>x-y),a=[];for(let i=n[0];i<=n.at(-1);i++)a.push(V[b][i]===undefined?"":V[b][i].toString(36));W[b]=n[0]+":"+a.join(" ")}
fs.mkdirSync(O,{recursive:true});fs.writeFileSync(`${O}/lineas.json`,JSON.stringify({v:ver,r:R,p:P,s:S,g:G}));fs.writeFileSync(`${O}/viajes.json`,JSON.stringify(W));
console.log(ver,P.length,"recorridos",S.length,"paradas",T.size,"viajes");
