/* Madin Musik — Calendrier de l'Avent 2026 (accueil + page calendrier).
   Les cases viennent de content/calendrier.json, rempli depuis /admin.
   Une case s'ouvre à minuit, heure de Martinique (UTC−4), le jour de son numéro. */
(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null&&x!=='')e.textContent=x;return e;};
const ico=id=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('aria-hidden','true');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#'+id);s.append(u);return s;};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAGE=document.body.dataset.page;
const host=location.hostname;
const PROD=/(^|\.)madinmusik\.fr$/.test(host);
const LIVE=PROD||/netlify\.app$/.test(host);
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const pad=n=>String(n).padStart(2,'0');
const toastEl=$('#toast');let tT;
function toast(m){toastEl.textContent=m;toastEl.classList.add('show');clearTimeout(tT);tT=setTimeout(()=>toastEl.classList.remove('show'),3000);}

/* ---------- Données ---------- */
let YEAR=2026,CASES={},SITE={instagram:'https://www.instagram.com/madinmusik/'};
/* Le programme pré-rempli est brouillé dans le fichier ; il n'est lu qu'au moment où la case s'ouvre.
   Ce qui est saisi dans l'admin (titre, liens…) passe devant le programme pré-rempli. */
const RAW={};
function decode(s){try{const b=atob(String(s).split('').reverse().join(''));return JSON.parse(new TextDecoder().decode(Uint8Array.from(b,c=>c.charCodeAt(0))));}catch(e){return{};}}
function caseFor(n){const c=RAW[n];if(!c||!isOpen(n))return null;const out=Object.assign({},c.programme?decode(c.programme):{});Object.keys(c).forEach(k=>{if(k!=='programme'&&c[k]!==''&&c[k]!=null)out[k]=c[k];});return out;}
function setData(cal,site){if(cal){if(+cal.annee)YEAR=+cal.annee;(cal.items||[]).forEach(c=>{const n=+c.jour;if(n>=1&&n<=24)RAW[n]=c;});}if(site)SITE=Object.assign(SITE,site);refreshCases();}
function refreshCases(){CASES={};for(let n=1;n<=24;n++){const c=caseFor(n);if(c)CASES[n]=c;}}

/* ---------- Le temps (heure de Martinique) ---------- */
const t0=Date.now();let testDay=null;
const mt=location.hash.match(/^#test-jour-(\d{1,2})$/);
/* Le mode test (hors madinmusik.fr) est gardé d'une page à l'autre pendant la session */
const TKEY='mm-test-jour';
if(!PROD){if(mt){testDay=Math.min(24,+mt[1]);try{sessionStorage.setItem(TKEY,String(testDay));}catch(e){}}
  else{try{const v=sessionStorage.getItem(TKEY);if(v!=null&&v!=='')testDay=Math.min(24,+v);}catch(e){}}}
const openAt=n=>Date.UTC(YEAR,11,n,4,0,0);
function now(){if(testDay==null)return Date.now();const base=testDay===0?Date.UTC(YEAR,10,30,23,0,0):Date.UTC(YEAR,11,testDay,16,0,0);return base+(Date.now()-t0);}
const isOpen=n=>now()>=openAt(n);
const openedCount=()=>{let c=0;for(let n=1;n<=24;n++)if(isOpen(n))c++;return c;};
function todayN(){const d=new Date(now()-4*3600e3);return(d.getUTCFullYear()===YEAR&&d.getUTCMonth()===11&&d.getUTCDate()<=24)?d.getUTCDate():null;}
function nextN(){for(let n=1;n<=24;n++)if(!isOpen(n))return n;return null;}
const hasContent=c=>!!(c&&String(c.titre||'').trim());
const dayLabel=n=>(n===1?'1er':n)+' décembre';

/* ---------- Visuels ---------- */
const PAL=[['#0C1113','#F4F0E8','#F6C344'],['#D23B2B','#F4F0E8','#F6C344'],['#16352a','#F4F0E8','#F6C344'],['#2b2015','#F6C344','#D23B2B'],['#13303a','#F4F0E8','#F6C344']];
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function gen(title){const p=PAL[hash(title)%PAL.length];const d=el('div','gen');d.style.setProperty('--c1',p[0]);d.style.setProperty('--c2',p[1]);d.style.setProperty('--c3',p[2]+'aa');d.append(el('span','',title||'Madin Musik'));d.setAttribute('aria-hidden','true');return d;}
function pic(src,title){if(!src)return gen(title);const i=document.createElement('img');i.src=src;i.alt='';i.loading='lazy';i.addEventListener('error',()=>{if(i.isConnected)i.replaceWith(gen(title));},{once:true});return i;}
const ytId=u=>{const m=String(u||'').match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([\w-]{11})/);return m?m[1]:null;};
const igCode=u=>{const m=String(u||'').match(/instagram\.com\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/);return m?{k:m[1]==='reels'?'reel':m[1],c:m[2]}:null;};
function embedUrl(c,autoplay){const y=ytId(c.youtube);if(y)return'https://www.youtube-nocookie.com/embed/'+y+'?rel=0&playsinline=1'+(autoplay?'&autoplay=1':'');const g=igCode(c.instagram);if(g)return'https://www.instagram.com/'+g.k+'/'+g.c+'/embed/';return null;}
function poster(c){const y=ytId(c.youtube);return c.image||(y?'https://img.youtube.com/vi/'+y+'/hqdefault.jpg':'');}

