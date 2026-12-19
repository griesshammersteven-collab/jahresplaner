/* Jahresplaner */
{
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d||1)};
const addDays=(k,n)=>{const d=parse(k);d.setDate(d.getDate()+n);return key(d)};
const diff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const todayK=()=>key(new Date());
const ymOf=k=>k.slice(0,7);
const dow=k=>(parse(k).getDay()+6)%7;
const addMonths=(ym,n)=>{const d=parse(ym+'-01');d.setMonth(d.getMonth()+n);return key(d).slice(0,7)};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,10);
const eur=n=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:Math.abs(n)>=1000||Number.isInteger(n)?0:2}).format(n||0);
const num=s=>{s=String(s??'').trim().replace(/[€\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const v=parseFloat(s);return isFinite(v)?v:0};
const dec=n=>String(+(+n).toFixed(2)).replace('.',',');
const fmtDate=k=>new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'numeric',month:'long'}).format(parse(k));
const fmtMonth=ym=>new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric'}).format(parse(ym+'-01'));
const WD=['Mo','Di','Mi','Do','Fr','Sa','So'];
const MN=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];

const I={sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
wallet:'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zM3 7l12-3.5V7M16.5 13.5h1.5',trophy:'M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H4.5a4 4 0 0 0 3.8 5M16 6h3.5a4 4 0 0 1-3.8 5M12 13v4M8 20h8',
grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',spark:'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',
gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
moon:'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',drop:'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z',
dumbbell:'M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11',
target:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',repeat:'M4 11a8 8 0 0 1 14-5l2 2M20 3v5h-5M20 13a8 8 0 0 1-14 5l-2-2M4 21v-5h5',
flame:'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 2 3 2 0-3-1-5 0-7z',pill:'M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7l7-7zM7 7l7 7',
note:'M5 4h14v16H5zM8 9h8M8 13h8M8 17h5',plus:'M12 5v14M5 12h14',minus:'M5 12h14',x:'M6 6l12 12M18 6 6 18',chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',
list:'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',heart:'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',count:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v8M8 12h8',
phone:'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
calendar:'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM16 2v4M8 2v4M3 10h18',deal:'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14l-3-3',
users:'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
euro:'M18 6.5A7 7 0 1 0 18 17.5M4 10h10M4 14h10',brief:'M3 7h18v13H3zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',doc:'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6'};
const ic=n=>`<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="${I[n]}"/></svg>`;
document.querySelectorAll('[data-i]').forEach(e=>e.outerHTML=ic(e.dataset.i));

/* ---------- Designs ---------- */
const DESIGNS={
 gold:{n:'Gold-Nacht',acc:'#C9AA22',bg:'#0d0c0b',g2:'#5a3a8a'},
 aurora:{n:'Aurora',acc:'#b39bff',bg:'#0d0a18',g2:'#ff6fb5'},
 ozean:{n:'Ozean',acc:'#41c3c9',bg:'#06141a',g2:'#2a5bff'},
 rose:{n:'Rosé',acc:'#ff7aa8',bg:'#170b11',g2:'#ffb36b'},
 glut:{n:'Glut',acc:'#ff7a3d',bg:'#140a06',g2:'#ffcc33'},
 wald:{n:'Wald',acc:'#5fd6a0',bg:'#08130e',g2:'#c9e86b'},
 graphit:{n:'Graphit',acc:'#dfe4ea',bg:'#0f1114',g2:'#5b6b80'},
 hell:{n:'Hell & clean',acc:'#d4ab1e',bg:'#f1eee7',g2:'#e9c9ff',light:1}};
const OLD_THEME={violett:'aurora',mint:'wald'};
const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`};
function applyDesign(){
 const d=DESIGNS[S.design]||DESIGNS.gold,r=document.documentElement;
 r.classList.toggle('light',!!d.light);
 r.style.setProperty('--acc',d.acc);r.style.setProperty('--bg',d.bg);
 r.style.setProperty('--glow1',rgba(d.acc,d.light?.22:.3));r.style.setProperty('--glow2',rgba(d.g2,d.light?.35:.25));
 r.style.setProperty('--blur',(S.blur??18)+'px');r.style.setProperty('--g2c',d.light?'#8a5cc7':d.g2);
 document.querySelector('meta[name=theme-color]').content=d.bg;
}

/* ---------- Widget-Typen ---------- */
const WT={
 sleep:{t:'Schlaf',i:'moon',def:{goal:7.5,items:[{k:'handy',t:'Handy 30 Min vor dem Schlafen weg'},{k:'koffein',t:'Kein Koffein nach 14 Uhr'}]},
  f:[['goal','Schlafziel in Stunden','num',[4,12,.5]],['items','Checkliste','list']]},
 water:{t:'Wasser & Essen',i:'drop',def:{goalL:2,glass:250,items:[{k:'gemuese',t:'Gemüse zum Mittag'},{k:'protein',t:'Protein zu jeder Mahlzeit'}]},
  f:[['goalL','Tagesziel in Litern','num',[.5,6,.25]],['glass','Glasgröße','sel',[[200,'0,2 l'],[250,'0,25 l'],[330,'0,33 l'],[400,'0,4 l'],[500,'0,5 l']]],['items','Checkliste','list']]},
 move:{t:'Training',i:'dumbbell',def:{label:'Training',perWeek:3,days:[0,2,4],units:[{k:'kraft',t:'Kraft'},{k:'cardio',t:'Cardio'},{k:'mobility',t:'Mobility'},{k:'sport',t:'Sport'}],items:[{k:'stretch',t:'10 Min Stretching'},{k:'steps',t:'8.000 Schritte'}]},
  f:[['label','Wie heißt dein Training?','text'],['perWeek','Ziel: Einheiten pro Woche','num',[1,14,1]],['days','Feste Trainingstage (leer = jeder Tag)','days'],['units','Einheiten zur Auswahl','list'],['items','Tägliche Checkliste','list']]},
 paar:{t:'Paar-Challenges',i:'heart',def:{},f:[],sc:false},
 focus:{t:'Top Fokus',i:'target',def:{n:3},f:[['n','Anzahl Aufgaben','num',[1,6,1]]]},
 budget:{t:'Budget heute',i:'wallet',def:{},f:[],sc:false},
 habit:{t:'Gewohnheit der Woche',i:'repeat',def:{name:'Deep Work 25 Min',perWeek:7},f:[['name','Gewohnheit','text'],['perWeek','Ziel: Tage pro Woche','num',[1,7,1]]]},
 streak:{t:'Streak',i:'flame',def:{label:'Tage ohne Zucker',start:null},f:[['label','Wofür zählst du?','text'],['start','Gestartet am (leer = noch nicht)','date']],sc:false,add:1},
 supps:{t:'Supplements',i:'pill',def:{items:[{k:'Vitamin D',t:'Vitamin D'},{k:'Magnesium',t:'Magnesium'},{k:'Omega 3',t:'Omega 3'}]},f:[['items','Supplements','list']]},
 note:{t:'Notiz zum Tag',i:'note',def:{ph:'Was lief gut? Was nimmst du mit?'},f:[['ph','Platzhaltertext','text']],sc:false},
 check:{t:'Checkliste',i:'list',def:{items:[{k:'',t:'Erster Punkt'}]},f:[['items','Punkte','list']],add:1},
 counter:{t:'Zähler',i:'count',def:{goal:20,step:5,unit:'Seiten'},f:[['goal','Tagesziel','num',[1,100000,1]],['step','Schritt pro Tipp','num',[1,10000,1]],['unit','Einheit','text']],add:1},
 calls:{t:'Anrufe',i:'phone',def:{goal:20},f:[['goal','Tagesziel','num',[1,1000,1]]],firm:1,br:'sales'},
 appts:{t:'Termine',i:'calendar',def:{goal:4},f:[['goal','Tagesziel','num',[1,100,1]]],firm:1,br:'sales'},
 deals:{t:'Abschlüsse',i:'deal',def:{goal:1},f:[['goal','Tagesziel','num',[1,100,1]]],firm:1,br:'sales'},
 refs:{t:'Empfehlungen',i:'users',def:{goal:2},f:[['goal','Tagesziel','num',[1,100,1]]],firm:1,br:'sales'},
 hours:{t:'Arbeitsstunden',i:'clock',def:{goal:40},f:[['goal','Wochenziel in Stunden','num',[1,100,1]]],firm:1,br:'craft'},
 offers:{t:'Angebote & Nachfassen',i:'doc',def:{},f:[],firm:1,br:'craft'},
 revenue:{t:'Umsatz & Aufträge',i:'euro',def:{goal:0},f:[['goal','Umsatzziel pro Monat in € netto (0 = keins)','num',[0,10000000,100]]],firm:1,br:'craft',sc:false},
 ffocus:{t:'Fokus',i:'target',def:{n:3},f:[['n','Anzahl Aufgaben','num',[1,6,1]]],firm:1,br:'craft'},
 cal:{t:'Kalender',i:'calendar',def:{},f:[],sc:false,add:1}};
const FIRMW=['calls','appts','deals','refs'],CRAFTW=['hours','offers','revenue','ffocus'];
const DEFBIZ={name:'',street:'',zip:'',city:'',phone:'',mail:'',web:'',taxId:'',iban:'',bank:'',rate:55,markup:15,travel:25,tax:19,validDays:30,followDays:3,
 intro:'vielen Dank für Ihre Anfrage. Gerne biete ich Ihnen folgende Leistungen an:',outro:'Ich freue mich auf Ihren Auftrag. Bei Fragen erreichen Sie mich jederzeit.'};
const DEFSP=[{k:'av',t:'Altersvorsorge'},{k:'va',t:'Vermögensaufbau'},{k:'sach',t:'Sachversicherung'},{k:'kl',t:'Kranken & Leben'},{k:'bau',t:'Baufinanzierung'},{k:'so',t:'Sonstiges'}];
const BUILTIN=['sleep','water','move','paar','focus','budget','habit','streak','supps','note'];
const DEFW=()=>BUILTIN.map(t=>({id:t,type:t,on:true,title:'',score:true,cfg:structuredClone(WT[t].def)}));
const wTitle=w=>w.title||WT[w.type].t;

const CATALOG=[
 ['Mindset',[['7 Tage Morgenroutine',7,1],['30 Tage Journaling',30,1],['21 Tage kein Handy vor 9 Uhr',21,2],['30 Tage 10 Min Meditation',30,2]]],
 ['Fitness',[['21 Tage täglich spazieren',21,1],['14 Tage Core',14,2],['30 Tage 100 Liegestütze',30,3],['7 Tage Mobility am Morgen',7,1]]],
 ['Ernährung',[['14 Tage ohne Zucker',14,3],['30 Tage alkoholfrei',30,2],['7 Tage Gemüse zu jeder Mahlzeit',7,1],['5 Tage selbst kochen',5,1]]],
 ['Business',[['30 Tage 10 Kaltakquise-Calls',30,3],['21 Tage täglich posten',21,2],['14 Tage 90 Min Deep Work',14,2],['7 Tage Inbox Zero',7,1]]],
 ['Geld',[['30 Tage keine Spontankäufe',30,3],['14 Tage jede Ausgabe tracken',14,1],['7 Tage No-Spend-Week',7,2]]]];
const CCAT=[['30 Tage zusammen alkoholfrei',30,2],['21 Tage gemeinsam spazieren',21,1],['14 Tage kein Handy beim Essen',14,1],['7 Tage zusammen kochen',7,1],['30 Tage 10.000 Schritte',30,2],['14 Tage keine Spontankäufe',14,2],['21 Tage jeden Abend 10 Min reden ohne Handy',21,1],['30 Tage zuckerfrei',30,3]];
const MEDALS=[3,7,14,30,60,100,180,365];
const DEFPLAN={income:[],fixed:[],save:0,cats:[{id:'c1',name:'Lebensmittel',limit:0},{id:'c2',name:'Essen gehen',limit:0},{id:'c3',name:'Tanken',limit:0},{id:'c4',name:'Freizeit',limit:0},{id:'c5',name:'Shopping',limit:0},{id:'c6',name:'Sonstiges',limit:0}]};
const DEFS={name:'',design:'gold',blur:18,challenges:[],widgets:null,firm:null};

function fixS(v){
 const raw=v||{};v={...structuredClone(DEFS),...raw};
 if(!DESIGNS[raw.design])v.design=OLD_THEME[raw.theme]||(DESIGNS[raw.theme]?raw.theme:'gold');
 if(!Array.isArray(v.widgets)){
  const w=DEFW(),g=t=>w.find(x=>x.type===t).cfg;
  if(v.sleepGoal)g('sleep').goal=v.sleepGoal;
  if(v.waterGoal)g('water').goalL=v.waterGoal*.25;
  if(v.habit)g('habit').name=v.habit;
  if(v.streakLabel)g('streak').label=v.streakLabel;
  if(v.streakStart)g('streak').start=v.streakStart;
  if(Array.isArray(v.supps))g('supps').items=v.supps.map(s=>({k:s,t:s}));
  v.widgets=w;
 }
 v.widgets=v.widgets.filter(w=>w&&WT[w.type]).map(w=>({on:true,title:'',score:true,...w,cfg:{...structuredClone(WT[w.type].def),...(w.cfg||{})}}));
 if(!raw.calAdded&&!v.widgets.some(w=>w.type==='cal')){const i=v.widgets.findIndex(w=>w.type==='focus');v.widgets.splice(i<0?0:i,0,{id:'cal',type:'cal',on:true,title:'',score:false,cfg:{}})}
 v.calAdded=1; // einmalig für alle einfügen, danach darf man es löschen
 if(!v.widgets.some(w=>w.type==='paar')){const i=v.widgets.findIndex(w=>w.type==='move');v.widgets.splice(i<0?v.widgets.length:i+1,0,{id:'paar',type:'paar',on:true,title:'',score:true,cfg:{}})}
 if(!Array.isArray(v.challenges))v.challenges=[];
 v.firm={on:false,goal:0,branch:'sales',...(raw.firm||{})};v.firm.biz={...DEFBIZ,...(v.firm.biz||{})};if(!Array.isArray(v.firm.sparten)||!v.firm.sparten.length)v.firm.sparten=structuredClone(DEFSP);
 return v;
}

/* ---------- State ---------- */
let S=fixS(null),D={},M={},H={plan:null,tx:{},ch:{},pl:{}};
let CK=null,HHI=null,TMI=null,O={},EV={},KAT=null,LOGO=null,calYm=null,calSel=null,calDraft=null,ofId=null,ofF='all',ofKatOpen=false;
function loadCache(u){CK='jp1:'+u;S=fixS(null);D={};M={};H={plan:null,tx:{},ch:{},pl:{}};HHI=null;TMI=null;O={};EV={};KAT=null;LOGO=null;try{const c=JSON.parse(localStorage.getItem(CK)||'null');if(c){S=fixS(c.S);D=c.D||{};M=c.M||{};if(c.H)H={plan:c.H.plan||null,tx:c.H.tx||{},ch:c.H.ch||{},pl:c.H.pl||{},fst:c.H.fst||{},fgoal:c.H.fgoal||null,cal:c.H.cal||{},fcal:c.H.fcal||{}};HHI=c.HHI||null;TMI=c.TMI||null;O=c.O||{};EV=c.EV||{};for(const k of c.P||[])if(typeof k==='string'){pend[k]=1;fail[k]=1}KAT=c.KAT||null;LOGO=c.LOGO||null}}catch(e){}}
{const last=localStorage.getItem('jp1:last');if(last)loadCache(last)}
let cur=todayK(),bm=ymOf(cur),view='heute',txCat=null,editMode=false,needRender=false,draft=null;
let tdb=null,tstUnsub=null,tstYear=null,dealOpen=null,dealSp=null,dealAmt='',rankK='calls';
let db=null,col=null,ready=false,hhReady=false,plReady=false,me=null,armDel=null,sample=null,txUnsub=null,txYear=null,stUnsub=null,stYear=null;
const pend={},busy={},again={},timers={},ver={},fail={};
const day=(k=cur)=>D[k]||(D[k]={});
const plan=()=>H.plan||DEFPLAN;
const editPlan=()=>H.plan||(H.plan=structuredClone(DEFPLAN));
const ref=id=>id==='hh'?db.doc('household/main'):id.startsWith('pl:')?db.doc('household/main/plog/'+id.slice(3)):col.doc(id);
const body=id=>id==='settings'?S:id==='hh'?H.plan:id.startsWith('pl:')?H.pl[id.slice(3)]:id==='katalog'?KAT:id==='logo'?LOGO:id[0]==='o'?O[id.slice(1)]:id[0]==='e'?EV[id.slice(1)]:D[id.slice(1)];
const isReady=id=>id==='hh'?hhReady:id.startsWith('pl:')?plReady:ready;
const setSync=t=>{$('sync').textContent=t;$('sync2').textContent='Status: '+t};
function cache(){if(!CK)return;try{localStorage.setItem(CK,JSON.stringify({S,D,M,H,HHI,TMI,O,EV,KAT,LOGO,P:Object.keys(pend)}))}catch(e){}}
/* Modus Privat / Firma (pro Gerät). Firmen-Widgets haben m:'f'. */
const mode=()=>S.firm?.on&&localStorage.getItem('jp-mode')==='f'?'f':'p';
const branch=()=>S.firm?.branch==='craft'?'craft':'sales';
const wBr=w=>w.br||WT[w.type]?.br; // Firmen-Widgets mit Branche erscheinen nur in dieser Branche
const inMode=w=>(w.m==='f')===(mode()==='f')&&(w.m!=='f'||!wBr(w)||wBr(w)===branch());
const modeW=()=>S.widgets.filter(inMode);
function save(id){statHook(id);cache();pend[id]=1;ver[id]=(ver[id]||0)+1;if(!db||!isReady(id))return;clearTimeout(timers[id]);timers[id]=setTimeout(()=>flush(id),500)}
async function flush(id){
 if(busy[id]){again[id]=1;return}
 if(body(id)==null&&/^[eo]/.test(id)){delete pend[id];delete fail[id];return} // inzwischen gelöscht: nichts Leeres schreiben
 busy[id]=1;const v=ver[id];
 try{await ref(id).set(JSON.parse(JSON.stringify(body(id)||{})));setSync('Synchronisiert');delete fail[id]}
 catch(e){fail[id]=1;setSync(e?.code==='quota_exceeded'?'Speicher voll':e?.code==='invalid_argument'?'Keine Schreibrechte, nur lokal':'Nur lokal gespeichert')}
 busy[id]=0;
 if(again[id]){again[id]=0;flush(id)}else if(ver[id]===v&&!fail[id])delete pend[id]; // bei Fehler bleibt pend: Snapshot überschreibt nicht, später neuer Versuch
 cache();
}
function addTx(x){H.tx[x.id]=x;cache();if(db)db.doc('household/main/tx/'+x.id).set(x).catch(e=>setSync(e?.code==='invalid_argument'?'Keine Schreibrechte fürs Budget':'Buchung nur lokal gespeichert'))}
function rmTx(id){delete H.tx[id];cache();if(db)db.doc('household/main/tx/'+id).delete().catch(()=>setSync('Löschen fehlgeschlagen'))}

/* ---------- Rechnen ---------- */
const hours=d=>{if(!d?.bed||!d?.wake)return 0;const m=t=>{const[h,mi]=t.split(':').map(Number);return h*60+mi};return((m(d.wake)-m(d.bed)+1440)%1440)/60};
const fmtH=h=>Math.floor(h)+':'+pad(Math.round((h%1)*60));
const wml=d=>d?.wml??((d?.water||0)*250);
const isTDay=(c,k)=>!c.days?.length||c.days.includes(dow(k));
function wScore(w,d,k){
 const c=w.cfg,ck=it=>(it||[]).map(i=>[d.checks?.[i.k]?1:0,.5]);
 switch(w.type){
  case 'sleep':return[[hours(d)>=c.goal-.01?1:0,1],...ck(c.items)];
  case 'water':return[[wml(d)>=c.goalL*1000?1:0,1],...ck(c.items)];
  case 'move':{const r=ck(c.items);if(isTDay(c,k)||d.gym)r.unshift([d.gym?1:0,1]);return r}
  case 'focus':{const f=(d.focus||[]).slice(0,c.n);return[[f.filter(x=>x?.t&&x.done).length/c.n,1]]}
  case 'habit':return[[d.habit?1:0,1]];
  case 'supps':return c.items.length?[[c.items.every(i=>d.supps?.[i.k])?1:0,1]]:[];
  case 'check':return ck(c.items);
  case 'counter':case 'calls':case 'appts':case 'deals':case 'refs':return[[Math.min(1,(d.c?.[w.id]||0)/(c.goal||1)),1]];
  case 'hours':return[[Math.min(1,(d.c?.[w.id]||0)/((c.goal||40)/5)),1]];
  case 'ffocus':{const f=(d.ffocus||[]).slice(0,c.n);return[[f.filter(x=>x?.t&&x.done).length/c.n,1]]}
  case 'offers':return k===todayK()?[[JPOffer.followDue(Object.values(O),k).length?0:1,1]]:[];
  default:return[];
 }
}
function modeData(d){ // hat der Tag Einträge im aktiven Modus? (Firma: nur Widgets der aktuellen Branche)
 const fw=new Set(S.widgets.filter(w=>w.m==='f').map(w=>w.id)),c=Object.keys(d.c||{});
 if(mode()==='f'){const bw=new Set(modeW().map(w=>w.id)),cr=branch()==='craft';return c.some(k=>bw.has(k))||(!cr&&!!d.deals?.length)||(cr&&!!d.ffocus?.length)}
 return Object.keys(d).some(x=>x!=='coach'&&x!=='deals'&&x!=='ffocus'&&(x!=='c'||c.some(k=>!fw.has(k))));
}
function score(k){
 const d=D[k];if(!d||!modeData(d))return null;
 let p=0,t=0;
 for(const w of modeW())if(w.on&&w.score!==false)for(const[v,wt]of wScore(w,d,k)){t+=wt;p+=wt*v}
 return t?Math.round(p/t*100):null;
}
function trainStats(c,k){
 const y=k.slice(0,4);let n=0,mins=0;
 for(const x in D)if(x.startsWith(y)&&D[x].gym){n++;mins+=+D[x].min||0}
 const mon0=addDays(k,-dow(k)),wc=m=>{let s=0;for(let i=0;i<7;i++)if(D[addDays(m,i)]?.gym)s++;return s};
 const wk=wc(mon0);let ws=wk>=c.perWeek?1:0,m=addDays(mon0,-7);
 for(let j=0;j<104&&wc(m)>=c.perWeek;j++){ws++;m=addDays(m,-7)}
 return{n,mins,wk,ws,mon0};
}
function budgetOf(ym){
 const P=plan(),sum=(a,f)=>a.reduce((s,x)=>s+(+x[f]||0),0),inc=sum(P.income,'amt'),fix=sum(P.fixed,'amt'),sv=+P.save||0;
 const tx=Object.values(H.tx).filter(x=>x?.date?.startsWith(ym)),spent=sum(tx,'amt');
 const per={};tx.forEach(x=>per[x.cat]=(per[x.cat]||0)+(+x.amt||0));
 const free=inc-fix-sv-spent,now=todayK(),dim=new Date(+ym.slice(0,4),+ym.slice(5),0).getDate();
 const left=ym===ymOf(now)?dim-parse(now).getDate()+1:ym>ymOf(now)?dim:0;
 return{inc,fix,sv,spent,per,free,left,perDay:left?free/left:null,tx};
}
const hasOld=()=>{const b=S.budget;return !!(b&&(b.income?.length||b.fixed?.length||+b.save||b.cats?.some(c=>+c.limit)))||Object.values(M).some(m=>m?.tx?.length)};
function chal(c){
 const span=Math.max(0,diff(c.start,cur)),log=c.log||{};
 const done=Object.keys(log).filter(k=>log[k]).length;
 let missed=0;for(let i=0;i<Math.min(span,c.len);i++)if(!log[addDays(c.start,i)])missed++;
 return{done,missed,jok:Math.max(1,Math.floor(c.len/7)),dayN:Math.min(span+1,c.len),fin:done>=c.len};
}

const pname=p=>p.uid===me?'Du':(p.name||'Partner');
function cstat(c){
 const ps=Object.values(H.pl).filter(p=>p?.chal===c.id),mine=ps.find(p=>p.uid===me)||{uid:me,name:S.name,log:{}};
 const people=[mine,...ps.filter(p=>p.uid!==me)],span=Math.max(0,diff(c.start,cur));
 const cnt=p=>Object.keys(p.log||{}).filter(k=>p.log[k]&&k>=c.start&&diff(c.start,k)<c.len).length;
 let both=0,missed=0;
 for(let i=0;i<Math.min(span+1,c.len);i++){const k=addDays(c.start,i);if(people.every(p=>p.log?.[k]))both++;else if(i<span)missed++}
 return{people,both,missed,cnt,jok:Math.max(1,Math.floor(c.len/7)),dayN:Math.min(span+1,c.len),fin:both>=c.len};
}
const inRange=c=>{const n=diff(c.start,cur);return n>=0&&n<c.len};
function startCouple(title,len,lv){if(!db||!title)return;const id=uid(),x={id,title,len,lv,start:cur,by:S.name||'',ts:Date.now()};H.ch[id]=x;cache();db.doc('household/main/chal/'+id).set(x).catch(e=>setSync(e?.code==='invalid_argument'?'Keine Schreibrechte für Paar-Challenges':'Paar-Challenge nicht gespeichert'));render()}
function toggleCouple(cid){if(!db||!me)return;const k=cid+'_'+me,p=H.pl[k]||(H.pl[k]={chal:cid,uid:me,name:'',log:{}});p.name=S.name||'';p.log={...(p.log||{}),[cur]:!p.log?.[cur]};save('pl:'+k);render()}
function coupleBtn(c){const on=cstat(c).people[0].log?.[cur];return inRange(c)?`<button class="${on?'btn':'chip'}" data-a="cDo" data-k="${esc(c.id)}" style="flex:none">${on?'Heute ✓':'Abhaken'}</button>`:''}

/* ---------- Zeichnen ---------- */
function gauge(h){
 const n=41,cx=120,cy=118,f=Math.min(h/10,1);let s='';
 for(let i=0;i<n;i++){const a=Math.PI*(1-i/(n-1)),r1=i%5?86:78,r2=102,on=h>0&&i/(n-1)<=f;
  s+=`<line x1="${(cx+r1*Math.cos(a)).toFixed(1)}" y1="${(cy-r1*Math.sin(a)).toFixed(1)}" x2="${(cx+r2*Math.cos(a)).toFixed(1)}" y2="${(cy-r2*Math.sin(a)).toFixed(1)}"${on?' class="on"':''}/>`}
 [['Wenig',.25],['Okay',.55],['Gut',.75],['Top',.92]].forEach(([l,v])=>{const a=Math.PI*(1-v),r=114;s+=`<text x="${(cx+r*Math.cos(a)).toFixed(1)}" y="${(cy-r*Math.sin(a)).toFixed(1)}" text-anchor="middle">${l}</text>`});
 s+=`<text class="big" x="${cx}" y="${cy-8}" text-anchor="middle">${h?fmtH(h):'–:–'}<tspan style="font:600 14px Manrope"> h</tspan></text>`;
 return `<svg class="gauge" viewBox="0 -6 240 132" role="img" aria-label="Schlafdauer">${s}</svg>`;
}
function glass(f){
 const top=12,bot=138,y=(bot-(bot-top)*Math.min(f,1)).toFixed(1);
 return `<svg class="glass" viewBox="0 0 120 150" role="img" aria-label="Wasserglas"><defs><clipPath id="gc"><path d="M14 12h92l-10 126H24z"/></clipPath><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--water);stop-opacity:.95"/><stop offset="1" style="stop-color:var(--water);stop-opacity:.45"/></linearGradient></defs>
 <g clip-path="url(#gc)"><rect width="120" height="150" style="fill:var(--soft)"/>${f>0?`<path d="M0 ${y}q15-6 30 0t30 0t30 0t30 0V150H0z" fill="url(#wg)"/>`:''}</g>
 <path d="M14 12h92l-10 126H24z" fill="none" style="stroke:var(--mut)" stroke-opacity=".6" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 24l7 98" stroke="rgba(255,255,255,.3)" stroke-width="5" stroke-linecap="round"/></svg>`;
}
const ringSvg=(f,sw=5)=>`<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="none" style="stroke:var(--soft)" stroke-width="${sw}"/><circle cx="32" cy="32" r="27" fill="none" style="stroke:var(--acc)" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="169.6" stroke-dashoffset="${(169.6*(1-Math.max(0,Math.min(1,f)))).toFixed(1)}"/></svg>`;
const checks=(list,d)=>(list||[]).map(({k,t})=>`<button class="ck${d.checks?.[k]?' on':''}" data-a="ck" data-k="${esc(k)}"><i></i><span>${esc(t)}</span></button>`).join('');
const capsule=`<svg viewBox="0 0 30 16" aria-hidden="true"><rect x="1" y="1" width="28" height="14" rx="7" style="fill:var(--soft2)"/><path d="M15 1h7a7 7 0 0 1 0 14h-7z" style="fill:var(--acc)"/></svg>`;
const lv=n=>`<span class="lv">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</span>`;
const typing=()=>{const a=document.activeElement;return a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&!/range|checkbox|date|time/.test(a.type)};
const setVal=(id,v)=>{const e=$(id);if(e!==document.activeElement)e.value=v??''};

