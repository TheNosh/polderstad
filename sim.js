'use strict';
/* Polderstad – simulatie. Geen DOM in dit bestand, zodat het los te testen is. */
const N=128,NN=N*N,M=64,SEA=4,MAXH=24,V=N+1;
const ix=(x,y)=>y*N+x, inb=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
const cl=(v,a,b)=>v<a?a:v>b?b:v, rnd=Math.random, ri=n=>Math.floor(rnd()*n);
const DX=[0,1,0,-1],DY=[-1,0,1,0];
const ROAD=1,RAIL=2,WIRE=4,HWY=8,RAMP=16; // net-bits
const PIPE=1,SUB=2,TUN=4;                 // ondergrond-bits
const RUBBLE=1,FIRE=2,RADIO=3,FLOOD=4,RIOT=5,TOXIC=6;
const MND=['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'];
const ZN=['','Woongebied (licht)','Woongebied (dicht)','Winkels en kantoren (licht)','Winkels en kantoren (dicht)','Industrie (licht)','Industrie (dicht)','Zeehaven','Vliegveld','Militaire basis'];

/* n naam, s formaat, c prijs, y uitvindingsjaar, mw vermogen, up onderhoud/jaar, dep begrotingspost, pol vervuiling */
const T={
 coal:{n:'Kolencentrale',s:4,c:4000,mw:200,pol:90}, hydro:{n:'Waterkrachtcentrale',s:1,c:400,mw:20,pol:0},
 oil:{n:'Oliecentrale',s:4,c:6600,mw:220,pol:60}, gas:{n:'Gascentrale',s:4,c:2000,mw:50,pol:25,y:1950},
 nuke:{n:'Kerncentrale',s:4,c:15000,mw:500,pol:4,y:1955}, wind:{n:'Windmolen',s:1,c:100,mw:4,pol:0,y:1980},
 solar:{n:'Zonnecentrale',s:4,c:1300,mw:50,pol:0,y:1990}, micro:{n:'Microgolfcentrale',s:4,c:28000,mw:1600,pol:4,y:2020},
 fusion:{n:'Fusiecentrale',s:4,c:40000,mw:2500,pol:2,y:2050},
 pump:{n:'Waterpomp',s:1,c:100}, tower:{n:'Watertoren',s:2,c:250}, treat:{n:'Waterzuivering',s:2,c:500,y:1935}, desal:{n:'Ontziltingsinstallatie',s:3,c:1000,y:1990},
 bus:{n:'Busremise',s:2,c:250,y:1920,up:50,dep:'ov'}, rdep:{n:'Treinstation',s:2,c:500,up:50,dep:'ov'}, sdep:{n:'Metrostation',s:1,c:250,y:1910,up:25,dep:'ov'}, trans:{n:'Overstap metro–trein',s:1,c:250,y:1910,up:25,dep:'ov'},
 police:{n:'Politiebureau',s:3,c:500,up:100,dep:'politie'}, fire:{n:'Brandweerkazerne',s:3,c:500,up:100,dep:'brandweer'}, hosp:{n:'Ziekenhuis',s:3,c:500,up:100,dep:'zorg'}, prison:{n:'Gevangenis',s:4,c:3000,up:200,dep:'politie',y:1930},
 school:{n:'School',s:3,c:250,up:60,dep:'school'}, coll:{n:'Universiteit',s:4,c:1000,up:200,dep:'uni'}, lib:{n:'Bibliotheek',s:2,c:500,up:40,dep:'school'}, mus:{n:'Museum',s:3,c:1000,up:80,dep:'uni'},
 park:{n:'Klein park',s:1,c:20}, bigpark:{n:'Groot park',s:3,c:150}, zoo:{n:'Dierentuin',s:4,c:3000}, stad:{n:'Stadion',s:4,c:5000}, marina:{n:'Jachthaven',s:3,c:1000},
 mayor:{n:'Burgemeesterswoning',s:2,c:0,rew:2000}, hall:{n:'Stadhuis',s:3,c:0,rew:10000}, statue:{n:'Standbeeld',s:1,c:0,rew:30000}, dome:{n:'Kassenkoepel',s:4,c:0,rew:80000},
 arc1:{n:'Terrassentoren',s:4,c:100000,y:2000,arc:55000,pol:30}, arc2:{n:'Kasreus',s:4,c:120000,y:2050,arc:30000,pol:5}, arc3:{n:'Duistere Zuil',s:4,c:150000,y:2100,arc:45000,pol:60}, arc4:{n:'Sterrenschip',s:4,c:200000,y:2150,arc:65000,pol:0},
 mil:{n:'Legergebouw',s:1,c:0}, port:{n:'Zeehaven',s:1,c:0}, air:{n:'Vliegveld',s:1,c:0},
 R:{n:'Woningen'},C:{n:'Winkels en kantoren'},I:{n:'Industrie'}
};
const LIFE=50;
const CAP={R:[[8,16],[70,130],[200,480]],C:[[6,14],[60,120],[180,450]],I:[[10,16],[60,95],[150,270]]};
const NETT={road:{n:'Weg',c:10,b:ROAD},rail:{n:'Spoor',c:25,b:RAIL},wire:{n:'Hoogspanningslijn',c:2,b:WIRE},hwy:{n:'Snelweg',c:75,b:HWY,y:1930},ramp:{n:'Op- en afrit',c:25,b:RAMP,y:1930},pipe:{n:'Waterleiding',c:3,u:PIPE},sub:{n:'Metrolijn',c:100,u:SUB,y:1910},tunnel:{n:'Tunnel',c:150}};

/* sleutel, naam, groep, opbrengst(+)/kosten(-) per 1000 inwoners per jaar, uitleg */
const ORD=[
 ['btw','Lokale omzetbelasting 1%','Geld',22,'Extra inkomsten, minder winkels.'],['ink','Gemeentelijke inkomstenbelasting 1%','Geld',28,'Extra inkomsten, minder inwoners.'],['gok','Casino’s toestaan','Geld',18,'Extra inkomsten, meer misdaad.'],['park','Parkeerboetes','Geld',8,'Extra inkomsten, iets minder autoverkeer.'],
 ['lees','Leescampagne','Zorg en onderwijs',-6,'Verhoogt het opleidingsniveau.'],['drug','Drugspreventie','Zorg en onderwijs',-7,'Minder misdaad.'],['ehbo','EHBO-cursussen','Zorg en onderwijs',-5,'Hogere levensverwachting.'],['buurt','Buurtpreventie','Zorg en onderwijs',-8,'Minder misdaad.'],['klin','Gratis klinieken','Zorg en onderwijs',-9,'Hogere levensverwachting.'],['jeugd','Jeugdsport','Zorg en onderwijs',-7,'Gezonder en minder misdaad.'],
 ['vrijw','Vrijwillige brandweer','Veiligheid',-4,'Basisdekking tegen brand in de hele stad.'],['rook','Rookmelders verplicht','Veiligheid',-3,'Minder kans op brand.'],['verb','Rookverbod','Veiligheid',-3,'Hogere levensverwachting, iets minder winkels.'],
 ['toer','Toeristencampagne','Promotie',-11,'Meer vraag naar winkels en kantoren.'],['bedr','Bedrijvencampagne','Promotie',-11,'Meer vraag naar industrie.'],['mooi','Stadsverfraaiing','Promotie',-9,'Hogere grondwaarde.'],['kerm','Jaarlijkse kermis','Promotie',-6,'Meer winkels en tevreden inwoners.'],
 ['ener','Energiebesparing','Overig',-8,'15% minder stroomverbruik.'],['kern','Kernvrije zone','Overig',0,'Geen nieuwe kerncentrales, meer inwoners.'],['dakl','Daklozenopvang','Overig',-7,'Hogere grondwaarde, iets meer werkenden.'],['mili','Milieuregels','Overig',-9,'Minder vervuiling, iets minder industrie.']
];
/* naam, piekjaar, spreiding, vervuiling, gewenst opleidingsniveau */
const IND=[['Staal en mijnbouw',1910,45,1.7,70],['Textiel',1905,45,1.1,70],['Petrochemie',1955,45,1.9,85],['Voeding',1950,130,.7,75],['Bouw',1960,140,.8,75],['Autofabrieken',1960,45,1.3,85],['Luchtvaart',1990,50,.9,110],['Financiën',2010,70,.1,110],['Media',2020,60,.1,110],['Elektronica',2030,60,.4,120],['Toerisme',2040,80,.1,90]];
const NB=['Veenhaven','Oosterkade','Dijkstede','Klinkerrecht'];

let G=null;
const D={pw:new Uint8Array(NN),wt:new Uint8Array(NN),tr:new Float32Array(NN),near:new Uint8Array(NN),nr:new Uint8Array(NN),
 pol:new Float32Array(M*M),lv:new Float32Array(M*M),cri:new Float32Array(M*M),pc:new Float32Array(M*M),fc:new Float32Array(M*M),den:new Float32Array(M*M),mwS:0,mwD:0,waS:0,waD:0,netDirty:true};
const mi=i=>((i/N>>1)*M)+((i%N)>>1);
const hook={msg(){},news(){},snd(){},change(){},event(){}};

function blank(){return{ver:1,name:'Polderstad',year:1900,month:0,day:0,startYear:1900,money:20000,diff:0,hv:new Uint8Array(V*V),wat:new Uint8Array(NN),tree:new Uint8Array(NN),zone:new Uint8Array(NN),net:new Uint8Array(NN),und:new Uint8Array(NN),bld:new Uint16Array(NN),fx:new Uint8Array(NN),fxt:new Uint8Array(NN),B:[null],signs:{},dem:[.6,.2,.6],econ:0,
 tax:[7,7,7],fund:{politie:100,brandweer:100,zorg:100,school:100,uni:100,weg:100,ov:100},ord:{},bonds:[],indTax:IND.map(()=>0),indShare:IND.map(()=>1/IND.length),
 cen:{r:0,c:0,i:0,n:{}},eq:70,le:58,hist:[],news:[],seenInv:{},rewSeen:{},used:{},ents:[],units:[],dis:true,autoB:true,nb:NB.map((n,k)=>({n,p:3000+k*1700+ri(2000)})),conn:[0,0,0,0],act:[],scen:null,appr:60,cash:{}, mil:0,emerg:0,last:{}}}