/* ---------- Compte à rebours + progression ---------- */
function tick(){const nx=nextN();const box=$('#count');if(box){const lbl=$('#countLbl');
    if(nx==null){lbl.textContent='Les 24 cases sont ouvertes. Joyeux Noël !';box.querySelectorAll('.cbox,.count-sep').forEach(e=>e.hidden=true);}
    else{let s=Math.max(0,Math.floor((openAt(nx)-now())/1000));const d=Math.floor(s/86400);s-=d*86400;const h=Math.floor(s/3600);s-=h*3600;const m=Math.floor(s/60);s-=m*60;
      lbl.textContent=(nx===1?'La 1re case s’ouvre dans':'La case '+nx+' s’ouvre dans');$('#cD').textContent=pad(d);$('#cH').textContent=pad(h);$('#cM').textContent=pad(m);$('#cS').textContent=pad(s);$('#cDbox').hidden=d===0;$('#cDsep').hidden=d===0;}}
  const p=$('#prog');if(p){const n=openedCount();p.querySelector('i').style.width=(n/24*100)+'%';$('#progTxt').textContent=n+' / 24 cases ouvertes';}
  if(nx!==lastNext){lastNext=nx;refreshCases();if(PAGE==='home')renderHome();else renderCalendar(false);}}
let lastNext;

/* ---------- La télé ---------- */
function tvStatic(screen,lines){screen.replaceChildren();const s=el('div','scr static');lines.forEach(([c,t])=>{const e=el('span',c);if(Array.isArray(t)){e.append(t[0]);if(t[1])e.append(el('em','',t[1]));}else e.textContent=t;s.append(e);});screen.append(s);$$('.led').forEach(l=>l.classList.remove('on'));}
function tvPoster(screen,c,n,onPlay){screen.replaceChildren();const ps=pic(poster(c),c.titre);ps.classList.add('poster');screen.append(ps);const s=el('div','scr');s.style.background='linear-gradient(0deg,#000c,#0005 60%,#0002)';
  s.append(el('span','lbl','Jour '+pad(n)+' · '+dayLabel(n)),el('span','ttl',c.titre));if(c.artiste)s.append(el('span','sub',[c.artiste,c.annee].filter(Boolean).join(' · ')));
  const b=el('button','play-big');b.type='button';b.setAttribute('aria-label','Lancer le clip : '+c.titre);b.append(ico('i-play'));b.addEventListener('click',onPlay);s.append(b);screen.append(s);$$('.led').forEach(l=>l.classList.add('on'));}