function wCard(w){
 const c=w.cfg,d=day(),T=WT[w.type];let pill='',b='';
 switch(w.type){
  case 'sleep':{const h=hours(d);pill=h?(h<6?'Zu wenig':h<c.goal?'Fast da':'Ziel erreicht'):'Ziel '+fmtH(c.goal)+' h';
   b=gauge(h)+`<div class="row" style="margin:8px 0 6px"><label class="f">Ins Bett<input type="time" data-in="bed" value="${esc(d.bed||'')}"></label><label class="f">Aufgestanden<input type="time" data-in="wake" value="${esc(d.wake||'')}"></label></div>`+checks(c.items,d);break}
  case 'water':{const ml=wml(d),g=c.goalL*1000,gl=Math.round(ml/c.glass*10)/10,ggl=Math.ceil(g/c.glass);
   pill=ml>=g?'Ziel erreicht':'Noch '+dec((g-ml)/1000)+' l';
   b=`<div class="water">${glass(ml/g)}<div><div class="big dot">${dec(ml/1000)}<span style="font:600 16px Manrope"> / ${dec(c.goalL)} l</span></div><div class="mut">${dec(gl)} von ${ggl} Gläsern à ${dec(c.glass/1000)} l</div>
    <div class="row" style="margin-top:12px"><button class="btn" data-a="w" data-k="1" style="flex:none">${ic('plus')}Glas</button><button class="ib" data-a="w" data-k="-1" aria-label="Glas zurück">${ic('minus')}</button></div></div></div><div style="margin-top:12px">${checks(c.items,d)}</div>`;break}
  case 'move':{const s=trainStats(c,cur),td=isTDay(c,cur),u=c.units.find(x=>x.k===d.unit);pill=s.wk+' / '+c.perWeek+' Woche';
   b=`<div class="week">${WD.map((l,i)=>{const k=addDays(s.mon0,i);return `<div class="${D[k]?.gym?'on':''} ${k===cur?'now':''} ${c.days.includes(i)?'td':''}"><i></i>${l}</div>`}).join('')}</div>`+
   (d.gym?`<div class="done"><span>${esc(c.label)} erledigt${u?' · '+esc(u.t):''}${d.min?' · '+(+d.min)+' Min':''}</span><button data-a="gymUndo">Rückgängig</button></div>`
   :`<p class="mut" style="margin:12px 0 4px">${td?'Heute ist Trainingstag. Zieh durch!':'Heute ist Ruhetag. Training zählt trotzdem.'}</p>
    ${c.units.length?`<div class="cats" style="margin:8px 0">${c.units.map(x=>`<button class="chip${d.unit===x.k?' on':''}" data-a="unit" data-k="${esc(x.k)}">${esc(x.t)}</button>`).join('')}</div>`:''}
    <input type="number" inputmode="numeric" data-in="min" placeholder="Minuten (optional)" value="${d.min||''}">
    <div class="slide"><div class="fill" style="width:0"></div><span>Wischen: ${esc(c.label)} erledigt</span><input type="range" data-in="gym" min="0" max="100" value="0" aria-label="${esc(c.label)} erledigt"></div>`)+
   `<div class="stats" style="margin:10px 0 6px"><div><b class="dot">${s.n}</b><span>Einheiten ${cur.slice(0,4)}</span></div><div><b class="dot">${s.ws}</b><span>Wochen in Folge</span></div>${s.mins?`<div><b class="dot">${dec(Math.round(s.mins/6)/10)}</b><span>Stunden ${cur.slice(0,4)}</span></div>`:''}</div>`+checks(c.items,d);break}
  case 'focus':{const fo=d.focus||[];pill=fo.slice(0,c.n).filter(f=>f?.t&&f.done).length+' / '+c.n;
   b=[...Array(c.n)].map((_,i)=>`<div class="fx"><button class="ck${fo[i]?.done?' on':''}" data-a="fc" data-k="${i}" aria-label="Erledigt"><i></i></button><input type="text" data-in="focus" data-k="${i}" value="${esc(fo[i]?.t||'')}" placeholder="${i===0?'Wichtigste Aufgabe':'Aufgabe '+(i+1)}"></div>`).join('');break}
  case 'budget':{const x=budgetOf(ymOf(cur)),ts=Object.values(H.tx).filter(t=>t.date===cur).reduce((a,t)=>a+(+t.amt||0),0);
   b=`<div class="row"><div><div class="mut">Heute ausgegeben</div><div class="big dot" style="font-size:32px">${esc(eur(ts))}</div></div><div><div class="mut">Frei pro Tag</div><div class="big dot" style="font-size:32px">${x.inc?esc(eur(x.perDay??x.free)):'–'}</div></div></div>
   <a class="btn" href="#budget" style="margin-top:14px;width:100%" data-a="quick">${ic('plus')}Ausgabe erfassen</a>`;break}
  case 'habit':{const m0=addDays(cur,-dow(cur));let hc=0;
   const dots=WD.map((l,i)=>{const k=addDays(m0,i),on=D[k]?.habit;if(on)hc++;return `<button class="${on?'on':''} ${k===cur?'now':''}" data-a="hd" data-k="${k}" aria-label="${l}"><i></i>${l}</button>`}).join('');
   pill=hc+' / '+c.perWeek;b=`<div style="font-weight:700;font-size:18px">${esc(c.name)}</div><div class="week">${dots}</div><div class="mut" style="margin-top:8px">${hc>=c.perWeek?'Wochenziel geschafft.':'Noch '+(c.perWeek-hc)+' Tage bis zum Wochenziel.'}</div>`;break}
  case 'streak':{const sd=c.start?Math.max(0,diff(c.start,todayK())):0,nx=MEDALS.find(m=>m>sd)||365,pv=[...MEDALS].reverse().find(m=>m<=sd)||0;
   b=`<div style="font-weight:700;font-size:18px">${esc(c.label)}</div><div class="medal" style="margin-top:12px"><div class="ring" style="width:96px;height:96px">${ringSvg(c.start?(sd-pv)/(nx-pv):0)}<b class="dot" style="font-size:30px">${sd}</b></div>
   <div><div style="font-weight:700">${c.start?(sd===1?'1 Tag':sd+' Tage'):'Noch nicht gestartet'}</div><div class="mut">${c.start?'Nächste Medaille: '+nx+' Tage':'Starte heute, zähle ab morgen.'}</div>
   <div style="margin-top:10px">${c.start?`<button class="chip" data-a="stReset" data-k="${esc(w.id)}">Rückfall, neu starten</button>`:`<button class="btn" data-a="stStart" data-k="${esc(w.id)}">Heute starten</button>`}</div></div></div>`;break}
  case 'supps':{const n=c.items.filter(i=>d.supps?.[i.k]).length;pill=n+' / '+c.items.length;
   b=`<div class="supps">${c.items.map(i=>`<button class="cap${d.supps?.[i.k]?' on':''}" data-a="supp" data-k="${esc(i.k)}">${capsule}${esc(i.t)}</button>`).join('')||'<div class="empty">Leg im Zahnrad deine Supplements an.</div>'}</div>`;break}
  case 'paar':{if(!db){b='<div class="empty">Paar-Challenges brauchen einen gemeinsamen Haushalt. Zahnrad oben rechts.</div>';break}
   const act=Object.values(H.ch).filter(inRange);pill=act.length?act.length+' aktiv':'';
   b=act.length?act.map(c=>{const s=cstat(c);return `<div class="brow"><div class="row"><b>${esc(c.title)}</b>${coupleBtn(c)}</div><div class="mut">Tag ${s.dayN} von ${c.len} · ${s.people.map(p=>esc(pname(p))+(p.log?.[cur]?' ✓':' offen')).join(' · ')}</div></div>`}).join('')
    :'<div class="empty">Noch keine Paar-Challenge.<br><br><a class="btn" href="#challenges">Eine starten</a></div>';break}
  case 'note':b=`<textarea data-in="note" placeholder="${esc(c.ph)}">${esc(d.note||'')}</textarea>`;break;
  case 'check':{const n=c.items.filter(i=>d.checks?.[i.k]).length;pill=n+' / '+c.items.length;b=checks(c.items,d)||'<div class="empty">Leg im Zahnrad deine Punkte an.</div>';break}
  case 'counter':{const v=d.c?.[w.id]||0;pill=v>=c.goal?'Ziel erreicht':'';
   b=`<div class="row" style="align-items:center"><div class="big dot">${v}<span style="font:600 16px Manrope"> / ${c.goal} ${esc(c.unit)}</span></div><button class="ib" data-a="cnt" data-k="${esc(w.id)}" data-d="-1" aria-label="Weniger">${ic('minus')}</button><button class="btn" data-a="cnt" data-k="${esc(w.id)}" data-d="1" style="flex:none">+${c.step}</button></div><div class="prog"><i style="width:${Math.min(100,v/c.goal*100)}%"></i></div>`;break}
  case 'calls':case 'appts':case 'deals':case 'refs':{const v=d.c?.[w.id]||0,dl=w.type==='deals',arm=armDel==='dm:'+w.id;pill=v>=c.goal?'Ziel erreicht':'Noch '+(c.goal-v);
   b=`<div class="row" style="align-items:center"><div class="big dot">${v}<span style="font:600 16px Manrope"> / ${c.goal}</span></div><button class="${arm?'chip':'ib'}" data-a="${dl?'dMinus':'cnt'}" data-k="${esc(w.id)}" data-d="-1" aria-label="Weniger">${arm?'Provision löschen?':ic('minus')}</button><button class="btn" data-a="${dl?'dPlus':'cnt'}" data-k="${esc(w.id)}" data-d="1" style="flex:none">+1</button></div><div class="prog"><i style="width:${Math.min(100,v/c.goal*100)}%"></i></div>`;
   if(dl&&dealOpen===w.id)b+=`<div class="dealf"><input id="dealAmt" class="amt dot" inputmode="decimal" placeholder="Provision in € (optional)" aria-label="Provision in Euro" value="${esc(dealAmt)}"><div class="cats">${S.firm.sparten.map(s=>`<button class="chip${(dealSp||S.firm.sparten[0].k)===s.k?' on':''}" data-a="dSp" data-k="${esc(s.k)}">${esc(s.t)}</button>`).join('')}</div><div class="row"><button class="btn" data-a="dSave" style="flex:none">Speichern</button><button class="btn ghost" data-a="dSkip" style="flex:none">Ohne Betrag</button><button class="chip" data-a="dCancel" style="flex:none">Abbrechen</button></div></div>`;
   else if(dl&&d.deals?.length)b+=`<p class="mut" style="margin:10px 0 0">${d.deals.length===1?'1 Provision':d.deals.length+' Provisionen'} heute: ${esc(eur(d.deals.reduce((a,x)=>a+(+x.a||0),0)))}</p>`;break}
  case 'cal':b=calCard();break;
  case 'hours':{const v=d.c?.[w.id]||0,g=(c.goal||40)/5,m0=addDays(cur,-dow(cur));let wk=0;for(let i=0;i<7;i++)wk+=+D[addDays(m0,i)]?.c?.[w.id]||0;
   pill=dec(wk)+' / '+c.goal+' h Woche';
   b=`<div class="row" style="align-items:center"><div class="big dot">${dec(v)}<span style="font:600 16px Manrope"> / ${dec(g)} h</span></div><button class="ib" data-a="hrs" data-k="${esc(w.id)}" data-d="-0.25" aria-label="Viertelstunde weniger">${ic('minus')}</button><button class="chip" data-a="hrs" data-k="${esc(w.id)}" data-d="0.25" style="flex:none">+¼</button><button class="btn" data-a="hrs" data-k="${esc(w.id)}" data-d="1" style="flex:none">+1 h</button></div><div class="prog"><i style="width:${Math.min(100,wk/c.goal*100)}%"></i></div>`;break}
  case 'ffocus':{const fo=d.ffocus||[];pill=fo.slice(0,c.n).filter(f=>f?.t&&f.done).length+' / '+c.n;
   b=[...Array(c.n)].map((_,i)=>`<div class="fx"><button class="ck${fo[i]?.done?' on':''}" data-a="ffc" data-k="${i}" aria-label="Erledigt"><i></i></button><input type="text" data-in="ffocus" data-k="${i}" value="${esc(fo[i]?.t||'')}" placeholder="${i===0?'Wichtigste Aufgabe im Betrieb':'Aufgabe '+(i+1)}"></div>`).join('');break}
  case 'offers':{const L=Object.values(O),due=JPOffer.followDue(L,cur),open=L.filter(o=>o.status==='sent').length;pill=open?open+' offen':'';
   b=due.length?due.map(o=>`<div class="brow"><div class="row"><b>${esc(o.no)} ${esc(o.customer?.name||'Ohne Namen')}</b><span class="mut">${esc(eur(JPOffer.totals(o).gross))}</span></div><div class="cats" style="margin:8px 0 0"><button class="chip" data-a="ofFollow" data-k="${esc(o.id)}">Nachgefasst</button><button class="chip" data-a="ofWon" data-k="${esc(o.id)}">Angenommen</button><button class="chip" data-a="ofLost" data-k="${esc(o.id)}">Abgelehnt</button></div></div>`).join('')
    :`<div class="empty">${open?'Heute nichts nachzufassen.':'Noch keine verschickten Angebote.'}<br><br><button class="btn" data-a="ofNew">${ic('plus')}Neues Angebot</button></div>`;break}
  case 'revenue':{const r=JPOffer.monthRevenue(Object.values(O),ymOf(cur)),g=c.goal||0,op=Object.values(O).filter(o=>o.status==='sent');pill=g?(r.sum>=g?'Ziel erreicht':'Noch '+eur(g-r.sum)):'';
   b=`<div class="big dot">${esc(eur(r.sum))}</div><div class="mut">${r.n===1?'1 Auftrag':r.n+' Aufträge'} im ${esc(fmtMonth(ymOf(cur)).split(' ')[0])} (netto)${g?' · Ziel '+esc(eur(g)):''}</div>${g?`<div class="prog"><i style="width:${Math.min(100,r.sum/g*100)}%"></i></div>`:''}${op.length?`<p class="mut" style="margin:10px 0 0">Offen: ${esc(eur(op.reduce((a,o)=>a+JPOffer.totals(o).netAfter,0)))} in ${op.length===1?'1 Angebot':op.length+' Angeboten'}</p>`:''}`;break}
 }
const cmp=JPStat.COMPARABLE.includes(w.type)&&w.share&&db?cmpBlock(w):'';
 const bar=editMode?`<div class="ebar"><button class="ib" data-a="wup" data-k="${esc(w.id)}" aria-label="Nach vorne">${ic('up')}</button><button class="ib" data-a="wdn" data-k="${esc(w.id)}" aria-label="Nach hinten">${ic('down')}</button><button class="chip" data-a="whide" data-k="${esc(w.id)}">Ausblenden</button></div>`:'';
 return `<div class="card" data-w="${esc(w.id)}"><h2>${ic(T.i)}<span>${esc(wTitle(w))}</span>${pill?`<span class="pill">${esc(pill)}</span>`:''}<button class="ib sm" data-a="wcfg" data-k="${esc(w.id)}" aria-label="${esc(wTitle(w))} einstellen">${ic('gear')}</button></h2>${b}${cmp}${bar}</div>`;
}

function render(){
 if(typing()||$('wdlg').open){needRender=true;return}
 needRender=false;applyDesign();subStat();subTeamStat();
 const h=new Date().getHours(),now=todayK();
 $('hi').textContent=(h<5?'Gute Nacht':h<11?'Guten Morgen':h<17?'Hallo':h<22?'Guten Abend':'Gute Nacht')+(S.name?', '+S.name:'');
 $('date').textContent=cur===now?'Heute, '+fmtDate(cur).split(', ')[1]:fmtDate(cur);
 $('todayBtn').hidden=cur===now;
 const sc=score(cur)??0;$('ringVal').textContent=sc;$('ringArc').style.strokeDashoffset=169.6*(1-sc/100);
 const fm=mode()==='f',cr=fm&&branch()==='craft';if(['budget','prov','angebote'].includes(view))view=cr?'angebote':fm?'prov':'budget';
 $('modeSw').hidden=!S.firm.on;$('modeSw').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===mode()));
 document.querySelector('nav a[data-v=budget]').hidden=fm;document.querySelector('nav a[data-v=prov]').hidden=!fm||cr;document.querySelector('nav a[data-v=angebote]').hidden=!cr;
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.dataset.v===view));
 document.querySelector('.top .pager').hidden=view==='budget'||view==='sport'||view==='prov'||view==='angebote'; // Budget und Provision haben eigene Monatsleiste
 document.querySelectorAll('.sec').forEach(s=>s.classList.toggle('on',s.id==='v-'+view));
 ({heute:rToday,budget:rBudget,prov:rProv,angebote:rAngebote,challenges:rChal,jahr:rYear,coach:rCoach,sport:rSport})[view]();
}
function rToday(){
 const ws=modeW(),on=ws.filter(w=>w.on),hid=ws.filter(w=>!w.on),fm=mode()==='f';
 $('v-heute').classList.toggle('editing',editMode);
 $('editBtn').innerHTML=editMode?'Fertig':ic('grid')+'Anpassen';
 $('editHint').textContent=editMode?'Sortiere, blende aus oder füge eigene Widgets hinzu.':'Tippe aufs Zahnrad eines Widgets, um es einzustellen.';
 $('tgrid').innerHTML=(fm?teamCards():'')+on.map(wCard).join('')+(editMode||!on.length?`<div class="card wide"><h2>${ic('grid')}Widgets verwalten</h2>
  <div class="f">Ausgeblendet</div><div class="cats">${hid.length?hid.map(w=>`<button class="chip" data-a="wshow" data-k="${esc(w.id)}">${ic('plus')}${esc(wTitle(w))}</button>`).join(''):'<span class="mut">Keine</span>'}</div>
  <div class="f">Eigenes Widget hinzufügen</div><div class="cats">${Object.entries(WT).filter(([k,T])=>T.add&&(!fm||k==='counter'||k==='cal')&&(k!=='cal'||!ws.some(w=>w.type==='cal'))).map(([k,T])=>`<button class="chip" data-a="wadd" data-k="${k}">${ic(T.i)}${T.t}</button>`).join('')}</div>
  ${editMode?'<button class="btn" data-a="edit">Fertig</button>':''}</div>`:'');
}