/* ---------- terrein ---------- */
function mul(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function genTerrain(o){
 const R=mul(o.seed),h=new Float32Array(V*V);let amp=1,tot=0;
 for(let f=4;f<=32;f*=2){const g=[];for(let i=0;i<(f+2)*(f+2);i++)g.push(R());
  for(let y=0;y<V;y++)for(let x=0;x<V;x++){const u=x/V*f,v=y/V*f,a=u|0,b=v|0;let p=u-a,q=v-b;p=p*p*(3-2*p);q=q*q*(3-2*q);const k=b*(f+2)+a;
   h[y*V+x]+=amp*((g[k]*(1-p)+g[k+1]*p)*(1-q)+(g[k+f+2]*(1-p)+g[k+f+3]*p)*q)}
  tot+=amp;amp*=.45}
 const s=[...h].sort((a,b)=>a-b),wl=s[Math.floor(s.length*cl(o.water*.5,0,.6))]||0,rp=R()*6,rx=.3+R()*.4;
 for(let y=0;y<V;y++)for(let x=0;x<V;x++){const k=y*V+x;let e=(h[k]-wl)/tot*o.hills*34;
  e=e>0?SEA+Math.max(0,e-.6):SEA+Math.max(-3,e*1.5-.5);
  if(o.river){const c=N*rx+Math.sin(y/19+rp)*11+Math.sin(y/7+rp)*2,d=Math.abs(x-c);if(d<3.6)e=Math.min(e,SEA-1-(d<2?1:0));else if(d<13)e=Math.min(e,SEA+(d-3.6)*.7)}
  if(o.coast){const c=N*.83+Math.sin(x/16+rp)*6+Math.sin(x/5)*1.5,d=c-y;if(d<0)e=SEA-2;else if(d<12)e=Math.min(e,SEA+d*.6)}
  G.hv[k]=cl(Math.round(e),0,MAXH)}
 relax(G.hv);sea();
 const tr=[];for(let i=0;i<300;i++)tr.push(R());
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=ix(x,y),a=x/9,b=y/9,p=a%1,q=b%1,k=(b|0)*16+(a|0),t=(tr[k]*(1-p)+tr[k+1]*p)*(1-q)+(tr[k+16]*(1-p)+tr[k+17]*p)*q;
  if(!G.wat[i]&&t*.75+R()*.35<o.trees*.95)G.tree[i]=1+ri(3)}
 // beek vanaf de hoogste top, met watervallen
 if(o.hills>.25)for(let n=0;n<2;n++){let bx=0,by=0,bh=0;for(let t=0;t<500;t++){const x=4+(R()*(N-8)|0),y=4+(R()*(N-8)|0),z=lo(ix(x,y));if(z>bh){bh=z;bx=x;by=y}}
  let x=bx,y=by;for(let t=0;t<160&&inb(x,y);t++){const i=ix(x,y);if(G.wat[i]===1)break;G.wat[i]=2;G.tree[i]=0;let best=-1,bz=1e9;for(let d=0;d<4;d++){const X=x+DX[d],Y=y+DY[d];if(!inb(X,Y)||G.wat[ix(X,Y)]===2)continue;const c=cor(ix(X,Y)),z=c[0]+c[1]+c[2]+c[3]+R()*1.2;if(z<bz){bz=z;best=d}}if(best<0)break;x+=DX[best];y+=DY[best]}}
}
function relax(h){for(let p=0;p<2;p++){for(let y=0;y<V;y++)for(let x=0;x<V;x++){const k=y*V+x;if(x)h[k]=Math.min(h[k],h[k-1]+1);if(y)h[k]=Math.min(h[k],h[k-V]+1)}for(let y=V-1;y>=0;y--)for(let x=V-1;x>=0;x--){const k=y*V+x;if(x<V-1)h[k]=Math.min(h[k],h[k+1]+1);if(y<V-1)h[k]=Math.min(h[k],h[k+V]+1)}}}
const cor=i=>{const k=(i/N|0)*V+i%N,h=G.hv;return[h[k],h[k+1],h[k+V+1],h[k+V]]};
const lo=i=>Math.min(...cor(i)),hi=i=>Math.max(...cor(i));
const flat=i=>{const c=cor(i);return Math.max(SEA,...c)===Math.max(SEA,Math.min(...c))};
function seaT(i){const a=lo(i),b=hi(i);if(b<=SEA&&a<SEA){G.wat[i]=1;G.tree[i]=0;G.zone[i]=0}else if(G.wat[i]===1)G.wat[i]=0}
function sea(){for(let i=0;i<NN;i++)seaT(i)}
/* zet hoekpunten; geeft lijst van gewijzigde hoeken of null als er bebouwing in de weg staat */
function setCorners(list){ // [[k,h],...]
 const h=G.hv,ch=new Map(),q=[];for(const[k,v]of list){const w=cl(v,0,MAXH);if(h[k]!==w){ch.set(k,w);q.push(k)}else ch.set(k,w)}
 const fixed=new Set(list.map(a=>a[0]));q.push(...fixed);
 for(let p=0;p<q.length&&p<60000;p++){const k=q[p],v=ch.get(k),x=k%V,y=k/V|0;for(let d=0;d<4;d++){const X=x+DX[d],Y=y+DY[d];if(X<0||Y<0||X>=V||Y>=V)continue;const j=Y*V+X,c=ch.has(j)?ch.get(j):h[j];if(fixed.has(j))continue;if(c>v+1){ch.set(j,v+1);q.push(j)}else if(c<v-1){ch.set(j,v-1);q.push(j)}}}
 const tiles=new Set();for(const[k,v]of ch){if(h[k]===v)continue;const x=k%V,y=k/V|0;for(let a=-1;a<1;a++)for(let b=-1;b<1;b++)if(inb(x+a,y+b))tiles.add(ix(x+a,y+b))}
 for(const i of tiles)if(G.bld[i]||G.net[i]||(G.und[i]&TUN))return null;
 return{ch,tiles}}
function doCorners(r){for(const[k,v]of r.ch)G.hv[k]=v;for(const i of r.tiles){seaT(i);if(G.wat[i])G.tree[i]=0}}
const nearWater=(x,y,s)=>{for(let a=-1;a<=s;a++)for(let b=-1;b<=s;b++)if(inb(x+a,y+b)&&G.wat[ix(x+a,y+b)])return true;return false};

/* ---------- gebouwen ---------- */
function addB(t,x,y,s,o){let id=G.B.indexOf(null,1);if(id<0){id=G.B.length}const b=Object.assign({id,t,x,y,s,v:ri(1e6),w:0,p:0,age:0,ab:0,bad:0,acc:.6,pw:0,wtr:0,con:0,z:0},o);G.B[id]=b;let z=0;
 for(let a=0;a<s;a++)for(let c=0;c<s;c++){const i=ix(x+a,y+c);G.bld[i]=id;G.tree[i]=0;if(G.fx[i]===RUBBLE)G.fx[i]=0;z=Math.max(z,hi(i),SEA)}b.z=z;return b}
function remB(b,rub){for(let a=0;a<b.s;a++)for(let c=0;c<b.s;c++){const i=ix(b.x+a,b.y+c);G.bld[i]=0;if(rub){G.fx[i]=rub===true?RUBBLE:rub}}G.B[b.id]=null}
const isZ=t=>t==='R'||t==='C'||t==='I';
const jobsOf=b=>b.p;
const known=o=>!o.y||G.year>=o.y;
function freeT(i,t){if(G.bld[i]||(G.net[i])||G.fx[i]===RADIO||G.fx[i]===FIRE||G.fx[i]===FLOOD)return false;if(t==='hydro')return G.wat[i]===2&&!flat(i);return !G.wat[i]}