/* ---------- Accueil ---------- */
function renderHome(){const screen=$('#tvScreen');if(!screen)return;const td=todayN(),nx=nextN();
  const cur=td&&isOpen(td)?td:(()=>{let l=null;for(let n=1;n<=24;n++)if(isOpen(n))l=n;return l;})();
  if(cur&&hasContent(CASES[cur])){tvPoster(screen,CASES[cur],cur,()=>{location.href='calendrier.html#jour-'+cur;});$('#tvCap').textContent=cur===td?'La case du jour est ouverte':'Dernière case ouverte';$('#heroGo').firstChild.textContent='Voir le clip du jour ';$('#heroGo').href='calendrier.html#jour-'+cur;}
  else if(cur){tvStatic(screen,[['lbl','Jour '+pad(cur)],['day',['Case ',' ouverte']],['sub','Le son arrive dans un instant.']]);$('#tvCap').textContent='Bientôt disponible';}
  else{tvStatic(screen,[['lbl','Calendrier de l’Avent '+YEAR],['day',['24 ','sons']],['sub','Ouverture de la 1re case le 1er décembre à minuit']]);$('#tvCap').textContent='Le dancehall underground martiniquais, 2003 – 2015';}
  const mini=$('#mini');if(mini){mini.replaceChildren();for(let n=1;n<=24;n++){const a=el('a');a.href='calendrier.html#jour-'+n;const o=isOpen(n),c=CASES[n];if(o)a.classList.add('open');if(n===td)a.classList.add('today');
      a.append(el('b','',pad(n)),el('small','',o?(hasContent(c)?c.titre:'Bientôt disponible'):dayLabel(n)));a.setAttribute('aria-label','Case '+n+(o?(hasContent(c)?' : '+c.titre:' : bientôt disponible'):', s’ouvre le '+dayLabel(n)));
      if(!o)a.addEventListener('click',e=>{e.preventDefault();toast('Patience ! La case '+n+' s’ouvre le '+dayLabel(n)+'.');});mini.append(a);}}}

/* ---------- Page calendrier ---------- */
const ORDER=[7,15,3,22,11,18,1,20,9,5,24,13,16,2,12,23,6,19,10,21,4,14,8,17];
const DOORC=['#16352a','#5c1e18','#0f2a33','#2b2015','#1d2326','#3a2a0c'];const RIB=['#F6C344','#F4F0E8','#D23B2B'];
let sel=null,doorsBuilt=false,audioEl=null;
function knocked(n){try{return sessionStorage.getItem('mm-ouvert-'+YEAR+'-'+n)==='1';}catch(e){return false;}}
function setKnocked(n){try{sessionStorage.setItem('mm-ouvert-'+YEAR+'-'+n,'1');}catch(e){}}
function buildDoors(){const box=$('#doors');if(!box)return;box.replaceChildren();const td=todayN();
  ORDER.forEach((n,i)=>{const d=el('button','door');d.type='button';d.dataset.n=n;d.style.setProperty('--c',DOORC[(n*5)%DOORC.length]);d.style.setProperty('--rib',RIB[(n*7)%RIB.length]);
    const ins=el('span','inside');const c=CASES[n];const o=isOpen(n);
    if(o&&hasContent(c)){const cv=el('span','cv');cv.append(pic(poster(c),c.titre));ins.append(cv,el('em','','Jour '+pad(n)),el('span','',c.titre));}
    else if(o){ins.append(el('em','','Jour '+pad(n)),el('span','','Bientôt disponible'));}
    const fr=el('span','front');fr.append(el('b','',n),el('small','',o?(n===td?'Ouvre-moi':'Ouverte'):(n===1?'1er':n)+' déc.'));
    d.append(ins,fr);d.setAttribute('aria-label','Case '+n+(o?(hasContent(c)?' : '+c.titre:' : bientôt disponible'):', s’ouvre le '+dayLabel(n)));
    d.classList.add(o?'avail':'locked');if(n===td&&o&&!knocked(n))d.classList.add('today');
    d.addEventListener('click',()=>clickDoor(d,n));box.append(d);});
  /* Les cases déjà passées s'ouvrent l'une après l'autre ; celle du jour attend qu'on frappe */
  const toOpen=$$('.door.avail').filter(d=>!d.classList.contains('today')).sort((a,b)=>a.dataset.n-b.dataset.n);
  toOpen.forEach((d,i)=>setTimeout(()=>d.classList.add('open'),reduce?0:350+i*90));doorsBuilt=true;}