function rBudget(){
 const b=budgetOf(bm),P=plan(),cats=P.cats;
 $('bMonth').textContent=fmtMonth(bm);
 $('migr').hidden=!(hasOld()&&!S.budgetMigrated&&(!db||hhReady));
 if(!b.inc){$('bHero').innerHTML=`<div class="empty">Tragt unten im Monatsplan eure Einnahmen und Fixkosten ein, dann seht ihr hier sofort, was frei ist.<br><br><a class="btn" href="#plan" data-a="toPlan">Zum Monatsplan</a></div>`;$('bPill').textContent=''}
 else{
  const tot=Math.max(b.inc,b.fix+b.spent+b.sv),w=v=>(Math.max(0,v)/tot*100).toFixed(1)+'%',pc=v=>b.inc>0?Math.min(100,Math.max(0,Math.round(v/b.inc*100)))+'%':'0%';
  $('bPill').textContent=b.free<0?'Überzogen':b.left?'Noch '+b.left+' Tage':'Abgeschlossen';$('bPill').className='pill'+(b.free<0?' bad':'');
  $('bHero').innerHTML=`<div class="row" style="align-items:flex-end"><div style="flex:1 1 220px"><div class="dot" style="font-size:clamp(40px,9vw,64px);line-height:1;color:${b.free<0?'var(--bad)':'var(--ink)'}">${esc(eur(b.free))}</div>
   <div class="mut" style="margin-top:6px">${b.perDay!=null?'≈ <b style="color:var(--ink)">'+esc(eur(b.perDay))+'</b> pro Tag für die restlichen '+b.left+' Tage':'Restbetrag dieses Monats'}</div></div>
   <div class="stats" style="flex:2 1 320px;margin:0">${[[b.inc,'Einnahmen'],[b.fix,'Fixkosten'],[b.spent,'Ausgegeben'],[b.sv,'Sparziel']].map(([v,l])=>`<div><b class="dot">${esc(eur(v))}</b><span>${l}</span></div>`).join('')}</div></div>
   <div class="stack"><i style="width:${w(b.fix)};background:var(--soft2)"></i><i style="width:${w(b.spent)};background:${b.free<0?'var(--bad)':'var(--acc)'}"></i><i style="width:${w(b.sv)};background:var(--water)"></i></div>
   <div class="keys"><span style="--c:var(--soft2)">Fixkosten ${pc(b.fix)}</span><span style="--c:var(--acc)">Ausgaben ${pc(b.spent)}</span><span style="--c:var(--water)">Sparen ${pc(b.sv)}</span><span style="--c:var(--soft)">Frei ${pc(b.free)}</span></div>`;
 }
 if(!cats.some(c=>c.id===txCat))txCat=cats[0]?.id||null;
 $('txCats').innerHTML=cats.map(c=>`<button type="button" class="chip${c.id===txCat?' on':''}" data-a="txCat" data-k="${esc(c.id)}">${esc(c.name||'Ohne Namen')}</button>`).join('');
 {const td=$('txDate');if(td!==document.activeElement&&(!td.value||ymOf(td.value)!==bm))td.value=ymOf(cur)===bm?cur:bm+'-01'}
 $('nameHint').hidden=!!S.name;
 $('bCats').innerHTML=cats.map(c=>{const s=b.per[c.id]||0,l=+c.limit||0,over=l&&s>l;
  return `<div class="brow"><div class="row"><b>${esc(c.name||'Ohne Namen')}</b><span class="${over?'pill bad':'mut'}">${esc(eur(s))}${l?' von '+esc(eur(l)):''}</span></div>${l?`<div class="prog"><i style="width:${Math.min(100,s/l*100)}%;background:${over?'var(--bad)':'var(--acc)'}"></i></div>`:''}</div>`}).join('')+(cats.some(c=>+c.limit)?'':'<p class="note">Setzt im Monatsplan Limits pro Kategorie, dann gibt es Fortschrittsbalken.</p>');
 const tx=[...b.tx].sort((a,c)=>c.date.localeCompare(a.date)||(c.ts||0)-(a.ts||0));
 $('txCount').textContent=tx.length+(tx.length===1?' Buchung':' Buchungen');
 $('txList').innerHTML=tx.length?tx.map(x=>{const c=cats.find(c=>c.id===x.cat);return `<div class="tx"><div><b>${esc(eur(+x.amt))}</b> <span class="mut">${esc(c?.name||'Ohne Kategorie')}</span><small>${esc(new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'numeric',month:'short'}).format(parse(x.date)))}${x.note?' · '+esc(x.note):''}${x.by?' · '+esc(x.by):''}</small></div><button class="${armDel===x.id?'chip':'ib'}" data-a="txRm" data-k="${esc(x.id)}" aria-label="Löschen">${armDel===x.id?'Wirklich löschen?':ic('x')}</button></div>`}).join(''):'<div class="empty">Noch keine Ausgaben in diesem Monat.</div>';
 const y=bm.slice(0,4),ms=MN.map((_,i)=>y+'-'+pad(i+1)),vals=ms.map(m=>budgetOf(m).spent),mx=Math.max(...vals,1);
 $('bYear').innerHTML=ms.map((m,i)=>`<div class="${m===bm?'cur':''}"><i class="${vals[i]?'':'n'}" style="height:${Math.max(3,vals[i]/mx*100)}%"></i>${MN[i][0]}</div>`).join('');
 const tot=vals.reduce((a,v)=>a+v,0);$('bYearNote').textContent=tot?'Gesamt '+y+': '+eur(tot)+' variable Ausgaben':'Noch keine Ausgaben in '+y+'.';
 rPlan();
}
function rPlan(){
 if($('plan').contains(document.activeElement)&&typing())return;
 if(db&&!hhReady){['pIn','pFix','pCat'].forEach(i=>$(i).innerHTML='<p class="mut">Lädt…</p>');return}
 const P=plan(),row=(list,i,x,f)=>`<div class="pl"><input type="text" data-p="${list}" data-i="${i}" data-f="name" value="${esc(x.name)}" placeholder="Name"><input data-p="${list}" data-i="${i}" data-f="${f}" inputmode="decimal" value="${+x[f]?esc(dec(x[f])):''}" placeholder="0 €"><button class="ib" data-a="pRm" data-p="${list}" data-k="${i}" aria-label="Entfernen">${ic('x')}</button></div>`;
 $('pIn').innerHTML=P.income.map((x,i)=>row('income',i,x,'amt')).join('');
 $('pFix').innerHTML=P.fixed.map((x,i)=>row('fixed',i,x,'amt')).join('');
 $('pCat').innerHTML=P.cats.map((x,i)=>row('cats',i,x,'limit')).join('');
 setVal('pSave',+P.save?dec(P.save):'');
}

function rCouple(){
 const el=$('cpActive');
 if(!db){el.innerHTML='<div class="empty">Paar-Challenges brauchen einen gemeinsamen Haushalt. Melde dich an und lade deine Partnerin oder deinen Partner über das Zahnrad ein.</div>';$('cpNew').hidden=true;$('cpPill').textContent='';return}
 $('cpNew').hidden=false;{const m=$('cpMore');if(m&&!m.dataset.init){m.open=!Object.values(H.ch).filter(inRange).length;m.dataset.init=1}};
 const list=Object.values(H.ch).sort((a,b)=>(a.ts||0)-(b.ts||0));
 $('cpPill').textContent=list.length?list.length+' aktiv':'';
 el.innerHTML=list.length?list.map(c=>{const s=cstat(c),jl=s.jok-s.missed,ns=s.people.map(s.cnt),top=Math.max(...ns),lead=ns.filter(n=>n===top).length===1&&top>0&&s.people.length>1;
  return `<div class="cc"><div class="cch"><div class="badge dot">${s.fin?'✓':s.dayN}<small>${s.fin?'fertig':'von '+c.len}</small></div><div><b>${esc(c.title)}</b><span class="mut">${lv(c.lv||1)}Zusammen geschafft: ${s.both} · ${jl>=0?'Team-Joker: '+jl+' von '+s.jok:'Joker aufgebraucht, weiter geht\'s'}</span><div class="prog"><i style="width:${Math.min(100,s.both/c.len*100)}%"></i></div></div><button class="${armDel===c.id?'chip':'ib'}" data-a="cRm" data-k="${esc(c.id)}" aria-label="Beenden">${armDel===c.id?'Wirklich beenden?':ic('x')}</button></div>
  ${s.people.map((p,i)=>{const n=ns[i],on=p.log?.[cur],mine=p.uid===me;return `<div class="pr"><span class="av${mine?'':' b'}">${esc((p.uid===me?(S.name||'Du'):pname(p))[0].toUpperCase())}</span><div><div class="row" style="justify-content:space-between"><b style="flex:none">${esc(pname(p))}${lead&&n===top?' <span class="pill">führt</span>':''}</b><span class="mut" style="flex:none">${n} ${n===1?'Tag':'Tage'}</span></div><div class="prog"><i style="width:${Math.min(100,n/c.len*100)}%${mine?'':';background:var(--g2c)'}"></i></div></div>${mine?coupleBtn(c):`<span class="pill${on?'':' off'}">${on?'Heute ✓':'Heute offen'}</span>`}</div>`}).join('')}
  ${s.people.length<2?'<p class="note">Die andere Person erscheint hier nach ihrem ersten Haken.</p>':''}</div>`}).join(''):'<div class="empty">Noch keine Paar-Challenge. Startet unten eure erste.</div>';
 $('cpCat').innerHTML=CCAT.map(([t,n,l],i)=>`<div class="ch"><div class="badge dot">${n}<small>Tage</small></div><div><b>${esc(t)}</b><span class="mut">${lv(l)}${['','Leicht','Mittel','Hart'][l]}</span></div><button class="chip" data-a="cAdd" data-k="${i}">Starten</button></div>`).join('');
}
function rChal(){
 rCouple();
 const list=S.challenges;
 $('chPill').textContent=list.length?list.length+' aktiv':'';
 $('chActive').innerHTML=list.length?list.map(c=>{const s=chal(c),on=c.log?.[cur],can=diff(c.start,cur)>=0&&diff(c.start,cur)<c.len,jl=s.jok-s.missed;
  return `<div class="ch"><div class="badge dot">${s.fin?'✓':s.dayN}<small>${s.fin?'fertig':'von '+c.len}</small></div><div><b>${esc(c.title)}</b><span class="mut">${lv(c.lv||1)}${s.done} erledigt · ${jl>=0?'Joker übrig: '+jl+' von '+s.jok:'Joker aufgebraucht, weiter geht\'s'}</span><div class="prog"><i style="width:${Math.min(100,s.done/c.len*100)}%"></i></div></div>
  <div class="row" style="flex-wrap:nowrap;gap:6px">${(can&&!s.fin)||on?`<button class="${on?'btn':'chip'}" data-a="chDo" data-k="${esc(c.id)}">${on?'Heute ✓':'Abhaken'}</button>`:''}<button class="ib" data-a="chRm" data-k="${esc(c.id)}" aria-label="Beenden">${ic('x')}</button></div></div>`}).join(''):'<div class="empty">Keine laufende Challenge. Such dir unten eine aus.</div>';
 {const m=$('chMore');if(m&&!m.dataset.init){m.open=!(S.challenges||[]).length;m.dataset.init=1}}$('chCat').innerHTML=CATALOG.map(([g,items],gi)=>`<div class="cat">${esc(g)}</div>`+items.map(([t,n,l],ii)=>`<div class="ch"><div class="badge dot">${n}<small>Tage</small></div><div><b>${esc(t)}</b><span class="mut">${lv(l)}${['','Leicht','Mittel','Hart'][l]}</span></div><button class="chip" data-a="chAdd" data-k="${gi}-${ii}">Starten</button></div>`).join('')).join('');
}

function yearScroll(){const s=document.querySelector('#v-jahr .scroll'),t=todayK();if(!s||cur.slice(0,4)!==t.slice(0,4))return;const j1=t.slice(0,4)+'-01-01',wk=Math.floor((dow(j1)+diff(j1,t))/7);s.scrollLeft=Math.max(0,s.scrollWidth*wk/53-s.clientWidth/2)}
function rYear(){setTimeout(yearScroll,0);
 const y=+cur.slice(0,4),j1=`${y}-01-01`,n=diff(j1,`${y+1}-01-01`),off=dow(j1),now=todayK();
 let h='';for(let i=0;i<off;i++)h+='<i style="visibility:hidden"></i>';
 const scs=[];let best=0,run=0;
 for(let i=0;i<n;i++){const k=addDays(j1,i),s=score(k),fut=k>now;if(s!=null)scs.push(s);
  if(s!=null&&s>=50){run++;best=Math.max(best,run)}else run=0;
  const st=s!=null&&!fut?` style="background:color-mix(in srgb,var(--acc) ${15+Math.round(s*.85)}%,transparent)"`:'';
  h+=`<i class="${fut?'fut':''}${k===now?' today':''}${k===cur?' sel':''}"${st} data-a="${fut?'':'yd'}" data-k="${k}" title="${k}${s!=null?': '+s+'%':''}"></i>`}
 $('year').innerHTML=h;$('yMonths').innerHTML=MN.map(m=>`<span>${m}</span>`).join('');
 const dn=y===+now.slice(0,4)?diff(j1,now)+1:n;
 $('yTitle').textContent='Dein '+y;$('yPill').textContent='Tag '+dn+' von '+n;
 const avg=scs.length?Math.round(scs.reduce((a,v)=>a+v,0)/scs.length):0;
 $('yStats').innerHTML=[[avg+'%','Ø Score'],[scs.length,'Tage getrackt'],[best,'Längste Serie ≥ 50%'],[Math.max(0,n-dn),'Tage übrig']].map(([v,l])=>`<div><b class="dot">${v}</b><span>${l}</span></div>`).join('');
 $('wBars').innerHTML=[...Array(7)].map((_,i)=>{const k=addDays(cur,i-6),s=score(k);return `<div class="${k===cur?'cur':''}"><i class="${s?'':'n'}" style="height:${Math.max(3,s||0)}%"></i>${WD[dow(k)]}</div>`}).join('');
}
function rCoach(){
 const t=D[cur]?.coach;
 if(!$('coachOut').dataset.busy)$('coachOut').innerHTML=t?esc(t):'<span class="mut">Noch keine Analyse für diesen Tag.</span>';
}

/* ---------- Widget-Einstellungen ---------- */
function openCfg(w){draft=structuredClone(w);rCfg();if(!$('wdlg').open){$('wdlg').showModal();const h=$('wbody').querySelector('h2');h?.setAttribute('tabindex','-1');h?.focus({preventScroll:true})}}
function rCfg(){
 const w=draft,T=WT[w.type],c=w.cfg;
 const f=([k,l,t,o])=>{const v=c[k];
  if(t==='text')return `<label class="f">${l}<input type="text" data-df="${k}" value="${esc(v)}"></label>`;
  if(t==='num')return `<label class="f">${l}<input type="number" inputmode="decimal" data-df="${k}" data-num="1" min="${o[0]}" max="${o[1]}" step="${o[2]}" value="${esc(v)}"></label>`;
  if(t==='sel')return `<label class="f">${l}<select data-df="${k}" data-num="1">${o.map(([a,b])=>`<option value="${a}"${+v===a?' selected':''}>${b}</option>`).join('')}</select></label>`;
  if(t==='date')return `<label class="f">${l}<input type="date" data-df="${k}" value="${esc(v||'')}"></label>`;
  if(t==='days')return `<div><div class="f">${l}</div><div class="cats" style="margin:6px 0 0">${WD.map((x,i)=>`<button class="chip${v.includes(i)?' on':''}" data-a="dday" data-k="${i}">${x}</button>`).join('')}</div></div>`;
  if(t==='list')return `<div><div class="f">${l}</div>${v.map((x,i)=>`<div class="pl1"><input type="text" data-df="${k}" data-li="${i}" value="${esc(x.t)}"><button class="ib" data-a="liRm" data-f="${k}" data-k="${i}" aria-label="Entfernen">${ic('x')}</button></div>`).join('')}<button class="chip" data-a="liAdd" data-f="${k}" style="margin-top:4px">${ic('plus')}Hinzufügen</button></div>`;
 };
 $('wbody').innerHTML=`<h2 style="margin:0 0 16px;display:flex;gap:10px;align-items:center">${ic(T.i)}${esc(wTitle(w))} einstellen</h2>
  <div class="cfg"><label class="f">Titel<input type="text" data-dt="1" value="${esc(w.title)}" placeholder="${esc(T.t)}"></label>${T.f.map(f).join('')}
  ${REMINDABLE.includes(w.type)?`<label class="f">Erinnerung um (leer = keine)<input type="time" step="300" data-dr="1" value="${esc(w.remind||'')}"></label>${pushState()==='on'?'':'<p class="note">Erinnerungen musst du einmal pro Gerät erlauben: Zahnrad oben rechts.</p>'}`:''}
  ${JPStat.COMPARABLE.includes(w.type)?`<label class="tg"><input type="checkbox" data-dsh="1"${w.share?' checked':''}>Mit ${esc(partnerName())} vergleichen</label>`:''}
  ${T.sc===false?'':`<label class="tg"><input type="checkbox" data-ds="1"${w.score!==false?' checked':''}>Zählt zum Tages-Score</label>`}${w.type==='cal'?calCfgHtml():''}</div>
  <div class="row" style="margin-top:20px"><button class="btn" data-a="wsave">Speichern</button><button class="btn ghost" data-a="wclose">Abbrechen</button></div>
  ${w._new?'':`<button class="chip" style="margin-top:12px" data-a="${T.add?'wdel':'whideD'}">${T.add?'Widget löschen':'Ausblenden'}</button>`}`;
}
function draftInput(t){
 if(t.dataset.dt)draft.title=t.value.trim()?t.value:'';
 else if(t.dataset.ds)draft.score=t.checked;
 else if(t.dataset.dsh){if(t.checked)draft.share=true;else delete draft.share}
 else if(t.dataset.dr){if(t.value)draft.remind=t.value;else delete draft.remind}
 else if(t.dataset.df){const k=t.dataset.df;
  if(t.dataset.li!=null)draft.cfg[k][+t.dataset.li].t=t.value;
  else draft.cfg[k]=t.dataset.num?num(t.value):t.type==='date'?(t.value||null):t.value}
}
function saveCfg(){
 const w=draft,T=WT[w.type],D0=T.def;
 for(const[k,,t,o]of T.f){
  if(t==='num'){let v=+w.cfg[k];if(!isFinite(v)||v<o[0])v=o[0]>0&&!v?D0[k]:o[0];w.cfg[k]=Math.min(o[1],v)}
  if(t==='list')w.cfg[k]=w.cfg[k].filter(x=>x.t.trim()).map(x=>({k:x.k||uid(),t:x.t.trim()}));
  if(t==='text'&&!String(w.cfg[k]).trim()&&D0[k])w.cfg[k]=D0[k];
 }
 delete w._new;
 const i=S.widgets.findIndex(x=>x.id===w.id),was=i<0?null:S.widgets[i];if(i<0)S.widgets.push(w);else S.widgets[i]=w;
 if(was?.share&&!w.share)unshare(w.type);
 draft=null;$('wdlg').close();save('settings');render();
}