/* ---------- gereedschap: berekent tegels en kosten; go=true voert uit ---------- */
function lineT(x0,y0,x1,y1){const r=[],ax=Math.abs(x1-x0),ay=Math.abs(y1-y0),sx=Math.sign(x1-x0),sy=Math.sign(y1-y0);let x=x0,y=y0;r.push([x,y]);if(ax>=ay){while(x!==x1){x+=sx;r.push([x,y])}while(y!==y1){y+=sy;r.push([x,y])}}else{while(y!==y1){y+=sy;r.push([x,y])}while(x!==x1){x+=sx;r.push([x,y])}}return r}
function act(tool,x0,y0,x1,y1,go){
 const out={cost:0,tiles:[],ok:0,msg:''},pay=c=>{out.cost+=c;if(go)G.money-=c};
 const rect=f=>{const a=Math.min(x0,x1),b=Math.max(x0,x1),c=Math.min(y0,y1),d=Math.max(y0,y1);for(let y=c;y<=d;y++)for(let x=a;x<=b;x++)if(inb(x,y))f(ix(x,y),x,y)};
 const mark=(i,ok)=>{out.tiles.push([i,ok]);if(ok)out.ok++};
 const can=c=>out.msg?false:(go?G.money:G.money-out.cost)>=c||(out.msg='Niet genoeg geld.',false);
 if(T[tool]&&!isZ(tool)){const d=T[tool],s=d.s,x=s>2?x1-1:x1,y=s>2?y1-1:y1;let ok=true;
  if(!known(d)){out.msg=d.n+' is pas vanaf '+d.y+' beschikbaar.';ok=false}
  if(tool==='nuke'&&G.ord.kern){out.msg='De kernvrije zone verbiedt kerncentrales.';ok=false}
  if(d.rew&&G.used[tool]){out.msg='Deze beloning heb je al geplaatst.';ok=false}else if(d.rew&&G.cen.r<d.rew){out.msg='Beschikbaar vanaf '+d.rew.toLocaleString('nl-NL')+' inwoners.';ok=false}
  for(let b=0;b<s;b++)for(let a=0;a<s;a++){if(!inb(x+a,y+b)){ok=false;continue}const i=ix(x+a,y+b),f=freeT(i,tool);if(!f){ok=false;if(!out.msg)out.msg=tool==='hydro'?'Zet een waterkrachtcentrale op een waterval (water op een helling).':'Hier is geen plaats.'}out.tiles.push([i,f])}
  if(ok&&(tool==='marina'||tool==='desal')&&!nearWater(x,y,s)){ok=false;out.msg='Dit moet aan het water liggen.'}
  if(ok&&!can(d.c))ok=false;
  if(!ok)for(const t of out.tiles)t[1]=false;else out.ok=1;out.cost=d.c;
  if(go&&ok){G.money-=d.c;for(const[i]of out.tiles){G.zone[i]=0}addB(tool,x,y,s);if(d.rew)G.used[tool]=1;D.netDirty=true;recalc()}
  return out}
 if(tool==='doze'){const done=new Set();rect(i=>{const b=G.B[G.bld[i]];if(b){if(done.has(b.id)){out.tiles.push([i,true]);return}if(!can(b.s*b.s))return;done.add(b.id);pay(b.s*b.s);mark(i,true);if(go)remB(b,false)}
   else if(G.net[i]||G.tree[i]||[RUBBLE,TOXIC].includes(G.fx[i])){if(!can(1))return;pay(1);mark(i,true);if(go){if(G.net[i]&ROAD&&G.und[i]&TUN)killTunnel(i);G.net[i]=0;G.tree[i]=0;if(G.fx[i]!==FIRE)G.fx[i]=0}}else out.tiles.push([i,true])});if(go){D.netDirty=true;recalc()}return out}
 if(tool==='dezone'){rect(i=>{if(G.zone[i]&&G.zone[i]<9){if(!can(1))return;pay(1);mark(i,true);if(go){const b=G.B[G.bld[i]];if(b)remB(b,false);G.zone[i]=0}}else out.tiles.push([i,true])});return out}
 if(tool==='undoze'){rect(i=>{if(G.und[i]&3){if(!can(2))return;pay(2);mark(i,true);if(go)G.und[i]&=TUN}else out.tiles.push([i,true])});if(go)recalc();return out}
 if(tool==='tree'){rect(i=>{if(!G.bld[i]&&!G.net[i]&&!G.wat[i]&&G.tree[i]<4&&!G.fx[i]){if(!can(3))return;pay(3);mark(i,true);if(go)G.tree[i]++}else out.tiles.push([i,false])});return out}
 if(tool==='water'){rect(i=>{if(!G.bld[i]&&!G.net[i]&&!G.wat[i]&&!G.fx[i]){if(!can(100))return;pay(100);mark(i,true);if(go){G.wat[i]=2;G.tree[i]=0;G.zone[i]=0}}else out.tiles.push([i,false])});return out}
 if(tool==='unwater'){rect(i=>{if(!G.bld[i]&&!G.net[i]&&G.wat[i]===2){if(!can(50))return;pay(50);mark(i,true);if(go)G.wat[i]=0}else out.tiles.push([i,false])});return out}
 if(tool==='raise'||tool==='lower'){const i=ix(x1,y1),c=cor(i),k=y1*V+x1,ks=[k,k+1,k+V+1,k+V],a=Math.min(...c),b=Math.max(...c),t=tool==='raise'?(a===b?a+1:b):(a===b?a-1:a);const r=t<0||t>MAXH?null:setCorners(ks.map(k=>[k,t]));mark(i,!!r);if(!r){out.msg='Er staat iets in de weg.';out.ok=0;return out}const c2=25*Math.max(1,Math.round(r.tiles.size/9));if(can(c2)){pay(c2);if(go)doCorners(r)}return out}
 if(tool==='level'){const t=Math.max(SEA,lo(ix(x0,y0))),ks=new Map();rect((i,x,y)=>{const k=y*V+x;for(const j of[k,k+1,k+V+1,k+V])ks.set(j,t);out.tiles.push([i,true])});const r=setCorners([...ks]);if(!r){out.msg='Er staat bebouwing in de weg.';for(const t of out.tiles)t[1]=false;return out}const c2=Math.max(0,Math.round(r.tiles.size*12));if(can(c2)){pay(c2);out.ok=r.tiles.size;if(go)doCorners(r)}return out}
 if(tool[0]==='z'){const z=+tool[1],pr=[0,5,10,5,10,5,10,15,25][z];rect(i=>{if(!G.bld[i]&&!G.wat[i]&&!(G.net[i]&~WIRE)&&G.fx[i]!==RADIO&&G.zone[i]!==z&&G.zone[i]<9){if(!can(pr))return;pay(pr);mark(i,true);if(go){G.zone[i]=z;if(z>6)G.tree[i]=0}}else out.tiles.push([i,G.zone[i]===z])});if(go)recalc();return out}
 if(tool==='tunnel'){if(!known({y:0}))return out;let L=lineT(x0,y0,x1,y1);if(L.some(p=>p[0]!==x0)&&L.some(p=>p[1]!==y0)){L=Math.abs(x1-x0)>=Math.abs(y1-y0)?L.filter(p=>p[1]===y0):L.filter(p=>p[0]===x0)}
  const e=[L[0],L[L.length-1]].map(p=>ix(...p)),z=Math.max(lo(e[0]),lo(e[1])),mid=L.slice(1,-1).map(p=>ix(...p));let ok=L.length>2&&e.every(i=>!G.bld[i]&&!G.wat[i])&&mid.every(i=>lo(i)>=z&&!(G.und[i]&TUN))&&mid.some(i=>hi(i)>z);
  for(const p of L)out.tiles.push([ix(...p),ok]);if(!ok){out.msg='Sleep een rechte lijn dwars door een heuvel; beide uiteinden moeten lager liggen dan het midden.';return out}
  const c=L.length*150;if(can(c)){pay(c);out.ok=L.length;if(go){for(const p of L)G.und[ix(...p)]|=TUN;for(const i of e){G.net[i]|=ROAD;G.tree[i]=0;G.zone[i]=0}D.netDirty=true;recalc()}}return out}
 const nt=NETT[tool];if(nt){if(!known(nt)){out.msg=nt.n+' is pas vanaf '+nt.y+' beschikbaar.';return out}
  for(const[x,y]of lineT(x0,y0,x1,y1)){const i=ix(x,y);
   if(nt.u){if(G.und[i]&nt.u){mark(i,true);continue}const w=G.wat[i]?3:1;if(!can(nt.c*w))break;pay(nt.c*w);mark(i,true);if(go)G.und[i]|=nt.u;continue}
   const n=G.net[i];if(n&nt.b){mark(i,true);continue}
   let ok=!G.bld[i]&&G.fx[i]!==RADIO&&G.fx[i]!==FIRE;if(nt.b===RAMP)ok=ok&&!(n&(RAIL|HWY))&&!G.wat[i];if(n&RAMP&&nt.b!==WIRE)ok=false;if(nt.b===HWY&&G.wat[i]===0&&false)ok=false;
   if((n&(RAIL|ROAD))===(RAIL|ROAD)&&nt.b===HWY)ok=false;
   if(!ok){mark(i,false);continue}const c=nt.c*(G.wat[i]?4:1);if(!can(c))break;pay(c);mark(i,true);
   if(go){G.net[i]|=nt.b;if(nt.b===RAMP)G.net[i]&=~ROAD;G.tree[i]=0;if(nt.b!==WIRE)G.zone[i]=0;if(G.fx[i]===RUBBLE)G.fx[i]=0}}
  if(go){D.netDirty=true;recalc()}return out}
 if(tool==='dpol'||tool==='dfire'||tool==='dmil'){const k={dpol:0,dfire:1,dmil:2}[tool],n=G.cen.n||{},max=[Math.max(n.police||0,0),Math.max(n.fire||0,0),G.mil===2?4:0][k],i=ix(x1,y1);if(!max){out.msg=['Je hebt geen politiebureau.','Je hebt geen brandweerkazerne.','Je hebt geen militaire basis.'][k];out.tiles.push([i,false]);return out}mark(i,true);if(go){const u=G.units.filter(u=>u.k===k);if(u.length>=max)G.units.splice(G.units.indexOf(u[0]),1);G.units.push({k,x:x1,y:y1,t:0})}return out}
 return out}
function killTunnel(i){const x=i%N,y=i/N|0;for(let d=0;d<4;d++){let X=x+DX[d],Y=y+DY[d];const L=[];while(inb(X,Y)&&G.und[ix(X,Y)]&TUN){L.push(ix(X,Y));if(G.net[ix(X,Y)]&ROAD)break;X+=DX[d];Y+=DY[d]}for(const j of L)G.und[j]&=~TUN}G.und[i]&=~TUN}

/* ---------- stroom en water ---------- */
const useMW=b=>(isZ(b.t)?.04*b.s*b.s+b.p/190:T[b.t].mw?0:T[b.t].arc?b.p/260:.25*b.s*b.s)*(G.ord.ener?.85:1);
const Q=new Int32Array(NN),seen=new Int32Array(NN);let stamp=1;
const cond=i=>G.net[i]&WIRE||G.bld[i]||G.zone[i];
function calcPower(){const pw=D.pw;pw.fill(0);D.mwS=0;D.mwD=0;for(const b of G.B)if(b){b.pw=0;if(!T[b.t].mw)D.mwD+=useMW(b)}
 stamp++;const wf=.6+.4*Math.sin(G.month+G.year);
 const cs=[0,0,0,0];
 for(const p of G.B){if(!p||!T[p.t].mw||seen[ix(p.x,p.y)]===stamp)continue;let h=0,t=0,sup=0;const got=new Set();const st=ix(p.x,p.y);seen[st]=stamp;Q[t++]=st;
  while(h<t){const i=Q[h++],b=G.bld[i];if(b&&!got.has(b)){got.add(b);const m=T[G.B[b].t].mw;if(m)sup+=G.B[b].t==='wind'?m*(.6+.4*wf)*(1+(G.B[b].z-SEA)*.05):m}
   const x=i%N,y=i/N|0;for(let d=0;d<4;d++){for(let k=1;k<=2;k++){const X=x+DX[d]*k,Y=y+DY[d]*k;if(!inb(X,Y))break;const j=ix(X,Y);if(cond(j)){if(seen[j]!==stamp){seen[j]=stamp;Q[t++]=j}break}if(!(G.net[j]&(ROAD|RAIL)))break}}}
  D.mwS+=sup;let use=0;const on=new Set();for(let k=0;k<t;k++){const i=Q[k],b=G.B[G.bld[i]];if(b){if(!on.has(b.id)){const u=useMW(b);if(use+u>sup&&u>0)continue;use+=u;on.add(b.id);b.pw=1}pw[i]=1}else if(use<sup)pw[i]=1}}}