function clickDoor(d,n){if(!isOpen(n)){d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake');toast('Patience ! La case '+n+' s’ouvre le '+dayLabel(n)+'.');return;}
  if(!d.classList.contains('open')){d.classList.remove('today');d.classList.add('open');setKnocked(n);setTimeout(()=>select(n,true),reduce?0:650);}else select(n,true);}
function select(n,scroll){sel=n;$$('.door').forEach(d=>d.classList.toggle('sel',+d.dataset.n===n));try{history.replaceState(null,'','#jour-'+n);}catch(e){}
  const c=CASES[n]||{};const screen=$('#tvScreen');stopAudio();
  $('#infoLbl').textContent='Jour '+pad(n)+' · '+dayLabel(n);$('#infoTitle').textContent=hasContent(c)?c.titre:'Bientôt disponible';
  $('#infoWho').textContent=hasContent(c)?[c.artiste,c.annee].filter(Boolean).join(' · '):'Le son de cette case arrive très vite. Suis @madinmusik pour ne rien rater.';
  $('#infoTxt').textContent=c.texte||'';$('#infoTxt').hidden=!c.texte;
  const acts=$('#infoActs');acts.replaceChildren();
  if(hasContent(c)){const url=embedUrl(c,true);
    tvPoster(screen,c,n,()=>playInTv(c));
    if(url){const b=el('button','btn sm');b.type='button';b.append(ico('i-full'),el('span','','Plein écran'));b.addEventListener('click',()=>theater(c));acts.append(b);}
    if(c.audio){const b=el('button','btn sm'+(url?' ghost':''));b.type='button';b.append(ico('i-play'),el('span','','Écouter le son'));b.addEventListener('click',()=>playAudio(c));acts.append(b);}
    if(c.ecoute){acts.append(link('Version complète',c.ecoute,'ghost'));}
    if(c.instagram){acts.append(link('Voir la vidéo sur Instagram',c.instagram,'ghost'));}
    const cp=el('button','btn sm ghost');cp.type='button';cp.append(ico('i-link'),el('span','','Copier le lien'));cp.addEventListener('click',()=>copy(location.href.split('#')[0]+'#jour-'+n));acts.append(cp);
    $('#infoTag').hidden=false;}
  else{tvStatic(screen,[['lbl','Jour '+pad(n)],['day',['Bientôt ','dispo']],['sub','La case est ouverte : le son arrive.']]);$('#infoTag').hidden=true;
    if(SITE.instagram)acts.append(link('Suivre @madinmusik',SITE.instagram,''));}
  const opened=[];for(let k=1;k<=24;k++)if(isOpen(k))opened.push(k);const i=opened.indexOf(n);
  $('#prevDay').disabled=i<=0;$('#nextDay').disabled=i<0||i>=opened.length-1;$('#prevDay').onclick=()=>select(opened[i-1],true);$('#nextDay').onclick=()=>select(opened[i+1],true);
  if(scroll&&matchMedia('(max-width:1000px)').matches)$('#stage').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});}
function link(label,href,cls){const a=el('a','btn sm '+cls);a.href=href;a.target='_blank';a.rel='noopener';a.append(el('span','',label),ico('i-ext'));return a;}
function copy(t){try{navigator.clipboard.writeText(t).then(()=>toast('Lien copié'),()=>toast(t));}catch(e){toast(t);}}
function playInTv(c){const url=embedUrl(c,true);
  if(url&&LIVE){const s=$('#tvScreen');s.replaceChildren();const f=document.createElement('iframe');f.src=url;f.title=c.titre;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;s.append(f);$$('.led').forEach(l=>l.classList.add('on'));return;}
  if(url){toast('Aperçu : le clip se lancera ici sur le site en ligne');return;}
  if(c.audio){playAudio(c);return;}
  if(c.instagram||c.ecoute){window.open(c.instagram||c.ecoute,'_blank','noopener');return;}
  toast('Le clip de cette case arrive bientôt');}
