/* SteelVision Detailer 3.0 — purely geometric concept drafting, not load-bearing approval */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.SVDetailCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const safe=(x,n=140)=>String(x??'').slice(0,n);
const num=(x,d=0)=>{const n=Number(x);return Number.isFinite(n)?n:d;};
const clamp=(v,min,max,d=min)=>Math.max(min,Math.min(max,num(v,d)));
const rnd=(v,p=1)=>Math.round((Number(v)||0)*10**p)/10**p;
const esc=s=>safe(s,10000).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const makeId=()=>`OBJ-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;
function base(){return {app:'steelvision-detailer',schema:3,productType:'railing',name:'Balustrada 514 + skrzydełka · 2 szt.',revision:'A',quantity:2,material:'Stal S235 + ocynk',finish:'Ocynk ogniowy',heightMm:1120,lowerExtensionMm:170,topRail:'60x40x3',bottomRail:'60x40x3',postProfile:'40x40x3',panelType:'Blacha pełna',panelThicknessMm:3,clearPanelHeightMm:1000,snapMm:10,postIntervalMm:860,extraProfiles:[],segments:[{id:'s1',name:'Skrzydło L',lengthMm:380,angleDeg:90},{id:'s2',name:'Front',lengthMm:5140,angleDeg:0},{id:'s3',name:'Skrzydło P',lengthMm:380,angleDeg:-90}],objects:[
{id:'p1',kind:'post',xMm:0,zMm:0,label:'Słupek pocz.'},{id:'p2',kind:'post',xMm:380,zMm:0,label:'Słupek 1'},
...Array.from({length:5},(_,i)=>({id:'p'+(i+3),kind:'post',xMm:380+(i+1)*857,zMm:0,label:'Słupek '+(i+2)})),
{id:'p8',kind:'post',xMm:5520,zMm:0,label:'Słupek 7'},{id:'p9',kind:'post',xMm:5900,zMm:0,label:'Słupek końc.'},
...Array.from({length:7},(_,i)=>({id:'m'+(i+1),kind:'under',xMm:i===6?5520:380+i*857,zMm:0,label:'Wspornik '+(i+1),plateWidthMm:120,plateHeightMm:25,holeDiaMm:10,holeCount:2,projectionMm:440,dropMm:170,face:'front'})),
...Array.from({length:6},(_,i)=>({id:'c'+(i+1),kind:'plate',xMm:380+i*857+425,zMm:900,label:'Blaszka '+(i+1),plateWidthMm:60,plateHeightMm:25,holeDiaMm:10,holeCount:1,face:'front'})),
{id:'w1',kind:'wall',xMm:0,zMm:900,label:'Ściana L',plateWidthMm:100,plateHeightMm:100,holeDiaMm:12,holeCount:4,face:'left'},
{id:'w2',kind:'wall',xMm:5900,zMm:900,label:'Ściana P',plateWidthMm:100,plateHeightMm:100,holeDiaMm:12,holeCount:4,face:'right'}],notes:['Zmiana detalu: blaszka pojedyncza 60×25 mm, podwójna 120×25 mm, otwory Ø10 mm','Dodatkowe mocowania na środku tylko dużych pól','Lewy koniec: lokalne podniesienie o +40 mm — do potwierdzenia'],leftRaiseMm:40,engineeringApproved:false};}
const PRODUCT_TYPES={railing:'Balustrada',fence:'Ogrodzenie',stairs:'Schody',gate:'Brama / furtka',frame:'Konstrukcja stalowa',platform:'Podest / pomost',screen:'Ścianka / osłona',custom:'Inny element'};
const allowedKind=new Set(['post','plate','under','wall','support','note','beam','brace','step','hinge','panel']);
function normalize(raw){let def=base(),d={...def,...(raw&&typeof raw==='object'?raw:{})};d.productType=Object.hasOwn(PRODUCT_TYPES,d.productType)?d.productType:'railing';d.name=safe(d.name,180);d.revision=safe(d.revision,15);d.quantity=Math.floor(clamp(d.quantity,1,100,1));for(const k of ['heightMm','lowerExtensionMm','panelThicknessMm','clearPanelHeightMm','snapMm','postIntervalMm','leftRaiseMm'])d[k]=clamp(d[k],k==='heightMm'?350:0,k==='heightMm'?30000:10000,def[k]);for(const k of ['material','finish','topRail','bottomRail','postProfile','panelType'])d[k]=safe(d[k]);d.segments=(Array.isArray(d.segments)?d.segments:[]).slice(0,30).filter(s=>s&&typeof s==='object').map((s,i)=>({id:safe(s.id||'s'+i,40),name:safe(s.name||'Odcinek '+(i+1)),lengthMm:clamp(s.lengthMm,50,30000,1000),angleDeg:clamp(s.angleDeg,-360,360,0)}));if(!d.segments.length)d.segments=def.segments;const L=d.segments.reduce((a,s)=>a+s.lengthMm,0);d.objects=(Array.isArray(d.objects)?d.objects:[]).slice(0,400).filter(o=>o&&typeof o==='object'&&allowedKind.has(o.kind)).map((o,i)=>({id:safe(o.id||'o'+i,90),kind:o.kind,manualProfile:o.manualProfile===true,label:safe(o.label,100),xMm:clamp(o.xMm,0,L,0),zMm:clamp(o.zMm,-1000,30000,0),plateWidthMm:clamp(o.plateWidthMm,10,1000,o.kind==='plate'?60:120),plateHeightMm:clamp(o.plateHeightMm,10,1000,25),holeDiaMm:clamp(o.holeDiaMm,0,120,10),holeCount:Math.floor(clamp(o.holeCount,0,16,2)),projectionMm:clamp(o.projectionMm,0,2000,440),dropMm:clamp(o.dropMm,0,1500,170),spanMm:clamp(o.spanMm,0,30000,750),riseMm:clamp(o.riseMm,-30000,30000,0),profile:safe(o.profile||d.postProfile,55),rotationDeg:clamp(o.rotationDeg,-360,360,0),yawDeg:clamp(o.yawDeg,-360,360,0),holeEdgeMm:clamp(o.holeEdgeMm,0,300,10),holePattern:['auto','line','grid'].includes(o.holePattern)?o.holePattern:'auto',face:['front','back','left','right','underside'].includes(o.face)?o.face:'front',plateThicknessMm:clamp(o.plateThicknessMm,1,40,6),sideOffsetMm:clamp(o.sideOffsetMm,-1000,1000,0),mountTo:['profile','wall','slab','floor','custom'].includes(o.mountTo)?o.mountTo:(o.kind==='under'?'slab':o.kind==='wall'?'wall':'profile'),assemblyId:safe(o.assemblyId||'',80),assemblySide:['left','right','single'].includes(o.assemblySide)?o.assemblySide:'single',holePoints:(Array.isArray(o.holePoints)?o.holePoints:[]).slice(0,16).filter(p=>p&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.y))).map(p=>({x:clamp(p.x,0,clamp(o.plateWidthMm,10,1000,120),0),y:clamp(p.y,0,clamp(o.plateHeightMm,10,1000,25),0)}))}));for(const o of d.objects)if(o.holePoints.length)o.holeCount=o.holePoints.length;d.extraProfiles=(Array.isArray(d.extraProfiles)?d.extraProfiles:[]).slice(0,40).filter(e=>e&&typeof e==='object').map((e,i)=>({id:safe(e.id||'X'+i,50),label:safe(e.label||'Dodatkowy profil '+(i+1),100),profile:safe(e.profile||d.topRail,55),position:e.position==='below'?'below':'above',fit:e.fit==='bays'?'bays':'continuous',fullLength:e.fullLength===true,fromMm:e.fullLength===true?0:clamp(e.fromMm,0,L,0),toMm:e.fullLength===true?L:clamp(e.toMm,0,L,L),gapMm:clamp(e.gapMm,e.position==='below'?0:-500,30000,80),sideMm:clamp(e.sideMm,-1000,1000,0)}));if(d.productType!=='stairs'||!d.flight||typeof d.flight!=='object')delete d.flight;
else d.flight={steps:Math.floor(clamp(d.flight.steps,1,100)),widthMm:clamp(d.flight.widthMm,1,30000,1000),stringers:Math.floor(clamp(d.flight.stringers,1,20,2)),sides:Math.floor(clamp(d.flight.sides,0,2,2)),runMm:clamp(d.flight.runMm,0,30000),riseMm:clamp(d.flight.riseMm,0,30000),beamId:safe(d.flight.beamId,90),railHeightMm:clamp(d.flight.railHeightMm,1,30000,1050),railProfile:safe(d.flight.railProfile||'',55),railPostProfile:safe(d.flight.railPostProfile||'',55)};
d.infillProfile=safe(d.infillProfile||'20x20x2',80);
d.infillSpacing=clamp(d.infillSpacing,30,10000,100);
d.hbarCount=Math.floor(clamp(d.hbarCount,1,100,5));
d.notes=(Array.isArray(d.notes)?d.notes:[]).slice(0,80).map(s=>safe(s,400));d.engineeringApproved=Boolean(d.engineeringApproved);d.app='steelvision-detailer';d.schema=3;return d;}
function length(d){return normalize(d).segments.reduce((s,x)=>s+x.lengthMm,0);}
function pathPoints(d){let p=[[0,0]],heading=0,at=0;for(let s of normalize(d).segments){heading=s.angleDeg*Math.PI/180;let last=p[p.length-1];p.push([rnd(last[0]+s.lengthMm*Math.cos(heading),4),rnd(last[1]+s.lengthMm*Math.sin(heading),4)]);at+=s.lengthMm;}return p;}
function atStation(d,s){return pointAt(normalize(d).segments,s)}
function pointAt(segs,s){let point=[0,0],remaining=Math.max(0,Math.min(s,segs.reduce((a,b)=>a+b.lengthMm,0)));for(const g of segs){const use=Math.min(remaining,g.lengthMm),a=g.angleDeg*Math.PI/180;point=[point[0]+use*Math.cos(a),point[1]+use*Math.sin(a)];remaining-=use;if(remaining<=0)break;}return point;}
function profileSection(profile){let parts=safe(profile).match(/^(\d+(?:\.\d+)?)[xX×](\d+(?:\.\d+)?)(?:[xX×](\d+(?:\.\d+)?))?$/);if(!parts)return {a:40,b:40,t:2,kgPerM:0};let a=+parts[1],b=+parts[2],t=Math.min(+parts[3]||2,a/2,b/2);let area=a*b-(a-2*t)*(b-2*t);return {a,b,t,kgPerM:rnd(area*.00785,3)};}
const hasRails=d=>['railing','fence','screen','custom'].includes(d.productType);
// Nominal bar axes by bay. The post faces bound each bay, so a corner
// or an intermediate post never doubles as an infill bar.
function barLayout(d){
 if(!hasRails(d)||!['Pręty pionowe','Profile poziome'].includes(d.panelType)||d.objects.some(o=>o.kind==='panel'))return null;
 const vertical=d.panelType==='Pręty pionowe',post=profileSection(d.postProfile).a;
 const bottom=60,top=infillTop(d);
 const spacing=clamp(d.infillSpacing,30,10000,100),rows=Math.floor(clamp(d.hbarCount,1,100,5));
 const profile=safe(d.infillProfile||'20x20x2',80).split('/')[0].trim().replace(/[×X]/g,'x');
 const sec=profileSection(profile),thickness=sec.kgPerM?(vertical?sec.a:sec.b):0;
 const axes=d.objects.filter(o=>o.kind==='post').map(o=>o.xMm).sort((a,b)=>a-b);
 const bays=[];let total=0,totalMm=0,opening=0,invalid=false;
 for(let i=1;i<axes.length;i++){
  const left=axes[i-1]+post/2,right=axes[i]-post/2,width=right-left;
  const bayTop=infillTop(d,left,right),usable=bayTop-bottom;
  if(width<=0||usable<=0){invalid=true;continue}
  const count=vertical?Math.max(0,Math.ceil(width/spacing-1e-10)-1):rows;
  const pitch=(vertical?width:usable)/(count+1),len=vertical?usable:width;
  if(count&&pitch<thickness)invalid=true;
  const gap=count?pitch-thickness/2:pitch;
  bays.push({label:'P'+i+'–P'+(i+1),left,right,top:bayTop,count,pitch,lengthMm:rnd(len,3),start:(vertical?left:bottom)+pitch,gap});
  total+=count;totalMm+=count*len;opening=Math.max(opening,gap);
 }
 return {vertical,profile,thickness,spacing,bottom,top,bays,total,totalMm,opening,invalid,tooMany:total>3000};
}
function eachBar(layout,draw){
 if(!layout||layout.tooMany)return;
 for(const bay of layout.bays)for(let i=0;i<bay.count;i++){
  const at=bay.start+bay.pitch*i;
  if(layout.vertical)draw(at,layout.bottom,at,bay.top);
  else draw(bay.left,at,bay.right,at);
 }
}
function summary(raw){const d=normalize(raw),l=d.segments.reduce((a,s)=>a+s.lengthMm,0),post=d.objects.filter(x=>x.kind==='post'),plates=d.objects.filter(x=>['plate','wall'].includes(x.kind)),under=d.objects.filter(x=>x.kind==='under'),supports=d.objects.filter(x=>x.kind==='support');const rails=hasRails(d)?l:0;const postM=post.length*d.heightMm/1000;let kg=rnd(rails/1000*(profileSection(d.topRail).kgPerM+profileSection(d.bottomRail).kgPerM)+postM*profileSection(d.postProfile).kgPerM);const cuts=profileCuts(d),extraRailM=rnd(cuts.reduce((n,p)=>n+p.lengthMm,0)/1000,3);
kg=rnd(kg+cuts.reduce((n,p)=>n+p.lengthMm/1000*profileSection(p.profile).kgPerM,0));
for(const o of d.objects){
 if(['beam','brace','support'].includes(o.kind)){
  const mm=o.kind==='support'?o.dropMm:Math.hypot(o.spanMm,o.riseMm);
  kg+=mm/1000*profileSection(o.profile).kgPerM*(d.flight?.beamId===o.id?d.flight.stringers:1);
 }
 if(['plate','wall','under','hinge'].includes(o.kind))kg+=o.plateWidthMm*o.plateHeightMm*o.plateThicknessMm*7.85e-6;
}
const stairRail=stairRails(d,l);
if(stairRail)kg+=stairRail.sides*(stairRail.span*profileSection(d.flight.railProfile).kgPerM+stairRail.height*stairRail.stations.length*profileSection(d.flight.railPostProfile).kgPerM)/1000;
const bars=barLayout(d);
if(bars)kg+=bars.totalMm*profileSection(bars.profile).kgPerM/1000;
kg=rnd(kg);
const panelArea=hasRails(d)&&!bars&&d.panelType!=='Brak'&&d.extraProfiles.some(p=>p.position==='below')&&!d.objects.some(o=>o.kind==='panel')
 ?panelBays(d).reduce((n,b)=>n+b.width*b.height,0):l*d.clearPanelHeightMm;
const panelsM2=d.panelType==='Brak'||bars?0:rnd(panelArea/1000000,3);if(d.panelType.toLowerCase().includes('blacha'))kg=rnd(kg+panelsM2*d.panelThicknessMm*7.85);return {lengthMm:l,bays:Math.max(0,post.length-1),posts:post.length+(stairRail?stairRail.sides*stairRail.stations.length:0),plates:plates.length,under:under.length,supports:supports.length,topRailM:rnd(rails/1000,3),bottomRailM:d.bottomRail==='Brak'?0:rnd(rails/1000,3),postM:rnd(postM+(stairRail?stairRail.sides*stairRail.stations.length*stairRail.height/1000:0),3),extraRailM,panelM2:panelsM2,massKgEstimate:kg,quantity:d.quantity};}
function validate(raw){const d=normalize(raw),s=summary(d),issues=[];if(['railing','fence','screen'].includes(d.productType)&&s.posts<2)issues.push({level:'error',code:'POSTS',message:'Wstaw co najmniej dwa słupki.'});if(d.productType==='gate'&&!d.objects.some(o=>o.kind==='hinge'))issues.push({level:'warning',code:'HINGE',message:'Nie dodano zawiasów bramy — sprawdź sposób podparcia.'});if(d.segments.some(x=>x.lengthMm<200))issues.push({level:'warning',code:'SHORT',message:'Bardzo krótki odcinek — sprawdź możliwość wykonania.'});if(d.objects.some(o=>o.xMm<0||o.xMm>s.lengthMm))issues.push({level:'error',code:'OUTSIDE',message:'Element poza odcinkiem.'});const posts=d.objects.filter(x=>x.kind==='post').sort((a,b)=>a.xMm-b.xMm);for(let i=1;i<posts.length;i++){const dist=posts[i].xMm-posts[i-1].xMm;if(dist<=0)issues.push({level:'error',code:'POST_DUP',message:'Dwa słupki mają tę samą stację.'});if(dist>d.postIntervalMm)issues.push({level:'warning',code:'SPAN',message:`Rozstaw słupków ${rnd(dist,0)} mm przekracza ustawiony limit informacyjny ${d.postIntervalMm} mm.`});}
for(let o of d.objects.filter(x=>['plate','under','wall','hinge'].includes(x.kind))){if(o.plateWidthMm<o.holeDiaMm+10)issues.push({level:'warning',code:'HOLE_EDGE',message:`${o.label||o.id}: szerokość blaszki może być za mała względem otworu.`});if(o.holeCount>0&&o.holeDiaMm<=0)issues.push({level:'error',code:'HOLE',message:`${o.label||o.id}: brak średnicy otworu.`});if(o.kind==='under'&&o.projectionMm===0)issues.push({level:'warning',code:'SUPPORT_PROJ',message:`${o.label||o.id}: brak wysięgu wspornika.`});if(o.holeCount>0&&o.holeDiaMm>=Math.min(o.plateWidthMm,o.plateHeightMm))issues.push({level:'warning',code:'HOLE_GEOMETRY',message:`${o.label||o.id}: średnica otworu może nie mieścić się w blaszce.`});const points=detailDims(o).holes;
if(points.some((p,i)=>points.slice(0,i).some(q=>Math.hypot(p.x-q.x,p.y-q.y)<o.holeDiaMm)))
 issues.push({level:'error',code:'HOLE_COLLISION',message:(o.label||o.id)+': otwory nachodzą na siebie.'});
for(const pt of points){const edge=Math.min(pt.x,pt.y,o.plateWidthMm-pt.x,o.plateHeightMm-pt.y)-o.holeDiaMm/2;if(edge<0)issues.push({level:'error',code:'HOLE_OUTSIDE',message:`${o.label||o.id}: otwór wychodzi poza obrys blaszki.`});else if(edge<4)issues.push({level:'warning',code:'HOLE_EDGE_SMALL',message:`${o.label||o.id}: mała odległość otworu od krawędzi (${rnd(edge,1)} mm).`});}}
for(const o of d.objects){
 if(['beam','step','brace','panel'].includes(o.kind)&&(o.spanMm<=0||o.xMm+o.spanMm>s.lengthMm+.01))
  issues.push({level:'error',code:'SPAN_OUTSIDE',message:(o.label||o.id)+': niepoprawna rozpiętość lub koniec poza rozwinięciem.'});
}
checkProfiles(d,issues);
for(const profile of d.extraProfiles){if(profile.toMm<=profile.fromMm)issues.push({level:'error',code:'EXTRA_PROFILE_RANGE',message:'Dodatkowy profil '+profile.label+': koniec musi być za początkiem.'});if(profileSection(profile.profile).kgPerM<=0)issues.push({level:'warning',code:'EXTRA_PROFILE_SPEC',message:'Nieznany przekrój profilu '+profile.profile+' — masa może być niepełna.'});}
if(d.flight){
 const f=d.flight,steps=d.objects.filter(o=>o.kind==='step').sort((a,b)=>a.xMm-b.xMm);
 const beam=d.objects.find(o=>o.kind==='beam'&&o.id===f.beamId);
 if(!beam||steps.length!==f.steps||Math.abs(beam.spanMm-s.lengthMm)>.01||Math.abs(beam.riseMm-d.heightMm)>.01||
   Math.abs(f.steps*f.runMm-s.lengthMm)>.01||Math.abs(f.steps*f.riseMm-d.heightMm)>.01||
   steps.some((o,i)=>Math.abs(o.xMm-i*f.runMm)>.01||Math.abs(o.zMm-(i+1)*f.riseMm)>.01||Math.abs(o.spanMm-f.runMm)>.01||o.riseMm!==0))
  issues.push({level:'warning',code:'STAIR_CUSTOM',message:'Stopnie lub policzek różnią się od biegu regularnego. Sprawdź każdy wymiar i kalkulację przed wykonaniem.'});
}
const bars=barLayout(d);
if(bars?.invalid)issues.push({level:'error',code:'BAR_CLEARANCE',message:'Za mało miejsca na profile wypełnienia. Sprawdź słupki, wysokość i podział pól.'});
if(bars?.tooMany)issues.push({level:'error',code:'BAR_LIMIT',message:'Ponad 3000 prętów na rysunku. Podziel na pozycje, aby wyświetlić osie.'});
if(bars&&!bars.thickness)issues.push({level:'warning',code:'BAR_SPEC',message:'Nieznany przekrój wypełnienia. Zweryfikuj masę i prześwit.'});
if(!d.engineeringApproved)issues.push({level:'info',code:'ENGINEERING',message:'Obciążenia, kotwy, spoiny i podłoże wymagają niezależnej weryfikacji projektanta.'});return issues;}
function bom(raw){const d=normalize(raw),s=summary(d),cnt={};for(let o of d.objects){if(o.kind==='panel'&&d.panelType==='Brak')continue;let key= o.kind==='post'?'Słupek '+d.postProfile: o.kind==='plate'?'Blaszka '+o.plateWidthMm+'×'+o.plateHeightMm+' '+o.face+' '+o.holeCount+'×Ø'+o.holeDiaMm:o.kind==='under'?'Wspornik od spodu '+o.projectionMm+'×'+o.dropMm+' / '+o.plateWidthMm+'×'+o.plateHeightMm+' '+o.holeCount+'×Ø'+o.holeDiaMm:o.kind==='wall'?'Mocowanie do ściany ('+o.face+') '+o.plateWidthMm+'×'+o.plateHeightMm+' '+o.holeCount+'×Ø'+o.holeDiaMm:o.kind==='support'?'Podpora dodatkowa':o.kind==='hinge'?'Zawias / mocowanie bramy':o.kind==='beam'?'Belka '+o.profile+' '+Math.round(Math.hypot(o.spanMm,o.riseMm))+' mm':o.kind==='brace'?'Stężenie '+o.profile+' '+Math.round(Math.hypot(o.spanMm,o.riseMm))+' mm':o.kind==='step'?'Stopień / stopnica '+Math.round(o.spanMm)+' mm':o.kind==='panel'?'Panel / wypełnienie '+Math.round(o.spanMm)+' mm':'Adnotacja';if(o.kind==='note')continue;if(['plate','wall','under','hinge'].includes(o.kind)){const dim=detailDims(o);key+=' '+o.plateThicknessMm+'mm | '+dim.holes.map(p=>p.x+','+p.y).join(';')+' | strona '+o.face;}cnt[key]=(cnt[key]||0)+(o.id===d.flight?.beamId?d.flight.stringers:1);}const rails=stairRails(d,s.lengthMm),bars=barLayout(d);return [
 ...(bars?.total?[{name:d.panelType+' '+bars.profile,qty:bars.total*d.quantity,unit:'szt.',lengthMm:null,remark:rnd(bars.totalMm*d.quantity/1000,3)+' m razem'}]:[]),...(rails?[
 {name:'Poręcz biegu '+d.flight.railProfile,qty:rails.sides*d.quantity,unit:'szt.',lengthMm:rails.span,remark:'Bez podestu'},
 {name:'Słupek poręczy '+d.flight.railPostProfile,qty:rails.sides*rails.stations.length*d.quantity,unit:'szt.',lengthMm:rails.height,remark:'Osie poglądowe'}
 ]:[]),...(hasRails(d)?[{name:'Profil górny '+d.topRail,qty:d.quantity,unit:'odc.',lengthMm:s.lengthMm,remark:'Całość z podziałem na odcinki'}]:[]),...(hasRails(d)&&d.bottomRail!=='Brak'?[{name:'Profil dolny '+d.bottomRail,qty:d.quantity,unit:'odc.',lengthMm:s.lengthMm,remark:'Całość z podziałem na odcinki'}]:[]),...d.extraProfiles.filter(p=>p.toMm>p.fromMm).map(p=>({name:(p.position==='below'?'Rygiel pod pochwytem ':'Dodatkowy profil górny ')+p.profile+' — '+p.label,qty:d.quantity,unit:'kpl.',lengthMm:rnd(extraCuts(d,p).reduce((a,c)=>a+c.lengthMm,0),3),remark:'Odstęp pionowy '+p.gapMm+' mm / odsunięcie boczne '+p.sideMm+' mm'})),...Object.entries(cnt).map(([name,qty])=>({name,qty:qty*d.quantity,unit:'szt.',lengthMm:null,remark:''})),...(d.panelType==='Brak'||bars?[]:[{name:d.panelType+' '+d.panelThicknessMm+' mm',qty:rnd(s.panelM2*d.quantity,3),unit:'m²',lengthMm:null,remark:'Rozkrój płyt do osobnej optymalizacji'}])];}
function detailDims(o){
 const obj=o||{kind:'plate',plateWidthMm:120,plateHeightMm:25,holeDiaMm:10,holeCount:2};
 const w=clamp(obj.plateWidthMm,10,1000,120),h=clamp(obj.plateHeightMm,10,1000,25),holeCount=Math.floor(clamp(obj.holeCount,0,16,2)),dia=clamp(obj.holeDiaMm,0,120,10),edge=Math.max(0,Math.min(clamp(obj.holeEdgeMm,0,300,10),w/2-dia/2,h/2-dia/2));
 const manual=Array.isArray(obj.holePoints)?obj.holePoints.filter(p=>p&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.y))).slice(0,16):[];
 const pattern=manual.length?'custom':['auto','line','grid'].includes(obj.holePattern)?obj.holePattern:'auto';
 const grid=pattern==='grid'||pattern==='auto'&&holeCount>=4;
 const columns=grid?Math.ceil(holeCount/2):Math.max(1,holeCount),rows=grid?2:1;
 const usableW=Math.max(0,w-2*Math.max(edge,dia/2+2)),usableH=Math.max(0,h-2*Math.max(edge,dia/2+2));
 const left=(w-usableW)/2,top=(h-usableH)/2;
 const holes=manual.length?manual.map(p=>({x:rnd(clamp(p.x,0,w,0),2),y:rnd(clamp(p.y,0,h,0),2)})):Array.from({length:holeCount},(_,i)=>{
   const row=grid?Math.floor(i/columns):0,col=grid?i%columns:i;
   return {x:rnd(columns===1?w/2:pattern==='auto'&&!grid?w*(col+1)/(columns+1):left+usableW*col/(columns-1),2),y:rnd(rows===1?h/2:top+usableH*row/(rows-1),2)};
 });
 return {w,h,holeCount:holes.length,dia,pattern,holes};
}
function rotate2(dx,dy,degrees){const a=num(degrees)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [rnd(dx*c-dy*s,4),rnd(dx*s+dy*c,4)];}
function mountPoints2D(o){const d=detailDims(o),a=num(o.rotationDeg),pos={x:num(o.xMm),z:num(o.zMm)},point=(x,y)=>{const r=rotate2(x-d.w/2,y-d.h/2,a);return {x:rnd(pos.x+r[0],3),z:rnd(pos.z+r[1],3)};};return {corners:[point(0,0),point(d.w,0),point(d.w,d.h),point(0,d.h)],holes:d.holes.map(h=>point(h.x,d.h-h.y)),dims:d};}
function referencePoints(raw){const d=normalize(raw),L=d.segments.reduce((n,g)=>n+g.lengthMm,0),r=[],push=(x,z,kind,label)=>r.push({xMm:rnd(x,2),zMm:rnd(z,2),kind,label});
 let at=0;push(0,0,'end','Początek');for(const seg of d.segments){push(at+seg.lengthMm/2,0,'mid','Środek '+seg.name);at+=seg.lengthMm;push(at,0,'end','Koniec '+seg.name);}
 const posts=d.objects.filter(o=>o.kind==='post').sort((a,b)=>a.xMm-b.xMm);for(const o of posts){push(o.xMm,0,'post','Oś '+o.label);push(o.xMm,d.heightMm,'post','Góra '+o.label);}for(let i=1;i<posts.length;i++)push((posts[i-1].xMm+posts[i].xMm)/2,0,'bay','Środek pola');
 for(const o of d.objects.filter(o=>['wall','plate','under','support'].includes(o.kind)))push(o.xMm,o.zMm,'mount','Mocowanie '+o.label);
 return r.filter((p,i)=>r.findIndex(q=>q.xMm===p.xMm&&q.zMm===p.zMm&&q.kind===p.kind)===i).slice(0,350);
}
function snapToReference(raw,x,z,{radiusMm=75,enabled=true,axis='both',excludeKind=''}={}){
 if(!enabled)return {xMm:x,zMm:z,matched:null};
 const pts=referencePoints(raw).filter(p=>p.kind!==excludeKind),eps=Math.max(1,num(radiusMm,75));let best=null,dist=eps;
 for(const p of pts){const dx=Math.abs(p.xMm-x),dz=Math.abs(p.zMm-z);const dd=axis==='x'?dx:axis==='z'?dz:Math.hypot(dx,dz);if(dd<=dist){dist=dd;best=p;}}
 return best?{xMm:axis==='z'?x:best.xMm,zMm:axis==='x'?z:best.zMm,matched:best}:{xMm:x,zMm:z,matched:null};
}
function fabricationPlan(raw){const d=normalize(raw),L=length(d),positions=d.objects.filter(o=>o.kind==='post').map(o=>({id:o.id,label:o.label,xMm:o.xMm})).sort((a,b)=>a.xMm-b.xMm),mounts=d.objects.filter(o=>['plate','under','wall','hinge','support'].includes(o.kind)).map(o=>({id:o.id,kind:o.kind,label:o.label,profile:o.profile,xMm:o.xMm,zMm:o.zMm,face:o.face,rotationDeg:o.rotationDeg,yawDeg:o.yawDeg,widthMm:o.plateWidthMm,heightMm:o.plateHeightMm,holeDiaMm:o.holeDiaMm,holeCount:o.holeCount,holePattern:o.holePattern,holeEdgeMm:o.holeEdgeMm,projectionMm:o.projectionMm,dropMm:o.dropMm,plateThicknessMm:o.plateThicknessMm,sideOffsetMm:o.sideOffsetMm,mountTo:o.mountTo,assemblyId:o.assemblyId,assemblySide:o.assemblySide,holes:detailDims(o).holes}));
 const flight=d.flight?stairParams(d):null;
 const pieces=[],rails=stairRails(d,L),bars=barLayout(d);
 if(bars)for(const b of bars.bays)if(b.count)pieces.push({label:d.panelType+' '+b.label,profile:bars.profile,lengthMm:b.lengthMm,count:b.count});
 if(rails){
  pieces.push({label:'Poręcz biegu bez podestu',profile:d.flight.railProfile||'Do ustalenia',lengthMm:rails.span,count:rails.sides});
  pieces.push({label:'Słupek poręczy biegu',profile:d.flight.railPostProfile||'Do ustalenia',lengthMm:rails.height,count:rails.sides*rails.stations.length});
 }
 if(hasRails(d))for(const s of d.segments){pieces.push({label:'Profil górny '+s.name,profile:d.topRail,lengthMm:s.lengthMm});if(d.bottomRail!=='Brak')pieces.push({label:'Profil dolny '+s.name,profile:d.bottomRail,lengthMm:s.lengthMm});}
 pieces.push(...profileCuts(d));
 for(const o of d.objects.filter(o=>o.kind==='post'))pieces.push({label:o.label,profile:d.postProfile,lengthMm:d.heightMm});
 for(const o of d.objects.filter(o=>['beam','brace','step'].includes(o.kind)))
   pieces.push({label:o.label,profile:o.kind==='step'?(d.flight?'Stopnica • szerokość':'Stopnica • głębokość'):o.profile,
    count:o.kind==='beam'&&o.id===d.flight?.beamId?flight.stringers:1,
    lengthMm:o.kind==='step'&&d.flight?flight.widthMm:rnd(Math.hypot(o.spanMm,o.riseMm),3),spanMm:o.spanMm,riseMm:o.riseMm,xMm:o.xMm,zMm:o.zMm});
 for(const o of d.objects.filter(o=>o.kind==='support'))pieces.push({label:o.label+' · profil wspornika',profile:o.profile||d.postProfile,lengthMm:o.dropMm});
 return {schema:1,project:d.name,revision:d.revision,quantity:d.quantity,productType:d.productType,segments:d.segments.map(s=>({...s})),lengthMm:L,heightMm:d.heightMm,positions,mounts,extraProfiles:d.extraProfiles.map(p=>({...p})),pieces,bom:bom(d),warnings:validate(d),note:'Geometria koncepcyjna. Sprawdź tolerancje, obciążenia, materiał, kotwy, połączenia i pomiar przed wydaniem na produkcję.'};
}
function toDXF(raw){const d=normalize(raw),s=summary(d),lines=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1009','0','ENDSEC','0','SECTION','2','ENTITIES'];const line=(x1,y1,x2,y2,layer)=>{lines.push('0','LINE','8',layer,'10',String(rnd(x1,3)),'20',String(rnd(y1,3)),'30','0','11',String(rnd(x2,3)),'21',String(rnd(y2,3)),'31','0')};const circ=(x,y,r,layer)=>lines.push('0','CIRCLE','8',layer,'10',String(rnd(x,3)),'20',String(rnd(y,3)),'30','0','40',String(rnd(r,3)));const rect=(x,y,w,h,layer)=>{line(x,y,x+w,y,layer);line(x+w,y,x+w,y+h,layer);line(x+w,y+h,x,y+h,layer);line(x,y+h,x,y,layer)};if(hasRails(d)){line(0,d.heightMm,s.lengthMm,d.heightMm,'FRONT_RAILS');if(d.bottomRail!=='Brak')line(0,60,s.lengthMm,60,'FRONT_RAILS');}for(let o of d.objects){if(o.kind==='post')rect(o.xMm-profileSection(d.postProfile).a/2,0,profileSection(d.postProfile).a,d.heightMm,'POSTS');if(['plate','wall','under','hinge'].includes(o.kind)){const dt=detailDims(o);const layer=o.kind==='hinge'?'HINGES':o.kind==='wall'?'MOUNTS_WALL':o.kind==='under'?'MOUNTS_UNDERSIDE':'MOUNTS_PLATES';const shape=mountPoints2D(o);for(let i=0;i<4;i++){const a=shape.corners[i],b=shape.corners[(i+1)%4];line(a.x,a.z,b.x,b.z,layer);}for(const hole of shape.holes)circ(hole.x,hole.z,dt.dia/2,'HOLES');if(o.kind==='under'){line(o.xMm,o.zMm,o.xMm,o.zMm-o.dropMm,'SUPPORTS');line(o.xMm,o.zMm-o.dropMm,o.xMm+o.projectionMm,o.zMm-o.dropMm,'SUPPORTS');}}if(o.kind==='support')line(o.xMm,o.zMm,o.xMm,o.zMm-o.dropMm,'SUPPORTS');if(['beam','brace','step'].includes(o.kind))line(o.xMm,o.zMm,o.xMm+o.spanMm,o.zMm+o.riseMm,o.kind.toUpperCase()+'S');if(o.kind==='panel'&&d.panelType!=='Brak')rect(o.xMm,o.zMm,Math.max(1,o.spanMm),Math.max(1,o.riseMm||300),'PANELS');}for(const p of d.extraProfiles)for(const e of extraCuts(d,p))line(e.x1,e.z1,e.x2,e.z2,p.position==='below'?'LOWER_RAIL':'EXTRA_TOP_PROFILES');eachBar(barLayout(d),(x,z,u,v)=>line(x,z,u,v,'INFILL'));const pts=pathPoints(d);for(let i=0;i<pts.length-1;i++)line(pts[i][0],pts[i][1]-2400,pts[i+1][0],pts[i+1][1]-2400,'PLAN');lines.push('0','ENDSEC','0','EOF');return lines.join('\n')+'\n';}
// Pick points in the developed elevation. Reversing the click order must
// preserve the same signed slope and the same length on the cut list.
function drawSpan(raw,kind,a,b,profile){
 const d=normalize(raw);
 if(!['beam','brace','horizontal'].includes(kind))throw Error('Wybierz belkę lub stężenie.');
 if(d.objects.length>=400)throw Error('Limit 400 elementów. Podziel projekt na pozycje.');
 if(![a?.xMm,a?.zMm,b?.xMm,b?.zMm].every(Number.isFinite))throw Error('Wskaż dwa punkty.');
 if(kind==='horizontal')b={...b,zMm:a.zMm};
 const [left,right]=a.xMm<=b.xMm?[a,b]:[b,a],spanMm=rnd(right.xMm-left.xMm,3),riseMm=rnd(right.zMm-left.zMm,3);
 if(spanMm<1||spanMm>30000||left.xMm<0||right.xMm>fullLength(d)||Math.abs(riseMm)>30000||Math.min(a.zMm,b.zMm)<-1000||Math.max(a.zMm,b.zMm)>30000)
  throw Error('Wskaż koniec w obrysie rysunku. Rozpiętość X od 1 do 30 000 mm.');
 const id=makeId(),label=kind==='brace'?'Stężenie':kind==='horizontal'?'Rygiel poziomy':'Belka';
 d.objects.push({id,kind:kind==='brace'?kind:'beam',manualProfile:true,label:label+' '+(d.objects.length+1),xMm:left.xMm,zMm:left.zMm,
  spanMm,riseMm,profile:profile||d.postProfile});
 return {drawing:normalize(d),ids:[id]};
}
function offsetSelection(raw,ids,dx,dz,copies=0){
 const d=normalize(raw),L=fullLength(d),wanted=new Set(ids),source=d.objects.filter(o=>wanted.has(o.id));
 if(!source.length)throw Error('Najpierw wybierz elementy.');
 if(!Number.isFinite(dx)||!Number.isFinite(dz)||(!dx&&!dz))throw Error('Wpisz przesunięcie X lub Z w mm.');
 if(!Number.isInteger(copies)||copies<0||d.objects.length+copies*source.length>400)throw Error('Sprawdź liczbę kopii. Limit 400 elementów w pozycji.');
 const result=[];
 for(let n=1;n<=Math.max(1,copies);n++){
  const groups=new Map();
  for(const old of source){
   if(old.kind==='post'&&dz!==0)throw Error('Słupki biegną od poziomu 0 do pochwytu. Ustaw ΔZ na 0.');
   const x=rnd(old.xMm+n*dx,3),z=rnd(old.zMm+n*dz,3),span=['beam','brace','step','panel'].includes(old.kind);
   const endX=x+(span?old.spanMm:0),endZ=z+(span?old.riseMm:0);
   if(x<0||endX>L+.000001||Math.min(z,endZ)<-1000||Math.max(z,endZ)>30000)
    throw Error('Poza zakresem X 0–'+rnd(L,3)+' lub Z −1000–30 000 mm. Sprawdź przesunięcie i liczbę kopii.');
   const o=copies?{...old,id:makeId(),label:safe(old.label,88)+' · '+n}:old;
   if(copies&&old.assemblyId){
    if(!groups.has(old.assemblyId))groups.set(old.assemblyId,makeId());
    o.assemblyId=groups.get(old.assemblyId);
   }
   o.xMm=x;o.zMm=z;
   if(copies)d.objects.push(o);
   result.push(o.id);
  }
 }
 return {drawing:normalize(d),ids:result};
}
// Only the layout changes. Plate and bolt sizes, hole coordinates within
// the plate and stock cross sections stay in real millimeters.
function resizeLayout(raw,L,H){
 const d=normalize(raw);
 if(!['gate','frame','platform'].includes(d.productType)||d.segments.length!==1)throw Error('Dopasowanie wymaga jednego odcinka.');
 if(!Number.isFinite(L)||!Number.isFinite(H)||L<50||H<350||L>30000||H>30000)
  throw Error('Długość 50–30 000 mm, wysokość 350–30 000 mm.');
 const kx=L/fullLength(d),kz=H/d.heightMm;
 for(const o of d.objects){
  o.xMm=rnd(o.xMm*kx,3);o.zMm=rnd(o.zMm*kz,3);
  if(['beam','brace','panel','step'].includes(o.kind)){
   o.spanMm=rnd(o.spanMm*kx,3);o.riseMm=rnd(o.riseMm*kz,3);
   if(o.spanMm>30000||Math.abs(o.riseMm)>30000)throw Error('Element przekracza zakres po skalowaniu.');
  }
  if(o.zMm< -1000||o.zMm>30000)throw Error('Punkt poza zakresem Z po skalowaniu.');
 }
 for(const p of d.extraProfiles){p.fromMm=rnd(p.fromMm*kx,3);p.toMm=rnd(p.toMm*kx,3)}
 d.segments[0].lengthMm=L;d.heightMm=H;d.clearPanelHeightMm=rnd(d.clearPanelHeightMm*kz,3);
 return normalize(d);
}
function duplicateObjects(raw,ids,dx=100,dz=0){
 const d=normalize(raw),wanted=new Set(Array.isArray(ids)?ids:[ids]),existing=new Set(d.objects.map(x=>x.id));
 const groups=new Map(),copied=[];let seq=1,L=length(d);
 for(const original of [...wanted].map(id=>d.objects.find(o=>o.id===id)).filter(Boolean)){
  if(d.objects.length+copied.length>=400)break;
  let id;do{id=original.id.slice(0,77)+'-copy'+seq++;}while(existing.has(id));existing.add(id);
  if(original.assemblyId&&!groups.has(original.assemblyId))groups.set(original.assemblyId,makeId());
  copied.push({...original,id,assemblyId:groups.get(original.assemblyId)||'',label:safe((original.label||original.kind)+' (kopia)',100),
   xMm:clamp(original.xMm+num(dx),0,L,original.xMm),zMm:clamp(original.zMm+num(dz),-1000,30000,original.zMm)});
 }
 d.objects.push(...copied);return {drawing:normalize(d),ids:copied.map(x=>x.id)};
}
function repeatObjects(raw,ids,count=2,stepMm=500){
 let d=normalize(raw),selection=Array.isArray(ids)?ids:[ids],originals=d.objects.filter(o=>selection.includes(o.id));
 let added=[];const n=Math.floor(clamp(count,1,50,2)),step=clamp(stepMm,-30000,30000,500);
 for(let k=1;k<=n;k++){
  if(d.objects.length>=400)break;
  const copies=duplicateObjects(d,originals.map(o=>o.id),step*k,0);
  const newObjects=copies.drawing.objects.slice(d.objects.length);
  // A copied object at either end may coincide with existing geometry. Keep it,
  // but let validation flag overlapping posts rather than silently altering coordinates.
  d=copies.drawing;added.push(...newObjects.map(o=>o.id));
 }
 return {drawing:d,ids:added};
}
function transformObjects(raw,ids,{dx=0,dz=0,alignZ=null,space=null}={}){
 const d=normalize(raw),wanted=new Set(Array.isArray(ids)?ids:[ids]);const selected=d.objects.filter(o=>wanted.has(o.id));if(!selected.length)return d;
 if(alignZ!==null){const z=clamp(alignZ,-1000,30000,0);for(const o of selected)o.zMm=z;}
 if(space!==null&&selected.length>2){const order=[...selected].sort((a,b)=>a.xMm-b.xMm),first=order[0].xMm,last=order[order.length-1].xMm;
  const step=Math.max(0,last-first)/(order.length-1);order.forEach((o,i)=>o.xMm=rnd(first+step*i,1));}
 for(const o of selected){o.xMm=clamp(o.xMm+num(dx),0,length(d),o.xMm);o.zMm=clamp(o.zMm+num(dz),-1000,30000,o.zMm);}
 return normalize(d);
}


/** Independent, editable concept geometry for each product family. Values are not structural sizing. */

// One geometric source for elevation, real 3D preview, material list and exports.
// Coordinates are mm in the editable drawing and metres in the scene returned below.
function fullLength(d){return d.segments.reduce((a,g)=>a+g.lengthMm,0)}
function extraProfileHeight(d,p){
 const h=profileSection(p.profile).b;
 if(p.position!=='below')return rnd(d.heightMm+p.gapMm+h/2,3);
 if(d.flight)return rnd(d.flight.railHeightMm-profileSection(d.flight.railProfile||d.topRail).b/2-p.gapMm-h/2,3);
 return rnd(d.heightMm-profileSection(d.topRail).b-p.gapMm-h/2,3);
}
function infillTop(d,start=0,end=Infinity){
 const max=d.heightMm-profileSection(d.topRail).b;
 if(!hasRails(d))return max;
 return d.extraProfiles.reduce((top,p)=>p.position==='below'&&p.sideMm===0&&p.fromMm<end&&p.toMm>start?Math.min(top,extraProfileHeight(d,p)-profileSection(p.profile).b/2):top,max);
}
function panelBays(d){
 const axes=d.objects.filter(o=>o.kind==='post').map(o=>o.xMm).sort((a,b)=>a-b);
 const half=profileSection(d.postProfile).a/2,panels=[];
 for(let i=1;i<axes.length;i++){
  let at=0;
  d.segments.forEach((g,k)=>{
   const start=Math.max(at,axes[i-1]+half),end=Math.min(at+g.lengthMm,axes[i]-half);
   if(end>start)panels.push({label:'P'+i+' – P'+(i+1),segment:'S'+(k+1),start,end,width:end-start,height:Math.max(0,infillTop(d,start,end)-60)});
   at+=g.lengthMm;
  });
 }
 return panels;
}
function pairedSection(d){
 const r=d.extraProfiles.find(p=>p.position==='below');
 if(!r||!hasRails(d))return null;
 const top=profileSection(d.topRail),rail=profileSection(r.profile);
 if(!top.kgPerM||!rail.kgPerM)return null;
 return {r,top,rail,topZ:rnd(d.heightMm-top.b/2,3),railZ:extraProfileHeight(d,r)};
}
function addLowerRail(raw,opts={}){
 const d=normalize(raw);
 if(!hasRails(d)&&!d.flight||!d.flight&&d.topRail==='Brak')throw Error('Wybierz element z pochwytem.');
 if(d.extraProfiles.length>=40)throw Error('Osiągnięto limit 40 profili.');
 if(d.flight&&!d.flight.sides)throw Error('Najpierw wybierz stronę poręczy w wymiarach biegu.');
 const last=d.extraProfiles.filter(p=>p.position==='below');
 const gap=last.reduce((max,p)=>Math.max(max,p.gapMm+profileSection(p.profile).b),0)+80;
 const p={id:makeId(),label:'Rygiel pod pochwytem '+(last.length+1),position:'below',
   profile:opts.profile||d.flight?.railProfile||d.topRail,fromMm:0,toMm:fullLength(d),fullLength:true,
   gapMm:opts.gapMm??gap,sideMm:0,fit:d.flight||opts.fit==='continuous'?'continuous':'bays'};
 if(!Number.isFinite(p.gapMm)||p.gapMm<0||extraProfileHeight(d,p)-profileSection(p.profile).b/2<60)
  throw Error('Brakuje miejsca pod pochwytem. Zmniejsz prześwit lub zwiększ wysokość.');
 d.extraProfiles.push(p);return normalize(d);
}
// Each row is a physical length. Sloping rails have one row per selected side.
function extraCuts(d,p){
 const L=fullLength(d),z=extraProfileHeight(d,p),f=p.position==='below'&&d.flight;
 const sides=f?[-f.widthMm/2,f.widthMm/2].slice(0,f.sides):[0];
 const pieces=[],lo=p.fullLength?0:p.fromMm,hi=p.fullLength?L:p.toMm;
 const posts=p.fit==='bays'&&hasRails(d)?d.objects.filter(o=>o.kind==='post').map(o=>o.xMm).sort((a,b)=>a-b):[];
 const half=profileSection(d.postProfile).a/2;
 function add(a,b,seg){
  if(b-a<.0005)return;
  const z1=f?z+d.heightMm*a/L:z,z2=f?z+d.heightMm*b/L:z;
  sides.forEach((side,i)=>pieces.push({id:p.id,label:p.label+' · '+seg+(f?' / '+(i+1):''),profile:p.profile,
   x1:rnd(a,3),x2:rnd(b,3),z1:rnd(z1,3),z2:rnd(z2,3),offsetMm:side+p.sideMm,gapMm:p.gapMm,
   lengthMm:rnd(Math.hypot(b-a,z2-z1),3)}));
 }
 let station=0;
 for(const seg of d.segments){
  let a=Math.max(station,lo);station+=seg.lengthMm;
  const b=Math.min(station,hi);if(b<=a)continue;
  for(const x of posts){
   if(x+half<=a)continue;
   if(x-half>=b)break;
   add(a,x-half,seg.name);a=Math.max(a,x+half);
  }
  add(a,b,seg.name);
 }
 return pieces;
}
function profileCuts(d){return d.extraProfiles.flatMap(p=>extraCuts(d,p))}
function checkProfiles(d,issues){
 const error=(code,message)=>issues.push({level:'error',code,message});
 for(const [i,p] of d.extraProfiles.entries()){
  if(p.position!=='below')continue;
  if(!hasRails(d)&&!d.flight||d.flight&&!d.flight.sides||!d.flight&&d.topRail==='Brak'){error('LOWER_NO_TOP','Rygiel wymaga aktywnej poręczy.');continue}
  const h=profileSection(p.profile).b;
  if(extraProfileHeight(d,p)-h/2<60)error('LOWER_Z','Zmniejsz prześwit. '+p.label+' wychodzi poniżej strefy wypełnienia.');
  if(!extraCuts(d,p).length)error('LOWER_SPAN','Brak odcinka między słupkami dla profilu '+p.label+'.');
  if(d.extraProfiles.slice(0,i).some(other=>other.position==='below'&&
    Math.max(other.fromMm,p.fromMm)<Math.min(other.toMm,p.toMm)&&
    Math.abs(other.sideMm-p.sideMm)<(profileSection(other.profile).a+profileSection(p.profile).a)/2&&
    Math.abs(extraProfileHeight(d,other)-extraProfileHeight(d,p))<(profileSection(other.profile).b+h)/2))
     error('LOWER_COLLISION','Profile pod pochwytem nachodzą na siebie. Zmień prześwit lub zakres.');
 }
}
function stairRails(d,L){
 const f=d.flight;
 if(!f?.sides||d.segments.length!==1)return null;
 const n=Math.ceil(rnd(L,3)/1000);
 return {sides:f.sides,height:f.railHeightMm,span:rnd(Math.hypot(L,d.heightMm),3),
  stations:Array.from({length:n+1},(_,i)=>[L*i/n,d.heightMm*i/n])};
}
function sceneFrom(raw){
 const d=normalize(raw),segments=d.segments,L=segments.reduce((a,x)=>a+x.lengthMm,0);
 const scene={lines:[],plates:[],panels:[],anchors:[]};
 const pt=(station,z=0,side=0)=>{
  const v=pointAt(segments,station),sec=stationSection(station),a=sec.angleDeg*Math.PI/180;
  return [(v[0]-Math.sin(a)*side)/1000,(v[1]+Math.cos(a)*side)/1000,z/1000];
 };
 function stationSection(x){let at=0;for(const s of segments){if(x<=at+s.lengthMm+1e-7)return s;at+=s.lengthMm;}return segments[segments.length-1]||{angleDeg:0};}
 function run(from,to,zA,zB,kind,side=0,profile=''){
   let position=0;for(const seg of segments){const start=Math.max(from,position),end=Math.min(to,position+seg.lengthMm);if(end>start+1e-7){const t1=(start-from)/Math.max(.001,to-from),t2=(end-from)/Math.max(.001,to-from);scene.lines.push({a:pt(start,zA+(zB-zA)*t1,side),b:pt(end,zA+(zB-zA)*t2,side),kind,profile});}position+=seg.lengthMm;}
 }
 const linear=['railing','fence','screen','custom'].includes(d.productType);
 if(linear){const upper=d.heightMm-profileSection(d.topRail).b/2;run(0,L,upper,upper,'accent',0,d.topRail);if(d.bottomRail!=='Brak')run(0,L,60,60,'beam',0,d.bottomRail);
   const bars=barLayout(d);
   if(bars)eachBar(bars,(a,b,c,e)=>scene.lines.push({a:pt(a,b),b:pt(c,e),kind:'infill',profile:bars.profile}));
   else if(d.panelType!=='Brak'&&!d.objects.some(o=>o.kind==='panel')){
    for(const bay of panelBays(d))scene.panels.push({a:pt(bay.start,60),b:pt(bay.end,60),h:Math.max(.0001,bay.height/1000),kind:d.panelType.toLowerCase().includes('szk')?'glass':'sheet'});
   }
 }
 for(const e of profileCuts(d))run(e.x1,e.x2,e.z1,e.z2,'accent',e.offsetMm,e.profile);
 // Nominal axes. Width is centred on the drawing datum.
 const flight=segments.length===1?d.flight:null,rails=stairRails(d,L);
 if(rails)for(const y of [-flight.widthMm/2,flight.widthMm/2].slice(0,rails.sides)){
  run(0,L,rails.height,rails.height+d.heightMm,'accent',y,flight.railProfile);
  for(const [x,z] of rails.stations)scene.lines.push({a:pt(x,z,y),b:pt(x,z+rails.height,y),kind:'post',profile:flight.railPostProfile});
 }
 for(const o of d.objects){const x=o.xMm,z=o.zMm;
  if(o.kind==='post')scene.lines.push({a:pt(x,0),b:pt(x,d.heightMm),kind:'post',profile:d.postProfile});
  if(flight&&o.kind==='step'){
   const half=flight.widthMm/2,end=Math.min(L,x+o.spanMm);
   for(const y of [-half,half])run(x,end,z,z+o.riseMm,'infill',y);
   for(const [at,elev] of [[x,z],[end,z+o.riseMm]])scene.lines.push({a:pt(at,elev,-half),b:pt(at,elev,half),kind:'infill'});
  }else if(flight&&o.kind==='beam'&&o.id===flight.beamId){
   for(let i=0;i<flight.stringers;i++){
    const side=flight.stringers===1?0:flight.widthMm*(i/(flight.stringers-1)-.5);
    run(x,Math.min(L,x+o.spanMm),z,z+o.riseMm,'accent',side,o.profile);
   }
  }else if(['beam','brace','step'].includes(o.kind)){run(x,Math.min(L,x+o.spanMm),z,z+o.riseMm,o.kind==='brace'?'beam':o.kind==='step'?'infill':'accent',0,o.profile);}
  if(o.kind==='panel'&&d.panelType!=='Brak'){const width=Math.max(0,Math.min(L-x,o.spanMm));if(width>0)scene.panels.push({a:pt(x,z),b:pt(x+width,z),h:Math.abs(o.riseMm||300)/1000,kind:'sheet'});}
  if(o.kind==='support'){scene.lines.push({a:pt(x,z),b:pt(x,z-o.dropMm),kind:'post'});}
  if(['under','wall','plate','hinge'].includes(o.kind)){
   const p=pt(x,z,o.sideOffsetMm||0),sec=stationSection(x),a=sec.angleDeg*Math.PI/180;
   const tangent=[Math.cos(a),Math.sin(a),0],normal=[-Math.sin(a),Math.cos(a),0],depth=Math.max(.01,o.projectionMm/1000);
   const face=o.kind==='under'?'underside':o.kind==='wall'?(o.face==='right'?'face_minus':'face_plus'):o.face==='underside'?'underside':o.face==='right'?'face_minus':o.face==='left'?'face_plus':'top';
   const vertical=face==='face_plus'||face==='face_minus';
   const w=o.plateWidthMm/1000,ht=o.plateHeightMm/1000;
   const angle=o.rotationDeg*Math.PI/180,yaw=o.yawDeg*Math.PI/180;
   const tangent2=[tangent[0]*Math.cos(yaw)-normal[0]*Math.sin(yaw),tangent[1]*Math.cos(yaw)-normal[1]*Math.sin(yaw),0],normal2=[tangent[0]*Math.sin(yaw)+normal[0]*Math.cos(yaw),tangent[1]*Math.sin(yaw)+normal[1]*Math.cos(yaw),0];
   const basisU=vertical?[tangent2[0]*Math.cos(angle),tangent2[1]*Math.cos(angle),Math.sin(angle)]:[tangent2[0]*Math.cos(angle)+normal2[0]*Math.sin(angle),tangent2[1]*Math.cos(angle)+normal2[1]*Math.sin(angle),0];
   const basisV=vertical?[-tangent2[0]*Math.sin(angle),-tangent2[1]*Math.sin(angle),Math.cos(angle)]:[-tangent2[0]*Math.sin(angle)+normal2[0]*Math.cos(angle),-tangent2[1]*Math.sin(angle)+normal2[1]*Math.cos(angle),0];
   scene.plates.push({p,w,d:ht,orientation:vertical?'vertical':'horizontal',tangent:tangent2,normal:normal2,uAxis:basisU,vAxis:basisV,rotationDeg:o.rotationDeg,yawDeg:o.yawDeg,mountId:o.id,surface:face,plateThicknessMm:o.plateThicknessMm,assemblyId:o.assemblyId,assemblySide:o.assemblySide,mountTo:o.mountTo});
   const holes=detailDims(o).holes;
   for(const hole of holes){
    let q;const ux=(hole.x-o.plateWidthMm/2)/1000,vy=(o.plateHeightMm/2-hole.y)/1000;
    q=[p[0]+basisU[0]*ux+basisV[0]*vy,p[1]+basisU[1]*ux+basisV[1]*vy,p[2]+basisU[2]*ux+basisV[2]*vy];
    scene.anchors.push({p:q,depth:.04,mountId:o.id,mountTo:o.mountTo,vec:vertical?[-normal2[0]*.04,-normal2[1]*.04,0]:[0,0,face==='underside'?.04:-.04],surface:face});
   }
   if(o.kind==='under'){
    scene.lines.push({a:pt(x,z),b:pt(x,z-o.dropMm),kind:'beam'});
    scene.lines.push({a:pt(x,z-o.dropMm),b:[p[0]+normal2[0]*o.projectionMm/1000,p[1]+normal2[1]*o.projectionMm/1000,(z-o.dropMm)/1000],kind:'beam'});
   }
  }
 }
 return scene;
}
function productPreset(type='railing',source={}){
 const category=PRODUCT_TYPES[type]?type:'custom';
 const d=base();d.productType=category;d.name=safe(source.name||PRODUCT_TYPES[category]);d.quantity=Math.floor(clamp(source.quantity,1,100,1));
 d.leftRaiseMm=0;d.lowerExtensionMm=0;
 d.heightMm=clamp(source.heightMm,350,30000,category==='gate'?1800:category==='frame'?2400:category==='stairs'?1600:1100);
 d.clearPanelHeightMm=Math.max(0,d.heightMm-100);
 d.topRail=safe(source.topRail||'60x40x3');d.bottomRail=safe(source.bottomRail||'40x40x2');d.postProfile=safe(source.postProfile||'40x40x3');
 d.material=safe(source.material||'Stal S235');d.finish=safe(source.finish||'Do uzgodnienia');
 d.panelType=['railing','fence','screen'].includes(category)?'Blacha / panel':category==='gate'?'Panel bramy':'Brak';
 const defaultLength={railing:4800,fence:4200,stairs:3200,gate:3600,frame:4800,platform:4400,screen:3600,custom:3000}[category];
 const L=clamp(source.lengthMm,50,30000,defaultLength),numPosts=category==='railing'?5:category==='fence'||category==='screen'?5:3;
 const runs=Array.isArray(source.segments)?source.segments.filter(x=>Number(x.lengthMm)>0).slice(0,30):[];
 d.segments=runs.length?runs:[{id:'S1',name:category==='stairs'?'Bieg schodowy':category==='gate'?'Otwór bramy':category==='frame'?'Oś konstrukcji':'Odcinek główny',lengthMm:L,angleDeg:0}];
 const total=d.segments.reduce((a,x)=>a+Number(x.lengthMm),0);
 d.objects=[];const add=(kind,x,z,label,extra={})=>d.objects.push({id:'P'+(d.objects.length+1),kind,xMm:rnd(x,3),zMm:rnd(z,3),label,...extra});
 if(['railing','fence','screen','custom'].includes(category)){
  const n=category==='custom'?2:numPosts;
  for(let i=0;i<n;i++)add('post',total*i/(n-1),0,'Słupek '+(i+1));
  if(category==='screen'||category==='fence')for(let i=0;i<n-1;i++)add('panel',total*i/(n-1)+40,180,'Panel '+(i+1),{spanMm:Math.max(100,total/(n-1)-80),riseMm:d.heightMm-270});
 }else if(category==='stairs'){
  const steps=Math.floor(clamp(source.steps,1,100,10)),run=total/steps,rise=d.heightMm/steps;
  for(let i=0;i<steps;i++)add('step',run*i,rise*(i+1),'Stopień '+(i+1),{spanMm:run,riseMm:0});
  add('beam',0,0,'Policzek / belka', {spanMm:total,riseMm:d.heightMm,profile:source.stringerProfile||'120x60x3'});
  add('support',0,0,'Podpora dolna',{dropMm:150});
  add('support',total,d.heightMm,'Podpora górna',{dropMm:150});
 }else if(category==='gate'){
  add('post',0,0,'Słupek zawiasowy');add('post',total,0,'Słupek zamknięcia');
  add('panel',50,100,'Skrzydło bramy',{spanMm:total-100,riseMm:d.heightMm-200});
  add('hinge',0,d.heightMm*.25,'Zawias dolny',{face:'left'});add('hinge',0,d.heightMm*.75,'Zawias górny',{face:'left'});
  add('wall',total,d.heightMm*.5,'Zaczep / odbojnik',{face:'right',holeCount:2});
 }else if(category==='frame'){
  add('post',0,0,'Słup A');add('post',total,0,'Słup B');
  add('beam',0,d.heightMm,'Belka górna',{spanMm:total,riseMm:0,profile:'100x50x3'});
  add('brace',0,0,'Stężenie przekątne',{spanMm:total/3,riseMm:d.heightMm,profile:'40x40x3'});
  add('support',0,0,'Stopa A');add('support',total,0,'Stopa B');
 }else if(category==='platform'){
  add('post',0,0,'Podpora lewa');add('post',total,0,'Podpora prawa');
  add('beam',0,Math.min(300,d.heightMm),'Rygiel pomostu',{spanMm:total,riseMm:0,profile:'100x50x3'});
  add('panel',40,Math.min(300,d.heightMm),'Pomost / poszycie',{spanMm:total-80,riseMm:90});
  add('support',0,0,'Stopa lewa');add('support',total,0,'Stopa prawa');
 }
 d.notes=['Wstępny rysunek koncepcyjny: edytuj swobodnie pozycje, wymiary i detale.','Parametry produkcyjne, obciążenia, kotwienie i połączenia wymagają odrębnej kontroli.'];
 return normalize(d);
}


// Shared mount library: exactly the same parametric details work in all eight product families.
const MOUNT_PRESETS={
 railing:{key:'underside',label:'Wspornik pod balkon',kind:'under',mountTo:'slab',face:'underside',plateWidthMm:120,plateHeightMm:25,plateThicknessMm:8,holeCount:2,holeDiaMm:10,projectionMm:440,dropMm:170},
 fence:{key:'fence-base',label:'Stopa słupka ogrodzenia',kind:'plate',mountTo:'floor',face:'underside',plateWidthMm:160,plateHeightMm:160,plateThicknessMm:8,holeCount:4,holeDiaMm:12,holePattern:'grid'},
 stairs:{key:'stair-side',label:'Blacha policzka schodów',kind:'plate',mountTo:'profile',face:'left',plateWidthMm:180,plateHeightMm:100,plateThicknessMm:8,holeCount:4,holeDiaMm:12,holePattern:'grid'},
 gate:{key:'gate-hinge',label:'Blacha zawiasu bramy',kind:'hinge',mountTo:'profile',face:'left',plateWidthMm:150,plateHeightMm:90,plateThicknessMm:10,holeCount:4,holeDiaMm:12,holePattern:'grid'},
 frame:{key:'frame-gusset',label:'Blacha połączenia ramy',kind:'plate',mountTo:'profile',face:'front',plateWidthMm:180,plateHeightMm:120,plateThicknessMm:8,holeCount:4,holeDiaMm:12,holePattern:'grid'},
 platform:{key:'platform-base',label:'Stopa podestu',kind:'plate',mountTo:'floor',face:'underside',plateWidthMm:180,plateHeightMm:180,plateThicknessMm:10,holeCount:4,holeDiaMm:14,holePattern:'grid'},
 screen:{key:'screen-wall',label:'Blacha osłony do ściany',kind:'wall',mountTo:'wall',face:'left',plateWidthMm:120,plateHeightMm:80,plateThicknessMm:6,holeCount:4,holeDiaMm:10,holePattern:'grid'},
 custom:{key:'custom-plate',label:'Blacha indywidualna',kind:'plate',mountTo:'custom',face:'front',plateWidthMm:120,plateHeightMm:80,plateThicknessMm:6,holeCount:2,holeDiaMm:10,holePattern:'line'}
};
function insertMountPreset(raw,presetId='',xMm,zMm=0){
 const d=normalize(raw),preset=Object.values(MOUNT_PRESETS).find(x=>x.key===presetId)||MOUNT_PRESETS[d.productType]||MOUNT_PRESETS.custom;
 if(d.objects.length>=400)return {drawing:d,ids:[]};
 const id=makeId(),plate={...preset,id,label:preset.label,xMm:clamp(xMm,0,length(d),length(d)/2),zMm:clamp(zMm,-1000,30000,0),rotationDeg:0,yawDeg:0,sideOffsetMm:0,holePoints:[],assemblySide:'single',assemblyId:''};
 d.objects.push(plate);return {drawing:normalize(d),ids:[id]};
}
function makeBilateralPlates(raw,sourceId,spacingMm){
 const d=normalize(raw),base=d.objects.find(x=>x.id===sourceId)||{xMm:length(d)/2,zMm:d.heightMm/2,plateWidthMm:120,plateHeightMm:80,plateThicknessMm:6,holeCount:2,holeDiaMm:10};
 if(d.objects.length>398)return {drawing:d,ids:[]};
 const assemblyId=makeId(),separation=clamp(spacingMm,0,1000,profileSection(d.postProfile).a+12),ids=[];
 for(const side of ['left','right']){
   const id=makeId(),sideOffsetMm=(side==='left'?-1:1)*separation/2;
   d.objects.push({id,kind:'plate',label:'Blaszka '+(side==='left'?'lewa':'prawa')+' · para',xMm:base.xMm,zMm:base.zMm,plateWidthMm:base.plateWidthMm||120,plateHeightMm:base.plateHeightMm||80,plateThicknessMm:base.plateThicknessMm||6,holeCount:base.holeCount||2,holeDiaMm:base.holeDiaMm||10,holePattern:base.holePattern||'line',holeEdgeMm:base.holeEdgeMm||10,holePoints:(base.holePoints||[]).map(p=>({...p})),face:side,mountTo:'profile',sideOffsetMm,assemblyId,assemblySide:side,rotationDeg:base.rotationDeg||0,yawDeg:base.yawDeg||0});ids.push(id);
 }
 return {drawing:normalize(d),ids};
}

/**
 * SteelVision v8: explicit no-infill state. Clearing the infill also deletes
 * manually placed panel entities so they cannot leak into BOM, DXF or 3D.
 * Works on every product family and on older project files.
 */
function setInfill(raw,requested='Brak'){
 const d=normalize(raw);
 const choice=String(requested||'Brak').trim();
 d.panelType=!choice||['brak','none','bez wypełnienia','no infill'].includes(choice.toLowerCase())?'Brak':safe(choice,80);
 if(d.panelType==='Brak')d.objects=d.objects.filter(o=>o.kind!=='panel');
 else if(!['railing','fence','screen','custom'].includes(d.productType)&&!d.objects.some(o=>o.kind==='panel')&&d.objects.length<400){
   // In product families without automatic bays, adding infill creates an
   // explicit editable panel. It may then be resized, moved or removed.
   const L=length(d);d.objects.push({id:makeId(),kind:'panel',label:'Nowe wypełnienie',
      xMm:Math.min(L/2,50),zMm:100,spanMm:Math.max(100,L-100),riseMm:Math.max(100,d.heightMm-200)});
 }
 return normalize(d);
}
/**
 * Example from the reference photograph: vertical RHS stem and two independent
 * single-hole tabs welded beside it, bolted into the UNDERSIDE of the slab.
 * This creates three physical items, never a fictitious third central plate.
 * Each tab has its own ID/coordinates and can be edited or removed separately.
 */
function insertUndersideBracket(raw,atMm,opts={}){
 const d=normalize(raw);
 if(d.objects.length>397)return {drawing:d,ids:[]};
 const x=clamp(atMm,0,length(d),length(d)/2),z=clamp(opts.zMm,-1000,30000,0);
 const drop=clamp(opts.dropMm,60,1500,170),stemProfile=safe(opts.profile||'40x40x3',55);
 const tabW=clamp(opts.plateWidthMm,45,500,110),tabH=clamp(opts.plateHeightMm,25,500,50);
 const tabT=clamp(opts.plateThicknessMm,3,60,8),dia=clamp(opts.holeDiaMm,6,100,10);
 const half=clamp(opts.tabSpacingMm,tabW/2,1000,150)/2,assemblyId=makeId();
 const stemId=makeId(),ids=[stemId],stem={id:stemId,kind:'support',
   label:'Profil wspornika pod płytą',xMm:x,zMm:z,dropMm:drop,
   profile:stemProfile,assemblyId,assemblySide:'single',face:'underside',mountTo:'slab'};
 d.objects.push(stem);
 for(const side of ['left','right']){
   const sign=side==='left'?-1:1,id=makeId();
   d.objects.push({id,kind:'plate',label:'Blaszka pod płytę — '+(side==='left'?'lewa':'prawa'),
     xMm:clamp(x+sign*half,0,length(d),x),zMm:z,face:'underside',mountTo:'slab',
     plateWidthMm:tabW,plateHeightMm:tabH,plateThicknessMm:tabT,
     holeCount:1,holeDiaMm:dia,holePattern:'auto',holeEdgeMm:Math.min(12,tabH/2-dia/2),
     projectionMm:0,dropMm:0,rotationDeg:0,yawDeg:0,sideOffsetMm:0,
     assemblyId,assemblySide:side,holePoints:[],labelReference:'wspornik '+stemId});
   ids.push(id);
 }
 return {drawing:normalize(d),ids,assemblyId};
}

// Coordinates in project data use a downward local Y from the TOP edge.
// Elevations, DXF and plate sheets use an upward axis from the BOTTOM edge.
const infillNames={none:'Brak',bars:'Pręty pionowe',hbars:'Profile poziome',sheet:'Blacha pełna',perforated:'Blacha perforowana',mesh:'Siatka',glass:'Szkło',wood:'Drewno / WPC'};
function infillKey(name){
 return Object.keys(infillNames).find(key=>infillNames[key]===name)||(name==='Płyta HPL'?'sheet':null);
}
// Reconcile the existing drawing with a form change without losing the surveyed parts.
function applyItem(raw,it){
 let d=normalize(raw);
 if(!it||d.productType!==it.type)throw Error('Zmieniono rodzaj produktu.');
 if(!Number.isInteger(+it.qty)||+it.qty<1||+it.qty>100)throw Error('Wpisz od 1 do 100 sztuk.');
 d.quantity=+it.qty;
 if(hasRails(d)){
  if(!Array.isArray(it.segments)||!it.segments.length)throw Error('Najpierw wpisz odcinki w formularzu.');
  const segments=it.segments.map((v,i)=>({name:v.name||'Odcinek '+(i+1),lengthMm:rnd(v.length*1000,3),angleDeg:+(v.angle??0)}));
  const spacingMm=+it.postSpacing*10;
  if(!Number.isFinite(+it.height)||it.height*10<350||it.height*10>30000)throw Error('Sprawdź wysokość balustrady.');
  const changed=segments.length!==d.segments.length||segments.some((v,i)=>Math.abs(v.lengthMm-d.segments[i].lengthMm)>.0001||v.angleDeg!==d.segments[i].angleDeg);
  if(changed||Math.abs(spacingMm-d.postIntervalMm)>.001)d=arrangePosts(d,{segments,spacingMm});
  d.heightMm=rnd(it.height*10,3);d.topRail=it.topProfile||d.topRail;d.bottomRail=it.bottomProfile||d.bottomRail;d.postProfile=it.postProfile||d.postProfile;
  if(it.infill==='bars'||it.infill==='hbars'){
   if(it.infill==='bars'&&(+it.infillSpacing<30||+it.infillSpacing>10000))throw Error('Rozstaw osi prętów od 30 do 10 000 mm.');
   if(it.infill==='hbars'&&(!Number.isInteger(+it.hbarCount)||+it.hbarCount<1||+it.hbarCount>100))throw Error('Liczba rygli od 1 do 100.');
   d.infillSpacing=+it.infillSpacing||d.infillSpacing;d.hbarCount=+it.hbarCount||d.hbarCount;d.infillProfile=it.infillProfile||d.infillProfile;
  }
  if(it.infill&&Object.hasOwn(infillNames,it.infill)&&it.infill!==infillKey(d.panelType)){
   if(it.infill==='none'&&d.objects.some(o=>o.kind==='panel'))throw Error('Usuń ręczne panele w Studiu przed wyłączeniem wypełnienia.');
   d=setInfill(d,infillNames[it.infill]);
  }
 }else if(d.productType==='stairs'){
  const f=d.flight;
  if(!f)throw Error('Otwórz Wymiary i najpierw ustal bieg prosty.');
  const input={steps:+it.stairSteps,runMm:it.stairRun*10,riseMm:it.stairRise*10,widthMm:it.stairWidth*10,
   sides:+it.stairSides,stringers:+it.stairStringers,railHeightMm:(+it.height||105)*10};
  const dims=stairDimensions(input);
  if(input.steps!==f.steps||Math.abs(dims.H-d.heightMm)>.001||Math.abs(dims.L-length(d))>.001){
   if(validate(d).some(w=>w.code==='STAIR_CUSTOM'))throw Error('Wykryto ręczną geometrię stopni. Ustaw bieg w zakładce Wymiary.');
   d=rebuildStairs(d,input);
  }
  Object.assign(d.flight,{sides:input.sides,widthMm:input.widthMm,stringers:input.stringers,railHeightMm:input.railHeightMm,railProfile:it.stairHandrailProfile,railPostProfile:it.stairPostProfile});
  const beam=d.objects.find(o=>o.id===d.flight.beamId&&o.kind==='beam');
  if(beam&&it.stairStringerProfile)beam.profile=it.stairStringerProfile;
 }else if(drawingConflicts(it,d).length){
  const [L,H]=d.productType==='gate'?[it.gateOpening*1000,it.gateHeight*10]:d.productType==='frame'?[it.frameL*1000,it.frameH*1000]:[it.platformL*1000,it.platformH*1000];
  d=resizeLayout(d,L,H);
 }
 const conflicts=drawingConflicts(it,d);
 if(conflicts.length)throw Error('Uzgodnij ręcznie wymiary. '+conflicts.join(', '));
 return normalize(d);
}
function drawingConflicts(item,raw){
 const d=normalize(raw),issues=[],same=(a,b)=>Math.abs(+a-b)<.01;
 if(!item||item.type&&item.type!==d.productType)return ['Brak zgodnej pozycji lub zmieniony rodzaj produktu'];
 if(item.qty!=null&&+item.qty!==d.quantity)issues.push('Liczba sztuk');
 if(hasRails(d)){
  if(item.segments&&(!Array.isArray(item.segments)||d.segments.length!==item.segments.length||d.segments.some((s,i)=>!same(item.segments[i]?.length*1000,s.lengthMm)||!same(item.segments[i]?.angle||0,s.angleDeg))))issues.push('Długości lub kąty odcinków');
  if(item.height!=null&&!same(item.height*10,d.heightMm))issues.push('Wysokość');
  for(const [key,field] of [['topProfile','topRail'],['bottomProfile','bottomRail'],['postProfile','postProfile']]){
   if(item[key]&&item[key]!==d[field])issues.push(({topProfile:'Profil górny',bottomProfile:'Profil dolny',postProfile:'Profil słupków'})[key]);
  }
  if(item.infill==='bars'&&item.infillSpacing!=null&&!same(item.infillSpacing,d.infillSpacing))issues.push('Rozstaw prętów');
  if(item.infill==='hbars'&&item.hbarCount!=null&&+item.hbarCount!==d.hbarCount)issues.push('Liczba rygli');
  if(['bars','hbars'].includes(item.infill)&&item.infillProfile&&item.infillProfile!==d.infillProfile)issues.push('Profil wypełnienia');
  if(item.postSpacing!=null&&!same(item.postSpacing*10,d.postIntervalMm))issues.push('Rozstaw słupków');
  if(item.infill&&((item.infill==='none')!==(d.panelType==='Brak')||infillKey(d.panelType)&&item.infill!==infillKey(d.panelType)))issues.push('Wypełnienie');
 }else{
  const [l,h]=({stairs:[item.stairSteps*item.stairRun*10,item.stairSteps*item.stairRise*10],
   frame:[item.frameL*1000,item.frameH*1000],platform:[item.platformL*1000,item.platformH*1000],
   gate:[item.gateOpening*1000,item.gateHeight*10]})[d.productType];
  if(l>0&&!same(l,length(d)))issues.push('Długość');
  if(h>0&&!same(h,d.heightMm))issues.push('Wysokość');
  if(d.productType==='stairs'&&d.flight){
   const f=d.flight;
   if(f.sides&&item.height>0&&!same(item.height*10,f.railHeightMm))issues.push('Wysokość poręczy');
   if(f.sides&&((f.railProfile&&item.stairHandrailProfile&&f.railProfile!==item.stairHandrailProfile)||(f.railPostProfile&&item.stairPostProfile&&f.railPostProfile!==item.stairPostProfile)))issues.push('Profile poręczy i słupków');
   if(item.stairStringerProfile&&d.objects.find(o=>o.id===f.beamId)?.profile!==item.stairStringerProfile)issues.push('Przekrój policzka');
   if(item.stairWidth>0&&!same(item.stairWidth*10,f.widthMm))issues.push('Szerokość biegu');
   if(item.stairStringers!=null&&+item.stairStringers!==+f.stringers)issues.push('Liczba policzków');
   if(item.stairSides!=null&&+item.stairSides!==+f.sides)issues.push('Strony poręczy');
  }
  if(d.productType==='stairs'&&item.stairSteps>0&&+item.stairSteps!==d.objects.filter(o=>o.kind==='step').length)issues.push('Liczba stopni');
 }
 return issues;
}
function workshopPacket(raw,item){
 const d=normalize(raw),p=fabricationPlan(d),fmt=x=>rnd(x,3),tables=[],plates=[],numbers=new Map(),sets=new Map();
 const table=(title,head,rows)=>{if(rows.length)tables.push({title,head,rows})};
 const labels={plate:'Blacha',wall:'Ściana',hinge:'Zawias',support:'Podpora',under:'Wspornik'};
 const warnings=p.warnings.filter(w=>w.level!=='info').map(w=>[w.level==='error'?'BŁĄD':'Uwaga',w.code,w.message]);
 if(item)for(const issue of drawingConflicts(item,d))warnings.unshift(['ROZBIEŻNOŚĆ','CAD',issue+' • porównaj z pozycją kalkulatora przed wykonaniem']);
 for(const o of d.objects)if(o.kind==='note')warnings.push(['Adnotacja','X '+o.xMm+' / Z '+o.zMm,o.label]);
 if(item&&['stairs','platform','frame','gate'].includes(item.type))warnings.push(['Zakres','Widok 2D','Pozycje Studio dotyczą narysowanego widoku. Całkowitą liczbę elementów przestrzennych sprawdź w zestawieniu projektu.']);
 for(const note of d.notes)warnings.push(['Opis','—',note]);
 if(d.leftRaiseMm)warnings.push(['Do ustalenia','Lewa strona','Podniesienie '+d.leftRaiseMm+' mm. Nie doliczono do długości profili.']);
 table('Kontrola i uwagi',['Status','Kod / pozycja','Treść'],warnings);
 const pts=pathPoints(d);let station=0;
 if(d.productType==='stairs'&&d.flight){
  const f=stairParams(d);
  const regular=!p.warnings.some(w=>w.code==='STAIR_CUSTOM');
  if(regular){
   const rails=stairRails(d,p.lengthMm);
   if(rails)table('Poręcz biegu • orientacyjne osie na każdej stronie, bez podestu',['Nr','Oś X','Linia biegu Z','Poręcz Z','Słupek [mm]','Szt. razem'],
    rails.stations.map(([x,z],i)=>['B'+(i+1),fmt(x),fmt(z),fmt(z+rails.height),rails.height,rails.sides*d.quantity]));
   table('Wytyczenie biegu • mm od początku, bez podestu',['Długość X','Wysokość Z','Szerokość','Podziały X / Z','2h + g','Stopnice razem'],
    [[fmt(p.lengthMm),fmt(d.heightMm),f.widthMm,f.steps+' / '+f.steps,fmt(2*f.riseMm+f.runMm),f.steps*d.quantity]]);
   table('Poziomy stopnic • współrzędne narastająco w mm',['Stopnica','Od X','Do X','Poziom Z','Od góry ΔZ','Szerokość'],
    Array.from({length:f.steps},(_,i)=>['T'+(i+1),fmt(i*f.runMm),fmt((i+1)*f.runMm),fmt((i+1)*f.riseMm),fmt(d.heightMm-(i+1)*f.riseMm),f.widthMm]));
  }
  table('Bieg prosty • geometria nominalna',['Stopnie','Wys. stopnia','Głębokość','Szerokość','Skos','Kąt','Policzki','Poręcze'],[[f.steps,fmt(f.riseMm),fmt(f.runMm),f.widthMm,fmt(Math.hypot(d.heightMm,p.lengthMm)),rnd(Math.atan2(d.heightMm,p.lengthMm)*180/Math.PI,2)+'°',f.stringers,f.sides]]);
  if(item){
   const landing=Math.max(0,num(item.landingLen))*1000;
   const opts=[['Stopnice',item.treadType,f.steps*d.quantity+' szt. • '+f.widthMm+' × '+fmt(f.runMm)+' mm nominalnie'],
    ['Wspornik stopnia',item.stairTreadSupport,'Przekrój i połączenie do potwierdzenia'],
    ['Podstopnica',item.stairRiser,'Krawędź • '+(item.stairNosing||'do ustalenia')],
    ['Poręcz',f.sides?item.stairHandrailProfile:'Brak',f.sides?f.sides*d.quantity+' szt. • skos po '+fmt(Math.hypot(d.heightMm,p.lengthMm))+' mm':'—'],
    ['Słupki poręczy',f.sides?item.stairPostProfile:null,'Wysokość '+fmt(f.railHeightMm)+' mm od linii biegu'],
    ['Podest górny',item.topLanding,landing?'Długość '+fmt(landing)+' mm • poza rysunkiem biegu':'Bez długości podestu w biegu'],
    ['Mocowanie dolne',item.stairBottomFix,'Sposób połączenia do zatwierdzenia'],
    ['Mocowanie górne',item.stairTopFix,'Sposób połączenia do zatwierdzenia']];
   table('Schody • specyfikacja z konfiguratora',['Element','Wybrany wariant','Wymiary i uwagi'],opts.filter(row=>row[1]));
  }
 }
 table('Odcinki i współrzędne rzutu',['Nr','Odcinek','Od X','Do X','Długość','Kąt od +X','Koniec w planie X / Y'],p.segments.map((v,i)=>{
  const a=station;station+=v.lengthMm;return ['S'+(i+1),v.name,fmt(a),fmt(station),v.lengthMm,v.angleDeg+'°',pts[i+1].map(fmt).join(' / ')];
 }));
 table('Osie słupków',['Nr','Opis','X od początku','Rozstaw osi','Prześwit w rozwinięciu','Wysokość'],p.positions.map((v,i,list)=>{
  const pitch=i?fmt(v.xMm-list[i-1].xMm):0;
  return ['P'+(i+1),v.label,v.xMm,i?pitch:'—',i&&profileSection(d.postProfile).kgPerM?fmt(pitch-profileSection(d.postProfile).a):'—',d.heightMm];
 }));
 p.mounts.forEach((m,i)=>{
  m.mark='M'+(i+1);
  if(m.assemblyId){
   if(!sets.has(m.assemblyId))sets.set(m.assemblyId,{mark:'Z'+(sets.size+1),parts:[]});
   const group=sets.get(m.assemblyId);m.group=group.mark;group.parts.push(m);
  }
  if(m.kind==='support')return;
  const key=JSON.stringify([m.widthMm,m.heightMm,m.plateThicknessMm,m.holeDiaMm,m.holes]);
  if(!numbers.has(key)){
   const plate={mark:'D'+(plates.length+1),mount:m,uses:[]};
   plates.push(plate);numbers.set(key,plate);
  }
  const plate=numbers.get(key);m.detail=plate.mark;plate.uses.push(m.mark);
 });
 const bars=barLayout(d);
 if(bars){
  table(d.panelType+' • osie w polach, bez luzów montażowych',['Pole','Przekrój','L / szt.','Szt. w polu',bars.vertical?'Pierwsza oś X':'Pierwsza oś Z','Rozstaw osi','Szt. razem'],bars.bays.map(b=>[b.label,bars.profile,b.lengthMm,b.count,b.count?fmt(b.start):'—',b.count>1?fmt(b.pitch):'—',b.count*d.quantity]));
 }else if(hasRails(d)&&d.panelType!=='Brak'&&!d.objects.some(o=>o.kind==='panel')){
  const panels=panelBays(d).map(b=>[b.label,b.segment,fmt(b.start),fmt(b.end),fmt(b.width),fmt(b.height)]);
  table('Pola wypełnienia • światło modelu przed odjęciem luzów',['Osie','Odcinek','Od X','Do X','Szerokość','Wysokość'],panels);
 }
 table('Mocowania • położenie w rozwinięciu',['Poz.','Zespół / detal','Opis','Powierzchnia','X / Z','Bok','Obrót / azymut','Do'],p.mounts.map(m=>[m.mark,[m.group,m.detail].filter(Boolean).join(' / ')||'—',m.label||labels[m.kind],m.face,m.xMm+' / '+m.zMm,m.sideOffsetMm,m.rotationDeg+'° / '+m.yawDeg+'°',m.mountTo]));
 table('Mocowania • geometria i ilości',['Poz.','Rodzaj','Blacha szer. × wys. × gr. / profil','Otwory','Wysięg','Opad','Szt. razem'],p.mounts.map(m=>[m.mark,labels[m.kind],m.detail?[m.widthMm,m.heightMm,m.plateThicknessMm].join(' × '):m.profile,m.detail&&m.holes.length?m.holes.length+' × Ø'+m.holeDiaMm:'—',m.kind==='under'?m.projectionMm:'—',['support','under'].includes(m.kind)?m.dropMm:'—',d.quantity]));
 table('Zespoły • wzajemne położenie',['Zespół','Poz.','Strona','X','Z','Bok','ΔX / ΔZ / Δbok względem pierwszej części'],[...sets.values()].flatMap(g=>g.parts.map(m=>{
  const a=g.parts[0];return [g.mark,m.mark,m.assemblySide,m.xMm,m.zMm,m.sideOffsetMm,[m.xMm-a.xMm,m.zMm-a.zMm,m.sideOffsetMm-a.sideOffsetMm].map(fmt).join(' / ')];
 })));
 table('Profile dodatkowe',['Opis','Położenie','Przekrój','Zakres X','Prześwit Z','Bok','Oś Z przy X=0'],d.extraProfiles.map(e=>[e.label,e.position==='below'?'Pod pochwytem':'Nad górą',e.profile,e.fromMm+' – '+e.toMm,e.gapMm,e.sideMm,extraProfileHeight(d,e)]));
 const lower=d.extraProfiles.filter(e=>e.position==='below');
 table('Rygle pod pochwytem • długości bez luzów montażowych',['Rygiel','X od','X do','Z od / do','Bok','L / szt.','Szt. razem'],lower.flatMap(e=>extraCuts(d,e).map(v=>[v.label,v.x1,v.x2,v.z1+' / '+v.z2,v.offsetMm,v.lengthMm,d.quantity])));

 table('Elementy • punkty charakterystyczne',['Opis','Przekrój / typ','X / Z początek','ΔX','ΔZ','X / Z koniec'],d.objects.filter(o=>['beam','brace','step'].includes(o.kind)||o.kind==='panel'&&d.panelType!=='Brak').map(o=>[o.label,o.kind==='panel'?d.panelType:o.kind==='step'?(item?.treadType||'Stopnica'):o.profile,fmt(o.xMm)+' / '+fmt(o.zMm),fmt(o.spanMm),fmt(o.riseMm),fmt(o.xMm+o.spanMm)+' / '+fmt(o.zMm+o.riseMm)]));
 table('Profile • długości geometryczne bez naddatków',['Nr','Element','Przekrój','Długość 1 szt.','Szt. razem','Suma długości'],p.pieces.map((o,i)=>[i+1,o.label,o.profile,o.lengthMm,d.quantity*(o.count||1),fmt(o.lengthMm*d.quantity*(o.count||1))]));
 return {d,p,plates,tables};
}
// Orthographic sheet primitives, in a 1000 x 410 box with Y pointing up.
// Both the browser and the server use this same geometry, including hole axes.
function sheetView(packet,view,plate){
 const {d,p}=packet,lines=[],circles=[],texts=[];
 const line=(x,y,u,v,kind=0)=>lines.push([x,y,u,v,kind]);
 const dot=(x,y,r)=>circles.push([x,y,r]);
 const label=(x,y,t)=>texts.push([x,y,String(t)]);
 const dim=(x,y,u,v,t)=>{
  line(x,y,u,v,1);
  for(const [a,b] of [[x,y],[u,v]])line(a-5,b-5,a+5,b+5,1);
  label((x+u)/2+(x===u?56:0),(y+v)/2+(y===v?-22:0),t);
 };
 if(view==='pair'){
  const detail=pairedSection(d);
  if(!detail)return {lines,circles,texts};
  const {r,top,rail,topZ,railZ}=detail;
  const left=Math.min(-top.a/2,r.sideMm-rail.a/2),right=Math.max(top.a/2,r.sideMm+rail.a/2);
  const height=top.b+r.gapMm+rail.b,k=Math.min(300/height,295/(right-left)),x=v=>405+(v-(left+right)/2)*k;
  const mid=210,upper=mid+height*k/2,lower=mid-height*k/2;
  const face=upper-top.b*k,edge=lower+rail.b*k,stop=628;
  function stock(sec,side,y){
   for(const t of [0,sec.t]){
    const a=x(side-sec.a/2+t),b=x(side+sec.a/2-t),high=y-t*k,low=y-(sec.b-t)*k;
    line(a,high,b,high);line(b,high,b,low);line(b,low,a,low);line(a,low,a,high);
   }
   line(x(side-sec.a/2)-11,y-sec.b*k/2,x(side+sec.a/2)+11,y-sec.b*k/2,2);
  }
  stock(top,0,upper);stock(rail,r.sideMm,edge);
  line(x(top.a/2),face,stop+9,face,2);line(x(r.sideMm+rail.a/2),edge,stop+9,edge,2);
  line(stop,edge,stop,face,1);
  for(const z of [edge,face])line(stop-5,z-5,stop+5,z+5,1);
  label(795,(edge+face)/2,'Prześwit Z = '+rnd(r.gapMm,3)+' mm');
  label(133,320,'Pochwyt');label(133,295,d.topRail.slice(0,21));label(133,270,'Oś Z = '+topZ);
  label(133,140,'Rygiel');label(133,115,r.profile.slice(0,21));label(133,90,'Oś Z = '+railZ);
  label(490,21,'Odsunięcie osi w bok = '+rnd(r.sideMm,3)+' mm');
  return {lines,circles,texts};
 }
 if(view==='plan'&&d.productType==='stairs'&&d.flight){
  const f=d.flight,L=p.lengthMm,W=f.widthMm,k=Math.min(785/L,235/W),x=460-L*k/2,y=214-W*k/2;
  const X=u=>x+k*u;
  const steps=d.objects.filter(o=>o.kind==='step');
  for(const t of steps){
   const a=X(t.xMm),b=X(t.xMm+t.spanMm);
   for(const z of [y,y+k*W])line(a,z,b,z);
   for(const u of [a,b])line(u,y,u,y+k*W);
  }
  for(let i=0;i<f.stringers;i++){
   const v=y+W*k*(f.stringers===1?.5:i/(f.stringers-1));
   line(x,v,X(L),v,2);
  }
  for(const u of [x,X(L)])line(u,y,u,34,2);
  for(const v of [y,y+k*W])line(X(L),v,890,v,2);
  dim(x,40,X(L),40,'L '+rnd(L,3));dim(884,y,884,y+k*W,'W '+rnd(W,3));
  label(465,383,'Stopnice '+steps.length+' • policzki '+f.stringers+' • poręcze '+f.sides+' • kierunek wznoszenia +X');
  return {lines,circles,texts};
 }
 if(plate){
  const m=plate.mount,S=Math.min(740/m.widthMm,260/m.heightMm),w=S*m.widthMm,h=S*m.heightMm,x=460-w/2,y=212-h/2;
  for(const j of [0,1]){line(x,y+h*j,x+w,y+h*j);line(x+w*j,y,x+w*j,y+h);line(x+w*j,y-33,x+w*j,y,2);line(x+w,y+h*j,x+w+33,y+h*j,2)}
  dim(x,y-30,x+w,y-30,m.widthMm);dim(x+w+30,y,x+w+30,y+h,m.heightMm);
  label(x-26,y-10,'0');label(x+18,y-20,'+X');label(x-25,y+18,'+Y');
  m.holes.forEach((o,i)=>{
   const a=x+S*o.x,b=y+S*(m.heightMm-o.y),r=S*m.holeDiaMm/2;
   if(r>0&&a-r>=x-.01&&a+r<=x+w+.01&&b-r>=y-.01&&b+r<=y+h+.01)dot(a,b,r);
   line(a-7,b,a+7,b,1);line(a,b-7,a,b+7,1);
   if(m.holes.every((q,j)=>i===j||Math.hypot(q.x-o.x,q.y-o.y)*S>40))label(a,Math.min(389,b+r+9),'H'+(i+1));
  });
 }else if(view==='plan'){
  const pts=pathPoints(d),xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]);
  const a=Math.min(...xs),b=Math.min(...ys),w=Math.max(...xs)-a,h=Math.max(...ys)-b,S=Math.min(800/Math.max(1,w),260/Math.max(1,h));
  const X=x=>460+(x-a-w/2)*S,Y=y=>215+(y-b-h/2)*S;
  const occupied=[];
  for(let i=1;i<pts.length;i++){
   const [x,y]=pts[i-1],[u,v]=pts[i];line(X(x),Y(y),X(u),Y(v));dot(X(x),Y(y),4);
   const cx=(X(x)+X(u))/2,cy=(Y(y)+Y(v))/2;
   const shift=Math.abs(x-u)<Math.abs(y-v)?(cx>460?-78:78):0;
   const tx=cx+shift,ty=cy+(shift?0:16);
   if(!occupied.some(([a,b])=>Math.abs(a-tx)<138&&Math.abs(b-ty)<24)){
    label(tx,ty,'S'+i+' / '+p.segments[i-1].lengthMm);occupied.push([tx,ty]);
   }
  }
  dot(X(xs.at(-1)),Y(ys.at(-1)),4);
  label(X(0),Y(0)-26,'START');
  if(w>.01)dim(X(a),36,X(a+w),36,rnd(w,2));
  if(h>.01)dim(884,Y(b),884,Y(b+h),rnd(h,2));
 }else{
  const parts=[],holes=[];
  const add=(...args)=>parts.push(args),L=p.lengthMm,H=p.heightMm;
  if(hasRails(d)){
   add(0,H,L,H);add(0,H-profileSection(d.topRail).b,L,H-profileSection(d.topRail).b);
   if(d.bottomRail!=='Brak')add(0,60,L,60);
   eachBar(barLayout(d),(x,z,u,v)=>add(x,z,u,v,2));
  }
  for(const o of d.objects){
   const x=o.xMm,z=o.zMm;
   if(o.kind==='post')add(x,0,x,H);
   if(['brace','beam','step'].includes(o.kind))add(x,z,x+o.spanMm,z+o.riseMm);
   if(o.kind==='panel'&&d.panelType!=='Brak'){
    const u=x+o.spanMm,v=z+Math.abs(o.riseMm||300);add(x,z,u,z,2);add(u,z,u,v,2);add(u,v,x,v,2);add(x,v,x,z,2);
   }
   if(['support','under'].includes(o.kind))add(x,z,x,z-o.dropMm);
   if(['under','wall','plate','hinge'].includes(o.kind)){
    const shape=mountPoints2D(o);
    shape.corners.forEach((a,i)=>{const b=shape.corners[(i+1)%4];add(a.x,a.z,b.x,b.z,1)});
    shape.holes.forEach(a=>holes.push([a.x,a.z,o.holeDiaMm/2]));
   }
  }
  for(const e of profileCuts(d)){
   const h=profileSection(e.profile).b/2;
   for(const side of [-1,1])add(e.x1,e.z1+side*h,e.x2,e.z2+side*h,1);
   for(const [x,z] of [[e.x1,e.z1],[e.x2,e.z2]])add(x,z-h,x,z+h,1);
  }
  const rails=stairRails(d,L);
  if(rails){
   add(0,rails.height,L,H+rails.height);
   for(const [x,z] of rails.stations)add(x,z,x,z+rails.height);
   label(460,380,'Poręcz • H '+rails.height+' mm od linii biegu • '+rails.sides+' str. • osie poglądowe');
  }
  const xs=parts.flatMap(v=>[v[0],v[2]]),zs=parts.flatMap(v=>[v[1],v[3]]);
  const a=Math.min(0,...xs),b=Math.min(0,...zs),w=Math.max(L,...xs)-a,h=Math.max(H,...zs)-b;
  const S=Math.min(820/w,255/h),X=x=>455+(x-a-w/2)*S,Z=z=>221+(z-b-h/2)*S;
  line(X(0),Z(0),X(L),Z(0),2);
  for(const [x,z,u,v,k] of parts)line(X(x),Z(z),X(u),Z(v),k);
  for(const [x,z,r] of holes)if(r*S>.6)dot(X(x),Z(z),r*S);
  for(const x of [0,L])line(X(x),Z(0),X(x),30,2);
  for(const z of [0,H])line(X(L),Z(z),894,Z(z),2);
  dim(X(0),36,X(L),36,'L '+rnd(L,3));dim(890,Z(0),890,Z(H),'H '+H);
  let prev=-100;
  p.positions.forEach((o,i)=>{
   const x=X(o.xMm);line(x,57,x,68,1);
   if(i&&x-X(p.positions[i-1].xMm)>40)label((x+X(p.positions[i-1].xMm))/2,60,rnd(o.xMm-p.positions[i-1].xMm,2));
   if(x-prev>38){label(x,370,'P'+(i+1));prev=x}
  });
 }
 return {lines,circles,texts};
}

// Estimator dimensions for projects with no manually saved Studio model.
// Do not use the calculator's hidden default railing segments for other products.
function productView(item,elevation=false){
 const t=item.type,steps=Math.floor(num(item.stairSteps)),leaves=Math.floor(num(item.gateLeaves));
 let L=0,W=0,H=0,info='';
 if(t==='stairs'){
  L=steps*num(item.stairRun)*10;W=num(item.stairWidth)*10;H=steps*num(item.stairRise)*10;
  info=steps+' × '+rnd(item.stairRun*10,3)+' / '+rnd(item.stairRise*10,3)+' mm  •  skos '+rnd(Math.hypot(L,H),2)+' mm  •  '+rnd(Math.atan2(H,L)*180/Math.PI,2)+'°';
 }else if(t==='gate'){
  L=num(item.gateOpening)*1000;H=num(item.gateHeight)*10;
  info='Światło '+rnd(L,3)+' mm  •  skrzydła '+leaves+'  •  szczelina dolna '+num(item.gateBottomGap)+' mm';
 }else if(t==='frame'||t==='platform'){
  L=num(item[t+'L'])*1000;W=num(item[t+'W'])*1000;H=num(item[t+'H'])*1000;
  info='L × W × H   '+[L,W,H].map(v=>rnd(v,3)).join(' × ')+' mm';
  if(t==='platform')info+='  •  podpory '+num(item.platformLegs);
 }else return null;
 const lines=[],texts=[],circles=[];
 const vertical=elevation?H:W;
 if(!(L>0&&H>0&&Number.isFinite(L+H+W)&&(vertical>0||t==='gate'))){
  texts.push([500,205,'Brak poprawnych wymiarów • sprawdź projekt']);return {lines,texts,circles};
 }
 const S=Math.min(785/L,235/Math.max(vertical,1)),a=460-L*S/2,b=214-vertical*S/2,w=L*S,h=vertical*S;
 const end=a+w,top=b+h;
 const line=(x,y,u,v,k=0)=>lines.push([x,y,u,v,k]);
 const label=(x,y,s)=>texts.push([x,y,s]);
 const tick=(x,y)=>line(x-6,y-6,x+6,y+6,1);
 label(470,382,info);
 line(a,40,end,40,1);tick(a,40);tick(end,40);label(460,14,rnd(L,3)+' mm');
 for(const x of [a,end])line(x,b,x,35,2);
 if(h>0){
  line(880,b,880,top,1);
  for(const z of [b,top]){line(end,z,885,z,2);tick(880,z)}
  label(942,210,(elevation?'H ':'W ')+rnd(vertical,3));
 }
 if(t==='stairs'&&elevation){
  if(steps<=150)for(let i=0;i<steps;i++){
   const x=a+w*i/steps,y=b+h*i/steps;
   line(x,y,x,y+h/steps);line(x,y+h/steps,x+w/steps,y+h/steps);
  }
  line(a,b,end,top,1);
 }else{
  line(a,b,end,b);
  if(h){line(a,top,end,top);line(a,b,a,top);line(end,b,end,top)}
  if(t==='gate'&&!elevation){
   for(const x of [a,end])line(x,b-20,x,b+20);
   label(460,268,'Otwór • oś w planie');
  }
  const n=t==='gate'?leaves:t==='stairs'?steps:t==='frame'?Math.floor(num(item.baysL)):1;
  if(n>1&&n<=150)for(let i=1;i<n;i++)line(a+w*i/n,b-(h?0:8),a+w*i/n,top+(h?0:8),2);
  if(t==='frame'&&!elevation){
   const count=Math.floor(num(item.baysW));
   if(count<=150)for(let i=1;i<count;i++)line(a,b+h*i/count,end,b+h*i/count,2);
  }
  if(t==='stairs')label(460,top+14,'Kierunek wznoszenia  +X');
 }
 return {lines,texts,circles};
}

// Explicit rebuilding is one undoable edit. Existing hardware stays at its
// surveyed coordinates. Never silently clamp a bracket to a shorter flight.
function railPlan(d,{spacingMm,returnMm=0,turn=90,frontMm,layout='keep',leftMm,rightMm,segments}={}){
 if(!hasRails(d)||!Number.isFinite(spacingMm)||spacingMm<100||spacingMm>10000)throw Error('Podaj rozstaw od 100 do 10 000 mm.');
 if(!['keep','I','L','R','U'].includes(layout))throw Error('Nieznany układ balustrady.');
 const side=(name,lengthMm,angleDeg)=>({name,lengthMm,angleDeg});
 let runs;
 if(segments)runs=segments.map(s=>({...s}));
 else if(layout==='keep'){
  runs=d.segments.map(s=>({...s}));
  if(frontMm!==undefined)(runs.find(g=>g.name==='Front')||runs[0]).lengthMm=frontMm;
 }else{
  runs=[side('Front',frontMm,0)];
  if(layout==='L'||layout==='U')runs.unshift(side('Skrzydło L',leftMm,90));
  if(layout==='R'||layout==='U')runs.push(side('Skrzydło P',rightMm,-90));
 }
 if(returnMm!==0){
  if(layout!=='keep'||![-90,90].includes(turn))throw Error('Wybierz kierunek skrętu.');
  const heading=runs.at(-1).angleDeg+turn;
  runs.push(side('Skrzydło '+runs.length,returnMm,((heading+540)%360)-180));
 }
 if(!runs.length||runs.length>30)throw Error('Wybierz od 1 do 30 odcinków.');
 let lengthMm=0,bays=0;
 const fields=runs.map((seg,i)=>{
  if(!Number.isFinite(seg.lengthMm)||seg.lengthMm<50||seg.lengthMm>30000)throw Error('Odcinek '+(i+1)+' wymaga długości od 50 do 30 000 mm.');
  if(!Number.isFinite(seg.angleDeg)||Math.abs(seg.angleDeg)>360)throw Error('Sprawdź kąt odcinka '+(i+1)+'.');
  const count=Math.ceil(seg.lengthMm/spacingMm);
  lengthMm+=seg.lengthMm;bays+=count;
  return {count,pitch:seg.lengthMm/count};
 });
 if(bays+1+d.objects.filter(o=>o.kind!=='post').length>400)throw Error('Za dużo obiektów. Zwiększ rozstaw lub podziel projekt na pozycje.');
 return {runs,fields,bays,lengthMm};
}
function arrangePosts(raw,options={}){
 const d=normalize(raw),{spacingMm}=options;
 const {runs,fields}=railPlan(d,options);
 d.segments=runs.map(s=>({...s,id:s.id||makeId()}));
 const keep=d.objects.filter(o=>o.kind!=='post');
 const posts=d.objects.filter(o=>o.kind==='post').sort((a,b)=>a.xMm-b.xMm);
 const axes=[0];let offset=0;
 for(const [index,seg] of d.segments.entries()){
  const n=fields[index].count;
  for(let i=1;i<=n;i++)axes.push(rnd(offset+seg.lengthMm*i/n,3));
  offset+=seg.lengthMm;
 }
 if(keep.some(o=>o.xMm+(['beam','panel','brace','step'].includes(o.kind)?o.spanMm:0)>offset+1e-7)||d.extraProfiles.some(r=>!r.fullLength&&Math.max(r.fromMm,r.toMm)>offset+1e-7))
  throw Error('Skrócenie pozostawiłoby element poza rysunkiem. Najpierw przesuń mocowania lub skróć profile.');
 d.postIntervalMm=spacingMm;
 d.objects=[...keep,...axes.map((x,i)=>({...(posts[i]||{}),id:posts[i]?.id||makeId(),kind:'post',xMm:x,zMm:0,label:posts[i]?.label||'Słupek '+(i+1)}))];
 return normalize(d);
}
function stairParams(d){
 const steps=d.objects.filter(o=>o.kind==='step').length||1;
 const f=d.flight||{};
 return {steps,runMm:length(d)/steps,riseMm:d.heightMm/steps,widthMm:num(f.widthMm,1000),stringers:num(f.stringers,2),sides:num(f.sides,2),railHeightMm:num(f.railHeightMm,1050)};
}
function stairDimensions(input){
 const {steps,widthMm,stringers,sides,railHeightMm=1050}=input;
 if(sides&&(!Number.isFinite(railHeightMm)||railHeightMm<1||railHeightMm>30000))throw Error('Podaj wysokość poręczy od 1 do 30 000 mm.');
 const totals=input.totalRunMm!==undefined||input.totalRiseMm!==undefined;
 const L=totals?input.totalRunMm:input.runMm*steps,H=totals?input.totalRiseMm:input.riseMm*steps;
 if(!Number.isFinite(L)||!Number.isFinite(H))throw Error('Uzupełnij długość i wysokość biegu w mm.');
 const runMm=rnd(L,3)/steps,riseMm=rnd(H,3)/steps;
 if(!Number.isInteger(steps)||steps<1||steps>100||![runMm,riseMm,widthMm].every(v=>Number.isFinite(v)&&v>0)||widthMm<1||widthMm>30000||
   L<50||H<350||L>30000||H>30000||!Number.isInteger(stringers)||stringers<1||stringers>20||![0,1,2].includes(sides))
   throw Error('Sprawdź liczbę stopni (1–100), policzków (1–20) i wymiary. Cały bieg do 30 000 mm, wysokość od 350 mm.');
 return {steps,runMm,riseMm,widthMm,stringers,sides,L:rnd(L,3),H:rnd(H,3)};
}
function rebuildStairs(raw,input){
 const d=normalize(raw);
 if(d.productType!=='stairs'||d.segments.length!==1)throw Error('Przebudowa dotyczy jednego biegu prostego.');
 const {steps,runMm,riseMm,widthMm,stringers,sides,L,H}=stairDimensions(input);
 const old=d.objects.filter(o=>o.kind==='step').sort((a,b)=>a.xMm-b.xMm);
 const span=length(d),rise=d.heightMm;
 const others=d.objects.filter(o=>o.kind!=='step');
 if(others.length+steps>400)throw Error('Przekroczony limit elementów modelu.');
 const beam=others.find(o=>o.id===d.flight?.beamId&&o.kind==='beam')||others.find(o=>o.kind==='beam'&&o.xMm===0&&o.zMm===0&&Math.abs(o.spanMm-span)<.01&&Math.abs(o.riseMm-rise)<.01);
 if(!beam||beam.xMm!==0||beam.zMm!==0)throw Error('Brak belki głównej od początku do końca biegu. Sprawdź położenie policzka.');
 Object.assign(beam,{spanMm:L,riseMm:H});
 for(const o of others){
  if(o.kind==='support'&&o.xMm===span&&o.label==='Podpora górna'){o.xMm=L;o.zMm=H}
  if(o.xMm>L||(['beam','brace','panel'].includes(o.kind)&&o.xMm+o.spanMm>L+.01))throw Error('Element poza nowym biegiem. Najpierw przesuń '+(o.label||o.id)+'.');
 }
 if(d.extraProfiles.some(r=>!r.fullLength&&Math.max(r.fromMm,r.toMm)>L))throw Error('Skróć dodatkowy profil przed zmianą długości biegu.');
 d.segments[0].lengthMm=L;d.heightMm=H;
 d.objects=[...others,...Array.from({length:steps},(_,i)=>({...old[i],id:old[i]?.id||makeId(),kind:'step',label:'Stopień '+(i+1),xMm:L*i/steps,zMm:H*(i+1)/steps,spanMm:runMm,riseMm:0}))];
 d.flight={...d.flight,steps,runMm,riseMm,widthMm,stringers,sides,beamId:beam.id,railHeightMm:input.railHeightMm||d.flight?.railHeightMm||1050};
 return normalize(d);
}

return {panelBays,pairedSection,drawSpan,resizeLayout,offsetSelection,extraCuts,profileCuts,infillTop,addLowerRail,barLayout,eachBar,stairRails,infillNames,infillKey,applyItem,railPlan,arrangePosts,stairDimensions,rebuildStairs,stairParams,productView,sheetView,workshopPacket,drawingConflicts,MOUNT_PRESETS,insertMountPreset,makeBilateralPlates,setInfill,insertUndersideBracket,PRODUCT_TYPES,productPreset,base,normalize,rotate2,mountPoints2D,referencePoints,snapToReference,fabricationPlan,length,pathPoints,atStation,profileSection,extraProfileHeight,sceneFrom,summary,validate,bom,detailDims,toDXF,duplicateObjects,repeatObjects,transformObjects,esc,rnd};
});