function calcWater(){const wt=D.wt;wt.fill(0);D.waS=0;D.waD=0;for(const b of G.B)if(b){b.wtr=0;if(isZ(b.t)||T[b.t].arc)D.waD+=b.p}
 stamp++;for(const p of G.B){if(!p||!['pump','tower','desal'].includes(p.t))continue;const st=[];for(let a=-1;a<=p.s;a++)for(let c=-1;c<=p.s;c++){const X=p.x+a,Y=p.y+c;if((a<0||a>=p.s)&&(c<0||c>=p.s))continue;if(inb(X,Y)&&G.und[ix(X,Y)]&PIPE)st.push(ix(X,Y))}
  if(!st.length||seen[st[0]]===stamp)continue;let h=0,t=0,sup=0;const got=new Set();for(const i of st)if(seen[i]!==stamp){seen[i]=stamp;Q[t++]=i}
  while(h<t){const i=Q[h++],x=i%N,y=i/N|0;for(let d=-1;d<4;d++){const X=d<0?x:x+DX[d],Y=d<0?y:y+DY[d];if(!inb(X,Y))continue;const j=ix(X,Y),b=G.B[G.bld[j]];
    if(b&&!got.has(b.id)&&(b.t==='pump'||b.t==='tower'||b.t==='desal')){got.add(b.id);if(b.t==='tower')sup+=2500;else if(b.pw){if(b.t==='desal')sup+=20000;else sup+=nearWater(b.x,b.y,1)?9000:4000}}
    if(d>=0&&G.und[j]&PIPE&&seen[j]!==stamp){seen[j]=stamp;Q[t++]=j}}}
  D.waS+=sup;let use=0;const on=new Set();if(sup)out:for(let k=0;k<t;k++){const i=Q[k],x=i%N,y=i/N|0;for(let a=-3;a<=3;a++)for(let c=-3;c<=3;c++){const X=x+a,Y=y+c;if(!inb(X,Y))continue;const j=ix(X,Y);if(wt[j])continue;const b=G.B[G.bld[j]];if(b&&!on.has(b.id)){if(use+b.p>sup)break out;use+=b.p;on.add(b.id);b.wtr=1}wt[j]=1}}}}
/* bereikbaarheid: afstand (max 3) tot weg of station */
function calcNear(){D.netDirty=false;const nr=D.nr,near=D.near;nr.fill(0);near.fill(0);
 const spread=(x,y,s)=>{for(let a=-3;a<s+3;a++)for(let b=-3;b<s+3;b++)if(inb(x+a,y+b))nr[ix(x+a,y+b)]=1};
 for(let i=0;i<NN;i++)if(G.net[i]&(ROAD|RAMP))spread(i%N,i/N|0,1);
 for(const b of G.B)if(b){if(['rdep','sdep','trans','bus'].includes(b.t))spread(b.x,b.y,b.s);const k=b.t==='R'?1:b.t==='C'?2:b.t==='I'||b.t==='port'||b.t==='air'?4:T[b.t].arc?7:0;if(k&&!b.ab)for(let a=-3;a<b.s+3;a++)for(let c=-3;c<b.s+3;c++)if(inb(b.x+a,b.y+c))near[ix(b.x+a,b.y+c)]|=k}
 G.conn=[0,0,0,0];for(let k=0;k<N;k++){[ix(k,0),ix(N-1,k),ix(k,N-1),ix(0,k)].forEach((i,s)=>{G.conn[s]|=G.net[i]&(ROAD|RAIL|HWY|WIRE)})}}

/* ---------- verkeer: kortste route over weg, spoor, metro en snelweg ---------- */
const vis=new Int32Array(4*NN),par=new Int32Array(4*NN);let vs=1;const bk=[];for(let i=0;i<8;i++)bk.push([]);
const stTile=(i,k)=>{const b=G.B[G.bld[i]];if(!b)return false;return k===1?(b.t==='rdep'||b.t==='trans'):k===2?(b.t==='sdep'||b.t==='trans'):(b.t==='rdep'||b.t==='sdep'||b.t==='trans'||b.t==='bus')};
function trip(b){const want=b.t==='R'?(rnd()<.5?2:4):1;vs++;for(const q of bk)q.length=0;let n=0;
 for(let a=-3;a<b.s+3;a++)for(let c=-3;c<b.s+3;c++){const X=b.x+a,Y=b.y+c;if(!inb(X,Y))continue;const i=ix(X,Y);if((G.net[i]&(ROAD|RAMP))||(G.bld[i]&&stTile(i,0))){vis[i]=vs;par[i]=-1;bk[0].push(i);n++}}
 if(!n)return false;let best=-1,cost=0,empty=0;
 const push=(k,c,from)=>{if(vis[k]!==vs){vis[k]=vs;par[k]=from;bk[(cost+c)&7].push(k)}};
 for(cost=0;cost<110&&empty<8;cost++){const q=bk[cost&7];if(!q.length){empty++;continue}empty=0;
  for(let p=0;p<q.length;p++){const k=q[p],m=k/NN|0,i=k%NN,x=i%N,y=i/N|0;
   if(m===0&&D.near[i]&want&&cost>3){best=k;if(rnd()<.25){cost=999;break}}
   for(let d=0;d<4;d++){const X=x+DX[d],Y=y+DY[d];if(!inb(X,Y)){if(m!==2&&rnd()<.02&&want!==1){best=k}continue}const j=ix(X,Y),nj=G.net[j];
    if(m===0){if(((nj&(ROAD|RAMP))&&(!(G.und[j]&TUN)||!(G.und[i]&TUN)||true))||(G.und[i]&TUN&&G.und[j]&TUN)||(G.bld[j]&&stTile(j,0)))push(j,D.tr[j]>150?5:3,k);
     if(G.bld[i]&&stTile(i,1)&&nj&RAIL)push(NN+j,1,k);if(G.bld[i]&&stTile(i,2)&&G.und[j]&SUB)push(2*NN+j,1,k);if(G.net[i]&RAMP&&nj&HWY)push(3*NN+j,1,k)}
    else if(m===1){if(nj&RAIL)push(NN+j,1,k);if(G.bld[j]&&stTile(j,1))push(j,3,k)}
    else if(m===2){if(G.und[j]&SUB)push(2*NN+j,1,k);if(G.bld[j]&&stTile(j,2))push(j,3,k)}
    else{if(nj&HWY)push(3*NN+j,1,k);if(nj&RAMP)push(j,2,k)}}}
  q.length=0}
 if(best<0)return false;
 const nb=(G.cen.n||{}).bus||0,ld=(.7+b.p*.035)*(1-Math.min(.4,nb*.05*G.fund.ov/100))*(G.ord.park?.93:1);let k=best,s=0;while(k>=0&&s++<400){const m=k/NN|0,i=k%NN;if(m===0)D.tr[i]=Math.min(255,D.tr[i]+ld);else if(m===3)D.tr[i]=Math.min(255,D.tr[i]+ld*.35);else G.ride=(G.ride||0)+1;k=par[k]}
 return true}

/* ---------- kaarten: vervuiling, grondwaarde, misdaad, dekking ---------- */
const tmp=new Float32Array(M*M);
function blur(a,n){for(let p=0;p<n;p++){for(let y=0;y<M;y++)for(let x=0;x<M;x++){const k=y*M+x;let s=a[k]*2,c=2;if(x){s+=a[k-1];c++}if(x<M-1){s+=a[k+1];c++}if(y){s+=a[k-M];c++}if(y<M-1){s+=a[k+M];c++}tmp[k]=s/c}a.set(tmp)}}
function cone(a,b,r,v){const cx=b.x+b.s/2,cy=b.y+b.s/2;for(let y=Math.max(0,(cy-r)>>1);y<=Math.min(M-1,(cy+r)>>1);y++)for(let x=Math.max(0,(cx-r)>>1);x<=Math.min(M-1,(cx+r)>>1);x++){const d=Math.hypot(x*2+1-cx,y*2+1-cy);if(d<r)a[y*M+x]=Math.min(1,a[y*M+x]+v*Math.min(1,1.5*(1-d/r)))}}
function calcMaps(){const{pol,lv,cri,pc,fc,den}=D,o=G.ord,P=new Float32Array(M*M),L=new Float32Array(M*M).fill(62);
 pc.fill(o.buurt?.08:0);fc.fill(o.vrijw?.18:0);den.fill(0);
 let ip=0,iw=0;IND.forEach((d,k)=>{ip+=G.indShare[k]*d[3]});ip=ip||1;
 for(let i=0;i<NN;i++){const m=mi(i);if(G.tree[i])L[m]+=2.5;if(G.wat[i])L[m]+=7;P[m]+=D.tr[i]*.05;if(G.fx[i]===RADIO){P[m]+=60;L[m]-=20}else if(G.fx[i]===RUBBLE)L[m]-=4;else if(G.fx[i]===TOXIC)P[m]+=90;if(i%2===0&&(i/N|0)%2===0)L[m]+=Math.max(0,lo(i)-SEA)*2}
 for(const b of G.B){if(!b)continue;const m=mi(ix(b.x+(b.s>>1),b.y+(b.s>>1))),t=T[b.t];
  den[m]+=b.p;if(b.t==='I')P[m]+=(b.p*.16+4)*ip;else if(t.pol)P[m]+=t.pol*2.2;if(b.t==='port')P[m]+=8;if(b.t==='air')P[m]+=10;if(b.ab)L[m]-=8;
  if(b.t==='police'&&b.pw)cone(pc,b,17,G.fund.politie/100);if(b.t==='fire'&&b.pw)cone(fc,b,17,G.fund.brandweer/100);
  const g={park:9,bigpark:34,zoo:40,stad:30,marina:45,lib:15,mus:28,coll:25,school:8,mayor:25,hall:40,statue:18,dome:60,hosp:8,prison:-60,rdep:10,sdep:12,trans:12}[b.t];if(g)L[m]+=g}
 const tn=(G.cen.n||{}).treat||0,pf=(o.mili?.75:1)*(1-Math.min(.25,tn*.05));blur(P,3);blur(L,3);blur(den,1);
 const un=G.unemp||0,pr=Math.min(.3,((G.cen.n||{}).prison||0)*.15);
 for(let k=0;k<M*M;k++){pol[k]=cl(pol[k]*.4+P[k]*pf*.6,0,255);const c=den[k]*.16+Math.max(0,90-lv[k])*.35*(den[k]>3?1:0)+un*60*(den[k]>3?1:0)+(o.gok&&den[k]>3?14:0);
  cri[k]=cl(cri[k]*.5+.5*(c*(1-pc[k]*(.8+pr*.5))*(o.drug?.85:1)*(o.jeugd?.92:1)*(1-pr*.5)),0,255);
  lv[k]=cl(lv[k]*.6+.4*(L[k]+Math.min(50,den[k]*.05)-pol[k]*.45-cri[k]*.3+(o.mooi?10:0)+(o.dakl?5:0)+(G.eq-80)*.15),0,255)}}