function playAudio(c){stopAudio();audioEl=document.createElement('audio');audioEl.controls=true;audioEl.src=c.audio;$('#infoAudio').append(audioEl);audioEl.play().catch(()=>toast('Lecture impossible : fichier introuvable'));}
function stopAudio(){if(audioEl){audioEl.pause();audioEl.remove();audioEl=null;}}
/* Le clip passe de la petite télé au plein écran, comme dans les vidéos */
function theater(c){const r=$('#tvScreen').getBoundingClientRect();const th=el('div','theater');th.setAttribute('role','dialog');th.setAttribute('aria-modal','true');th.setAttribute('aria-label','Clip en plein écran');
  th.style.setProperty('--x',r.left+'px');th.style.setProperty('--y',r.top+'px');th.style.setProperty('--w',r.width+'px');th.style.setProperty('--h',r.height+'px');
  const url=embedUrl(c,true);
  if(url&&LIVE){const f=document.createElement('iframe');f.src=url;f.title=c.titre;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;th.append(f);}
  else{const p=el('div','ph');p.append(el('span','label y','Jour '+pad(sel)),el('h3','',c.titre),el('p','','Aperçu : sur le site en ligne, le clip passe ici en plein écran.'));th.append(p);}
  const bd=el('div','band');bd.append(el('span','','Version complète sur madinmusik.fr'));th.append(bd);
  const x=el('button','x');x.type='button';x.setAttribute('aria-label','Fermer le plein écran');x.append(ico('i-close'));th.append(x);
  const close=()=>{const r2=$('#tvScreen').getBoundingClientRect();th.style.setProperty('--x',r2.left+'px');th.style.setProperty('--y',r2.top+'px');th.style.setProperty('--w',r2.width+'px');th.style.setProperty('--h',r2.height+'px');th.classList.remove('full');setTimeout(()=>{th.remove();document.body.style.overflow='';},reduce?0:560);document.removeEventListener('keydown',esc);};
  const esc=e=>{if(e.key==='Escape')close();};x.addEventListener('click',close);document.addEventListener('keydown',esc);
  document.body.append(th);document.body.style.overflow='hidden';requestAnimationFrame(()=>requestAnimationFrame(()=>th.classList.add('full')));setTimeout(()=>x.focus(),60);
  $('#tvScreen').replaceChildren();tvPoster($('#tvScreen'),c,sel,()=>playInTv(c));}
function renderCalendar(first){if(!$('#doors'))return;buildDoors();
  const m=location.hash.match(/^#jour-(\d{1,2})$/);let n=m?+m[1]:null;if(n&&!isOpen(n)){toast('Patience ! La case '+n+' s’ouvre le '+dayLabel(n)+'.');n=null;}
  const td=todayN();if(!n&&sel&&isOpen(sel))n=sel;if(!n&&td&&isOpen(td)&&knocked(td))n=td;if(!n){for(let k=1;k<=24;k++)if(isOpen(k)&&k!==td)n=k;}
  if(n){const d=$('.door[data-n="'+n+'"]');if(d&&n===td&&!knocked(n)){/* on laisse la porte du jour fermée, la télé l'annonce */n=null;}else{select(n,false);return;}}
  sel=null;const screen=$('#tvScreen');const nx=nextN();$('#infoActs').replaceChildren();$('#infoTag').hidden=true;$('#prevDay').disabled=$('#nextDay').disabled=true;
  if(td&&isOpen(td)){tvStatic(screen,[['lbl','Jour '+pad(td)],['day',['Toc ','toc !']],['sub','Ouvre la porte n°'+td+' pour lancer le son du jour.']]);$('#infoLbl').textContent='Case du jour';$('#infoTitle').textContent='La porte '+td+' t’attend';$('#infoWho').textContent='Touche la porte qui frappe dans le calendrier.';$('#infoTxt').hidden=true;}
  else{tvStatic(screen,[['lbl','Calendrier de l’Avent '+YEAR],['day',['Jour ','01']],['sub',nx===1?'Ouverture le 1er décembre à minuit':'Prochaine case : le '+dayLabel(nx)]]);$('#infoLbl').textContent='Bientôt';$('#infoTitle').textContent='24 sons, 24 jours';$('#infoWho').textContent='Le dancehall underground martiniquais, sorti entre 2003 et 2015. Une case s’ouvre chaque jour à minuit, heure de Martinique.';$('#infoTxt').hidden=true;
    if(SITE.instagram)$('#infoActs').append(link('Suivre @madinmusik',SITE.instagram,''));}}
addEventListener('hashchange',()=>{const m=location.hash.match(/^#jour-(\d{1,2})$/);if(m&&PAGE==='calendrier'){const n=+m[1];if(isOpen(n)){const d=$('.door[data-n="'+n+'"]');if(d&&!d.classList.contains('open')){d.classList.add('open');setKnocked(n);}select(n,true);}else toast('Patience ! La case '+n+' s’ouvre le '+dayLabel(n)+'.');}});

/* ---------- Paillettes du bandeau ---------- */
function sparkles(){const cv=$('.sparkles');if(!cv)return;const ctx=cv.getContext('2d');let W,H,P=[];
  const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);P=Array.from({length:Math.round(W/18)},()=>({x:Math.random()*W,y:Math.random()*H,r:.6+Math.random()*2.2,v:.15+Math.random()*.45,a:.15+Math.random()*.55,p:Math.random()*6.3}));};
  const draw=t=>{ctx.clearRect(0,0,W,H);for(const s of P){if(!reduce){s.y-=s.v;s.x+=Math.sin(t/1400+s.p)*.25;if(s.y<-6){s.y=H+6;s.x=Math.random()*W;}}ctx.globalAlpha=s.a*(.6+.4*Math.sin(t/600+s.p));ctx.fillStyle=s.r>2?'#F6C344':'#F4F0E8';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();}};
  size();let raf=0,vis=true;const loop=t=>{draw(t);raf=requestAnimationFrame(loop);};
  if(reduce){draw(0);}else if('IntersectionObserver' in window){new IntersectionObserver(es=>es.forEach(e=>{vis=e.isIntersecting;if(vis&&!raf)raf=requestAnimationFrame(loop);if(!vis&&raf){cancelAnimationFrame(raf);raf=0;}})).observe(cv);}else raf=requestAnimationFrame(loop);
  let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(size,200);});}