/* ---------- Events ---------- */
function go(k){cur=k;bm=ymOf(k);calSel=null;calYm=null;subTx();render()}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-a]');if(!t||!t.dataset.a)return;
 const a=t.dataset.a,k=t.dataset.k,d=day();
 const sv=(id='d'+cur)=>{save(id);render()};
 const planWait=db&&!hhReady;
 switch(a){
  case 'prev':go(addDays(cur,-1));break;
  case 'next':go(addDays(cur,1));break;
  case 'today':go(todayK());break;
  case 'mprev':bm=addMonths(bm,-1);subTx();render();break;
  case 'mnext':bm=addMonths(bm,1);subTx();render();break;
  case 'w':{const w=S.widgets.find(x=>x.type==='water');d.wml=Math.max(0,wml(d)+(+k)*w.cfg.glass);delete d.water;sv();break}
  case 'ck':(d.checks||(d.checks={}))[k]=!d.checks[k];sv();break;
  case 'fc':{const f=d.focus||(d.focus=[]);f[k]={...(f[k]||{}),done:!f[k]?.done};sv();break}
  case 'unit':d.unit=d.unit===k?null:k;sv();break;
  case 'gymUndo':d.gym=false;delete d.sport;sv();break;
  case 'spG':case 'spL':case 'spD':case 'spM':case 'spB':spPick(a,k);break;
  case 'spSave':spSave();break;
  case 'spAckOk':S.sport.ack={date:todayK(),back:spBackKey(S.sport.back)};save('settings');render();break;
  case 'spEdit':spDraft=structuredClone(S.sport);render();break;
  case 'spCancel':spDraft=null;render();break;
  case 'spStart':spPlay();break;
  case 'spPause':spCtl('pause');break;case 'spSkip':spCtl('skip');break;case 'spBack':spCtl('back');break;
  case 'spDone':spCtl('done');break;case 'spQuit':spCtl('quit');break;case 'spMute':S.sport.muted=!S.sport.muted;save('settings');spDraw();break;
  case 'spRate':spFinish(k);break;
  case 'hd':{const x=day(k);x.habit=!x.habit;save('d'+k);render();break}
  case 'stStart':case 'stReset':{const w=S.widgets.find(x=>x.id===k);if(w){w.cfg.start=todayK();sv('settings')}break}
  case 'supp':(d.supps||(d.supps={}))[k]=!d.supps[k];sv();break;
  case 'cnt':{const w=S.widgets.find(x=>x.id===k);if(w){const c=d.c||(d.c={});c[k]=Math.max(0,(c[k]||0)+(+t.dataset.d)*(w.cfg.step||1));sv()}break}
  case 'dPlus':document.activeElement?.blur?.();dealOpen=k;dealAmt='';dealSp=null;render();setTimeout(()=>$('dealAmt')?.focus(),60);break;
  case 'dSp':document.activeElement?.blur?.();dealSp=k;render();break;
  case 'dCancel':dealOpen=null;render();break;
  case 'dSave':case 'dSkip':{if(!dealOpen)break;document.activeElement?.blur?.();const a2=Math.round(num(dealAmt)*100)/100;D[cur]=JPFirm.addDeal(d,dealOpen,a==='dSave'&&a2>0?{a:a2,s:dealSp||S.firm.sparten[0].k,ts:Date.now()}:null);dealOpen=null;dealAmt='';sv();break}
  case 'dMinus':{const c0=d.c?.[k]||0,n0=d.deals?.length||0;if(n0>0&&c0<=n0&&armDel!=='dm:'+k){armDel='dm:'+k;render();setTimeout(()=>{if(armDel==='dm:'+k){armDel=null;render()}},4000);break}armDel=null;D[cur]=JPFirm.dealsAfterMinus(d,k);sv();break}
  case 'pdRm':{const[dk,ts]=k.split('|'),id='pd:'+k;if(armDel!==id){armDel=id;render();setTimeout(()=>{if(armDel===id){armDel=null;render()}},4000);break}armDel=null;const w=S.widgets.find(x=>x.type==='deals'&&x.m==='f');if(w){D[dk]=JPFirm.removeDeal(D[dk]||{},w.id,+ts);save('d'+dk)}render();break}
  case 'spAdd':S.firm.sparten.push({k:uid(),t:''});sv('settings');setTimeout(()=>{const l=document.querySelectorAll('[data-fs]');l[l.length-1]?.focus()},60);break;
  case 'spRm':if(S.firm.sparten.length>1){S.firm.sparten.splice(+k,1);sv('settings')}break;
  case 'hrs':{const c=d.c||(d.c={});c[k]=Math.max(0,Math.round(((c[k]||0)+(+t.dataset.d))*4)/4);sv();break}
  case 'ffc':{const f=d.ffocus||(d.ffocus=[]);f[k]={...(f[k]||{}),done:!f[k]?.done};sv();break}
  case 'ofFollow':ofMut(k,o=>{o.follow=addDays(todayK(),+S.firm.biz.followDays||3)});break;
  case 'ofWon':ofMut(k,o=>{o.status='won';o.decided=todayK()});break;
  case 'ofLost':ofMut(k,o=>{o.status='lost';o.decided=todayK()});break;
  case 'ofSt':ofMut(ofId,o=>ofStatus(o,k));break;
  case 'ofNew':ofNew();break;
  case 'ofF':ofF=k;render();break;
  case 'ofAdd':ofMut(ofId,o=>o.items.push(ofItem(k)));break;
  case 'ofRm':ofMut(ofId,o=>o.items.splice(+k,1));break;
  case 'ofKat':ofKatOpen=!ofKatOpen;render();break;
  case 'ofPick':{const x=KAT?.items?.[+k];if(x){ofKatOpen=false;ofMut(ofId,o=>o.items.push({t:x.t,qty:1,unit:x.unit||'Stk',price:+x.price||0,kind:x.kind||'other'}))}break}
  case 'ofToKat':{const it=O[ofId]?.items?.[+k];if(it?.t){KAT=KAT||{items:[]};KAT.items.push({id:uid(),t:it.t,unit:it.unit,price:it.price,kind:it.kind});save('katalog');t.textContent='Im Katalog ✓'}break}
  case 'ofDel':if(armDel!=='of:'+ofId){armDel='of:'+ofId;render();setTimeout(()=>{if(armDel==='of:'+ofId){armDel=null;render()}},4000);break}armDel=null;ofDelete(ofId);break;
  case 'ofPdf':ofPrint(ofId);break;
  case 'katAdd':KAT=KAT||{items:[]};KAT.items.push({id:uid(),t:'',unit:'Stk',price:0,kind:'other'});sv('katalog');setTimeout(()=>document.querySelector(`[data-kat="${KAT.items.length-1}"][data-f=t]`)?.focus(),60);break;
  case 'katRm':KAT?.items?.splice(+k,1);sv('katalog');break;
  case 'logoRm':LOGO=null;col?.doc('logo').delete().catch(()=>{});cache();render();break;
  case 'branch':S.firm.branch=k==='craft'?'craft':'sales';ensureFirmWidgets();save('settings');render();rFirm();break;
  case 'calM':{const ym=calYm||ymOf(cur);calYm=addMonths(ym,+k);render();break}
  case 'calD':calSel=k;render();break;
  case 'calNew':calOpen(null);break;
  case 'calE':{const[src,id]=k.split('|');calOpen({src,id});break}
  case 'calVis':if(calDraft){calRead();calDraft.src=k;calRender()}break;
  case 'calSave':calSave();break;
  case 'icsAdd':{const u=$('icsUrl').value.trim();if(!/^(https|webcal):\/\//i.test(u)){$('icsUrl').focus();break}S.calSrc=[...(S.calSrc||[]),{id:uid(),name:$('icsName').value.trim()||'Kalender',url:u}];save('settings');rCfg();icsSync(true);break}
  case 'icsRm':{const s=(S.calSrc||[])[+k];if(s){S.calSrc.splice(+k,1);if(ICS)delete ICS.src[s.id];try{localStorage.setItem(ICSK(),JSON.stringify(ICS))}catch(e){}save('settings');render();rCfg()}break}
  case 'icsSync':icsSync(true);break;
  case 'feedShow':feedShow(false);break;
  case 'feedNew':if(confirm('Neuen Abo-Link erzeugen? Der alte funktioniert dann nicht mehr, auch nicht auf anderen Geräten.'))feedShow(true);break;
  case 'calClose':$('calDlg').close();break;
  case 'calDel':if(armDel!=='cal'){armDel='cal';calRead();calRender();setTimeout(()=>{if(armDel==='cal'){armDel=null;if($('calDlg').open){calRead();calRender()}}},4000);break}armDel=null;calDelete();break;
  case 'mode':localStorage.setItem('jp-mode',k);editMode=false;dealOpen=null;render();window.scrollTo(0,0);break;
  case 'rankK':rankK=k;render();break;
  case 'tgK':saveGoal({kpi:k});break;
  case 'quick':setTimeout(()=>$('txAmt').focus(),60);break;
  case 'toPlan':e.preventDefault();$('plan').scrollIntoView({behavior:'smooth'});break;
  case 'edit':editMode=!editMode;render();break;
  case 'wcfg':{const w=S.widgets.find(x=>x.id===k);if(w)openCfg(w);break}
  case 'wadd':openCfg({id:uid(),type:k,on:true,title:'',score:true,cfg:structuredClone(WT[k].def),_new:1,...(mode()==='f'?{m:'f'}:{})});if(k==='check')draft.cfg.items=[{k:uid(),t:''}];rCfg();break;
  case 'wshow':{const w=S.widgets.find(x=>x.id===k);if(w){w.on=true;sv('settings')}break}
  case 'whide':{const w=S.widgets.find(x=>x.id===k);if(w){w.on=false;sv('settings')}break}
  case 'wup':case 'wdn':{const L=S.widgets,i=L.findIndex(x=>x.id===k),st=a==='wup'?-1:1;let j=i+st;while(j>=0&&j<L.length&&!(L[j].on&&inMode(L[j])))j+=st;if(j>=0&&j<L.length){[L[i],L[j]]=[L[j],L[i]];sv('settings')}break}
  case 'dday':{const v=draft.cfg.days,n=+k;draft.cfg.days=v.includes(n)?v.filter(x=>x!==n):[...v,n].sort();rCfg();break}
  case 'liAdd':draft.cfg[t.dataset.f].push({k:uid(),t:''});rCfg();{const ins=$('wbody').querySelectorAll(`[data-df="${t.dataset.f}"][data-li]`);ins[ins.length-1]?.focus()}break;
  case 'liRm':draft.cfg[t.dataset.f].splice(+k,1);rCfg();break;
  case 'wsave':saveCfg();break;
  case 'wclose':draft=null;$('wdlg').close();render();break;
  case 'whideD':{const w=S.widgets.find(x=>x.id===draft.id);if(w)w.on=false;draft=null;$('wdlg').close();sv('settings');break}
  case 'wdel':S.widgets=S.widgets.filter(x=>x.id!==draft.id);draft=null;$('wdlg').close();sv('settings');break;
  case 'txCat':txCat=k;render();break;
  case 'txRm':if(armDel!==k){armDel=k;render();setTimeout(()=>{if(armDel===k){armDel=null;render()}},4000);break}armDel=null;rmTx(k);render();break;
  case 'addIn':case 'addFix':case 'addCat':if(planWait)break;{const P=editPlan();if(a==='addIn')P.income.push({id:uid(),name:'',amt:0});else if(a==='addFix')P.fixed.push({id:uid(),name:'',amt:0});else P.cats.push({id:uid(),name:'',limit:0});sv('hh')}break;
  case 'pRm':if(planWait)break;editPlan()[t.dataset.p].splice(+k,1);sv('hh');break;
  case 'migr':{if(planWait)break;if(!H.plan&&S.budget){H.plan={...structuredClone(DEFPLAN),...structuredClone(S.budget)};save('hh')}
   for(const ym in M)for(const x of M[ym]?.tx||[])addTx({...x,by:x.by||S.name||''});S.budgetMigrated=true;sv('settings');break}
  case 'migrNo':S.budgetMigrated=true;sv('settings');break;
  case 'chAdd':{const[g,i]=k.split('-').map(Number),[title,len,l]=CATALOG[g][1][i];S.challenges.push({id:uid(),title,len,lv:l,start:cur,log:{}});sv('settings');break}
  case 'chDo':{const c=S.challenges.find(c=>c.id===k);if(c){(c.log||(c.log={}))[cur]=!c.log[cur];sv('settings')}break}
  case 'chRm':S.challenges=S.challenges.filter(c=>c.id!==k);sv('settings');break;
  case 'cAdd':{const[ti,n,l]=CCAT[+k];startCouple(ti,n,l);break}
  case 'cDo':toggleCouple(k);break;
  case 'cRm':{if(armDel!==k){armDel=k;render();setTimeout(()=>{if(armDel===k){armDel=null;render()}},4000);break}
   armDel=null;delete H.ch[k];const pks=[...new Set([k+'_'+me,...Object.keys(H.pl).filter(x=>x.startsWith(k+'_'))])];pks.forEach(pk=>delete H.pl[pk]);cache();
   if(db){db.doc('household/main/chal/'+k).delete().catch(()=>{});pks.forEach(pk=>db.doc('household/main/plog/'+pk).delete().catch(()=>{}))}render();break}
  case 'yd':cur=k;bm=ymOf(k);subTx();location.hash='heute';break;
  case 'look':openLook();break;
  case 'lookClose':$('look').close();break;
  case 'design':S.design=k;applyDesign();save('settings');openLook();break;
  case 'coach':runCoach(k);break;
 }
});
const debounced={};
const later=(id,fn)=>{clearTimeout(debounced[id]);debounced[id]=setTimeout(fn,400)};
function onInput(e){
 const t=e.target,d=day(),inn=t.dataset.in;
 if(draft&&t.closest('#wdlg')){draftInput(t);return}
 if(inn==='focus'){const f=d.focus||(d.focus=[]);f[+t.dataset.k]={...(f[+t.dataset.k]||{}),t:t.value};later('focus',()=>save('d'+cur))}
 else if(inn==='note'){d.note=t.value;later('note',()=>save('d'+cur))}
 else if(inn==='min'){d.min=Math.max(0,Math.round(num(t.value)))||null;later('min',()=>save('d'+cur))}
 else if(inn==='gym'){t.parentNode.querySelector('.fill').style.width=t.value+'%'}
 else if(t.id==='nameIn'){S.name=t.value.trim();later('name',()=>save('settings'))}
 else if(t.id==='dealAmt')dealAmt=t.value;
 else if(inn==='ffocus'){const f=d.ffocus||(d.ffocus=[]);f[+t.dataset.k]={...(f[+t.dataset.k]||{}),t:t.value};later('ffocus',()=>save('d'+cur))}
 else if(t.dataset.of||t.dataset.oi!=null){ofInput(t)}
 else if(t.dataset.biz){const f=t.dataset.biz,b=S.firm.biz;b[f]=['rate','markup','travel','tax','validDays','followDays'].includes(f)?num(t.value):t.value;pend.settings=1;later('biz',()=>save('settings'))}
 else if(t.dataset.kat!=null){const x=KAT?.items?.[+t.dataset.kat];if(x){x[t.dataset.f]=t.dataset.f==='price'?num(t.value):t.value;pend.katalog=1;later('kat',()=>save('katalog'))}}
 else if(t.id==='fGoal'){S.firm.goal=Math.max(0,Math.round(num(t.value)));later('fg',()=>{save('settings');if(view==='prov')rProv()})}
 else if(t.dataset.fs!=null){const x=S.firm.sparten[+t.dataset.fs];if(x){x.t=t.value;later('fs',()=>save('settings'))}}
 else if(t.id==='blurIn'){S.blur=+t.value;applyDesign();later('blur',()=>save('settings'))}
 else if(t.id==='pSave'){if(db&&!hhReady)return;editPlan().save=num(t.value);later('p',()=>{save('hh');if(view==='budget')rBudget()})}
 else if(t.dataset.p){if(db&&!hhReady)return;const x=editPlan()[t.dataset.p][+t.dataset.i];if(x){x[t.dataset.f]=t.dataset.f==='name'?t.value:num(t.value);later('p',()=>{save('hh');if(view==='budget')rBudget()})}}
}
document.addEventListener('input',onInput);
document.addEventListener('click',e=>{const r=e.target.closest?.('.slide input[data-in=gym]');if(!r||+r.value>=90)return;const sp=r.parentNode.querySelector('span');if(!sp||sp.dataset.hint)return;const o=sp.textContent;sp.dataset.hint=1;sp.textContent='Zum Abhaken nach rechts wischen';setTimeout(()=>{sp.textContent=o;delete sp.dataset.hint},1600)});
document.addEventListener('change',e=>{
 const t=e.target,d=day(),inn=t.dataset.in;
 if(draft&&t.closest('#wdlg')){draftInput(t);return}
 if(t.id==='tGoal'){saveGoal({target:Math.max(0,Math.round(num(t.value)))});return}
 if(t.id==='logoIn'){logoUpload(t.files?.[0]);t.value='';return}
 if(t.dataset.of||t.dataset.oi!=null){ofInput(t,true);return}
 if(inn==='bed'||inn==='wake'){d[inn]=t.value;save('d'+cur);render()}
 else if(inn==='gym'){document.activeElement?.blur?.();if(+t.value>=92){d.gym=true;save('d'+cur)}render()}
});
document.addEventListener('focusout',()=>setTimeout(()=>{if(needRender&&!typing())render()},0));
$('wdlg').addEventListener('close',()=>{draft=null;setTimeout(render,0)});
$('txForm').addEventListener('submit',e=>{
 e.preventDefault();const amt=num($('txAmt').value);
 if(!(amt>0)){$('txAmt').focus();return}
 const date=$('txDate').value||cur;
 addTx({id:uid(),amt:Math.round(amt*100)/100,cat:txCat,note:$('txNote').value.trim(),date,ts:Date.now(),by:S.name||''});
 $('txAmt').value='';$('txNote').value='';document.activeElement.blur();bm=ymOf(date);subTx();render();
});
$('chForm').addEventListener('submit',e=>{e.preventDefault();const t=$('chTitle').value.trim(),n=Math.min(100,Math.max(3,+$('chDays').value||21));if(!t)return;S.challenges.push({id:uid(),title:t,len:n,lv:n>=30?3:n>=14?2:1,start:cur,log:{}});save('settings');$('chTitle').value='';document.activeElement.blur();render()});
$('cpForm').addEventListener('submit',e=>{e.preventDefault();const t=$('cpTitle').value.trim(),n=Math.min(100,Math.max(3,+$('cpDays').value||21));if(!t)return;startCouple(t,n,n>=30?3:n>=14?2:1);$('cpTitle').value='';document.activeElement.blur()});
function openLook(){
 $('designs').innerHTML=Object.entries(DESIGNS).map(([k,d])=>`<button class="${S.design===k?'on':''}" style="--d:${d.bg};--a:${d.acc};--b:${d.g2};--t:${d.light?'#1d1b17':'#f3f0ea'}" data-a="design" data-k="${k}"><i></i>${esc(d.n)}</button>`).join('');
 setVal('nameIn',S.name||'');$('blurIn').value=S.blur??18;rHousehold();rFirm();rPush();
 if(!$('look').open)$('look').showModal();
}
function route(){const h=location.hash.slice(1);
 if(h.startsWith('d=')&&/^\d{4}-\d{2}-\d{2}$/.test(h.slice(2))){const k=h.slice(2);history.replaceState(null,'','#heute');const w=S.widgets.find(x=>x.type==='cal'&&x.on&&!x.m)||S.widgets.find(x=>x.type==='cal'&&x.on);if(S.firm?.on)localStorage.setItem('jp-mode',w?.m==='f'?'f':'p');cur=k;bm=ymOf(k);calSel=k;calYm=ymOf(k);view='heute';subTx();render();if(w)jumpTo(w.id);return} // aus der Termin-Erinnerung
 if(h.startsWith('w=')){const id=decodeURIComponent(h.slice(2));if(S.firm?.on)localStorage.setItem('jp-mode',S.widgets.find(w=>w.id===id)?.m==='f'?'f':'p');history.replaceState(null,'','#heute');cur=todayK();view='heute';render();jumpTo(id);return} // aus der Push-Nachricht
 for(const k in debounced)if(k.startsWith('of')){clearTimeout(debounced[k]);delete debounced[k];if(O[k.slice(2)]&&pend['o'+k.slice(2)])save('o'+k.slice(2))} // Editor verlassen: Getipptes sofort speichern
 if(h.startsWith('angebote')){view='angebote';ofId=h.split('/')[1]||null;ofKatOpen=false;render();window.scrollTo(0,0);return}
 view=['heute','budget','prov','challenges','jahr','sport'].includes(h)?h:(h==='plan'?'budget':'heute');render();if(h!=='plan')window.scrollTo(0,0)}
function jumpTo(id){const el=[...document.querySelectorAll('.card[data-w]')].find(e=>e.dataset.w===id);if(!el)return window.scrollTo(0,0);
 el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}
addEventListener('hashchange',route);

/* ---------- Coach ---------- */
function wInfo(w,d){
 const c=w.cfg,ck=it=>Object.fromEntries((it||[]).map(i=>[i.t,!!d.checks?.[i.k]]));
 switch(w.type){
  case 'sleep':return{stunden:+hours(d).toFixed(2),ziel:c.goal,checkliste:ck(c.items)};
  case 'water':return{liter:wml(d)/1000,zielLiter:c.goalL,checkliste:ck(c.items)};
  case 'move':{const s=trainStats(c,cur);return{heuteErledigt:!!d.gym,einheit:c.units.find(u=>u.k===d.unit)?.t||null,minuten:d.min||null,heuteTrainingstag:isTDay(c,cur),trainingstage:c.days.map(i=>WD[i]),zielProWoche:c.perWeek,dieseWoche:s.wk,wochenInFolge:s.ws,einheitenImJahr:s.n,checkliste:ck(c.items)}}
  case 'focus':return(d.focus||[]).slice(0,c.n).filter(f=>f?.t).map(f=>({aufgabe:f.t,erledigt:!!f.done}));
  case 'habit':return{name:c.name,heute:!!d.habit,zielTageProWoche:c.perWeek};
  case 'streak':return c.start?{tage:diff(c.start,todayK())}:'nicht gestartet';
  case 'supps':return Object.fromEntries(c.items.map(i=>[i.t,!!d.supps?.[i.k]]));
  case 'note':return d.note||'';
  case 'check':return ck(c.items);
  case 'counter':return{wert:d.c?.[w.id]||0,ziel:c.goal,einheit:c.unit};
  default:return null;
 }
}
async function runCoach(kind){
 const out=$('coachOut');
 if(!sample){out.textContent='Der KI-Coach kommt in einem späteren Update.';return}
 const d=D[cur]||{},b=budgetOf(ymOf(cur)),P=plan();
 const info={datum:cur,wochentag:fmtDate(cur),tagesScore:score(cur),
  widgets:Object.fromEntries(S.widgets.filter(w=>w.on&&w.type!=='budget').map(w=>[wTitle(w),wInfo(w,d)])),
  letzte7Tage:[...Array(7)].map((_,i)=>{const k=addDays(cur,i-6);return{datum:k,score:score(k),training:!!D[k]?.gym}}),
  challenges:S.challenges.map(c=>{const s=chal(c);return{titel:c.title,tag:s.dayN,von:c.len,erledigt:s.done,jokerUebrig:s.jok-s.missed}}),
  paarChallenges:Object.values(H.ch).map(c=>{const s=cstat(c);return{titel:c.title,tag:s.dayN,von:c.len,zusammenGeschafft:s.both,personen:s.people.map(p=>({name:p.uid===me?(S.name||'Du'):pname(p),tage:s.cnt(p),heuteAbgehakt:!!p.log?.[cur]}))}}),
  haushaltsbudgetMonat:{einnahmen:b.inc,fixkosten:b.fix,ausgegeben:b.spent,sparziel:b.sv,frei:Math.round(b.free),freiProTag:b.perDay!=null?Math.round(b.perDay):null,restTage:b.left,
   kategorien:P.cats.map(c=>({name:c.name,limit:+c.limit||null,ausgegeben:b.per[c.id]||0}))}};
 const task={check:'Mach einen ehrlichen Tages-Check: Was lief stark, wo ist die größte Lücke, und welcher eine Hebel bringt morgen am meisten?',
  plan:'Bau einen knackigen Plan für morgen: Abendroutine heute, Morgenroutine, die wichtigsten Aufgaben auf Basis der offenen Punkte, Training falls morgen Trainingstag ist, und eine Challenge-Erinnerung.',
  train:'Mach einen Trainings-Check für den Neustart: Wie steht die Woche gegen das Wochenziel, wie ist die Serie, wann ist die nächste Einheit, und ein konkreter Tipp, um dranzubleiben. Realistisch und motivierend für jemanden, der gerade wieder anfängt.',
  money:'Mach einen Budget-Check für das gemeinsame Haushaltsbudget diesen Monat: Wie steht es, welche Kategorie ist kritisch, was ist das Tageslimit ab jetzt, und ein smarter Spar-Hebel.'}[kind];
 const prompt=`Du bist ein direkter, energiegeladener Performance-Coach. Sprich die Person mit "du" an${S.name?' und nenne sie '+S.name:''}. Antworte auf Deutsch, maximal 130 Wörter, als 3 bis 5 kurze Punkte, jeder beginnt mit "• ". Keine Gedankenstriche, keine Einleitung, kein Fazit-Satz. Beziehe dich konkret auf die Zahlen. Keine medizinischen oder Anlage-Empfehlungen.\n\nAufgabe: ${task}\n\nDaten (JSON):\n${JSON.stringify(info)}`;
 out.dataset.busy=1;out.textContent='Coach denkt nach…';
 document.querySelectorAll('[data-a=coach]').forEach(x=>x.disabled=true);
 try{
  const r=await sample(prompt,{modelTier:'default',cache:false,onText:({text})=>{out.textContent=text}});
  out.textContent=r.text;day().coach=r.text;save('d'+cur);
 }catch(err){
  out.textContent=err?.code==='rate_limited'?'Kurz Pause, zu viele Anfragen. Versuch es gleich nochmal.':err?.code==='not_granted'?'Der Coach wurde nicht freigegeben.':'Der Coach ist gerade nicht erreichbar.';
  if(err?.code==='not_granted')sample=null;
 }
 delete out.dataset.busy;document.querySelectorAll('[data-a=coach]').forEach(x=>x.disabled=false);
}