/* ---------- groei ---------- */
const zcat=z=>z<3?'R':z<5?'C':'I';
function score(cat,m){const d=G.dem[cat==='R'?0:cat==='C'?1:2],lv=D.lv[m];return cat==='R'?d+(lv-65)/260-D.pol[m]/190-D.cri[m]/260:cat==='C'?d+(lv-65)/260-D.cri[m]/300:d-D.cri[m]/420+.03}
function fits(x,y,s,z){for(let a=0;a<s;a++)for(let c=0;c<s;c++){if(!inb(x+a,y+c))return false;const i=ix(x+a,y+c);if(G.zone[i]!==z||G.net[i]||G.wat[i]||(G.fx[i]&&G.fx[i]!==RUBBLE))return false;const b=G.B[G.bld[i]];if(b&&(b.s>=s||b.x<x||b.y<y||b.x+b.s>x+s||b.y+b.s>y+s))return false}return true}
function clearZ(x,y,s){for(let a=0;a<s;a++)for(let c=0;c<s;c++){const b=G.B[G.bld[ix(x+a,y+c)]];if(b)remB(b)}}
const capOf=b=>CAP[b.t][b.s-1][b.d]*(.85+b.w*.15);
function growTile(i){const z=G.zone[i];if(!z)return;const b=G.B[G.bld[i]],x=i%N,y=i/N|0;if(b&&(b.x!==x||b.y!==y))return;
 if(z>6){if(z===9)return;if(!b){if(G.wat[i]||G.net[i]||G.fx[i]||!D.pw[i]||!D.nr[i]||rnd()>.12)return;let n=0;for(let a=-2;a<3;a++)for(let c=-2;c<3;c++)if(inb(x+a,y+c)&&G.zone[ix(x+a,y+c)]===z)n++;if(n<9)return;if(z===7){let w=false;for(let a=-9;a<10&&!w;a++)for(let c=-9;c<10;c++)if(inb(x+a,y+c)&&G.wat[ix(x+a,y+c)]===1){w=true;break}if(!w)return}
   addB(z===7?'port':'air',x,y,1,{v:z===7?(nearWater(x,y,1)?0:1+ri(3)):(y%3===0?0:1+ri(4)),p:5})}return}
 const cat=zcat(z),dense=z%2===0?1:0,m=mi(i),s=score(cat,m);
 if(!b){if(G.net[i]||G.wat[i]||G.fx[i]>1||!D.pw[i]||!D.nr[i]||s<=0||rnd()>s*.55)return;let sz=1;if(dense&&s>.3&&rnd()<.35&&fits(x,y,2,z))sz=2;clearZ(x,y,sz);
  addB(cat,x,y,sz,{d:dense,w:D.lv[m]>120?2:D.lv[m]>75?1:0,con:2+sz,p:0,pw:1});return}
 if(b.con>0){b.con--;return}
 b.age++;const cap=capOf(b);
 if(!b.pw||!D.nr[i]||b.acc<.12){b.bad++;b.p*=.96;if(b.bad>18&&!b.ab&&rnd()<.3){b.ab=1;b.p=0}if(b.ab&&b.bad>40&&rnd()<.05)remB(b,true);return}
 b.bad=Math.max(0,b.bad-2);const e=s-(1-b.acc)*.35-(b.wtr?0:b.s*.05);
 if(b.ab){if(e>.05&&rnd()<.25)b.ab=0;else if(rnd()<.03)remB(b);return}
 if(e>-.05)b.p=Math.min(cap,b.p+cap*.12+.5);else if(e<-.15){b.p*=.95;if(b.p<cap*.25&&rnd()<.25){b.ab=1;b.p=0}}
 const w=D.lv[m]>120?2:D.lv[m]>75?1:0;if(w!==b.w&&rnd()<.03){b.w=w}
 if(dense&&b.s<3&&b.p>cap*.85&&e>.03){const ns=b.s+1;if(ns===3&&(!b.wtr||D.lv[m]<45&&cat!=='I'||G.cen.r<1500))return;if(rnd()<(.05+e*.2)/b.s){const o=ri(4),k=ns-b.s;for(let q=0;q<4;q++){const f=(o+q)&3,X=x-(f&1)*k,Y=y-(f>>1)*k;if(fits(X,Y,ns,z)){let p=0;for(let a=0;a<ns;a++)for(let c=0;c<ns;c++){const j=G.B[G.bld[ix(X+a,Y+c)]];if(j&&j.x===X+a&&j.y===Y+c)p+=j.p}clearZ(X,Y,ns);addB(cat,X,Y,ns,{d:1,w,con:3,p:p*.8,pw:1,acc:b.acc,wtr:b.wtr});break}}}}}

function census(){const c={r:0,c:0,i:0,n:{},ab:0,np:0,nr:0,zt:0};for(const b of G.B){if(!b)continue;c.n[b.t]=(c.n[b.t]||0)+1;if(b.ab)c.ab++;if(b.t==='R')c.r+=b.p;else if(b.t==='C')c.c+=b.p;else if(b.t==='I')c.i+=b.p;else if(T[b.t].arc){c.r+=b.p;c.c+=b.p*.32;c.i+=b.p*.2}else if(b.t==='port'||b.t==='air')c.i+=5;if(isZ(b.t)&&!b.pw)c.np++;if(isZ(b.t)&&b.acc<.3)c.nr++}
 c.road=c.rail=c.hwy=c.sub=0;for(let i=0;i<NN;i++){const n=G.net[i];if(n&(ROAD|RAMP))c.road++;if(n&RAIL)c.rail++;if(n&HWY)c.hwy++;if(G.und[i]&SUB)c.sub++;if(G.zone[i])c.zt++}
 G.cen=c}
function calcDem(){const c=G.cen,W=c.r*.5,jobs=c.c+c.i,s=Math.sqrt(cl(c.r/120000,0,1)),n=c.n,o=G.ord;let cn=0;G.conn.forEach((k,j)=>{if(k&(ROAD|RAIL|HWY))cn+=1+Math.min(2,G.nb[j].p/40000)});
 const ex=[1,.8,.6][G.diff]*(140+cn*170),ia=cl(G.indShare.reduce((a,v,k)=>a+v*(1-G.indTax[k]*.06),0),0,1.2);
 const tC=c.r*(.16+.14*s)+30,tI=(c.r*(.36-.14*s)+ex)*ia,cap=G.caps={};
 let r=(jobs*1.2+110-W)/(W+160),k=(tC-c.c)/(tC*.5+40),i=(tI-c.i)/(tI*.5+60);
 const tx=t=>t<=7?(7-t)*.035:-(t-7)*.06-Math.max(0,t-12)*.05;
 r+=tx(G.tax[0])+(o.ink?-.06:0)+(o.kern?.03:0)+(G.le-60)*.003;k+=tx(G.tax[1])+(o.btw?-.07:0)+(o.toer?.1:0)+(o.kerm?.04:0)+(o.verb?-.02:0)+(o.gok?.05:0);i+=tx(G.tax[2])+(o.bedr?.1:0)+(o.mili?-.05:0);
 const e=G.econ*.35-G.diff*.03;r+=e;k+=e;i+=e;
 const rec=(n.park||0)*.3+(n.bigpark||0)*3+(n.zoo||0)*8+(n.stad||0)*10+(n.marina||0)*5;if(c.r>15000&&rec*3000<c.r){r-=.22;cap.r=1}
 if(c.c>5000&&(n.air||0)*400<c.c-4000){k-=.22;cap.c=1}if(c.i>7000&&(n.port||0)*450<c.i-6000){i-=.22;cap.i=1}
 [r,k,i].forEach((v,j)=>{G.dem[j]=cl(G.dem[j]+(v-G.dem[j])*.4,-1,1)});G.unemp=W>50?cl(1-jobs/W,0,1):0}

/* ---------- geld ---------- */
function budget(){const c=G.cen,f=G.fund,avg=G.avgLv||60,lf=(.55+avg/140)*[1.1,1,.9][G.diff],k=.031*lf,B={inc:{},exp:{}};
 B.inc.r=c.r*G.tax[0]*k;B.inc.c=c.c*1.4*G.tax[1]*k;B.inc.i=c.i*1.3*G.tax[2]*k;let o=0;for(const q of ORD)if(G.ord[q[0]])o+=q[3]*c.r/1000*2-(q[3]<0?10:0);B.ord=o;
 for(const d of['politie','brandweer','zorg','school','uni','ov'])B.exp[d]=0;for(const b of G.B)if(b){const t=T[b.t];if(t.dep)B.exp[t.dep]+=t.up*2.2*f[t.dep]/100}
 B.exp.weg=(c.road*.12+c.hwy*.5)*f.weg/100;B.exp.ov+=(c.rail*.3+c.sub*.5)*f.ov/100;B.rente=G.bonds.reduce((a,b)=>a+10000*b/100,0);
 B.tot=B.inc.r+B.inc.c+B.inc.i+o-Object.values(B.exp).reduce((a,b)=>a+b,0)-B.rente;return B}
const bondRate=()=>cl(+(3+G.bonds.length*.35+(G.money<0?2:0)-G.econ).toFixed(1),2,14);
function takeBond(){if(G.bonds.length>=20)return'Je hebt het maximum van 20 leningen bereikt.';G.bonds.push(bondRate());G.money+=10000;return''}
function payBond(){if(!G.bonds.length)return'Je hebt geen leningen.';if(G.money<10000)return'Je hebt € 10.000 nodig om een lening af te lossen.';let k=0;G.bonds.forEach((b,j)=>{if(b>G.bonds[k])k=j});G.bonds.splice(k,1);G.money-=10000;return''}