/* ---------- Formulaire de contribution ---------- */
function form(){const f=$('#contribForm');if(!f)return;const msg=$('#formMsg');
  f.addEventListener('submit',e=>{e.preventDefault();msg.textContent='';const fd=new FormData(f);
    if(!String(fd.get('titre')||'').trim()&&!String(fd.get('message')||'').trim()){msg.textContent='Indique au moins un titre, un riddim ou quelques mots sur ce que tu proposes.';f.titre.focus();return;}
    if(!fd.get('accord')){msg.textContent='Coche la case d’accord pour qu’on puisse utiliser ta contribution.';return;}
    const done=()=>{f.hidden=true;$('#thanks').hidden=false;$('#thanks').focus();};
    if(!LIVE){done();$('#thanksNote').textContent='Aperçu : rien n’a été envoyé. Sur le site en ligne, ta contribution arrive directement à l’équipe Madin Musik.';return;}
    const btn=f.querySelector('button[type=submit]');btn.disabled=true;btn.lastChild.textContent='Envoi…';
    fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(fd).toString()})
      .then(r=>{if(!r.ok)throw 0;done();}).catch(()=>{msg.textContent='L’envoi n’a pas marché. Vérifie ta connexion et réessaie, ou écris-nous sur Instagram @madinmusik.';btn.disabled=false;btn.lastChild.textContent='Envoyer ma contribution';});});
  const again=$('#again');if(again)again.addEventListener('click',()=>{f.reset();f.hidden=false;$('#thanks').hidden=true;f.querySelector('input:not([type=hidden])').focus();});}

/* ---------- Divers ---------- */
$$('[data-soon]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();toast((b.dataset.soon||'Cette rubrique')+' : bientôt disponible');}));
function applySite(){$$('[data-ig]').forEach(a=>{if(SITE.instagram)a.href=SITE.instagram;});const fb=$('#fbLink');if(fb){fb.hidden=!SITE.facebook;if(SITE.facebook)fb.href=SITE.facebook;}
  const em=$('#mailLink');if(em){em.hidden=!SITE.email;em.textContent=SITE.email||'';}if(SITE.bandeau)$$('#ribbonTxt').forEach(r=>r.textContent=SITE.bandeau);}
if(testDay!=null){const b=el('div','testbar');b.append(document.createTextNode('Mode test : simulation du '+(testDay===0?'30 novembre':dayLabel(testDay))+' · '));const a=el('a','','quitter');a.href=location.pathname;a.addEventListener('click',()=>{try{sessionStorage.removeItem(TKEY);}catch(e){}});b.append(a);document.body.append(b);}

function start(){applySite();if(PAGE==='home')renderHome();else renderCalendar(true);lastNext=nextN();tick();setInterval(tick,1000);}
sparkles();form();
Promise.all(['calendrier','site'].map(n=>fetch('content/'+n+'.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null))).then(([cal,site])=>{setData(cal,site);start();});
})();