/* ---------- Konto, Haushalt & Sync ---------- */
const CFG=window.JP_CONFIG||{};
const RECOV=/type=recovery/.test(location.hash+location.search);
const sb=window.supabase?.createClient&&CFG.url?window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'jp-auth'}}):null;
let account=null,recovering=RECOV;
function subTx(){
 const y=bm.slice(0,4);if(!db||y===txYear)return;
 txYear=y;txUnsub?.();
 txUnsub=db.collection('household/main/tx').where('date','>=',y+'-01-01').where('date','<=',y+'-12-31').onSnapshot(snap=>{
  for(const k in H.tx)if(H.tx[k]?.date?.startsWith(y))delete H.tx[k];
  for(const x of snap.docs){const v=x.data();if(v?.date)H.tx[x.id]={...structuredClone(v),id:x.id}}
  cache();render();
 },()=>setSync('Budget-Sync gestört'));
}
const gmsg=(t,bad)=>{const el=$('gMsg');el.textContent=t||'';el.classList.toggle('bad',!!bad)};
function gate(pane){
 $('gate').hidden=false;document.documentElement.classList.add('gated');
 for(const p of ['gLogin','gHH','gReset','gOff'])$(p).hidden=p!=='g'+pane;
 gmsg('');
 if(pane==='HH')$('gWho').textContent=account?.email?'Angemeldet als '+account.email:'';
}
function gateOff(){$('gate').hidden=true;document.documentElement.classList.remove('gated')}
const busyBtn=(f,on)=>f.querySelectorAll('button').forEach(b=>b.disabled=on);
const authErr=e=>{const m=(e?.message||'').toLowerCase();
 return m.includes('invalid login')?'E-Mail oder Passwort stimmt nicht.':m.includes('not confirmed')?'Bitte bestätige zuerst deine E-Mail (Link im Postfach).':m.includes('already registered')?'Für diese E-Mail gibt es schon ein Konto. Melde dich an.':m.includes('password')&&m.includes('6')?'Das Passwort braucht mindestens 6 Zeichen.':m.includes('rate')?'Zu viele Versuche. Warte kurz.':m.includes('fetch')||m.includes('network')?'Keine Verbindung. Bist du online?':(e?.message||'Das hat nicht geklappt.')};
const hhErr=e=>{const m=e?.message||'';return m.includes('bad_code')?'Dieser Code passt zu keinem Haushalt.':m.includes('already_member')?'Du bist schon in einem Haushalt.':m.includes('household_full')?'Dieser Haushalt ist voll.':'Das hat nicht geklappt: '+m};
const back=()=>location.href.split('#')[0].split('?')[0];

$('gLogin').addEventListener('submit',async e=>{
 e.preventDefault();const f=e.currentTarget,email=$('gMail').value.trim(),password=$('gPass').value;
 const signup=e.submitter?.dataset.m==='signup';
 if(!email||!password){gmsg('E-Mail und Passwort eintragen.',1);return}
 if(signup&&password.length<8){gmsg('Das Passwort braucht mindestens 8 Zeichen.',1);return}
 busyBtn(f,true);gmsg(signup?'Lege Konto an…':'Melde an…');
 try{
  if(signup){
   const{data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:back()}});
   if(error)throw error;
   // Supabase schickt bei schon registrierter E-Mail keinen Fehler, sondern einen Fake-User ohne identities (und keine Mail)
   if(!data.session&&data.user?.identities?.length===0){gmsg('Diese E-Mail hat schon ein Konto (z.B. von wochenkorb). Melde dich mit dem Passwort an oder tippe auf "Passwort vergessen?".',1);return}
   if(!data.session){gmsg('Fast geschafft: Wir haben dir eine Mail geschickt. Link antippen, dann hier anmelden.');return}
   await enter(data.user);
  }else{
   const{data,error}=await sb.auth.signInWithPassword({email,password});
   if(error)throw error;await enter(data.user);
  }
 }catch(err){gmsg(authErr(err),1)}finally{busyBtn(f,false)}
});
$('gForgot').addEventListener('click',async()=>{
 const email=$('gMail').value.trim();if(!email){gmsg('Trag oben deine E-Mail ein, dann schicke ich dir einen Link.',1);$('gMail').focus();return}
 const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:back()});
 gmsg(error?authErr(error):'Link zum Zurücksetzen ist unterwegs. Schau in dein Postfach.',!!error);
});
$('gReset').addEventListener('submit',async e=>{
 e.preventDefault();const f=e.currentTarget,password=$('gNew').value;
 if(password.length<8){gmsg('Bitte mindestens 8 Zeichen.',1);return}
 busyBtn(f,true);
 const{data,error}=await sb.auth.updateUser({password});busyBtn(f,false);
 if(error){gmsg(authErr(error),1);return}
 recovering=false;history.replaceState(null,'',back());await enter(data.user);
});
$('gHH').addEventListener('submit',async e=>{
 e.preventDefault();const f=e.currentTarget,join=e.submitter?.dataset.m==='join';
 const raw=$('gCode').value.toUpperCase().replace(/[^A-Z0-9]/g,''),code=raw.length===12?raw.match(/.{4}/g).join('-'):$('gCode').value.trim(); // Leerzeichen, Kleinbuchstaben, fehlende Striche egal
 if(join&&!code){gmsg('Trag den Code ein, den du bekommen hast.',1);$('gCode').focus();return}
 busyBtn(f,true);gmsg(join?'Trete bei…':'Lege Haushalt an…');
 const{data,error}=join?await sb.rpc('jp_join_household',{p_code:code}):await sb.rpc('jp_create_household',{p_name:$('gHName').value.trim()||'Zuhause'});
 busyBtn(f,false);
 if(error){gmsg(hhErr(error),1);return}
 await enter(account);
 openLook();if(join&&!S.name)setTimeout(()=>$('nameIn')?.focus(),150); // auch nach dem Beitritt nach dem Namen fragen
});
$('gOut').addEventListener('click',()=>logout());
$('gOut2').addEventListener('click',()=>logout());
$('gRetry').addEventListener('click',()=>account&&enter(account));

async function enter(user){
 if(!user)return;
 account=user;
 if(CK!=='jp1:'+user.id){loadCache(user.id);render()}
 localStorage.setItem('jp1:last',user.id);
 me=user.id;
 if(recovering){gate('Reset');return}
 const{data,error}=await sb.rpc('jp_my_household');
 let h;
 if(error){h=HHI;if(!h){gate('Off');return}}
 else h=data?.[0]||null;
 if(!h){HHI=null;cache();gate('HH');return}
 HHI=h;cache();gateOff();
 if(!db||db.hh!==h.id)connect(user.id,h.id);
 render();
 loadTeam();
 icsSync();
}
addEventListener('online',()=>{if(me&&sb){loadTeam();for(const k in fail)if(!busy[k])flush(k)}}); // Firma nachladen, wenn die App offline gestartet ist
async function loadTeam(){
 const{data,error}=await sb.rpc('jp_my_team');
 if(error){if(TMI&&!tdb)connectTeam(me,TMI.id);return} // offline: mit gecachter Firma weiter, Store holt nach
 TMI=data?.[0]||null;cache();if((tdb?.t||null)!==(TMI?.id||null))connectTeam(me,TMI?.id);render();if($('look').open)rFirm();
}
function connect(id,hh){
 db?.close?.();txUnsub=null;txYear=null;stUnsub=null;stYear=null;ready=hhReady=plReady=false;
 db=window.JPStore.makeDb(sb,id,hh);db.hh=hh;
 col=db.collection('data/users/'+id);
 setSync('Verbinde…');
 const to=setTimeout(()=>{if(!ready)setSync('Cloud noch nicht erreichbar, lokal gespeichert')},10000);
 col.onSnapshot(snap=>{
  const seenO={},seenE={};
  for(const x of snap.docs){
   if(x.id[0]==='o')seenO[x.id.slice(1)]=1;
   if(x.id[0]==='e')seenE[x.id.slice(1)]=1;
   if(pend[x.id]||busy[x.id])continue;
   const v=structuredClone(x.data()||{});
   if(x.id==='settings')S=fixS(v);
   else if(x.id==='katalog')KAT=v;
   else if(x.id==='logo')LOGO=v;
   else if(x.id[0]==='o')O[x.id.slice(1)]=v;
   else if(x.id[0]==='e')EV[x.id.slice(1)]=v;
   else if(x.id[0]==='d')D[x.id.slice(1)]=v;
   else if(x.id[0]==='m')M[x.id.slice(1)]={tx:[],...v};
  }
  for(const k in O)if(!seenO[k]&&!pend['o'+k]&&!busy['o'+k])delete O[k]; // auf anderem Gerät gelöscht
  for(const k in EV)if(!seenE[k]&&!pend['e'+k]&&!busy['e'+k])delete EV[k];
  if(!snap.docs.some(x=>x.id==='logo')&&!pend.logo&&!busy.logo)LOGO=null;
  if(ready)for(const k in fail)if(!busy[k]&&k!=='hh'&&!k.startsWith('pl:'))flush(k); // fehlgeschlagene Schreibvorgänge erneut versuchen
  if(!ready){ready=true;clearTimeout(to);setSync('Synchronisiert');Object.keys(pend).filter(k=>k!=='hh'&&!k.startsWith('pl:')).forEach(k=>flush(k))}
  cache();render();
 },()=>{clearTimeout(to);setSync('Offline, lokal gespeichert')});
 db.doc('household/main').onSnapshot(s=>{
  if(!pend.hh&&!busy.hh)H.plan=s.exists?{...structuredClone(DEFPLAN),...structuredClone(s.data())}:null;
  if(!hhReady){hhReady=true;if(pend.hh)flush('hh')}
  cache();render();
 },()=>setSync('Budget-Sync gestört'));
 db.collection('household/main/cal').onSnapshot(s=>{H.cal={};for(const x of s.docs){const v=x.data();if(v?.date)H.cal[x.id]={...structuredClone(v),id:x.id}}cache();render()},()=>{});
 db.collection('household/main/chal').onSnapshot(s=>{H.ch={};for(const x of s.docs){const v=x.data();if(v?.title)H.ch[x.id]={...structuredClone(v),id:x.id}}cache();render()},()=>setSync('Paar-Sync gestört'));
 db.collection('household/main/plog').onSnapshot(s=>{
  const seen={};for(const x of s.docs){seen[x.id]=1;if(pend['pl:'+x.id]||busy['pl:'+x.id])continue;H.pl[x.id]=structuredClone(x.data()||{})}
  for(const k in H.pl)if(!seen[k]&&!pend['pl:'+k])delete H.pl[k];
  if(!plReady){plReady=true;Object.keys(pend).filter(k=>k.startsWith('pl:')).forEach(k=>flush(k))}
  cache();render();
 },()=>setSync('Paar-Sync gestört'));
 subTx();
}
/* ---------- Sport-Reiter (Daten und Plan: sport.js) ---------- */
let spDraft=null;
const SP_G=[['ruecken','Rücken stärken'],['fett','Fett verlieren'],['kraft','Kraft aufbauen']],SP_L=[['einsteiger','Einsteiger'],['etwas','Etwas Erfahrung'],['regelmaessig','Regelmäßig aktiv']];
const SP_B=[['keine','Keine'],['bandscheibe','Bandscheibe'],['lws','Unterer Rücken (chronisch)'],['hws','Nacken / oberer Rücken']],SP_T={R:'Rücken',F:'Fett verbrennen',K:'Kraft'};
const spBackKey=b=>[...(b||[])].sort().join(',');
const spAckOk=sp=>!!sp?.ack&&sp.ack.back===spBackKey(sp.back);
const exName=id=>JPSport.EX.find(e=>e.id===id)?.name||id;
function spPick(a,k){const d=spDraft;if(!d)return;
 if(a==='spG')d.goals=d.goals.includes(k)?d.goals.filter(x=>x!==k):[...d.goals,k];
 else if(a==='spL')d.level=k;else if(a==='spD')d.days=+k;else if(a==='spM')d.minutes=+k;
 else if(a==='spB')d.back=k==='keine'?['keine']:(d.back.includes(k)?d.back.filter(x=>x!==k):[...d.back.filter(x=>x!=='keine'),k]);
 if(!d.back.length)d.back=['keine'];render()}
function spSave(){const d=spDraft;if(!d||!d.goals.length)return;const prev=S.sport||{};
 S.sport={...prev,goals:d.goals,level:d.level,days:d.days,minutes:d.minutes,back:d.back,done:prev.done||0,adj:prev.adj||1};
 const mv=S.widgets.find(w=>w.type==='move');if(mv){mv.cfg.perWeek=d.days;const hu=mv.cfg.units.find(u=>u.k==='home');if(hu)hu.t='Zuhause';if(!mv.cfg.units.some(u=>u.k==='home'))mv.cfg.units.push({k:'home',t:'Zuhause'})}
 spDraft=null;save('settings');render()}
function spSetupHtml(d){
 const chips=(a,list,on)=>'<div class="cats">'+list.map(([k,t])=>`<button class="chip${on(k)?' on':''}" data-a="${a}" data-k="${k}" aria-pressed="${on(k)}">${esc(t)}</button>`).join('')+'</div>';
 return `<div class="card wide" id="spSetup"><h2>${ic('dumbbell')}Dein Trainingsplan</h2>
  <p class="mut" style="margin-top:0">Fünf kurze Fragen, dann bekommst du einen Plan für zuhause, ohne Geräte. Alles bleibt privat.</p>
  <div class="cat">Was willst du erreichen? (mehrere möglich)</div>${chips('spG',SP_G,k=>d.goals.includes(k))}
  ${d.goals.includes('fett')?'<p class="note">Ehrlich gesagt: Bauchfett lässt sich nicht gezielt wegtrainieren. Fett sinkt insgesamt durch Training und Ernährung. Bauchübungen machen die Mitte stark.</p>':''}
  <div class="cat">Wie fit bist du gerade?</div>${chips('spL',SP_L,k=>d.level===k)}
  <div class="cat">Wie oft pro Woche?</div>${chips('spD',[2,3,4,5].map(x=>[x,x+'×']),k=>d.days===+k)}
  <div class="cat">Wie lange pro Einheit?</div>${chips('spM',[20,30,45].map(x=>[x,x+' Min']),k=>d.minutes===+k)}
  <div class="cat">Hast du Rücken-Beschwerden? (mehrere möglich)</div>${chips('spB',SP_B,k=>d.back.includes(k))}
  <div class="row" style="margin-top:18px"><button class="btn" id="spSave" data-a="spSave"${d.goals.length?'':' disabled'}>Plan erstellen</button>${S.sport?'<button class="btn ghost" data-a="spCancel">Abbrechen</button>':''}</div>
  ${d.goals.length?'':'<p class="note">Wähl mindestens ein Ziel.</p>'}</div>`}
function spAckHtml(sp){const anyBack=sp.back.some(b=>b!=='keine');
 return `<div class="card wide" id="spAck"><h2>${ic('heart')}Kurz zur Sicherheit</h2>
  <p>Die App ersetzt keine ärztliche Beratung.${anyBack?' <b>Du hast Rücken-Beschwerden angegeben: Stimm den Plan bitte vorher mit deiner Ärztin, deinem Arzt oder der Physiotherapie ab.</b> Übungen, die bei deinen Angaben oft ungünstig sind, lässt der Plan weg.':''}</p>
  <p><b>Bei Schmerz die Übung sofort abbrechen.</b></p>
  <p class="mut">Sofort ärztliche Hilfe holen bei: Taubheit im Gesäß- oder Genitalbereich, Problemen mit Blase oder Darm, zunehmender Schwäche im Bein, Fieber mit Rückenschmerz oder Schmerz nach einem Sturz.</p>
  <button class="btn" data-a="spAckOk" style="width:100%;margin-top:8px">Verstanden, los geht's</button></div>`}
function rSport(){
 const el=$('spBody');if(!el)return;const sp=S.sport;
 if(!sp&&!spDraft)spDraft={goals:[],level:'etwas',days:3,minutes:30,back:['keine']};
 if(spDraft){el.innerHTML=spSetupHtml(spDraft);return}
 if(!spAckOk(sp)){el.innerHTML=spAckHtml(sp);return}
 const t=todayK(),m0=addDays(t,-dow(t)),mv=S.widgets.find(w=>w.type==='move'),goal=mv?.cfg.perWeek||sp.days;
 const wk=[...Array(7)].filter((_,i)=>D[addDays(m0,i)]?.gym).length,x=JPSport.session(sp,sp.done||0,sp.adj),names=[...new Set(x.main.map(s=>s.ex))].map(exName);
 const ps=mv?.share?partnerStat('move',t):null;
 const hist=Object.entries(D).filter(([,v])=>v?.sport?.done).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,10);
 el.innerHTML=`<div class="card" id="spWeek"><h2>${ic('flame')}Diese Woche</h2>
   <div class="big dot">${wk}<span style="font:600 16px Manrope"> von ${goal}</span></div><div class="prog"><i style="width:${Math.min(100,Math.round(wk/goal*100))}%"></i></div>
   ${ps?`<p class="mut" style="margin:10px 0 0">${esc(ps.name)}: ${esc(ps.t)}</p>`:''}</div>
  <div class="card" id="spNext"><h2>${ic('dumbbell')}Nächste Einheit<span class="pill">Woche ${x.week} von 8</span></h2>
   <div style="font-weight:700;font-size:18px">${esc(SP_T[x.type])} · ca. ${Math.round(x.sec/60)} Min</div>
   <p class="mut">Aufwärmen, dann: ${names.map(esc).join(', ')}. Zum Schluss Dehnen.</p>
   ${x.small?'<p class="note">Wegen deiner Rücken-Angaben ist die Auswahl kleiner.</p>':''}
   <button class="btn" data-a="spStart" style="width:100%">Training starten</button></div>
  <div class="card wide"><h2>${ic('chart')}Verlauf</h2>${hist.length?hist.map(([k,v])=>`<div class="brow"><div class="row"><b>${esc(fmtDate(k))}</b><span class="mut">${v.sport.min||0} Min${v.sport.rating?' · '+({leicht:'zu leicht',passt:'passt',schwer:'zu schwer'})[v.sport.rating]:''}</span></div></div>`).join(''):'<div class="empty">Noch keine Einheit. Deine erste wartet oben.</div>'}
   <button class="chip" data-a="spEdit" style="margin-top:12px">Plan ändern</button></div>`;
 
}

/* ---------- Sport-Player: Uhr über Zeitstempel (läuft im Hintergrund richtig weiter), Ansage, Pieps, Wake Lock ---------- */
let SP=null;
const spNow=()=>(window.__sportNow||Date.now)(); // __sportNow: Testhaken zum Vorspulen
function spSteps(x){const out=[],ph=[['warm','Aufwärmen'],['main','Training'],['cool','Dehnen']];
 for(const[k,l]of ph)for(const s of x[k])for(const side of s.side?['Linke Seite','Rechte Seite']:[''])out.push({...s,side,phase:l});
 return out}