/* ---------- rampen ---------- */
function setFx(i,k,t){if(k===FIRE&&(G.wat[i]||(!G.bld[i]&&!G.tree[i]&&!G.net[i])))return;if(G.fx[i]===RADIO)return;G.fx[i]=k;G.fxt[i]=t||0;if(k!==RUBBLE&&k!==RADIO&&!G.act.includes(i))G.act.push(i)}
function smash(x,y,fire){if(!inb(x,y))return;const i=ix(x,y),b=G.B[G.bld[i]];if(b){remB(b,true)}else if(G.net[i]&&!G.wat[i]){G.net[i]=0;G.fx[i]=RUBBLE}G.tree[i]=0;D.netDirty=true;if(fire&&rnd()<.4)for(let d=0;d<4;d++)if(inb(x+DX[d],y+DY[d]))setFx(ix(x+DX[d],y+DY[d]),FIRE)}
function pickB(f){const l=G.B.filter(b=>b&&(!f||f(b)));return l.length?l[ri(l.length)]:null}
const DIS={brand:'Brand',vloed:'Overstroming',storm:'Zware storm',tornado:'Windhoos',beving:'Aardbeving',rellen:'Rellen',vlieg:'Vliegtuigcrash',gif:'Gifwolk',kern:'Kernramp',vulkaan:'Vulkaan',monster:'Monster',straal:'Verdwaalde microgolfstraal'};
function disaster(k){const b=pickB(b=>isZ(b.t))||pickB(),x=b?b.x:ri(N),y=b?b.y:ri(N);let at=[x,y],msg='';G.emerg=1;
 if(k==='brand'){if(!b&&!G.tree.some(t=>t))return;setFx(ix(x,y),FIRE);msg='Brand! Stuur de brandweer.'}
 else if(k==='vloed'){const W=[];for(let i=0;i<NN;i++)if(G.wat[i]===1){const X=i%N,Y=i/N|0;for(let d=0;d<4;d++)if(inb(X+DX[d],Y+DY[d])&&!G.wat[ix(X+DX[d],Y+DY[d])]){W.push(ix(X+DX[d],Y+DY[d]));break}}if(!W.length){hook.msg('Er is geen zee of rivier die kan overstromen.');return}const c=W[ri(W.length)];at=[c%N,c/N|0];const q=[c],s=new Set(q);for(let p=0;p<q.length&&q.length<170;p++){const i=q[p],X=i%N,Y=i/N|0;for(let d=0;d<4;d++){if(!inb(X+DX[d],Y+DY[d]))continue;const j=ix(X+DX[d],Y+DY[d]);if(!s.has(j)&&!G.wat[j]&&lo(j)<=SEA+2){s.add(j);q.push(j)}}}for(const i of q){setFx(i,FLOOD,20+ri(25));const b=G.B[G.bld[i]];if(b&&rnd()<.25)remB(b,FLOOD)}msg='De dijk is doorgebroken: overstroming!'}
 else if(k==='storm'){for(let n=0;n<14;n++){const c=pickB();if(c&&rnd()<.6)smash(c.x,c.y,rnd()<.3)}for(let n=0;n<30;n++){const i=ri(NN);G.tree[i]=0;if(G.net[i]&WIRE)G.net[i]&=~WIRE}msg='Zware storm: gebouwen en hoogspanningslijnen beschadigd.'}
 else if(k==='tornado'){G.ents.push({k,x,y,dx:rnd()-.5,dy:rnd()-.5,life:60});msg='Windhoos boven de stad!'}
 else if(k==='monster'){const X=rnd()<.5?0:N-1;at=[X,y];G.ents.push({k,x:X,y,tx:x,ty:y,dx:0,dy:0,life:140});msg='Een reusachtig monster nadert de stad!'}
 else if(k==='beving'){for(let n=0;n<70;n++){const X=x+ri(36)-18,Y=y+ri(36)-18;if(inb(X,Y)&&rnd()<.6&&(G.bld[ix(X,Y)]||G.net[ix(X,Y)]))smash(X,Y,rnd()<.25)}msg='Aardbeving! Controleer wegen, stroom en gebouwen.'}
 else if(k==='rellen'){for(let n=0;n<5;n++){const X=x+ri(5)-2,Y=y+ri(5)-2;if(inb(X,Y))setFx(ix(X,Y),RIOT,40)}msg='Er zijn rellen uitgebroken. Stuur de politie.'}
 else if(k==='vlieg'){for(let a=-1;a<2;a++)smash(x+a,y,true);setFx(ix(x,y),FIRE);msg='Een vliegtuig is neergestort!'}
 else if(k==='gif'){for(let a=-2;a<3;a++)for(let c=-2;c<3;c++)if(inb(x+a,y+c)&&!G.fx[ix(x+a,y+c)])setFx(ix(x+a,y+c),TOXIC,50+ri(20));msg='Een gifwolk drijft over de stad.'}
 else if(k==='kern'){const p=pickB(b=>b.t==='nuke');if(!p){hook.msg('Er is geen kerncentrale.');return}at=[p.x,p.y];meltdown(p);msg='Kernramp! Het gebied is radioactief besmet.'}
 else if(k==='straal'){const p=pickB(b=>b.t==='micro');if(!p){hook.msg('Er is geen microgolfcentrale.');return}for(let n=0;n<6;n++)smash(p.x+ri(14)-6,p.y+ri(14)-6,true);at=[p.x,p.y];msg='De microgolfstraal miste de ontvanger!'}
 else if(k==='vulkaan'){let vx=12+ri(N-24),vy=12+ri(N-24);at=[vx,vy];for(let a=-6;a<=6;a++)for(let c=-6;c<=6;c++){const j=ix(vx+a,vy+c),b=G.B[G.bld[j]];if(b)remB(b,true);G.net[j]=0;G.und[j]=0}for(let n=4;n>0;n--){const L=[];const t=cl(hi(ix(vx,vy))+1,0,MAXH);for(const k of[vy*V+vx,vy*V+vx+1,(vy+1)*V+vx,(vy+1)*V+vx+1])L.push([k,t]);const r=setCorners(L);if(r)doCorners(r)}for(let n=0;n<25;n++){const X=vx+ri(15)-7,Y=vy+ri(15)-7;if(inb(X,Y)){const j=ix(X,Y);if(G.bld[j]||G.tree[j]||G.net[j])setFx(j,FIRE);else if(!G.wat[j])G.fx[j]=RUBBLE}}msg='Er is een vulkaan uitgebarsten!'}
 D.netDirty=true;recalc();hook.snd('alarm');hook.event(msg,at[0],at[1]);addNews(G.name+' getroffen: '+DIS[k].toLowerCase(),msg+' Het gemeentebestuur roept inwoners op om binnen te blijven.')}
function meltdown(p){const X=p.x+1,Y=p.y+1;remB(p,true);for(let a=-9;a<10;a++)for(let c=-9;c<10;c++)if(inb(X+a,Y+c)&&Math.hypot(a,c)<9){const i=ix(X+a,Y+c),r=rnd();if(r<.3){const b=G.B[G.bld[i]];if(b)remB(b,true);if(!G.wat[i]){G.fx[i]=RADIO;G.zone[i]=0;G.net[i]=0;G.tree[i]=0}}else if(r<.42)setFx(i,FIRE)}}
const unitNear=(k,x,y,r)=>G.units.some(u=>(u.k===k||u.k===2)&&Math.abs(u.x-x)<=r&&Math.abs(u.y-y)<=r);
function fxDay(){const keep=[],L=G.act;G.act=keep;for(const i of L){const x=i%N,y=i/N|0,m=mi(i),k=G.fx[i];
  if(k===FIRE){G.fxt[i]++;const b=G.B[G.bld[i]];if(rnd()<.02+D.fc[m]*.13+(unitNear(1,x,y,3)?.45:0)||(!b&&!G.tree[i]&&G.fxt[i]>5)){G.fx[i]=0;continue}
   if(rnd()<(G.ord.rook?.035:.055)){const d=ri(4),X=x+DX[d],Y=y+DY[d];if(inb(X,Y)&&!G.fx[ix(X,Y)]&&(G.bld[ix(X,Y)]||G.tree[ix(X,Y)])){setFx(ix(X,Y),FIRE)}}
   if(G.fxt[i]>16){if(b)remB(b,true);G.tree[i]=0;G.fx[i]=RUBBLE;D.netDirty=true;continue}keep.push(i)}
  else if(k===FLOOD||k===TOXIC){if(G.fxt[i]--<=1){G.fx[i]=0;continue}if(k===TOXIC){const b=G.B[G.bld[i]];if(b)b.p*=.97;if(rnd()<.05){const X=x+1,Y=y+(rnd()<.5?1:0);if(inb(X,Y)&&!G.fx[ix(X,Y)]){G.fx[i]=0;setFx(ix(X,Y),TOXIC,G.fxt[i]);continue}}}if(!keep.includes(i))keep.push(i)}
  else if(k===RIOT){if(G.fxt[i]--<=1||rnd()<D.pc[m]*.06+(unitNear(0,x,y,3)?.4:0)){G.fx[i]=0;continue}const d=ri(4),X=x+DX[d],Y=y+DY[d];if(rnd()<.04&&G.bld[i]){G.fx[i]=0;setFx(i,FIRE)}else if(rnd()<.3&&inb(X,Y)&&!G.fx[ix(X,Y)]&&!G.wat[ix(X,Y)]){const t=G.fxt[i];G.fx[i]=0;setFx(ix(X,Y),RIOT,t);continue}keep.push(i)}}
 G.act=[...new Set([...G.act])];
 for(const e of G.ents){e.life--;if(e.k==='tornado'){e.dx=cl(e.dx+(rnd()-.5)*.5,-1,1);e.dy=cl(e.dy+(rnd()-.5)*.5,-1,1);e.x+=e.dx;e.y+=e.dy;smash(Math.round(e.x),Math.round(e.y),false)}
  else if(e.k==='monster'){if(Math.hypot(e.tx-e.x,e.ty-e.y)<2){const b=pickB();if(b){e.tx=b.x;e.ty=b.y}}const a=Math.atan2(e.ty-e.y,e.tx-e.x)+(rnd()-.5);e.x+=Math.cos(a)*.6;e.y+=Math.sin(a)*.6;if(rnd()<.35)smash(Math.round(e.x),Math.round(e.y),rnd()<.3);if(unitNear(2,Math.round(e.x),Math.round(e.y),6))e.life-=6}}
 G.ents=G.ents.filter(e=>e.life>0&&e.x>-3&&e.y>-3&&e.x<N+3&&e.y<N+3);
 const busy=G.act.length||G.ents.length;if(!busy&&G.emerg){G.emerg=0;G.units=[];hook.msg('De noodsituatie is voorbij.');hook.event('',-1,-1)}else if(busy)G.emerg=1}

/* ---------- krant ---------- */
function addNews(h,t){G.news.unshift({y:G.year,m:G.month,h,t});if(G.news.length>40)G.news.length=40;hook.news(h)}
const FILL=[['Eend legt verkeer plat','Een moedereend en negen kuikens hielden het verkeer een kwartier op. Niemand toeterde.'],['Bakker bakt langste krentenbrood','Het brood was elf meter lang en na tien minuten op.'],['Kapsalon wint architectuurprijs','De jury prees vooral de hoeken.'],['Buurt ruziet over kleur bankje','Groen of toch blauw? De wijkraad stemt volgende week opnieuw.'],['Kat gered uit boom','Het dier klom na de redding meteen weer terug.'],['Schaakclub zoekt derde lid','“Met twee is het ook gezellig”, zegt de voorzitter.'],['Klok van kerktoren loopt voor','Inwoners zijn al weken te vroeg op hun werk.'],['Record haringhappen gebroken','De winnaar wil voorlopig alleen nog boterhammen.']];
function yearNews(){const c=G.cen,p=Math.round(c.r),L=G.last;const a=[];
 if(L.p&&p>L.p*1.2)a.push(['Bevolking groeit snel','In een jaar tijd groeide '+G.name+' van '+fmt(L.p)+' naar '+fmt(p)+' inwoners.']);if(L.p&&p<L.p*.9)a.push(['Inwoners trekken weg','Er vertrokken dit jaar '+fmt(L.p-p)+' mensen uit '+G.name+'.']);
 if(G.unemp>.15)a.push(['Werkloosheid loopt op','Zo’n '+Math.round(G.unemp*100)+'% van de beroepsbevolking zoekt werk.']);if(c.np>5)a.push(['Wijken zonder stroom','In '+c.np+' gebouwen is het licht uitgevallen.']);
 if(G.avgCri>45)a.push(['Misdaad baart zorgen','Winkeliers vragen om meer politie.']);if(G.avgPol>45)a.push(['Smog boven de stad','Artsen raden aan de ramen dicht te houden.']);if(G.avgTr>90)a.push(['Files groeien door','Automobilisten pleiten voor snelwegen, bussen of metro.']);
 if(G.econ>.25)a.push(['Economie draait op volle toeren','Bedrijven zoeken overal uitbreidingsruimte.']);if(G.econ<-.25)a.push(['Landelijke recessie','Ook in '+G.name+' houden mensen de hand op de knip.']);
 const n=a.length?a[ri(a.length)]:FILL[ri(FILL.length)];addNews(n[0],n[1]);L.p=p}
const fmt=n=>Math.round(n).toLocaleString('nl-NL');

/* ---------- tijd ---------- */
function recalc(){calcPower();calcWater();calcNear();census();hook.change()}
function tickDay(){G.day++;const d=G.day;if(D.netDirty)calcNear();
 for(let i=(d*7)%13;i<NN;i+=13)if(G.zone[i])growTile(i);
 for(let k=d%25||25;k<G.B.length;k+=25){const b=G.B[k];if(b&&(isZ(b.t)&&!b.ab&&!b.con&&b.p>0))b.acc=b.acc*.7+(trip(b)?.3:0)}
 if(d===5||d===17)calcPower();if(d===8)calcWater();if(d===11)calcMaps();if(d===14){census();calcNear()}
 if(G.act.length||G.ents.length||G.emerg)fxDay();
 if(d>=25){G.day=0;month()}}
function month(){
 census();const c=G.cen,n=c.n,f=G.fund,p=Math.max(1,c.r);
 for(let i=0;i<NN;i++)if(D.tr[i])D.tr[i]=D.tr[i]<1?0:D.tr[i]*.78;
 let a=0,b=0,q=0,w=0,t=0,tn=0;for(let k=0;k<M*M;k++)if(D.den[k]>1){w++;a+=D.lv[k];b+=D.cri[k];q+=D.pol[k]}for(let i=0;i<NN;i++)if(G.net[i]&ROAD){tn++;t+=D.tr[i]}
 G.avgLv=w?a/w:60;G.avgCri=w?b/w:0;G.avgPol=w?q/w:0;G.avgTr=tn?t/tn:0;
 const cv=(k,cap,d)=>Math.min(1,(n[k]||0)*cap*f[d]/100/p);
 const eqT=62+28*cv('school',14000,'school')+22*cv('coll',45000,'uni')+10*cv('lib',25000,'school')+10*cv('mus',45000,'uni')+(G.ord.lees?5:0);G.eq+=(eqT-G.eq)*.012;
 const leT=54+20*cv('hosp',25000,'zorg')+(G.ord.ehbo?2:0)+(G.ord.klin?4:0)+(G.ord.verb?2:0)+(G.ord.jeugd?2:0)-G.avgPol*.06+Math.min(8,(G.year-1900)*.06);G.le+=(leT-G.le)*.015;
 let s=0;const sh=IND.map((d,k)=>{const g=Math.exp(-(((G.year-d[1])/d[2])**2))*Math.exp(-Math.max(0,d[4]-G.eq)/35)*Math.max(.05,1-G.indTax[k]*.08)+.01;s+=g;return g});G.indShare=G.indShare.map((v,k)=>v+(sh[k]/s-v)*.05);
 G.econ=cl(G.econ+(rnd()-.5)*.08-G.econ*.02,-.5,.5);calcDem();
 const B=budget();G.money+=B.tot/12;for(const k in B.inc)G.cash[k]=(G.cash[k]||0)+B.inc[k]/12;
 for(const e of G.B)if(e&&T[e.t].arc&&e.pw&&D.nr[ix(e.x,e.y)])e.p=Math.min(T[e.t].arc,e.p+T[e.t].arc*.012*Math.max(.2,G.dem[0]+.6));
 for(const x of G.nb)x.p*=1+.0012*(1+rnd())+(G.econ*.001);
 if(f.weg<90&&rnd()<(90-f.weg)/60&&c.road>30)for(let k=0;k<3;k++){const i=ri(NN);if(G.net[i]===ROAD&&!G.wat[i]&&!(G.und[i]&TUN)){G.net[i]=0;G.fx[i]=RUBBLE;D.netDirty=true}}
 // tevredenheid
 const ap=cl(75-G.avgCri*.35-G.avgPol*.3-G.avgTr*.12-(G.tax[0]-7)*3-G.unemp*60-(c.np?Math.min(20,c.np):0)+(G.ord.kerm?4:0)+(G.le-60)*.4,2,98);G.appr+=(ap-G.appr)*.2;
 if(G.hist.length>1500)G.hist=G.hist.filter((_,k)=>k%2);G.hist.push([G.year+G.month/12,c.r,c.c,c.i,G.money,G.avgPol,G.avgCri,G.avgLv,G.avgTr,G.unemp*100,G.eq,G.le,D.mwD,D.mwS].map(v=>+(+v).toFixed(1)));
 // rampen door toeval
 if(G.dis&&c.r>800){const h=[.6,1,1.6][G.diff];const e=pickB(b=>isZ(b.t));if(e&&rnd()<.03*h*(1-D.fc[mi(ix(e.x,e.y))]*.85)*(G.ord.rook?.6:1))disaster('brand');
  if(rnd()<.0012*h)disaster(['tornado','beving','vloed','storm','gif'][ri(5)]);if(G.avgCri>70&&G.unemp>.1&&rnd()<.03*h)disaster('rellen');if((n.air||0)>12&&rnd()<.0008*h)disaster('vlieg');if((n.nuke||0)&&rnd()<.0002*h*n.nuke)disaster('kern');if((n.micro||0)&&rnd()<.0004*h)disaster('straal');if(c.r>50000&&rnd()<.0003*h)disaster('monster')}
 for(let i=0;i<20;i++){const j=ri(NN);if(G.fx[j]===RADIO&&rnd()<.02)G.fx[j]=0;if(G.tree[j]&&G.tree[j]<4&&rnd()<.1)G.tree[j]++}
 G.month++;if(G.month>11){G.month=0;G.year++;year()}
 warn();hook.event(null);if(G.scen)scenCheck()}
function year(){yearNews();for(const b of G.B)if(b&&T[b.t].mw){b.age++;const nm=T[b.t].n;if(b.age===LIFE-3)hook.msg('Je '+nm.toLowerCase()+' is over 3 jaar versleten.');if(b.age>=LIFE){if(G.money>=T[b.t].c){G.money-=T[b.t].c;b.age=0;hook.msg(nm+' vernieuwd voor € '+fmt(T[b.t].c)+'.')}else{addNews(nm+' ontploft','De versleten centrale was al jaren aan vervanging toe.');if(b.t==='nuke'&&G.dis)meltdown(b);else remB(b,true);hook.event(nm+' ontploft: er was geen geld voor vernieuwing.',b.x,b.y)}}}
 for(const k in T)if(T[k].y===G.year&&!G.seenInv[k]){G.seenInv[k]=1;addNews('Nieuwe uitvinding: '+T[k].n.toLowerCase(),'Vanaf nu kan '+G.name+' dit laten bouwen.')}
 for(const k in NETT)if(NETT[k].y===G.year&&!G.seenInv[k]){G.seenInv[k]=1;addNews('Nieuw: '+NETT[k].n.toLowerCase(),'Ingenieurs staan klaar om te beginnen.')}
 G.cash={};if(!G.autoB)hook.event('begroting',-2,-2)}
function warn(){const c=G.cen,p=c.r,x=(k,t,m)=>{const u=G.last['w'+k]||0,now=G.year*12+G.month;if(t&&now-u>30){G.last['w'+k]=now;hook.msg(m)}};
 for(const k in T)if(T[k].rew&&p>=T[k].rew&&!G.rewSeen[k]){G.rewSeen[k]=1;addNews(G.name+' krijgt een cadeau','Je mag gratis een '+T[k].n.toLowerCase()+' plaatsen. Je vindt het bij Beloningen.');hook.snd('fanfare')}
 if(p>=60000&&!G.mil){G.mil=1;hook.event('leger',-3,-3)}
 x('g',G.money<0,'De gemeente staat in het rood. Verhoog belastingen of sluit een lening.');x('s',c.np>3,c.np+' gebouwen hebben geen stroom. Bouw een centrale bij of trek een kabel.');x('w',D.waD>1500&&D.waS<D.waD*.6,'Er is te weinig water. Plaats pompen en leg leidingen.');x('v',G.avgTr>95,'Het verkeer loopt vast. Denk aan bussen, spoor, metro of snelwegen.');x('m',G.avgCri>55,'De misdaad is hoog. Bouw politiebureaus.');x('r',G.caps&&G.caps.r,'Inwoners willen meer recreatie: parken, een dierentuin of een stadion.');x('c',G.caps&&G.caps.c,'Kantoren vragen om een (groter) vliegveld.');x('i',G.caps&&G.caps.i,'De industrie vraagt om een (grotere) zeehaven.')}
function addBase(){for(let t=0;t<4000;t++){const x=ri(N-9),y=ri(N-9);let ok=true;for(let a=0;a<8&&ok;a++)for(let c=0;c<8;c++){const i=ix(x+a,y+c);if(G.bld[i]||G.net[i]||G.wat[i]||!flat(i)&&t<3000){ok=false;break}}if(!ok)continue;for(let a=0;a<8;a++)for(let c=0;c<8;c++){const i=ix(x+a,y+c);G.zone[i]=9;G.tree[i]=0;if((a*3+c)%4!==1)addB('mil',x+a,y+c,1,{v:ri(4)})}G.mil=2;recalc();return[x+4,y+4]}G.mil=3;return null}