function spPlay(){
 const sp=S.sport,x=JPSport.session(sp,sp.done||0,sp.adj);
 SP={x,steps:spSteps(x),i:0,rest:false,t0:spNow(),start:spNow(),paused:0,pauseAt:0,pausedTotal:0,half:false,beeped:-1,raf:0,iv:0,lock:null,ac:null};
 try{SP.ac=new(window.AudioContext||window.webkitAudioContext)();SP.ac.resume?.()}catch(e){}
 spLock();$('sportDlg').showModal();spSay(spAnn());spDraw();
 SP.iv=setInterval(spTick,200);SP.raf=requestAnimationFrame(spFig);
}
async function spLock(){try{SP.lock=await navigator.wakeLock?.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')icsSync()});
document.addEventListener('visibilitychange',()=>{if(SP&&document.visibilityState==='visible'){spLock();try{SP.ac?.resume?.()}catch(e){}spTick()}});
$('sportDlg').addEventListener('cancel',e=>e.preventDefault()); // Escape/Zurück-Geste schließt nicht versehentlich (Timer, Ton, Wake Lock)
function spReset(){if(SP.paused){SP.pausedTotal+=spNow()-SP.pauseAt;SP.pauseAt=spNow()}SP.t0=spNow();SP.beeped=-1;SP.half=false}
function spSay(t){if(!SP||S.sport.muted||!t)return;const ss=window.speechSynthesis;if(!ss||!window.SpeechSynthesisUtterance)return;
 try{ss.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';ss.speak(u)}catch(e){}}
function spBeep(hi){if(!SP?.ac||S.sport.muted)return;try{const o=SP.ac.createOscillator(),g=SP.ac.createGain();o.frequency.value=hi?1320:880;g.gain.value=.15;o.connect(g);g.connect(SP.ac.destination);o.start();o.stop(SP.ac.currentTime+(hi?.3:.12))}catch(e){}}
const spCur=()=>SP.steps[SP.i];
const spDur=()=>SP.rest?spCur().rest:(spCur().mode==='zeit'?spCur().work:0);
function spAnn(){const s=spCur();if(!s)return '';const e=JPSport.EX.find(x=>x.id===s.ex);return (SP.i===0?s.phase+'. ':'')+e.name+(s.side?', '+s.side:'')+(s.mode==='wdh'?', '+s.reps+' Wiederholungen':', '+s.work+' Sekunden')}
function spLeft(){return Math.max(0,spDur()-((SP.paused?SP.pauseAt:spNow())-SP.t0)/1000)}
function spTick(){if(!SP||SP.paused||SP.sum)return;
 if(spDur()>0){const l=spLeft(),d=spDur();if(l<=3&&l>0&&Math.ceil(l)!==SP.beeped){SP.beeped=Math.ceil(l);spBeep(false)}
  if(!SP.rest&&d>=30&&!SP.half&&l<=d/2&&l>3){SP.half=true;spSay('Halbzeit')}
  if(l<=0)return spNext();spDraw(true)}} // Wiederholungsübungen: nichts neu zeichnen, Knöpfe bleiben stabil
function spNext(){const s=spCur();
 if(!SP.rest&&s.rest>0&&SP.i<SP.steps.length-1){SP.rest=true;spReset();spBeep(true);const n=SP.steps[SP.i+1],e=JPSport.EX.find(x=>x.id===n.ex);spSay('Pause. Als Nächstes: '+e.name+(n.side?', '+n.side:''));return spDraw()}
 SP.rest=false;SP.i++;spReset();
 if(SP.i>=SP.steps.length)return spSummary();
 const c=spCur(),p=SP.steps[SP.i-1];spSay(c.phase!==p.phase?c.phase+'. '+spAnn():c.ex===p.ex&&c.side?'Seite wechseln. '+c.side:spAnn());spDraw()}
function spCtl(c){if(!SP)return;
 if(c==='pause'){if(SP.paused){const p=spNow()-SP.pauseAt;SP.t0+=p;SP.pausedTotal+=p;SP.paused=0}else{SP.paused=1;SP.pauseAt=spNow()}return spDraw()}
 if(c==='done'){SP.rest=false;return spNext()} // nach Wiederholungen kommt die Pause mit Vorschau
 if(c==='skip'){SP.rest=true;return spNext()}
 if(c==='back'){const wasRest=SP.rest;SP.rest=false;SP.i=Math.max(0,SP.i-(wasRest?0:1));spReset();spSay(spAnn());return spDraw()}
 if(c==='quit'){if(!SP.quitArm){SP.quitArm=1;setTimeout(()=>{if(SP?.quitArm){SP.quitArm=0;spDraw()}},4000);return spDraw()}spClose()}}
function spClose(){if(!SP)return;clearInterval(SP.iv);cancelAnimationFrame(SP.raf);try{SP.lock?.release()}catch(e){}try{SP.ac?.close()}catch(e){}try{window.speechSynthesis?.cancel()}catch(e){}SP=null;$('sportDlg').close();render()}
function spSummary(){const act=spNow()-SP.start-SP.pausedTotal-(SP.paused?spNow()-SP.pauseAt:0);SP.sum={min:Math.max(1,Math.round(act/60000)),n:SP.x.main.length};spBeep(true);spSay('Geschafft! Stark gemacht.');spDraw()}
function spFinish(r){if(!SP?.sum)return;const sp=S.sport,t=todayK(),d=D[t]||(D[t]={}),min=SP.sum.min;
 sp.adj=Math.round(Math.min(1.3,Math.max(0.8,(sp.adj||1)+(r==='leicht'?.1:r==='schwer'?-.1:0)))*100)/100;sp.done=(sp.done||0)+1;
 if(!d.gym){d.gym=true;if(!d.unit)d.unit='home'}d.min=(+d.min||0)+min;d.sport={done:true,min,rating:r,session:sp.done-1};
 save('d'+t);save('settings');spClose()}
// Strichfigur: Posen weich ineinander überblenden; bei reduzierter Bewegung Standbild
function spPose(id,ph){const e=JPSport.EX.find(x=>x.id===id),ps=e.poses,n=ps.length,f=(ph%1)*n,i=Math.floor(f),u=(1-Math.cos((f-i)*Math.PI))/2,A=ps[i],B=ps[(i+1)%n];return A.map((v,k)=>v+(B[k]-v)*u)}
function spFigSvg(p){const P=k=>[p[k*2],p[k*2+1]],L=(a,b)=>`<line x1="${P(a)[0]}" y1="${P(a)[1]}" x2="${P(b)[0]}" y2="${P(b)[1]}"/>`;
 return `<svg class="fig" viewBox="0 0 100 100" aria-hidden="true"><line class="floor" x1="0" y1="93" x2="100" y2="93"/><g class="body">${L(1,2)+L(1,3)+L(3,4)+L(1,5)+L(5,6)+L(2,7)+L(7,8)+L(2,9)+L(9,10)}</g><circle cx="${P(0)[0]}" cy="${P(0)[1]}" r="5.5"/></svg>`}
function spFig(){if(!SP)return;const s=spCur(),box=$('spFig');
 if(s&&box&&!SP.sum){const still=matchMedia('(prefers-reduced-motion: reduce)').matches||SP.rest||SP.paused;box.innerHTML=spFigSvg(spPose(s.ex,still?0:(spNow()%2400)/2400))}
 SP.raf=requestAnimationFrame(spFig)}
function spDraw(tickOnly){const el=$('spPlayer');if(!SP||!el)return;
 if(SP.sum){el.innerHTML=`<div class="pl-sum" id="spSum"><h2>${ic('trophy')}Geschafft!</h2><p class="big dot">${SP.sum.min}<span style="font:600 16px Manrope"> Min</span></p><p class="mut">${SP.sum.n} Übungen im Hauptteil. Wie war's?</p>
  <div class="row"><button class="btn ghost" data-a="spRate" data-k="leicht">Zu leicht</button><button class="btn" data-a="spRate" data-k="passt">Passt</button><button class="btn ghost" data-a="spRate" data-k="schwer">Zu schwer</button></div></div>`;return}
 const s=spCur(),e=JPSport.EX.find(x=>x.id===s.ex),l=Math.ceil(spLeft()),d=spDur(),nx=SP.steps[SP.i+1],ne=nx&&JPSport.EX.find(x=>x.id===nx.ex);
 const big=SP.rest?`<div class="pl-ring">${ringSvg(d?l/d:0)}<b class="dot">${l}</b></div><div class="pl-lbl">Pause</div>`
  :s.mode==='zeit'?`<div class="pl-ring">${ringSvg(d?l/d:0)}<b class="dot">${l}</b></div><div class="pl-lbl">Sekunden</div>`
  :`<div class="pl-reps dot">${s.reps}×</div><button class="btn" data-a="spDone" style="width:100%">Fertig</button>`;
 if(tickOnly&&el.querySelector('.pl-ring b')&&(SP.rest||s.mode==='zeit')){el.querySelector('.pl-ring').outerHTML=`<div class="pl-ring">${ringSvg(d?l/d:0)}<b class="dot">${l}</b></div>`;return}
 el.innerHTML=`<div class="pl-top"><span class="pill">${esc(s.phase)} · ${SP.steps.slice(0,SP.i+1).filter(x=>x.phase===s.phase).length} von ${SP.steps.filter(x=>x.phase===s.phase).length}</span><button class="chip" data-a="spMute" aria-label="Ton umschalten">Ton: ${S.sport.muted?'aus':'an'}</button></div>
  <div id="spFig" class="pl-fig"></div>
  <h2 class="pl-name">${SP.rest?'Als Nächstes: ':''}${esc(SP.rest&&ne?ne.name:e.name)}${(SP.rest?nx?.side:s.side)?`<small>${esc(SP.rest?nx.side:s.side)}</small>`:''}</h2>
  ${big}
  <ul class="pl-tips">${(SP.rest&&ne?ne:e).tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
  ${!SP.rest&&e.goal==='R'?'<p class="note">Schmerz? Übung abbrechen.</p>':''}
  ${!SP.rest&&ne?`<p class="mut pl-next">Als Nächstes: ${esc(ne.name)}</p>`:''}
  <div class="pl-ctl"><button class="ib" data-a="spBack" aria-label="Zurück">${ic('left')}</button><button class="btn" data-a="spPause">${SP.paused?'Weiter':'Anhalten'}</button><button class="ib" data-a="spSkip" aria-label="Überspringen">${ic('right')}</button></div>
  <button class="chip pl-quit" data-a="spQuit">${SP.quitArm?'Wirklich beenden? Wird nicht gezählt':'Training beenden'}</button>`}

/* ---------- Vergleich mit Partnerin/Partner (Werte: stat.js, Doc household/main/stat/<uid>_<datum>) ---------- */
const statT={},statLast={};
function queueStat(k){clearTimeout(statT[k]);statT[k]=setTimeout(()=>writeStat(k),800)}
function writeStat(k){
 if(!db||!me)return;if(!ready)return queueStat(k); // erst nach dem ersten Sync der Tagesdaten, sonst überschreibt ein alter Cache neuere Werte
 const doc={uid:me,name:S.name||'',date:k,w:JPStat.statOf(S.widgets,D,k)},id=me+'_'+k,js=JSON.stringify(doc);
 const prev=H.st?.[id];if(js===statLast[id]||(prev&&JSON.stringify(prev)===js)){statLast[id]=js;return} // unverändert: nicht schreiben
 statLast[id]=js;(H.st||(H.st={}))[id]=doc;db.doc('household/main/stat/'+id).set(doc).catch(()=>{delete statLast[id];delete H.st[id]});
}
function statHook(id){
 if(id==='settings'){queueFirmStat(todayK());return queueStat(todayK())}
 if(!/^d\d{4}-\d\d-\d\d$/.test(id))return;
 const k=id.slice(1),t=todayK(),sun=addDays(k,6-dow(k));queueStat(k);queueFirmStat(k);
 for(let x=addDays(k,1);x<=t&&x<=sun;x=addDays(x,1))queueStat(x); // Wochenwerte der späteren Tage ändern sich mit
}
function unshare(type){ // Ausschalten: Typ aus allen eigenen Stats aller Jahre entfernen (eine DB-Funktion)
 for(const x of Object.values(H.st||{}))if(x?.uid===me&&x.w?.[type])delete x.w[type];
 for(const k in statLast)delete statLast[k];
 sb?.rpc('jp_stat_drop',{p_type:type}).then(r=>{if(r?.error)setSync('Vergleich nicht überall entfernt')});
}
function subStat(){
 const y=cur.slice(0,4);if(!db||y===stYear)return;stYear=y;stUnsub?.();let first=true;
 stUnsub=db.collection('household/main/stat').where('date','>=',y+'-01-01').where('date','<=',y+'-12-31').onSnapshot(snap=>{
  const mine={};for(const[k,v]of Object.entries(H.st||{}))if(v?.uid===me&&!v.date?.startsWith(y))mine[k]=v;
  H.st=mine;for(const x of snap.docs){const v=x.data();if(v?.date)H.st[x.id]=v}
  if(first){first=false;queueStat(todayK())}
  cache();render();
 },()=>{});
}
/* ---------- Firma: Team-Store, Stats (nur Zählwerte), Rangliste, Wochenziel ---------- */
const fstT={},fstLast={};
function queueFirmStat(k){if(!tdb||!S.firm?.on)return;clearTimeout(fstT[k]);fstT[k]=setTimeout(()=>writeFirmStat(k),800)}
function writeFirmStat(k){
 if(!tdb||!me||!S.firm?.on)return;if(!ready)return queueFirmStat(k);
 const doc={uid:me,name:S.name||'',date:k,w:JPStat.firmStatOf(S.widgets,D,k,Object.values(O))},id=me+'_'+k,js=JSON.stringify(doc);
 const prev=H.fst?.[id];if(js===fstLast[id]||(prev&&JSON.stringify(prev)===js)){fstLast[id]=js;return}
 fstLast[id]=js;(H.fst||(H.fst={}))[id]=doc;tdb.doc('household/main/stat/'+id).set(doc).catch(()=>{delete fstLast[id];delete H.fst[id]});
}
function connectTeam(id,t){
 tstUnsub?.();tstUnsub=null;tdb?.close?.();tdb=null;tstYear=null;if(!t){H.fst={};H.fgoal=null;H.fcal={};return}
 tdb=window.JPStore.makeDb(sb,id,t,{userDocs:false});tdb.t=t;
 tdb.collection('household/main/cal').onSnapshot(s=>{H.fcal={};for(const x of s.docs){const v=x.data();if(v?.date)H.fcal[x.id]={...structuredClone(v),id:x.id}}cache();render()},()=>{});
 tdb.doc('household/main/goal/week').onSnapshot(s=>{H.fgoal=s.exists?s.data():null;cache();render()},()=>{});
 subTeamStat();
}
function subTeamStat(){ // nur die Woche von cur (Mo bis So): Rangliste und Ziel brauchen nicht mehr
 const mon=addDays(cur,-dow(cur));if(!tdb||mon===tstYear)return;tstYear=mon;tstUnsub?.();let first=true;
 tstUnsub=tdb.collection('household/main/stat').where('date','>=',mon).where('date','<=',addDays(mon,6)).onSnapshot(snap=>{
  H.fst={};for(const x of snap.docs){const v=x.data();if(v?.date)H.fst[x.id]=v}
  if(first){first=false;const t=todayK();for(let k=addDays(t,-dow(t));k<=t;k=addDays(k,1))queueFirmStat(k)} // ganze Woche nachreichen (z.B. nach Offline-Start oder Beitritt)
  cache();render();
 },()=>{});
}
function saveGoal(p){if(!tdb)return;const g={kpi:KPIS()[1],target:0,...(H.fgoal||{}),...p};g.target=Math.max(0,Math.round(+g.target)||0);if(!KPIS().includes(g.kpi))g.kpi=KPIS()[1];H.fgoal=g;cache();render();tdb.doc('household/main/goal/week').set(g).catch(()=>setSync('Wochenziel nicht gespeichert'))}
const KPI={calls:'Anrufe',appts:'Termine',deals:'Abschlüsse',refs:'Empfehlungen',hours:'Stunden',offers:'Angebote',orders:'Aufträge'};
const KPIS=()=>branch()==='craft'?['hours','offers','orders']:FIRMW;
function teamRows(kpi){ // eine Zeile pro Person mit Werten in dieser Woche, eigene immer
 const mon=addDays(cur,-dow(cur)),sun=addDays(mon,6),ppl={};
 for(const x of Object.values(H.fst||{}))if(x?.uid&&x.date>=mon&&x.date<=sun){const p=ppl[x.uid]||(ppl[x.uid]={uid:x.uid,name:x.name,date:x.date,g:0});if(x.date>=p.date){p.name=x.name;p.date=x.date}if(x.w?.[kpi]?.g&&x.date>=(p.gd||''))(p.g=x.w[kpi].g,p.gd=x.date)}
 const mw=S.widgets.find(w=>w.m==='f'&&w.type===kpi);ppl[me]={...(ppl[me]||{}),uid:me,name:S.name,g:(kpi==='hours'?(mw?.cfg.goal||40)/5:mw?.cfg.goal)||ppl[me]?.g||1};
 return Object.values(ppl).map(p=>({...p,...JPStat.weekOf(H.fst,p.uid,kpi,cur,p.g||1)})).sort((a,b)=>b.n-a.n||(a.uid===me?-1:1));
}
function teamCards(){
 if(!TMI)return `<div class="card wide"><h2>${ic('users')}<span>Team</span></h2><p class="mut" style="margin:0">Lade Kollegen in deine Firma ein, dann seht ihr hier Rangliste und Wochenziel. Zahnrad oben rechts.</p></div>`;
 const ks=KPIS();if(!ks.includes(rankK))rankK=ks[0];
 const g={...(H.fgoal||{})};if(!ks.includes(g.kpi))g.kpi=ks[1];const tgt=Math.max(0,Math.round(+g.target)||0),sum=teamRows(g.kpi).reduce((a,p)=>a+p.n,0),f=tgt?Math.min(1,sum/tgt):0; // Ziel kommt von Kollegen: nur als Zahl verwenden
 const rows=teamRows(rankK);
 return `<div class="card"><h2>${ic('target')}<span>Team-Wochenziel</span>${tgt&&sum>=tgt?'<span class="pill">Geschafft</span>':''}</h2>
  <div class="big dot">${dec(sum)}<span style="font:600 16px Manrope"> / ${tgt||'?'} ${esc(KPI[g.kpi]||'')}</span></div><div class="prog"><i style="width:${f*100}%"></i></div>
  <div class="cats" style="margin:12px 0 8px">${ks.map(k=>`<button class="chip${g.kpi===k?' on':''}" data-a="tgK" data-k="${k}">${KPI[k]}</button>`).join('')}</div>
  <label class="f">Ziel diese Woche (fürs ganze Team)<input type="number" inputmode="numeric" id="tGoal" min="0" value="${tgt||''}" placeholder="z.B. 20"></label></div>
 <div class="card"><h2>${ic('trophy')}<span>Rangliste der Woche</span></h2>
  <div class="cats" style="margin:0 0 6px">${ks.map(k=>`<button class="chip${rankK===k?' on':''}" data-a="rankK" data-k="${k}">${KPI[k]}</button>`).join('')}</div>
  <div class="rank">${rows.map((p,i)=>`<div class="rk${p.uid===me?' me':''}"><b class="dot">${i+1}</b><span>${esc(p.uid===me?'Du':(p.name||'Kollege'))}</span><b class="dot">${dec(p.n)}</b><div class="prog"><i style="width:${Math.round(p.p*100)}%"></i></div></div>`).join('')}</div>
  <p class="note">${branch()==='craft'?'Geteilt werden nur Stunden und die Zahl der Angebote und Aufträge. Kunden und Beträge sieht nur du.':'Geteilt werden nur Anrufe, Termine, Abschlüsse und Empfehlungen. Provisionen sieht nur du.'}</p></div>`;
}
function rProv(){
 const ym=bm,P=JPFirm.provOf(D,ym),goal=S.firm.goal||0,sp=S.firm.sparten,spT=k=>sp.find(s=>s.k===k)?.t||'Ohne Sparte';
 $('pMonth').textContent=fmtMonth(ym);
 $('prPill').textContent=goal?(P.sum>=goal?'Ziel erreicht':'Noch '+eur(goal-P.sum)):'';
 $('prHero').innerHTML=`<div class="dot" style="font-size:clamp(40px,9vw,64px);line-height:1">${esc(eur(P.sum))}</div><div class="mut" style="margin-top:6px">${P.n===1?'1 Abschluss':P.n+' Abschlüsse'} mit Betrag${goal?' · Ziel '+esc(eur(goal)):''}</div>${goal?`<div class="prog" style="height:10px;margin-top:14px"><i style="width:${Math.min(100,P.sum/goal*100)}%"></i></div>`:''}`;
 const ks=Object.keys(P.bySp).sort((a,b)=>P.bySp[b]-P.bySp[a]);
 $('prSp').innerHTML=ks.length?ks.map(k=>`<div class="brow"><div class="row"><b>${esc(spT(k))}</b><span class="mut">${esc(eur(P.bySp[k]))}</span></div><div class="prog"><i style="width:${P.sum?P.bySp[k]/P.sum*100:0}%"></i></div></div>`).join(''):'<div class="empty">Noch keine Provision in diesem Monat. Tipp bei „Abschlüsse“ auf +1.</div>';
 const ids={};for(const k of ['calls','appts','deals'])ids[k]=S.widgets.find(w=>w.m==='f'&&w.type===k)?.id;
 const q=JPFirm.quotas(D,todayK(),ids),pc=v=>v==null?'–':Math.round(v*100)+' %';
 $('prQ').innerHTML=`<div class="stats" style="margin:0"><div><b class="dot">${pc(q.apptPerCall)}</b><span>Termine pro Anruf</span></div><div><b class="dot">${pc(q.dealPerAppt)}</b><span>Abschlüsse pro Termin</span></div></div>${q.apptPerCall==null||q.dealPerAppt==null?'<p class="note">Die Quoten erscheinen, sobald du Anrufe und Termine zählst.</p>':''}`;
 const L=JPFirm.monthDeals(D,ym);$('prCount').textContent=L.length?(L.length===1?'1 Eintrag':L.length+' Einträge'):'';
 $('prList').innerHTML=L.length?L.map(x=>{const id=x.date+'|'+x.ts,arm=armDel==='pd:'+id;return `<div class="tx"><div><b>${esc(eur(x.a))}</b> <span class="mut">${esc(spT(x.s))}</span><small>${esc(new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'numeric',month:'short'}).format(parse(x.date)))}</small></div><button class="${arm?'chip':'ib'}" data-a="pdRm" data-k="${esc(id)}" aria-label="Eintrag löschen" style="margin-left:auto">${arm?'Wirklich löschen?':ic('x')}</button></div>`}).join(''):'<div class="empty">Keine Einträge.</div>';
 if(!$('prCfg').contains(document.activeElement))$('prCfg').innerHTML=`<label class="f">Monatsziel Provision in €<input id="fGoal" inputmode="decimal" value="${goal||''}" placeholder="z.B. 6.000"></label><div class="f" style="margin-top:12px">Sparten</div>${sp.map((s,i)=>`<div class="pl1"><input type="text" data-fs="${i}" value="${esc(s.t)}" placeholder="Sparte"><button class="ib" data-a="spRm" data-k="${i}" aria-label="Sparte entfernen">${ic('x')}</button></div>`).join('')}<button class="chip" data-a="spAdd" style="margin-top:4px">${ic('plus')}Sparte hinzufügen</button>`;
}
function ensureFirmWidgets(){ // fehlende Widgets der aktuellen Branche anlegen, nichts löschen
 for(const t of branch()==='craft'?CRAFTW:FIRMW)if(!S.widgets.some(w=>w.m==='f'&&w.type===t))S.widgets.push({id:S.widgets.some(w=>w.id===t)?t+'_f':t,type:t,m:'f',on:true,title:'',score:true,cfg:structuredClone(WT[t].def)});
 if(branch()==='craft'&&!S.firm.office&&!S.widgets.some(w=>w.id==='office')&&(S.firm.office=1))S.widgets.push({id:'office',type:'check',m:'f',br:'craft',on:true,title:'Büro',score:true,cfg:{items:['Rechnungen schreiben','Material bestellen','Rückrufe erledigen'].map(t=>({k:uid(),t}))}});
}
/* ---------- Angebote (Branche Handwerk). Kundendaten nur privat in jp_user_docs o<id>. Rechnen: offer.js ---------- */
const OF_ST={draft:'Entwurf',sent:'Verschickt',won:'Angenommen',lost:'Abgelehnt'},OF_UNITS=['Stk','h','m','m²','m³','kg','pauschal'];
const OF_KIND={labor:'Lohn',material:'Material',other:'Sonstiges'};
const eur2=n=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',minimumFractionDigits:2}).format(n||0); // Angebote immer mit Cent
const fmtD=k=>k?new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}).format(parse(k)):'';
const qty=v=>String(+(+v).toFixed(3)).replace('.',',');
function ofMut(id,fn){ // ändern, speichern, betroffene Tage der Team-Zahlen neu schreiben
 const o=O[id];if(!o)return;const before=[o.sent,o.decided];fn(o);
 save('o'+id);for(const k of new Set([...before,o.sent,o.decided]))if(k)queueFirmStat(k);render();
}
function ofStatus(o,st){
 const t=todayK(),b=S.firm.biz;o.status=st;
 if(st==='draft'){o.sent=null;o.decided=null;o.follow=null}
 if(st==='sent'){o.sent=o.sent||t;o.decided=null;if(!o.follow)o.follow=addDays(t,+b.followDays||3);if(!o.valid)o.valid=addDays(t,+b.validDays||30)}
 if(st==='won'||st==='lost'){o.decided=t;if(!o.sent)o.sent=t}
}
function ofItem(kind){const b=S.firm.biz;
 if(kind==='labor')return{t:'Arbeitszeit',qty:1,unit:'h',price:+b.rate||0,kind};
 if(kind==='material')return{t:'',qty:1,unit:'Stk',cost:0,price:0,kind};
 if(kind==='travel')return{t:'Anfahrt',qty:1,unit:'pauschal',price:+b.travel||0,kind:'other'};
 return{t:'',qty:1,unit:'Stk',price:0,kind:'other'};
}
function ofNew(){
 if(db&&!ready){setSync('Einen Moment, Angebote werden geladen…');return}
 const t=todayK(),y=+t.slice(0,4),b=S.firm.biz,{no,seq}=JPOffer.nextNo(Object.values(O),y,S.firm.lastNo),id=uid();S.firm.lastNo={year:y,seq};save('settings');
 O[id]={id,no,year:y,seq,status:'draft',created:t,sent:null,decided:null,follow:null,valid:addDays(t,+b.validDays||30),
  customer:{name:'',street:'',zip:'',city:'',mail:'',phone:''},items:[],discount:0,tax:+b.tax,intro:b.intro,outro:b.outro};
 save('o'+id);location.hash='angebote/'+id;
}
function ofDelete(id){const o=O[id];delete O[id];clearTimeout(debounced['of'+id]);delete debounced['of'+id];for(const k of new Set([o?.sent,o?.decided]))if(k)queueFirmStat(k);clearTimeout(timers['o'+id]);delete pend['o'+id];cache();col?.doc('o'+id).delete().catch(()=>setSync('Löschen fehlgeschlagen'));location.hash='angebote'}
function ofInput(t,changed){ // Eingabe im Editor: Wert setzen, Summen per DOM, speichern mit Debounce (kein render beim Tippen)
 const o=O[ofId];if(!o)return;
 if(t.dataset.of){const p=t.dataset.of.split('.'),f=p[p.length-1],tg=p.length>1?(o[p[0]]||(o[p[0]]={})):o;
  tg[f]=['discount','tax'].includes(f)?num(t.value):t.type==='date'?(t.value||null):t.value;
  if(f==='follow'||f==='tax'){updTotals();save('o'+ofId);if(changed)render();return}
  if(f==='valid'){save('o'+ofId);return}}
 else{const it=o.items[+t.dataset.oi],f=t.dataset.f;if(!it)return;
  if(f==='qty'||f==='price')it[f]=num(t.value);
  else if(f==='cost'){it.cost=num(t.value);it.price=JPOffer.materialPrice(it.cost,S.firm.biz.markup);const pe=document.querySelector(`[data-oi="${t.dataset.oi}"][data-f=price]`);if(pe)pe.value=dec(it.price)}
  else if(f==='kind'){const old=ofItem(it.kind),nw=ofItem(t.value);it.kind=nw.kind;if(!it.t||it.t===old.t)it.t=nw.t; // eingegebene Werte behalten
   if(!+it.price||it.price===old.price)it.price=nw.price;if(!it.unit||it.unit===old.unit)it.unit=nw.unit;if(it.kind==='material'&&it.cost==null)it.cost=0;save('o'+ofId);render();return}
  else it[f]=t.value;
  const lt=document.getElementById('lt'+t.dataset.oi);if(lt)lt.textContent=eur2(JPOffer.lineTotal(it))}
 const id=ofId;updTotals();pend['o'+id]=1;later('of'+id,()=>save('o'+id)); // id festhalten (Ansicht kann wechseln), pend sofort gegen Snapshots
}
function ofSumHtml(o){const r=JPOffer.totals(o);
 return `<span>Netto <b class="dot">${esc(eur2(r.netAfter))}</b></span>${o.tax?`<span>MwSt ${o.tax} % <b class="dot">${esc(eur2(r.tax))}</b></span>`:''}<span>Gesamt <b class="dot">${esc(eur2(r.gross))}</b></span>`}
function updTotals(){const o=O[ofId],el=$('ofSumV');if(o&&el)el.innerHTML=ofSumHtml(o)}
function rAngebote(){
 const el=$('agBody'),o=ofId&&O[ofId];
 if(ofId&&!o){el.innerHTML=`<div class="card wide"><div class="empty">Dieses Angebot gibt es nicht mehr.<br><br><a class="btn" href="#angebote">Zur Liste</a></div></div>`;return}
 if(o)return rOfEditor(o);
 const L=Object.values(O).sort((a,b)=>(b.year-a.year)||(b.seq-a.seq)),F=ofF==='all'?L:L.filter(x=>x.status===ofF),t=todayK(),b=S.firm.biz;
 const fld=(f,l,ph='',im='text')=>`<label class="f">${l}<input type="text" inputmode="${im}" data-biz="${f}" value="${esc(b[f]??'')}" placeholder="${esc(ph)}"></label>`;
 el.innerHTML=`<div class="card wide"><h2>${ic('doc')}<span>Angebote</span><button class="btn" data-a="ofNew" style="margin-left:auto;flex:none">${ic('plus')}Neues Angebot</button></h2>
  <div class="cats" style="margin:0 0 8px">${[['all','Alle'],...Object.entries(OF_ST)].map(([k,l])=>`<button class="chip${ofF===k?' on':''}" data-a="ofF" data-k="${k}">${l} ${k==='all'?L.length:L.filter(x=>x.status===k).length}</button>`).join('')}</div>
  ${F.length?F.map(x=>{const r=JPOffer.totals(x),ex=JPOffer.expired(x,t),fd=x.status==='sent'&&x.follow&&x.follow<=t;
   return `<a class="tx ofr" href="#angebote/${esc(x.id)}"><div><b>${esc(x.no)} ${esc(x.customer?.name||'Ohne Namen')}</b><small>${OF_ST[x.status]}${ex?' · abgelaufen':''}${x.status==='sent'&&x.follow?' · nachfassen '+(fd?'heute':fmtD(x.follow)):''}</small></div><b class="dot" style="margin-left:auto">${esc(eur2(r.gross))}</b></a>`}).join('')
  :`<div class="empty">${L.length?'Keine Angebote mit diesem Status.':'Noch keine Angebote. Leg oben dein erstes an. Tipp: Fülle vorher unten Briefkopf und Leistungskatalog aus.'}</div>`}
  <p class="note"><b>Nur für dich:</b> Kunden, Positionen und Beträge sieht niemand aus deiner Firma.</p></div>
 <div class="card wide"><h2>${ic('list')}<span>Leistungskatalog</span></h2>
  ${(KAT?.items||[]).map((x,i)=>`<div class="kat"><input type="text" data-kat="${i}" data-f="t" value="${esc(x.t)}" placeholder="Leistung, z.B. Steckdose setzen"><select data-kat="${i}" data-f="unit" aria-label="Einheit">${OF_UNITS.map(u=>`<option${u===x.unit?' selected':''}>${u}</option>`).join('')}</select><input data-kat="${i}" data-f="price" inputmode="decimal" value="${+x.price?esc(dec(x.price)):''}" placeholder="Preis €" aria-label="Einzelpreis netto"><button class="ib" data-a="katRm" data-k="${i}" aria-label="Entfernen">${ic('x')}</button></div>`).join('')||'<p class="mut">Speichere hier Leistungen, die du oft anbietest. Im Angebot fügst du sie mit einem Tipp ein.</p>'}
  <button class="chip" data-a="katAdd" style="margin-top:6px">${ic('plus')}Leistung hinzufügen</button></div>
 <div class="card wide"><h2>${ic('brief')}<span>Briefkopf und Vorgaben</span></h2>
  <div class="two">${fld('name','Firmenname','z.B. Elektro Muster')}${fld('street','Straße und Nr.')}${fld('zip','PLZ','','numeric')}${fld('city','Ort')}${fld('phone','Telefon','','tel')}${fld('mail','E-Mail','','email')}${fld('web','Website')}${fld('taxId','Steuernummer oder USt-IdNr.')}${fld('iban','IBAN')}${fld('bank','Bank')}</div>
  <div class="two">${fld('rate','Stundensatz netto €','55','decimal')}${fld('markup','Material-Aufschlag %','15','decimal')}${fld('travel','Anfahrt pauschal €','25','decimal')}
   <label class="f">Steuer<select data-biz="tax">${[[19,'19 % MwSt'],[7,'7 % MwSt'],[0,'Kleinunternehmer § 19 UStG']].map(([v,l])=>`<option value="${v}"${+b.tax===v?' selected':''}>${l}</option>`).join('')}</select></label>
   ${fld('validDays','Gültig (Tage)','30','numeric')}${fld('followDays','Nachfassen nach (Tagen)','3','numeric')}</div>
  <label class="f">Einleitungstext<textarea data-biz="intro">${esc(b.intro)}</textarea></label><label class="f">Schlusstext<textarea data-biz="outro">${esc(b.outro)}</textarea></label>
  <div class="f">Logo</div><div class="row" style="align-items:center">${LOGO?.data?`<img src="${esc(LOGO.data)}" alt="Logo" class="logo">`:''}<label class="btn ghost" style="flex:none">${LOGO?.data?'Anderes Logo':'Logo hochladen'}<input type="file" id="logoIn" accept="image/*" hidden></label>${LOGO?.data?'<button class="chip" data-a="logoRm">Entfernen</button>':''}</div></div>`;
}
function rOfEditor(o){
 const r=JPOffer.totals(o),c=o.customer||{},cf=(f,l,im='text')=>`<label class="f">${l}<input type="text" inputmode="${im}" data-of="customer.${f}" value="${esc(c[f]||'')}"></label>`;
 $('agBody').innerHTML=`<div class="card wide ed"><div class="row" style="align-items:center;margin-bottom:6px"><a class="chip" href="#angebote" style="flex:none">${ic('left')}Liste</a><h2 style="margin:0">${esc(o.no)}</h2></div>
  <div class="cats" style="margin:6px 0 14px">${Object.entries(OF_ST).map(([k,l])=>`<button class="chip${o.status===k?' on':''}" data-a="ofSt" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="f">Kunde</div><div class="two">${cf('name','Name oder Firma')}${cf('street','Straße und Nr.')}${cf('zip','PLZ','numeric')}${cf('city','Ort')}${cf('mail','E-Mail','email')}${cf('phone','Telefon','tel')}</div>
  <div class="f" style="margin-top:10px">Positionen</div>
  ${(o.items||[]).map((it,i)=>`<div class="pos"><div class="row"><select data-oi="${i}" data-f="kind" aria-label="Art">${Object.entries(OF_KIND).map(([k,l])=>`<option value="${k}"${it.kind===k?' selected':''}>${l}</option>`).join('')}</select><input type="text" data-oi="${i}" data-f="t" value="${esc(it.t)}" placeholder="Bezeichnung" aria-label="Bezeichnung"></div>
   <div class="row"><input data-oi="${i}" data-f="qty" inputmode="decimal" value="${esc(qty(it.qty))}" aria-label="Menge"><select data-oi="${i}" data-f="unit" aria-label="Einheit">${OF_UNITS.map(u=>`<option${u===it.unit?' selected':''}>${u}</option>`).join('')}</select>${it.kind==='material'?`<input data-oi="${i}" data-f="cost" inputmode="decimal" value="${+it.cost?esc(dec(it.cost)):''}" placeholder="Einkauf €" aria-label="Einkaufspreis">`:''}<input data-oi="${i}" data-f="price" inputmode="decimal" value="${esc(dec(it.price||0))}" aria-label="Einzelpreis netto"></div>
   <div class="row" style="align-items:center"><b class="dot" id="lt${i}">${esc(eur2(JPOffer.lineTotal(it)))}</b><button class="chip" data-a="ofToKat" data-k="${i}" style="flex:none">In Katalog</button><button class="ib" data-a="ofRm" data-k="${i}" aria-label="Position entfernen">${ic('x')}</button></div></div>`).join('')||'<p class="mut">Noch keine Positionen.</p>'}
  <div class="cats" style="margin:10px 0"><button class="chip" data-a="ofKat">${ic('list')}Aus Katalog</button><button class="chip" data-a="ofAdd" data-k="labor">${ic('plus')}Lohn</button><button class="chip" data-a="ofAdd" data-k="material">${ic('plus')}Material</button><button class="chip" data-a="ofAdd" data-k="travel">${ic('plus')}Anfahrt</button><button class="chip" data-a="ofAdd" data-k="other">${ic('plus')}Position</button></div>
  ${ofKatOpen?`<div class="picker">${(KAT?.items||[]).map((x,i)=>x.t?`<button class="chip" data-a="ofPick" data-k="${i}">${esc(x.t)} · ${esc(eur2(+x.price||0))}</button>`:'').join('')||'<span class="mut">Der Katalog ist leer. Leg Leistungen in der Liste an.</span>'}</div>`:''}
  <div class="two"><label class="f">Rabatt %<input data-of="discount" inputmode="decimal" value="${+o.discount?esc(dec(o.discount)):''}" placeholder="0"></label>
   <label class="f">Steuer<select data-of="tax">${[[19,'19 % MwSt'],[7,'7 % MwSt'],[0,'§ 19 UStG (keine MwSt)']].map(([v,l])=>`<option value="${v}"${+o.tax===v?' selected':''}>${l}</option>`).join('')}</select></label>
   <label class="f">Gültig bis<input type="date" data-of="valid" value="${esc(o.valid||'')}"></label>
   <label class="f">Nachfassen am<input type="date" data-of="follow" value="${esc(o.follow||'')}"></label></div>
  <label class="f">Einleitung<textarea data-of="intro">${esc(o.intro||'')}</textarea></label><label class="f">Schluss<textarea data-of="outro">${esc(o.outro||'')}</textarea></label>
  <button class="${armDel==='of:'+o.id?'chip':'btn ghost'}" data-a="ofDel" style="margin-top:8px">${armDel==='of:'+o.id?'Wirklich löschen?':'Angebot löschen'}</button></div>
 <div class="sumbar" id="ofSum"><div id="ofSumV">${ofSumHtml(o)}</div><button class="btn" data-a="ofPdf" style="flex:none">Als PDF teilen</button></div>`;
}
function ofPrint(id){
 const o=O[id];if(!o)return;const b=S.firm.biz,c=o.customer||{},r=JPOffer.totals(o),nl=s=>esc(s||'').replace(/\n/g,'<br>');
 $('print').innerHTML=`<div class="pv"><div class="pvh">${LOGO?.data?`<img src="${esc(LOGO.data)}" alt="">`:'<span></span>'}<div class="pvb"><b>${esc(b.name)}</b><br>${esc(b.street)}<br>${esc(b.zip)} ${esc(b.city)}${b.phone?'<br>Tel. '+esc(b.phone):''}${b.mail?'<br>'+esc(b.mail):''}${b.web?'<br>'+esc(b.web):''}</div></div>
  <div class="pva"><small>${esc([b.name,b.street,(b.zip+' '+b.city).trim()].filter(Boolean).join(' · '))}</small><br>${esc(c.name)}<br>${esc(c.street)}<br>${esc(c.zip)} ${esc(c.city)}</div>
  <div class="pvm">Angebot Nr. <b>${esc(o.no)}</b><br>Datum: ${fmtD(o.sent||o.created)}<br>Gültig bis: ${fmtD(o.valid)}</div>
  <h1>Angebot</h1><p>${c.name?'Sehr geehrte Damen und Herren,':''}</p><p>${nl(o.intro)}</p>
  <table><thead><tr><th>Pos.</th><th>Bezeichnung</th><th class="n">Menge</th><th>Einheit</th><th class="n">Einzelpreis</th><th class="n">Gesamt</th></tr></thead>
  <tbody>${(o.items||[]).map((it,i)=>`<tr><td>${i+1}</td><td>${esc(it.t)}</td><td class="n">${esc(qty(it.qty))}</td><td>${esc(it.unit)}</td><td class="n">${esc(eur2(+it.price||0))}</td><td class="n">${esc(eur2(JPOffer.lineTotal(it)))}</td></tr>`).join('')}</tbody></table>
  <table class="pvt"><tr><td>Summe netto</td><td class="n">${esc(eur2(r.net))}</td></tr>${r.disc?`<tr><td>Rabatt ${esc(dec(o.discount))} %</td><td class="n">−${esc(eur2(r.disc))}</td></tr><tr><td>Zwischensumme</td><td class="n">${esc(eur2(r.netAfter))}</td></tr>`:''}
  ${o.tax?`<tr><td>zzgl. MwSt ${o.tax} %</td><td class="n">${esc(eur2(r.tax))}</td></tr>`:''}<tr class="pvg"><td>Gesamtbetrag</td><td class="n">${esc(eur2(r.gross))}</td></tr></table>
  ${o.tax?'':'<p>Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.</p>'}<p>${nl(o.outro)}</p><p>Mit freundlichen Grüßen<br>${esc(b.name)}</p>
  <div class="pvf">${esc([b.name,b.taxId&&'Steuernr./USt-IdNr. '+b.taxId,b.iban&&'IBAN '+b.iban,b.bank].filter(Boolean).join(' · '))}</div></div>`;
 setTimeout(()=>window.print(),50);
}
function logoUpload(f){ // verkleinern auf max. 400 px, JPEG unter 40 KB (der Snapshot lädt alle Docs regelmäßig)
 if(!f)return;const img=new Image(),u=URL.createObjectURL(f);
 img.onload=()=>{const w=Math.min(400,img.width),h=Math.round(img.height*w/img.width),cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);URL.revokeObjectURL(u);
  let q=.85,d=cv.toDataURL('image/jpeg',q);while(d.length*.75>40000&&q>.3){q-=.1;d=cv.toDataURL('image/jpeg',q)}
  if(d.length*.75>40000){alert('Das Logo ist zu groß. Bitte ein kleineres Bild wählen.');return}
  LOGO={data:d};save('logo');render()};
 img.onerror=()=>alert('Das Bild konnte nicht gelesen werden.');img.src=u;
}
/* ---------- Kalender: eigene (jp_user_docs e<id>), Haushalt (H.cal) und Firma (H.fcal) in jp_hh_docs coll 'cal', importierte (calExt). Logik: cal.js ---------- */
const CAL_SRC={me:'Nur ich',hh:'Haushalt',firm:'Firma',ext:'Importiert'},CAL_REP=[['none','Keine'],['daily','Täglich'],['weekly','Wöchentlich'],['monthly','Monatlich'],['yearly','Jährlich']];
const CAL_REM=[['','Keine'],['15','15 Min vorher'],['60','1 Std vorher'],['1440','1 Tag vorher']];
function allEvents(){
 return [...Object.values(EV).map(e=>({...e,src:'me'})),...Object.values(H.cal||{}).map(e=>({...e,src:'hh'})),
  ...Object.values(H.fcal||{}).map(e=>({...e,src:'firm'})),...calExt().map(e=>({...e,src:'ext'}))];
}
function calRow(o,withDate){const e=o.ev,t=e.allDay?'ganztägig':esc(e.start)+(e.end?'–'+esc(e.end):''),ed=e.src!=='ext';
 return `<${ed?'button':'div'} class="crow s-${e.src}"${ed?` data-a="calE" data-k="${esc(e.src)}|${esc(e.id)}"`:''}><i></i><span class="ct">${withDate?esc(fmtDate(o.date).split(', ')[0].slice(0,2))+' '+esc(o.date.slice(8))+'.'+esc(o.date.slice(5,7))+'. ':''}${t}</span><b>${esc(e.title||'Termin')}</b>${e.loc?`<small>${esc(e.loc)}</small>`:''}${e.src!=='me'?`<small class="cs">${esc(e.src==='ext'?e.srcName||CAL_SRC.ext:CAL_SRC[e.src])}</small>`:''}</${ed?'button':'div'}>`}
function calCard(){
 const ym=calYm||ymOf(cur),sel=calSel&&ymOf(calSel)===ym?calSel:(ymOf(cur)===ym?cur:ym+'-01'),grid=JPCal.monthGrid(ym),now=todayK();
 const ev=allEvents(),occ=JPCal.occurrences(ev,grid[0][0],grid[grid.length-1][6]),has=new Set(occ.map(o=>o.date));
 const day=JPCal.dayList(occ,sel),nx=JPCal.occurrences(ev,addDays(now,0),addDays(now,14)).filter(o=>o.date!==sel).slice(0,5);
 return `<div class="cmon"><button class="ib sm" data-a="calM" data-k="-1" aria-label="Vorheriger Monat">${ic('left')}</button><b>${esc(fmtMonth(ym))}</b><button class="ib sm" data-a="calM" data-k="1" aria-label="Nächster Monat">${ic('right')}</button></div>
  <div class="cgrid">${WD.map(x=>`<span>${x}</span>`).join('')}${grid.flat().map(k=>`<button class="cday${ymOf(k)!==ym?' o':''}${k===now?' now':''}${k===sel?' sel':''}${has.has(k)?' ev':''}" data-a="calD" data-k="${k}" aria-label="${esc(fmtDate(k))}">${+k.slice(8)}</button>`).join('')}</div>
  <div class="clist"><div class="f">${esc(sel===now?'Heute':fmtDate(sel))}</div>${day.length?day.map(o=>calRow(o)).join(''):'<p class="mut" style="margin:4px 0">Keine Termine.</p>'}</div>
  ${nx.length?`<div class="clist"><div class="f">Nächste Termine</div>${nx.map(o=>calRow(o,true)).join('')}</div>`:''}
  <button class="btn" data-a="calNew" style="margin-top:10px;width:100%">${ic('plus')}Termin</button>`;
}
function calOpen(ref){
 armDel=null;const src=ref?.src||'me',e=ref?(src==='me'?EV:src==='hh'?H.cal:H.fcal)[ref.id]:null;
 calDraft=e?{...structuredClone(e),src,orig:src}:{id:uid(),title:'',date:calSel||cur,allDay:false,start:'',end:'',loc:'',rep:'none',until:null,remind:null,src:'me',orig:null};
 calRender();if(!$('calDlg').open)$('calDlg').showModal();if(!e)setTimeout(()=>$('cTitle')?.focus({preventScroll:true}),60);
}
function calRender(){
 const e=calDraft,opts=['me',...(db&&HHI?['hh']:[]),...(tdb&&TMI?['firm']:[])];
 $('calBody').innerHTML=`<h2 style="margin:0 0 14px;display:flex;gap:10px;align-items:center">${ic('calendar')}${e.orig?'Termin bearbeiten':'Neuer Termin'}</h2>
  <div class="cfg"><label class="f">Titel<input type="text" id="cTitle" value="${esc(e.title)}" placeholder="z.B. Zahnarzt"></label>
  <div class="two"><label class="f">Datum<input type="date" id="cDate" value="${esc(e.date)}"></label><label class="tg" style="align-self:end"><input type="checkbox" id="cAll"${e.allDay?' checked':''}>Ganztägig</label></div>
  <div class="two"${e.allDay?' hidden':''} id="cTimes"><label class="f">Beginn<input type="time" id="cStart" value="${esc(e.start||'')}"></label><label class="f">Ende (optional)<input type="time" id="cEnd" value="${esc(e.end||'')}"></label></div>
  <label class="f">Ort (optional)<input type="text" id="cLoc" value="${esc(e.loc||'')}"></label>
  <div class="two"><label class="f">Wiederholung<select id="cRep">${CAL_REP.map(([v,l])=>`<option value="${v}"${(e.rep||'none')===v?' selected':''}>${l}</option>`).join('')}</select></label><label class="f">Bis (optional)<input type="date" id="cUntil" value="${esc(e.until||'')}"></label></div>
  <label class="f">Erinnerung<select id="cRem">${CAL_REM.map(([v,l])=>`<option value="${v}"${String(e.remind??'')===v?' selected':''}>${l}</option>`).join('')}</select></label>
  ${opts.length>1?`<div class="f">Wer sieht den Termin?</div><div class="seg" role="group" aria-label="Sichtbarkeit">${opts.map(k=>`<button type="button" data-a="calVis" data-k="${k}" class="${e.src===k?'on':''}">${CAL_SRC[k]}</button>`).join('')}</div>`:''}
  <p class="note" id="cMsg"></p></div>
  <div class="row" style="margin-top:14px"><button class="btn" data-a="calSave">Speichern</button><button class="btn ghost" data-a="calClose">Abbrechen</button></div>
  ${e.orig?`<button class="${armDel==='cal'?'chip':'btn ghost'}" data-a="calDel" style="margin-top:12px">${armDel==='cal'?'Wirklich löschen?':'Termin löschen'}</button>`:''}`;
 $('cAll').onchange=ev=>{calDraft.allDay=ev.target.checked;$('cTimes').hidden=ev.target.checked};
}
function calRead(){ // Formular in den Entwurf übernehmen
 const e=calDraft;if(!e||!$('cTitle'))return;
 e.title=$('cTitle').value.trim();e.date=$('cDate').value;e.allDay=$('cAll').checked;e.start=e.allDay?null:$('cStart').value||null;e.end=e.allDay?null:$('cEnd').value||null;
 e.loc=$('cLoc').value.trim();e.rep=$('cRep').value;e.until=$('cUntil').value||null;e.remind=$('cRem').value?+$('cRem').value:null;
}
const calWhere=src=>src==='me'?{map:EV}:src==='hh'?{map:H.cal||(H.cal={}),st:db}:{map:H.fcal||(H.fcal={}),st:tdb};
async function calWrite(src,e){const w=calWhere(src);w.map[e.id]=e;cache();if(src==='me'){save('e'+e.id);return}await w.st.doc('household/main/cal/'+e.id).set(e)}
async function calRemove(src,id){const w=calWhere(src);delete w.map[id];cache();if(src==='me'){clearTimeout(timers['e'+id]);delete pend['e'+id];await col?.doc('e'+id).delete();return}await w.st?.doc('household/main/cal/'+id).delete()}
async function calSave(){
 calRead();const e=calDraft,msg=t=>{$('cMsg').textContent=t};
 if(!e.title)return msg('Bitte einen Titel eingeben.');if(!/^\d{4}-\d{2}-\d{2}$/.test(e.date||''))return msg('Bitte ein Datum wählen.');
 if(!e.allDay&&!e.start)return msg('Bitte eine Uhrzeit eintragen oder "Ganztägig" wählen.');
 if(e.until&&e.until<e.date)e.until=null;if(e.rep==='none')e.until=null;
 const {src,orig}=e,doc={id:e.id,title:e.title,date:e.date,allDay:e.allDay,start:e.start,end:e.end,loc:e.loc,rep:e.rep,until:e.until,remind:e.remind,by:S.name||'',ts:Date.now()};
 if((src==='hh'&&!db)||(src==='firm'&&!tdb))return msg('Dafür brauchst du eine Verbindung zum Haushalt bzw. zur Firma.');
 try{if(src==='me'&&orig&&orig!=='me'){EV[doc.id]=doc;cache();await col.doc('e'+doc.id).set(doc)}else await calWrite(src,doc);if(orig&&orig!==src)await calRemove(orig,e.id)} // erst neu speichern (direkt, nicht verzögert), dann alt löschen
 catch(err){return msg('Speichern fehlgeschlagen. Bist du online?')}
 calSel=e.date;calYm=ymOf(e.date);$('calDlg').close();render();
}
async function calDelete(){const e=calDraft;if(!e?.orig)return;try{await calRemove(e.orig,e.id)}catch(err){$('cMsg').textContent='Löschen fehlgeschlagen. Bist du online?';return}$('calDlg').close();render()}
/* Import (nur lesen): geheime iCal-Links in settings.calSrc, Ergebnis nur lokal in localStorage['jp-ics:<uid>'], nie in der DB */
let ICS=null,icsErr={},icsBusy=false,icsAgain=false;
const ICSK=()=>'jp-ics:'+me;
function icsLoad(){try{ICS=JSON.parse(localStorage.getItem(ICSK())||'null')}catch(e){ICS=null}if(!ICS||typeof ICS!=='object')ICS={at:0,src:{}}}
function calExt(){if(!me)return [];if(!ICS)icsLoad();return (S.calSrc||[]).flatMap(s=>(ICS.src[s.id]||[]).map((e,i)=>({...e,id:s.id+'_'+i,srcName:s.name,rep:'none'})))}
async function icsSync(force){
 if(icsBusy){if(force)icsAgain=true;return}
 if(!sb||!me||!(S.calSrc||[]).length)return;if(!ICS)icsLoad();if(!force&&Date.now()-ICS.at<30*60e3)return;
 icsBusy=true;icsErr={};let ok=false;
 for(const s of S.calSrc){try{const{data,error}=await sb.functions.invoke('jp-ics',{body:{url:s.url}});
  if(error){let c=error.name==='FunctionsFetchError'?'offline':'fetch_failed';try{const j=await error.context?.json?.();if(j?.error)c=j.error}catch(e){}icsErr[s.id]=c}
  else if(data?.error)icsErr[s.id]=data.error;else{ICS.src[s.id]=data.events||[];ok=true}}catch(e){icsErr[s.id]='offline'}}
 if(ok)ICS.at=Date.now(); // nur nach Erfolg: offline wird beim nächsten Öffnen erneut versucht
 for(const k in ICS.src)if(!S.calSrc.some(s=>s.id===k))delete ICS.src[k];
 icsBusy=false;try{localStorage.setItem(ICSK(),JSON.stringify(ICS))}catch(e){}render();
 if($('wdlg').open&&draft?.type==='cal'){const n=$('icsName')?.value,u=$('icsUrl')?.value;rCfg();if($('icsName'))$('icsName').value=n||'';if($('icsUrl'))$('icsUrl').value=u||''} // Getipptes behalten
 if(icsAgain){icsAgain=false;icsSync(true)}
}
const ICS_ERR={bad_url:'Das ist kein gültiger Link.',bad_host:'Nur Links von Google, iCloud oder Outlook.',not_ics:'Unter dem Link liegt kein Kalender.',too_big:'Der Kalender ist zu groß.',offline:'Keine Verbindung.'};
function calCfgHtml(){if(!ICS)icsLoad();
 return `<div class="f" style="margin-top:8px">Google- oder iPhone-Kalender anzeigen</div>
  ${(S.calSrc||[]).map((s,i)=>`<div class="row" style="align-items:center;flex-wrap:nowrap"><b style="flex:1">${esc(s.name)}</b><span class="mut" style="flex:none">${icsErr[s.id]?esc(ICS_ERR[icsErr[s.id]]||'Abruf fehlgeschlagen'):(ICS.src[s.id]?ICS.src[s.id].length+' Termine':'lädt…')}</span><button class="ib" data-a="icsRm" data-k="${i}" aria-label="Kalender entfernen" style="flex:none">${ic('x')}</button></div>`).join('')}
  <input type="text" id="icsName" placeholder="Name, z.B. Google privat"><input type="url" id="icsUrl" placeholder="Geheimer iCal-Link (https://… oder webcal://…)" style="margin-top:6px">
  <div class="row" style="margin-top:6px"><button class="chip" data-a="icsAdd" style="flex:none">${ic('plus')}Hinzufügen</button>${(S.calSrc||[]).length?'<button class="chip" data-a="icsSync" style="flex:none">Jetzt aktualisieren</button>':''}</div>
  <p class="note">Google: Kalender-Einstellungen, "Privatadresse im iCal-Format". iPhone: Kalender-App, Kalender teilen, "Öffentlicher Kalender". Der Link bleibt privat in deinem Konto, die Termine siehst nur du.</p>
  <div class="f" style="margin-top:8px">App-Termine im iPhone- oder Google-Kalender</div>
  <div id="feedBox"><button class="chip" data-a="feedShow">Abo-Link anzeigen</button></div>
  <p class="note">Enthält deine eigenen und die gemeinsamen Termine. Im iPhone: Link antippen oder Einstellungen, Kalender, Accounts, "Kalenderabo hinzufügen". Wie oft neu geladen wird, bestimmt das iPhone (meist 15 Min bis 1 Std).</p>`;
}
async function feedShow(rotate){
 const box=$('feedBox');if(!box||!sb)return;box.innerHTML='<span class="mut">Lädt…</span>';
 const{data,error}=await sb.rpc(rotate?'jp_cal_feed_rotate':'jp_cal_feed_token');
 if(error||!data){box.innerHTML='<span class="mut">Hat nicht geklappt. Bist du online?</span>';return}
 const link='webcal://'+CFG.url.replace(/^https?:\/\//,'')+'/functions/v1/jp-cal-feed?t='+data;
 box.innerHTML=`<div class="code dot" style="word-break:break-all;white-space:normal;font-size:13px" id="feedLink">${esc(link)}</div><div class="row" style="margin-top:6px"><a class="chip" href="${esc(link)}" style="flex:none">Abonnieren</a>${navigator.share?'<button class="chip" type="button" id="feedShare" style="flex:none">Teilen</button>':''}<button class="chip" type="button" id="feedCopy" style="flex:none">Kopieren</button><button class="chip" type="button" data-a="feedNew" style="flex:none">Neuer Link</button></div>`;
 if($('feedShare'))$('feedShare').onclick=()=>navigator.share({title:'Jahresplaner-Kalender',url:link}).catch(()=>{});
 $('feedCopy').onclick=async()=>{try{await navigator.clipboard.writeText(link);$('feedCopy').textContent='Kopiert ✓'}catch(e){$('feedCopy').textContent='Bitte abtippen'}};
}
function firmOn(on){
 S.firm.on=on;
 if(on)ensureFirmWidgets();
 localStorage.setItem('jp-mode',on?'f':'p');save('settings');render();rFirm();
}
function rFirm(){
 const el=$('firmBox');if(!el)return;
 let h=`<label class="tg"><input type="checkbox" id="firmOn"${S.firm.on?' checked':''}>Firmen-Modus</label>`;
 if(S.firm.on)h+=`<div class="seg" role="group" aria-label="Branche" style="margin:2px 0 10px"><button type="button" data-a="branch" data-k="sales" class="${branch()==='sales'?'on':''}">Vertrieb &amp; Beratung</button><button type="button" data-a="branch" data-k="craft" class="${branch()==='craft'?'on':''}">Handwerk &amp; Einzelunternehmer</button></div>`;
 if(S.firm.on&&!TMI)h+=`<p class="note">Lege eine Firma an oder tritt mit dem Code eines Kollegen bei. Ohne Firma zählst du nur für dich.</p>
  <div class="row"><input type="text" id="tName" placeholder="Name der Firma"><button class="chip" type="button" id="tCreate" style="flex:none">Anlegen</button></div>
  <div class="row" style="margin-top:8px"><input type="text" id="tCode" placeholder="XXXX-XXXX-XXXX" autocapitalize="characters"><button class="chip" type="button" id="tJoin" style="flex:none">Beitreten</button></div><p class="note" id="tMsg"></p>`;
 if(S.firm.on&&TMI)h+=`<div class="hh"><div><b>${esc(TMI.name||'Firma')}</b><div class="mut">${TMI.members||1} ${TMI.members>1?'Personen':'Person'}</div></div></div>
  <div class="f" style="margin-top:12px">Einladungs-Code für Kollegen</div>
  <div class="row" style="margin-top:4px"><b class="dot code">${esc(TMI.join_code||'')}</b>${navigator.share?'<button class="chip" type="button" id="tShare" style="flex:none">Teilen</button>':''}<button class="chip" type="button" id="tCopy" style="flex:none">Kopieren</button><button class="chip" type="button" id="tNew" style="flex:none">Neu</button></div>
  <p class="note">${branch()==='craft'?'Kollegen sehen nur Stunden und die Zahl deiner Angebote und Aufträge. Kunden, Beträge und alles Private bleiben bei dir.':'Kollegen sehen nur Anrufe, Termine, Abschlüsse und Empfehlungen. Provisionen und alles Private bleiben bei dir.'}</p>
  <button class="btn ghost" type="button" id="tLeave" style="width:100%;margin-top:6px">Firma verlassen</button>`;
 el.innerHTML=h;
 $('firmOn').onchange=e=>firmOn(e.target.checked);
 const fin=d=>{TMI=d?{...d,members:d.members||1}:null;cache();connectTeam(me,TMI?.id);loadTeam();rFirm();render()};
 const err=e=>({already_member:'Du bist schon in einer Firma.',bad_code:'Der Code passt zu keiner Firma.',team_full:'Die Firma ist voll (20 Personen).'})[e?.message]||'Hat nicht geklappt. Bist du online?';
 if($('tCreate'))$('tCreate').onclick=async()=>{const{data,error}=await sb.rpc('jp_create_team',{p_name:$('tName').value.trim()||'Firma'});if(error)$('tMsg').textContent=err(error);else fin(data?.[0])};
 if($('tJoin'))$('tJoin').onclick=async()=>{const c=$('tCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/(.{4})(?=.)/g,'$1-');if(!c){$('tCode').focus();return}$('tMsg').textContent='Prüfe…';const{data,error}=await sb.rpc('jp_join_team',{p_code:c});if(error)$('tMsg').textContent=err(error);else fin(data?.[0])};
 if($('tShare'))$('tShare').onclick=()=>navigator.share({title:'Jahresplaner',text:'Unser Firmen-Code für den Jahresplaner: '+TMI.join_code,url:location.origin+location.pathname}).catch(()=>{});
 if($('tCopy'))$('tCopy').onclick=async()=>{try{await navigator.clipboard.writeText(TMI.join_code);$('tCopy').textContent='Kopiert ✓'}catch(e){$('tCopy').textContent='Bitte abtippen'}};
 if($('tNew'))$('tNew').onclick=async()=>{if(!confirm('Neuen Firmen-Code erzeugen? Der alte gilt dann nicht mehr.'))return;const{data,error}=await sb.rpc('jp_new_team_code');if(!error){TMI.join_code=data;cache();rFirm()}};
 if($('tLeave'))$('tLeave').onclick=async e=>{const b=e.target;if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Wirklich verlassen?';setTimeout(()=>{if(b.isConnected){delete b.dataset.arm;b.textContent='Firma verlassen'}},4000);return}const{error}=await sb.rpc('jp_leave_team');if(!error)fin(null)};
}
function partnerLatest(){let l=null;for(const x of Object.values(H.st||{}))if(x?.uid&&x.uid!==me&&(!l||x.date>l.date))l=x;return l}
const partnerName=()=>partnerLatest()?.name||'Partnerin/Partner';
function partnerStat(type,k){
 const l=partnerLatest();if(!l?.w?.[type])return null;
 const d=Object.values(H.st).find(x=>x?.uid===l.uid&&x.date===k)?.w?.[type];
 const n=l.name||'Partnerin/Partner';
 return d?{name:n,p:d.p,t:d.t}:{name:n,p:0,t:'noch nichts eingetragen'};
}
function cmpBlock(w){
 const m=JPStat.statOf([w],D,cur)[w.type],o=partnerStat(w.type,cur),pc=p=>Math.round((p||0)*100)+' %';
 if(!m)return '';
 if(!o)return !partnerLatest()&&(HHI?.members||1)<2?'<p class="cmp cmph mut">Lade jemanden in deinen Haushalt ein, dann seht ihr euch hier im Vergleich.</p>':`<p class="cmp cmph mut">${esc(partnerName())} teilt das noch nicht.</p>`;
 const vis=p=>w.type==='water'?glass(p):`<div class="prog"><i style="width:${Math.round((p||0)*100)}%"></i></div>`;
 const col=(n,s,c)=>`<div class="cmpc${c}"><b>${esc(n)}</b>${vis(s.p)}<span class="dot">${pc(s.p)}</span><small>${esc(s.t)}</small></div>`;
 return `<div class="cmp${w.type==='water'?' cmpw':''}" role="group" aria-label="Du ${pc(m.p)}, ${esc(o.name)} ${pc(o.p)}">${col('Du',m,'')}${col(o.name,o,' o')}</div>`;
}

/* ---------- Push-Erinnerungen (Server: supabase/functions/jp-remind) ---------- */
const REMINDABLE=['water','sleep','move','focus','habit','supps','check','counter','paar'];
function pushState(){
 const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return ios&&!standalone?'ios-browser':'unsupported';
 if(Notification.permission==='denied')return 'denied';
 return Notification.permission==='granted'&&localStorage.getItem('jp-push-ep')?'on':'off';
}
const b64u=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function pushOn(){
 if(await Notification.requestPermission()!=='granted')return;
 const reg=await navigator.serviceWorker.ready;
 let sub=await reg.pushManager.getSubscription();
 // Abo ohne eigenen Marker stammt von einem anderen Konto auf diesem Gerät (z.B. Offline-Logout): erst weg damit
 if(sub&&!localStorage.getItem('jp-push-ep')){await sub.unsubscribe().catch(()=>{});sub=null}
 sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(CFG.vapid)});
 const j=sub.toJSON();
 const{error}=await sb.from('jp_push_subs').upsert({endpoint:j.endpoint,user_id:me,p256dh:j.keys.p256dh,auth:j.keys.auth,ua:navigator.userAgent.slice(0,120)});
 if(error)throw error;
 localStorage.setItem('jp-push-ep',j.endpoint);
}
async function pushOff(){
 const ep=localStorage.getItem('jp-push-ep');localStorage.removeItem('jp-push-ep');
 if(ep&&sb)await sb.from('jp_push_subs').delete().eq('endpoint',ep);
 try{const s=await(await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();await s?.unsubscribe()}catch(e){}
}
function rPush(){
 const el=$('pushBox');if(!el)return;const st=pushState();
 const T={unsupported:'Dieses Gerät kann keine Erinnerungen empfangen.','ios-browser':'Auf dem iPhone gehen Erinnerungen nur, wenn du den Planer über Teilen → Zum Home-Bildschirm installierst.',denied:'Benachrichtigungen sind blockiert. Erlaube sie in den Einstellungen deines Geräts.'};
 el.innerHTML='<div class="f" style="margin-top:16px">Erinnerungen</div>'+(T[st]?`<p class="note">${T[st]}</p>`
  :st==='on'?'<div class="row" style="margin-top:4px"><span class="mut" style="flex:1">Aktiv auf diesem Gerät</span><button class="chip" type="button" id="pushOff" style="flex:none">Ausschalten</button></div>'
  :'<button class="btn ghost" type="button" id="pushOn" style="width:100%;margin-top:4px">Auf diesem Gerät erlauben</button><p class="note">Die Uhrzeit stellst du im Zahnrad jedes Widgets ein.</p>');
 if($('pushOn'))$('pushOn').onclick=async()=>{try{await pushOn()}catch(e){setSync('Erinnerungen nicht gespeichert')}rPush()};
 if($('pushOff'))$('pushOff').onclick=async()=>{await pushOff().catch(()=>{});rPush()};
}
async function logout(){
 if(Object.keys(pend).length&&!confirm('Es gibt noch nicht synchronisierte Änderungen. Trotzdem abmelden?'))return;
 await pushOff().catch(()=>{});
 db?.close?.();db=null;tdb?.close?.();tdb=null;localStorage.removeItem('jp-mode');
 try{await sb?.auth.signOut()}catch(e){}
 for(const k of Object.keys(localStorage))if(k.startsWith('jp1:')||k.startsWith('jp-ics:'))localStorage.removeItem(k);
 location.replace(back());
}
function rHousehold(){
 const el=$('hhBox');if(!el)return;
 if(!HHI){el.innerHTML='<p class="mut">Kein Haushalt verbunden.</p>';return}
 el.innerHTML=`<div class="hh"><div><b>${esc(HHI.name||'Zuhause')}</b><div class="mut">${HHI.members||1} ${HHI.members>1?'Personen':'Person'} · ${esc(account?.email||'')}</div></div></div>
 <div class="f" style="margin-top:12px">Einladungs-Code für deine Partnerin oder deinen Partner</div>
 <div class="row" style="margin-top:4px"><b class="dot code" id="hhCode">${esc(HHI.join_code||'')}</b>${navigator.share?'<button class="chip" type="button" id="hhShare" style="flex:none">Teilen</button>':''}<button class="chip" type="button" id="hhCopy" style="flex:none">Kopieren</button><button class="chip" type="button" id="hhNew" style="flex:none">Neu</button></div>
 <p class="note">Sie oder er erstellt ein eigenes Konto und gibt diesen Code ein. Danach teilt ihr Budget und Paar-Challenges. Alles andere bleibt privat.</p>
 <div class="row" style="margin-top:10px"><button class="btn ghost" type="button" id="bkOut">Backup laden</button><label class="btn ghost" style="flex:none">Backup einspielen<input type="file" id="bkIn" accept="application/json" hidden></label></div>
 <button class="btn ghost" type="button" id="hhLogout" style="width:100%;margin-top:10px">Abmelden</button>`;
 if($('hhShare'))$('hhShare').onclick=()=>navigator.share({title:'Jahresplaner',text:'Unser Haushalts-Code für den Jahresplaner: '+HHI.join_code,url:location.origin+location.pathname}).catch(()=>{});
 $('hhCopy').onclick=async()=>{try{await navigator.clipboard.writeText(HHI.join_code);$('hhCopy').textContent='Kopiert ✓'}catch(e){$('hhCopy').textContent='Bitte abtippen'}};
 $('hhNew').onclick=async()=>{if(!confirm('Neuen Code erzeugen? Der alte gilt dann nicht mehr. Wer schon drin ist, bleibt drin.'))return;const{data,error}=await sb.rpc('jp_new_join_code');if(!error){HHI.join_code=data;cache();rHousehold()}};
 $('hhLogout').onclick=()=>logout();
 $('bkOut').onclick=()=>{const b=new Blob([JSON.stringify({app:'jahresplaner',v:1,at:new Date().toISOString(),S,D,H:{plan:H.plan,ch:H.ch,pl:H.pl,tx:H.tx}},null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='jahresplaner-backup-'+todayK()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
 $('bkIn').onchange=async e=>{
  const f=e.target.files?.[0];if(!f)return;
  let j;try{j=JSON.parse(await f.text())}catch(err){alert('Die Datei ist kein gültiges Backup.');return}
  if(!j||typeof j!=='object'||!(j.S||j.D)){alert('Die Datei ist kein gültiges Backup.');return}
  if(!confirm('Backup einspielen? Deine Einstellungen und Tage werden damit überschrieben, Haushaltsdaten werden ergänzt.'))return;
  if(j.S){S=fixS(j.S);save('settings')}
  for(const k in j.D||{})if(/^\d{4}-\d{2}-\d{2}$/.test(k)){D[k]=j.D[k];save('d'+k)}
  const h=j.H||{};
  if(h.plan&&!H.plan){H.plan=h.plan;save('hh')}
  for(const x of Object.values(h.tx||{}))if(x?.id&&x.date&&!H.tx[x.id])addTx(x);
  for(const x of Object.values(h.ch||{}))if(x?.id&&!H.ch[x.id]){H.ch[x.id]=x;db?.doc('household/main/chal/'+x.id).set(x).catch(()=>{})}
  e.target.value='';render();$('look').close();
 };
}
route();
setSync('Lokal gespeichert');
(async()=>{
 if(!sb){setSync('Konfiguration fehlt');gate('Off');$('gOffMsg').textContent='config.js fehlt oder ist leer.';return}
 sb.auth.onAuthStateChange((ev,session)=>{
  if(ev==='PASSWORD_RECOVERY'){recovering=true;account=session?.user||account;gate('Reset')}
  else if(ev==='TOKEN_REFRESHED'&&db)db.refresh();
 });
 const{data:{session}}=await sb.auth.getSession();
 if(session?.user)await enter(session.user);else gate(recovering?'Reset':'Login');
})();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