/* ---------- scenario's ---------- */
const SC=[
 {n:'Vlammenzee in Vlasveld',y:1935,size:3,d:'Een grote brand woedt in de binnenstad. Blus het vuur en laat de stad weer groeien.',goal:'Breng de stad binnen 5 jaar naar 1,15 keer het aantal inwoners van nu.',yrs:5,mul:1.15,start(){for(let n=0;n<6;n++)disaster('brand')}},
 {n:'Dijkdoorbraak bij Zandmond',y:1953,size:3,coast:1,d:'De zee is over de dijk gekomen. Herstel wegen, stroom en huizen.',goal:'Haal binnen 5 jaar 1,15 keer het aantal inwoners van nu, met een positief saldo.',yrs:5,mul:1.15,start(){disaster('vloed');disaster('vloed')}},
 {n:'Sluiting in Staalhoven',y:1974,size:4,d:'De fabrieken lopen leeg en veel inwoners zijn werkloos.',goal:'Breng de werkloosheid binnen 6 jaar onder 5% en laat de stad niet krimpen.',yrs:6,mul:1,un:.05,start(){for(const b of G.B)if(b&&b.t==='I'&&rnd()<.75)remB(b,rnd()<.4);G.econ=-.4}},
 {n:'Kernramp in Kwikdam',y:1986,size:4,nuke:1,d:'De kerncentrale is ontploft. Een deel van de stad is besmet en zonder stroom.',goal:'Breng de stad binnen 8 jaar naar 1,2 keer het aantal inwoners van nu.',yrs:8,mul:1.2,start(){disaster('kern')}},
 {n:'Het beest van Bruisberg',y:2008,size:4,d:'Een reusachtig monster loopt door de stad.',goal:'Haal binnen 5 jaar 1,15 keer het aantal inwoners van nu.',yrs:5,mul:1.15,start(){disaster('monster')}}];
function startScen(k){const s=SC[k];demoCity({year:s.y,size:s.size,coast:s.coast,nuke:s.nuke});G.name=s.n.split(' ').pop();G.money=20000;const p0=G.cen.r;s.start();G.dem=[.2,.1,.1];G.scen={k,end:G.year+s.yrs,goal:Math.round(p0*s.mul),done:0};recalc()}
function scenCheck(){const s=SC[G.scen.k],e=G.scen;if(e.done)return;const ok=G.cen.r>=e.goal&&(!s.un||G.unemp<s.un)&&(e.k!==1||G.money>0)&&!G.emerg;if(ok&&(!s.un||G.year>=e.end-s.yrs+1)){e.done=1;addNews('Burgemeester redt '+G.name,'Het doel is gehaald. De stad viert feest.');hook.event('gewonnen',-4,-4)}else if(G.year>=e.end){e.done=2;addNews('Burgemeester stapt op','Het doel voor '+G.name+' is niet gehaald.');hook.event('verloren',-4,-4)}}

/* ---------- nieuw spel en voorbeeldstad ---------- */
function newGame(o){G=blank();Object.assign(G,{name:o.name||'Polderstad',year:o.year||1900,startYear:o.year||1900,diff:o.diff||0,money:[20000,10000,10000][o.diff||0]});if(o.diff===2)G.bonds=[3];for(const k in T)if(T[k].y&&T[k].y<=G.year)G.seenInv[k]=1;for(const k in NETT)if(NETT[k].y&&NETT[k].y<=G.year)G.seenInv[k]=1;
 for(const k of['tr','pol','lv','cri'])D[k].fill(k==='lv'?60:0);genTerrain(o);recalc();calcMaps()}
function demoCity(o){newGame({seed:o.seed||4711+(o.size||3)*7+(o.coast?3:0),hills:.55,water:.18,trees:.5,river:!o.coast,coast:!!o.coast,year:o.year||1990,name:o.name||'Voorbeeldstad'});
 const S=o.size||4,W=S*2,x0=o.coast?38:Math.round(N/2-W*3.5)-(0),y0=o.coast?40:30,w=W*7+1,dis=G.dis,hk=Object.assign({},hook);G.dis=false;G.money=1e9;for(const k in hook)hook[k]=()=>{};
 // zoek een plek met zo min mogelijk water
 let bx=x0,by=y0,bs=1e9;for(let y=6;y<N-w-4;y+=3)for(let x=6;x<N-w-14;x+=3){let s=0;for(let a=0;a<w+8;a+=2)for(let c=0;c<w;c+=2){const i=ix(x+a,y+c);if(!inb(x+a,y+c)){s+=9;continue}s+=G.wat[i]?6:0;s+=Math.abs(lo(i)-SEA-1)}if(s<bs){bs=s;bx=x;by=y}}
 const X=bx,Y=by;const ks=[];for(let y=0;y<=w+1;y++)for(let x=0;x<=w+12;x++)if(X+x<V&&Y+y<V)ks.push([(Y+y)*V+X+x,SEA+1]);for(let i=0;i<NN;i++)if(G.wat[i]===2)G.wat[i]=0;const r=setCorners(ks);if(r)doCorners(r);
 const go=(t,a,b,c,d)=>act(t,X+a,Y+b,X+(c??a),Y+(d??b),true);
 for(let k=0;k<=W;k++){go('road',k*7,0,k*7,w-1);go('road',0,k*7,w-1,k*7);if(k%2===0){go('pipe',k*7,0,k*7,w-1)}}go('pipe',0,0,w-1,0);
 const plants=o.nuke?['nuke','gas','coal']:G.year<1950?['coal','oil','coal']:['coal','oil','gas'];
 let py=1;for(const p of plants.concat(S>3?['coal']:[])){const q=act(p,X+w+3,Y+py+1,X+w+3,Y+py+1,true);py+=5}go('wire',w+1,0,w+1,py);go('wire',w,2,w+1,2);go('wire',w,9,w+1,9);
 let pn=0;for(let y=py+2;y<w-1&&pn<S*2.5+4;y+=2){go('pump',w+3,y);go('pump',w+5,y);pn+=2}go('pipe',w+4,0,w+4,w-1);go('pipe',w-1,0,w+4,0);go('wire',w+1,0,w+1,w-1);go('wire',w+2,py+2,w+2,w-1);
 const sv=[];for(let b=0;b<W;b++)for(let a=0;a<W;a++){const cx=a*7+1,cy=b*7+1,mx=Math.max(Math.abs(a-W/2+.5),Math.abs(b-W/2+.5)),ind=a>=W-Math.ceil(S/2.2),com=!ind&&mx<S*.42&&(a+b)%2===0;const z=ind?(b%3?'z6':'z5'):com?'z4':mx<S*.9?'z2':'z1';
   if((a*3+b*5)%7===0&&!ind)sv.push([cx,cy]);go(z,cx,cy,cx+5,cy+5)}
 const st=['police','fire','school','bigpark','hosp','police','stad','fire','lib','school','bigpark','coll','mus','zoo','police','fire','bigpark'];
 let q=0;for(const[a,b]of sv){for(const[dx,dy]of[[0,0],[3,0]]){const t=st[q++];if(!t)break;if(G.year<(T[t].y||0))continue;const s=T[t].s;if(dx&&s>3)continue;go('dezone',a+dx,b+dy,a+dx+s-1,b+dy+s-1);const o2=s>2?1:0;go(t,a+dx+o2,b+dy+o2)}}
 go('rail',-2,w+0,w+8,w+0);go('rdep',W*3,w+1);recalc();
 for(let m=0;m<(o.months||110);m++){if(m<(o.months||110)-45)G.dem=[.9,.3,.35];for(let d=0;d<25;d++)tickDay()}
 G.year=o.year||1990;G.month=0;G.startYear=G.year;G.money=25000;G.dis=dis;G.hist=[];G.news=[];G.last={};G.signs={};G.emerg=0;G.act=[];for(let i=0;i<NN;i++)if(G.fx[i])G.fx[i]=0;for(const b of G.B)if(b&&T[b.t].mw)b.age=ri(12);
 Object.assign(hook,hk);G.signs[ix(X+W*3+3,Y+W*3+3)]='Centrum';recalc();calcDem();addNews('Nieuwe burgemeester voor '+G.name,'De gemeenteraad wenst je veel succes.')}

/* ---------- opslaan ---------- */
const SA=['hv','wat','tree','zone','net','und','fx','fxt'];
function enc(a){let s='';for(let i=0;i<a.length;){let j=i;while(j<a.length&&a[j]===a[i]&&j-i<255)j++;s+=String.fromCharCode(a[i],j-i);i=j}return btoa(s)}
function dec(s,a){s=atob(s);let k=0;for(let i=0;i<s.length;i+=2){const v=s.charCodeAt(i),n=s.charCodeAt(i+1);for(let j=0;j<n;j++)a[k++]=v}return a}
const BF=['t','x','y','s','v','w','p','age','ab','bad','acc','con','d'];
function saveStr(){const o={};for(const k in G)if(!SA.includes(k)&&k!=='bld'&&k!=='B')o[k]=G[k];o.A={};for(const k of SA)o.A[k]=enc(G[k]);o.B=G.B.filter(b=>b).map(b=>BF.map(f=>typeof b[f]==='number'?+b[f].toFixed(2):b[f]??0));o.tr=enc(Uint8Array.from(D.tr));return JSON.stringify(o)}
function loadStr(s){const o=JSON.parse(s);if(!o||!o.A||!o.B)throw Error('Geen geldig spelbestand');const g=blank();for(const k in o)if(!['A','B','tr'].includes(k)&&k in g||k==='ride')g[k]=o[k];for(const k of SA)dec(o.A[k],g[k]);G=g;
 for(const r of o.B){const b={};BF.forEach((f,j)=>b[f]=r[j]);if(!T[b.t])continue;const f=G.fx.slice();addB(b.t,b.x,b.y,b.s||1,b);G.fx.set(f)}
 dec(o.tr,D.tr);for(const k of['pol','lv','cri'])D[k].fill(k==='lv'?60:0);D.netDirty=true;recalc();for(let k=0;k<6;k++)calcMaps();return G}
if(typeof module!=='undefined')module.exports={get G(){return G},D,newGame,demoCity,tickDay,act,saveStr,loadStr,budget,T,startScen,SC,disaster,DIS,hook,ix,N,NN};
