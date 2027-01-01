/* SteelVision Detailer v11 - reusable geometry editor and fabrication drafts. */
(function(root){'use strict';const C=root.SVDetailCore;if(!C)throw Error('SVDetailCore required');
const NS='http://www.w3.org/2000/svg';let instance=0;
const kinds={post:'Słupek',plate:'Blaszka',under:'Wspornik od spodu',wall:'Mocowanie do ściany',support:'Podpora',beam:'Belka / rygiel',brace:'Stężenie',step:'Stopień',hinge:'Zawias',panel:'Panel / wypełnienie',note:'Adnotacja'};
const icon={post:'▥',plate:'▣',under:'⌞',wall:'◫',support:'┴',beam:'━',brace:'╱',step:'▰',hinge:'◉',panel:'▤',note:'✎'};
function uuid(){return 'd-'+Math.random().toString(36).slice(2,9)+'-'+Date.now().toString(36)}
function file(name,data,mime){let blob=new Blob([data],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500)}
const inp=(name,val,type='text',step=1)=>`<input data-edit="${C.esc(name)}" type="${type}" ${type==='number'?`step="${step}"`:''} value="${C.esc(val??'')}">`;
const field=(name,label,val,type='text',step=1)=>`<label><span>${label}</span>${inp(name,val,type,step)}</label>`;
const holePatternSelect=(val='auto')=>`<label><span>Układ otworów</span><select data-edit="holePattern">${[['auto','Automatyczny'],['line','Jeden rząd'],['grid','Dwa rzędy']].map(([id,t])=>`<option value="${id}" ${val===id?'selected':''}>${t}</option>`).join('')}</select></label>`;
const studioCSS=`
.svdoc{box-sizing:border-box;font:14px/1.4 Arial,sans-serif;color:#142f43;background:#fff;margin:16px auto;padding:24px;overflow-wrap:anywhere;print-color-adjust:exact;-webkit-print-color-adjust:exact}
.svdoc .svmast{display:flex;justify-content:space-between;align-items:baseline;color:#125577;font-size:12px;letter-spacing:1px;border-bottom:3px solid #154664;padding-bottom:7px;gap:12px}
.svdoc h2{margin:12px 0 3px;font-size:21px;font-weight:700;line-height:1.2;color:#153a55}
.svdoc .svmeta{font-size:13px;margin:6px 0 13px;color:#42596b}
.svdoc .svwarn{border-left:4px solid #af4a1c;background:#fff3e7;padding:8px 10px;font-size:12px;font-weight:bold;color:#80391e;margin:10px 0}
.svdoc .svblock{margin:8px 0 16px;break-inside:avoid}
.svdoc .svcap{font-size:14px;color:#144362;font-weight:bold;border-bottom:1px solid #98acba;padding:6px 0;break-after:avoid}
.svdoc .svlegend{font-size:12px;color:#39566c;margin:6px 0 10px}
.svdoc svg{width:100%;height:auto;max-height:107mm;display:block}
.svdoc table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px;font-variant-numeric:tabular-nums}
.svdoc td,.svdoc th{padding:5px 6px;border:1px solid #becdd6;text-align:left;overflow-wrap:anywhere;vertical-align:top}
.svdoc th{background:#e8f1f5;color:#16405b}.svdoc tr:nth-child(even){background:#f6f9fa}
.svdoc thead{display:table-header-group}.svdoc tr{break-inside:avoid}.svdoc .svfoot{font-size:11px;color:#85401f;border-top:1px solid #a85830;padding-top:7px;margin:14px 0 0;break-before:avoid}
.svdoc .svduo{display:grid;grid-template-columns:1fr 1fr;gap:5mm;align-items:start}
.svdoc .svduo svg{max-height:105mm}.svdoc .svduo td,.svdoc .svduo th{padding:4px}
.svdoc .svsmall{font-size:11px}
@media print{.svdoc{break-before:page;break-after:page;margin:0;padding:0}.svdoc:last-child{break-after:auto}.svdoc h2{font-size:17px}.svdoc .svmeta{font-size:11px}.svdoc table{font-size:10.8px}.svdoc .svland svg{max-height:90mm}.svdoc .svland .svcap{font-size:12px}.svdoc.svcompact svg{max-height:84mm}.svdoc.svcompact .svduo{display:block}.svdoc.svcompact .svduo td,.svdoc.svcompact .svduo th{padding:3px}.svdoc.svcompact .svduo svg{max-height:74mm}.svdoc .svblock{break-inside:avoid-page}}
@media screen and (max-width:760px){.svdoc .svduo{display:block}.svdoc{padding:10px;overflow:auto}.svdoc table{min-width:580px}}
`;
function sheetSVG(g,view){
  const E=C.esc;
  return '<svg viewBox="0 0 1000 410" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+E(view)+'">'+
   g.lines.map(([a,b,x,y,k])=>`<line x1="${a}" y1="${410-b}" x2="${x}" y2="${410-y}" stroke="${['#174969','#a34217','#869faf'][k]}" stroke-width="${[2.6,1.6,1][k]}"/>`).join('')+
   g.circles.map(([x,y,r])=>`<circle cx="${x}" cy="${410-y}" r="${r}" fill="none" stroke="#154362" stroke-width="1.7"/>`).join('')+
   g.texts.map(([x,y,t])=>`<text x="${x}" y="${410-y}" text-anchor="middle" fill="#8d3714" font-family="Arial" font-weight="bold" font-size="17">${E(t)}</text>`).join('')+'</svg>';
 };

function studioSheets(raw,opt={}){
 const E=C.esc,packet=C.workshopPacket(raw,opt.item),{d,p,tables,plates}=packet,parts=[];
 const conflict=opt.item?C.drawingConflicts(opt.item,d):[];
 const errors=p.warnings.filter(w=>w.level==='error');
 const warn=conflict.length||errors.length?'<div class="svwarn">WSTRZYMAJ WYKONANIE • '+E([...conflict,...errors.map(x=>x.message)].join(' / '))+'</div>':'';
 const table=(head,rows)=>'<table><thead><tr>'+head.map(x=>'<th>'+E(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+E(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const page=(name,body)=>parts.push({name,body});
 const block=(name,body,sub='')=>'<div class="svblock"><div class="svcap">'+E(name)+'</div>'+body+'<div class="svlegend">'+E(sub)+'</div></div>';
 const image=(view,plate)=>sheetSVG(C.sheetView(packet,view,plate),view);

 const info='Materiał '+d.material+' • wykończenie '+d.finish+' • wypełnienie '+d.panelType+(C.barLayout(d)?' • '+d.infillProfile:d.panelType==='Brak'?'':' • gr. '+d.panelThicknessMm+' mm');
 const rails=['railing','fence','screen','custom'].includes(d.productType)?' • góra '+d.topRail+' • dół '+d.bottomRail:'';
 const dims='L '+C.rnd(p.lengthMm,3)+' mm • H '+p.heightMm+' mm'+rails+(p.positions.length?' • słupki '+d.postProfile:'');
 const front=block('01   /   Rozwinięcie • '+dims,image('front'),'X od początku wzdłuż kolejnych odcinków. Z od poziomu 0 w górę. P oznacza oś słupka. Mocowania pokazano symbolicznie.');
 const plan=block('02   /   Rzut z góry • obrys osi',image('plan'),'S oznacza odcinek. Kąty bezwzględne, przeciwnie do ruchu wskazówek zegara od osi +X. Pełne wartości podano w tabelach.');
 page('Geometria   /   '+C.PRODUCT_TYPES[d.productType],'<div class="svmeta">'+E(info)+'</div>'+front);
 const pair=C.pairedSection(d);
 if(pair)page('Przekrój pionowy   /   Pochwyt i pierwszy rygiel',
   block('Układ profili • '+E(pair.r.label),image('pair'),'Przekrój poprzeczny prostopadle do biegu poziomego. Osie Z od poziomu 0, wymiary w mm. Widok bez skali. Pozostałe rygle w tabeli.'));
 const sections=tables.find(x=>x.title.startsWith('Odcinki'));
 const n=opt.compact?4:9;
 page('Plan i wymiary',plan+block('Odcinki • wszystkie wymiary w mm',table(sections.head,sections.rows.slice(0,n))));
 for(let i=n;i<sections.rows.length;i+=14)page('Odcinki • ciąg dalszy',table(sections.head,sections.rows.slice(i,i+14)));
 for(const t of tables){
  if(t.title.startsWith('Odcinki'))continue;
  const per=opt.compact?14:20;
  for(let i=0;i<t.rows.length;i+=per){
   const rows=t.rows.slice(i,i+per);
   page(t.title,'<div class="svlegend">'+(i+1)+'–'+(i+rows.length)+' / '+t.rows.length+' • mm • współrzędne dla 1 kompletu, ilości dla całego zamówienia</div>'+table(t.head,rows));
  }
 }
 for(const plate of plates){
  const m=plate.mount;
  const rows=m.holes.map((o,i)=>['H'+(i+1),o.x,C.rnd(m.heightMm-o.y,3),o.y,m.holeDiaMm]);
  const count=plate.uses.length*d.quantity;
  page(plate.mark+'   /   Blacha '+[m.widthMm,m.heightMm,m.plateThicknessMm].join(' × ')+' mm   /   '+count+' szt.',
   '<div class="svduo">'+block('Widok lokalny bez obrotu',image('plate',plate),'Punkt 0 w lewym dolnym rogu. X w prawo, Y do góry. Obrót i stronę odczytaj w zestawieniu M.')+
    block(rows.length?'Osie otworów w mm • '+rows.length+' × Ø'+m.holeDiaMm:'Bez otworów',rows.length?table(['Otwór','X od lewej','Y od dołu','Od góry','Ø'],rows):'','Od góry = wartość Y w edytorze.')+'</div>'+
    '<div class="svlegend">Zastosowanie • '+E(plate.uses.join(', '))+'</div>');
 }
 return parts.map(({name,body},i)=>`<section class="svdoc${opt.compact?' svcompact':''}"><div class="svmast"><b>B-CORE   /   STEELVISION</b><span>${E(opt.project||'STUDIO')}   •   ${i+1} / ${parts.length}</span></div><h2>${E(name)}</h2><div class="svmeta">${E(d.name)}   /   rew. ${E(d.revision)}   /   ${d.quantity} kpl.   /   mm   /   bez skali</div>${warn}${body}<div class="svfoot">ARKUSZ ROBOCZY   /   Nie pobieraj wymiarów ze skali. Przed wykonaniem sprawdź pomiar, luzy, naddatki, tolerancje, spoiny i kotwy. Wymagane zatwierdzenie projektanta.</div></section>`).join('');
}
function fabricationHTML(raw){
 const pages=studioSheets(raw);
 return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>${C.esc(raw.name)} · zestaw rysunków A3</title><style>@page{size:A3 landscape;margin:12mm;@bottom-right{content:counter(page) " / " counter(pages);font:10px Arial}}body{margin:0;background:#e8eef2;font:14px Arial}.toolbar{background:#173853;padding:13px;position:sticky;top:0;text-align:center}.toolbar button{font:inherit;color:#123952;border:none;padding:9px 18px;border-radius:4px;cursor:pointer}.svdoc{max-width:1220px;margin:16px auto}@media print{body{background:white}.toolbar{display:none}.svdoc{max-width:none}}${studioCSS}</style></head><body><div class="toolbar"><button onclick="window.print()">Drukuj / Zapisz PDF A3</button></div>${pages}</body></html>`;
}
const faceSelect=(val='front',kind='plate')=>{const opts=(kind==='wall'?[['left','Lewa ściana'],['right','Prawa ściana'],['front','Czoło'],['back','Tył']]:kind==='under'?[['underside','Spód balkonu'],['front','Czoło'],['back','Tył']]:[['front','Przód'],['back','Tył'],['left','Lewa'],['right','Prawa'],['underside','Spód']]).map(([v,t])=>`<option value="${v}" ${v===val?'selected':''}>${t}</option>`).join('');return `<label><span>Strona / powierzchnia</span><select data-edit="face">${opts}</select></label>`};
function geom(raw){const d=C.normalize(raw),L=C.length(d),hi=Math.max(d.heightMm+(d.flight?.sides?d.flight.railHeightMm:0),...d.objects.map(o=>o.zMm+(['beam','step','brace','panel'].includes(o.kind)?Math.max(0,o.riseMm):0)),...d.extraProfiles.map(p=>C.extraProfileHeight(d,p)+C.profileSection(p.profile).b/2)),lo=Math.min(-d.lowerExtensionMm,...d.objects.map(o=>o.kind==='under'||o.kind==='support'?o.zMm-o.dropMm:o.zMm+(['beam','step','brace'].includes(o.kind)?Math.min(0,o.riseMm):0)));const s=Math.min(.25,842/Math.max(L,350),344/Math.max(hi-lo,350)),sx=x=>55+x*s,sy=z=>435-(z-lo)*s;return {d,L,s,sx,sy};}
function drawingSvg(raw,selected='',view='front',selectedGroup=[],showPoints=false){
const {d,L,s,sx,sy}=geom(raw),E=C.esc,fmt=n=>C.rnd(n,3).toLocaleString('pl-PL'),h=d.heightMm,rail=C.profileSection(d.topRail).b,postW=C.profileSection(d.postProfile).a,railed=['railing','fence','screen','custom'].includes(d.productType);
let row=(label,val,x,y)=>`<text x="${x}" y="${y}" fill="#49647a" font-size="10">${E(label)}: <tspan fill="#183b55" font-weight="bold">${E(val)}</tspan></text>`;
let grid=Array.from({length:23},(_,i)=>`<line x1="${i*50}" y1="75" x2="${i*50}" y2="485" stroke="#edf2f6"/>`).join('')+Array.from({length:9},(_,i)=>`<line x1="0" y1="${75+i*50}" x2="1200" y2="${75+i*50}" stroke="#edf2f6"/>`).join('');
const title=`<rect width="1200" height="740" fill="white"/><rect x="16" y="16" width="1168" height="708" fill="none" stroke="#a2b5c3" stroke-width="1.6"/><rect x="16" y="16" width="1168" height="53" fill="#142d43"/><text x="34" y="49" fill="white" font-size="20" font-weight="750">STEELVISION · DETAILING</text><text x="1160" y="45" text-anchor="end" fill="#cbd9e4" font-size="12">RYSUNEK KONCEPCYJNY / WERYFIKACJA WYMAGANA</text>`;
let front=''; if(view==='front'||view==='sheet'){
front+=`<g id="sv-front" data-scale="${s}" data-x0="55" data-y0="435"><rect x="42" y="76" width="910" height="390" rx="4" fill="url(#papergrid)" stroke="#d2dfe8"/>${railed?`<g stroke="#758a96" fill="none" stroke-width="3"><line x1="${sx(0)}" y1="${sy(h)}" x2="${sx(L)}" y2="${sy(h)}"/><line x1="${sx(0)}" y1="${sy(h-rail)}" x2="${sx(L)}" y2="${sy(h-rail)}"/>${d.bottomRail!=='Brak'?`<line x1="${sx(0)}" y1="${sy(60)}" x2="${sx(L)}" y2="${sy(60)}"/>`:''}</g>`:""}`;
if(d.flight?.sides){
 const railing=C.stairRails(d,L);
 if(railing){
  const path='M'+sx(0)+' '+sy(railing.height)+'L'+sx(L)+' '+sy(h+railing.height)+
    railing.stations.map(([x,z])=>'M'+sx(x)+' '+sy(z)+'V'+sy(z+railing.height)).join('');
  front+='<path d="'+path+'" stroke="#597d8d" stroke-width="2.8" fill="none" pointer-events="none"><title>Poręcz – wysokość '+railing.height+' mm od linii biegu</title></path>';
 }
}
const positions=d.objects.filter(o=>o.kind==='post').slice().sort((a,b)=>a.xMm-b.xMm);const bars=C.barLayout(d);
if(bars){
 let paths='';
 C.eachBar(bars,(a,b,c,e)=>{paths+='M'+sx(a)+' '+sy(b)+'L'+sx(c)+' '+sy(e)});
 front+='<path d="'+paths+'" stroke="#7392a3" fill="none" stroke-width="'+Math.max(1,bars.thickness*s)+'" pointer-events="none"/>';
}else if(railed&&d.panelType!=='Brak'&&!d.objects.some(o=>o.kind==='panel')){for(let i=1;i<positions.length;i++){let a=positions[i-1].xMm,b=positions[i].xMm;if(b-a>postW*1.5)front+=`<rect x="${sx(a+postW/2)+1}" y="${sy(C.infillTop(d,a+postW/2,b-postW/2))}" width="${Math.max(.5,(b-a-postW)*s-2)}" height="${Math.max(0,C.infillTop(d,a+postW/2,b-postW/2)-60)*s}" fill="#d9e5eb" opacity=".52" stroke="#a9b9c3" stroke-width=".5"/>`;}}
for(const p of d.extraProfiles){
 const thickness=C.profileSection(p.profile).b,ht=Math.max(2,thickness*s);
 const shapes=C.extraCuts(d,p).map(v=>{
  const x=sx(v.x1),z=sy(v.z1)-ht/2,u=sx(v.x2),y=sy(v.z2)-ht/2;
  return '<path d="M'+x+' '+z+'L'+u+' '+y+'v'+ht+'L'+x+' '+(z+ht)+'Z" fill="#b37037" stroke="#75451f" stroke-width=".8"/>';
 }).join('');
 front+='<g data-extra-profile="'+E(p.id)+'" tabindex="0" role="button" aria-label="'+E(p.label)+'"><title>'+E(p.label)+' · '+E(p.profile)+' · prześwit '+p.gapMm+' mm</title>'+shapes+'</g>';
}

for(let o of d.objects){const x=sx(o.xMm),y=sy(o.zMm),sel=o.id===selected||selectedGroup.includes(o.id),stroke=sel?'#f08c37':'#187094',lw=sel?3:1.6;let shape='';if(o.kind==='post')shape=`<rect x="${x-postW*s/2}" y="${sy(h)}" width="${Math.max(3,postW*s)}" height="${h*s}" fill="#7292a6" stroke="${stroke}" stroke-width="${lw}"/>`;
if(['plate','wall','under'].includes(o.kind)){let dt=C.detailDims(o),w=Math.max(9,dt.w*s),hh=Math.max(7,dt.h*s),xx=x-w/2,yy=y-hh/2;shape=`<g transform="rotate(${-o.rotationDeg||0} ${x} ${y})"><rect x="${xx}" y="${yy}" width="${w}" height="${hh}" fill="${o.kind==='wall'?'#9b5947':o.kind==='under'?'#2b766d':'#166789'}" stroke="${stroke}" stroke-width="${lw}" rx="1"/>`+dt.holes.map(e=>`<circle cx="${xx+w*e.x/dt.w}" cy="${yy+hh*e.y/dt.h}" r="${Math.max(1.5,dt.dia*s/2)}" fill="white" stroke="#0b3e58" stroke-width="1"/>`).join('')+`</g>`;if(o.kind==='under')shape+=`<path d="M${x} ${sy(o.zMm)} L${x} ${sy(o.zMm-o.dropMm)} l${o.projectionMm*s*.12} 0" fill="none" stroke="${stroke}" stroke-width="3"/>`;if(o.kind==='wall')shape+=`<path d="M${x} ${y-13}v-18m-5 6h10" fill="none" stroke="${stroke}" stroke-width="2"/>`;}
if(sel&&['plate','wall','under','hinge'].includes(o.kind))shape+=`<g class="sv-rotate-handle" data-rotate-object="${E(o.id)}"><line x1="${x}" y1="${y}" x2="${x}" y2="${y-29}" stroke="#b87b3e" stroke-width="1.5" stroke-dasharray="3 3" pointer-events="none"/><circle cx="${x}" cy="${y-29}" r="8" fill="#f6a340" stroke="#74421f" stroke-width="1.5"/><path d="M${x-4} ${y-29}a4 4 0 1 0 7 0" fill="none" stroke="#fff" stroke-width="1.3" pointer-events="none"/></g>`;
if(o.kind==='support')shape=`<path d="M${x} ${sy(o.zMm)} V${sy(o.zMm-o.dropMm)} M${x-8} ${sy(o.zMm-o.dropMm)}h16" stroke="${stroke}" stroke-width="3"/>`;
if(o.kind==='note')shape=`<g><circle cx="${x}" cy="${y}" r="10" fill="#f7d29f" stroke="${stroke}"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="12" fill="#59370d">i</text></g>`;
if(['beam','brace','step'].includes(o.kind)){const ex=sx(Math.min(L,o.xMm+(o.spanMm||750))),ey=sy(o.zMm+(o.riseMm||0));shape=`<path d="M${x} ${y}L${ex} ${ey}" fill="none" stroke="${sel?'#d27831':o.kind==='brace'?'#6f889d':'#315d79'}" stroke-width="${o.kind==='beam'?5:3}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="5" fill="${stroke}"/><circle cx="${ex}" cy="${ey}" r="5" fill="${stroke}"/>`;}
if(o.kind==='panel'&&d.panelType!=='Brak'){const width=Math.max(10,Math.min(L-o.xMm,o.spanMm||600)*s),ht=Math.max(9,Math.abs(o.riseMm||300)*s);shape=`<rect x="${x}" y="${y-ht}" width="${width}" height="${ht}" fill="#c9dae5" fill-opacity=".62" stroke="${stroke}" stroke-dasharray="5 3" stroke-width="${lw}"/>`;}
if(o.kind==='hinge')shape=`<g><circle cx="${x}" cy="${y}" r="7" fill="#ebc898" stroke="${stroke}" stroke-width="${lw}"/><circle cx="${x}" cy="${y}" r="3" fill="#174d6e"/></g>`;
front+=`<g data-object-id="${E(o.id)}" tabindex="0" aria-label="${E(kinds[o.kind]+' '+(o.label||''))}"><title>${E((o.label||kinds[o.kind])+': X '+C.rnd(o.xMm,3)+' mm, Z '+C.rnd(o.zMm,3)+' mm, '+(o.face||'front'))}</title>${shape}</g>`;}
if(showPoints){const pts=C.referencePoints(d);front+=`<g class="sv-helpers">${pts.map(pt=>`<g data-helper="1" data-helper-x="${pt.xMm}" data-helper-z="${pt.zMm}" tabindex="0" aria-label="${E(pt.label)}"><title>${E(pt.label)}: X ${pt.xMm}, Z ${pt.zMm} mm · kliknij, aby wstawić element</title><circle cx="${sx(pt.xMm)}" cy="${sy(pt.zMm)}" r="4" fill="white" stroke="#cc7d35" stroke-width="1.4"/><path d="M${sx(pt.xMm)-7} ${sy(pt.zMm)}h14M${sx(pt.xMm)} ${sy(pt.zMm)-7}v14" stroke="#cd9a55" stroke-width=".8" pointer-events="none"/></g>`).join('')}</g>`;}
const bottom=474,from=sx(0),to=sx(L);front+=`<g stroke="#b15a40" stroke-width="1" fill="none"><line x1="${from}" y1="${bottom}" x2="${to}" y2="${bottom}"/><path d="M${from} ${bottom-5}v10M${to} ${bottom-5}v10"/></g><text x="${(from+to)/2}" y="${bottom-8}" text-anchor="middle" font-size="12" font-weight="750" fill="#a34731">${fmt(L)} mm · ROZWINIĘCIE</text>`;
front+=`<g stroke="#b15a40" stroke-width="1" fill="none"><line x1="${sx(L)+20}" y1="${sy(0)}" x2="${sx(L)+20}" y2="${sy(h)}"/><path d="M${sx(L)+15} ${sy(0)}h10M${sx(L)+15} ${sy(h)}h10"/></g><text x="${sx(L)+36}" y="${sy(h/2)}" fill="#a34731" font-size="11">${fmt(h)} mm</text></g>`;
}
let plan=''; {const pts=C.pathPoints(d),xs=pts.map(x=>x[0]),ys=pts.map(x=>x[1]),maxx=Math.max(...xs),minx=Math.min(...xs),maxy=Math.max(...ys),miny=Math.min(...ys),spanx=Math.max(1,maxx-minx),spany=Math.max(1,maxy-miny);const ps=Math.min(170/spanx,104/spany);const px=x=>1058+(x-minx-spanx/2)*ps,py=y=>555-(y-miny-spany/2)*ps;plan=`<rect x="951" y="430" width="216" height="205" fill="#f7fafc" stroke="#cfdee8" rx="6"/><text x="964" y="449" fill="#3a5e77" font-size="11" font-weight="700">RZUT Z GÓRY · PLAN</text><path d="${pts.map((p,i)=>(i?'L':'M')+px(p[0])+' '+py(p[1])).join(' ')}" fill="none" stroke="#135979" stroke-width="4" stroke-linejoin="round"/>`;for(let o of d.objects.filter(x=>['under','wall','plate'].includes(x.kind))){let xy=C.atStation(d,o.xMm);plan+=`<circle cx="${px(xy[0])}" cy="${py(xy[1])}" r="${o.id===selected?6:3.2}" fill="${o.id===selected?'#ed8b31':'#bb7034'}"/><path d="M${px(xy[0])} ${py(xy[1])}l${Math.sin((o.yawDeg||0)*Math.PI/180)*15} ${-Math.cos((o.yawDeg||0)*Math.PI/180)*15}" stroke="#a05f39" stroke-width="1.5"/>`;}plan+=`<text x="962" y="620" fill="#557589" font-size="10">Kąty odcinków edytowalne · mm</text>`;}
const selectedObj=d.objects.find(x=>x.id===selected)||d.objects.find(x=>['plate','under','wall'].includes(x.kind));let det='';if(selectedObj&&['plate','wall','under'].includes(selectedObj.kind)){let dt=C.detailDims(selectedObj),sc=Math.min(170/dt.w,65/dt.h,3),x0=972,y0=197,w=dt.w*sc,hh=dt.h*sc;det=`<rect x="949" y="83" width="219" height="316" rx="6" fill="#f8fbfd" stroke="#cbdce7"/><text x="964" y="106" font-size="11" font-weight="750" fill="#31556f">DETAL MOCOWANIA</text><text x="964" y="124" font-size="10" fill="#678092">${E(selectedObj.label||kinds[selectedObj.kind])}</text><rect x="${x0+(179-w)/2}" y="${y0}" width="${w}" height="${hh}" fill="#1e6e91" stroke="#0f3f5a" stroke-width="2"/>`+dt.holes.map(ho=>`<circle cx="${x0+(179-w)/2+ho.x*sc}" cy="${y0+ho.y*sc}" r="${dt.dia*sc/2}" fill="white" stroke="#153b57" stroke-width="1.5"/>`).join('')+`<text x="959" y="285" font-size="11" fill="#1c465f">${dt.w} × ${dt.h} mm</text><text x="959" y="303" font-size="11" fill="#1c465f">${dt.holeCount} × Ø${dt.dia} mm</text><text x="959" y="322" font-size="10" fill="#6c8595">Układ otworów: ${dt.pattern}</text>`+(selectedObj.kind==='under'?`<text x="959" y="345" font-size="10" fill="#6c8595">Wysięg: ${selectedObj.projectionMm} mm · opad: ${selectedObj.dropMm} mm</text>`:'')+`<text x="959" y="367" font-size="10" fill="#a54e3d">Obrót ${selectedObj.rotationDeg||0}° / azymut ${selectedObj.yawDeg||0}°</text><text x="959" y="385" font-size="10" fill="#a54e3d">Kotwy / spoiny: do zatwierdzenia</text>`;}else det=`<rect x="949" y="83" width="219" height="316" rx="6" fill="#f8fbfd" stroke="#cbdce7"/><text x="964" y="107" font-size="12" fill="#496e86">Zaznacz mocowanie</text><text x="964" y="128" font-size="10" fill="#6d8595">aby zobaczyć detal blaszek</text>`;
let extra='';if(view==='plan'){let coords=C.pathPoints(d),xs=coords.map(x=>x[0]),ys=coords.map(x=>x[1]),minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys),ps=Math.min(780/Math.max(1,maxx-minx),350/Math.max(1,maxy-miny));const xx=x=>70+(x-minx)*ps,yy=y=>305-(y-(miny+maxy)/2)*ps;extra=`<rect x="42" y="90" width="890" height="435" fill="#fafcfd" stroke="#d3e0e8"/><path d="${coords.map((p,i)=>(i?'L':'M')+xx(p[0])+' '+yy(p[1])).join(' ')}" fill="none" stroke="#2a6485" stroke-width="8" stroke-linecap="round"/>`+d.segments.map((g,i)=>{let a=coords[i],b=coords[i+1];return `<text x="${(xx(a[0])+xx(b[0]))/2}" y="${(yy(a[1])+yy(b[1]))/2-13}" font-size="13" font-weight="650" fill="#944a30" text-anchor="middle">${g.lengthMm} mm / ${g.angleDeg}°</text>`}).join('');}
if(d.flight&&(view==='plan'||view==='sheet')){
 const g=C.sheetView(C.workshopPacket(d),'plan');
 const svg=sheetSVG(g,'Rzut schodów').replace(/^<svg[^>]*>/,'').replace('</svg>','');
 if(view==='plan')extra='<g transform="translate(48 130) scale(.87)">'+svg+'</g>';
 else plan='<g transform="translate(952 469) scale(.211)">'+svg+'</g>';
}
if(view==='bom'){extra=`<rect x="40" y="88" width="890" height="460" fill="white" stroke="#d5e0e7"/><text x="62" y="120" font-size="18" font-weight="700" fill="#1b435d">ZESTAWIENIE ELEMENTÓW (BOM)</text>`+C.bom(d).slice(0,15).map((b,i)=>`<text x="65" y="${165+i*23}" font-size="12" fill="#27465b">${E(b.name.slice(0,75))} — ${b.qty} ${b.unit} ${b.lengthMm?'/ '+b.lengthMm+' mm':''}</text>`).join('');}
if(view==='detail'){
 const o=selectedObj;
 if(o&&['plate','wall','under'].includes(o.kind)){
  const dt=C.detailDims(o),ss=Math.min(450/dt.w,115/dt.h,7),ww=dt.w*ss,hh=dt.h*ss,x0=220,y0=246;
  const rect=`<rect x="${x0}" y="${y0}" width="${ww}" height="${hh}" fill="#276f93" stroke="#16455c" stroke-width="2"/>`;
  const holes=dt.holes.map(ho=>`<circle cx="${x0+ho.x*ss}" cy="${y0+ho.y*ss}" r="${Math.max(2,dt.dia*ss/2)}" fill="#fff" stroke="#153b56" stroke-width="2"/>`).join('');
  extra=`<rect x="48" y="84" width="870" height="522" rx="8" fill="#f9fbfc" stroke="#cbdce6"/>`+
    `<text x="82" y="121" fill="#193e56" font-size="19" font-weight="750">${E('DETAL '+(o.label||kinds[o.kind]).toUpperCase())}</text>`+
    `<text x="82" y="153" fill="#667f91" font-size="12">Widok blachy · wymiarowanie w mm · otwory poglądowe</text>`+rect+holes+
    `<path d="M${x0} ${y0+hh+35}v-9M${x0+ww} ${y0+hh+35}v-9M${x0} ${y0+hh+30}h${ww}" stroke="#b35a38" fill="none" stroke-width="1.3"/>`+
    `<text x="${x0+ww/2}" y="${y0+hh+51}" text-anchor="middle" fill="#a34e31" font-size="17" font-weight="750">${dt.w} mm</text>`+
    `<path d="M${x0+ww+23} ${y0}h-8M${x0+ww+23} ${y0+hh}h-8M${x0+ww+18} ${y0}v${hh}" stroke="#b35a38" fill="none" stroke-width="1.3"/>`+
    `<text x="${x0+ww+31}" y="${y0+hh/2}" fill="#a34e31" font-size="16">${dt.h} mm</text>`+
    `<text x="82" y="${Math.min(530,y0+hh+90)}" fill="#294e66" font-size="15">Otwory: ${dt.holeCount} × Ø${dt.dia} mm</text>`+
    `<text x="82" y="${Math.min(552,y0+hh+117)}" fill="#577589" font-size="12">Osi otworów X/Y: ${dt.holes.slice(0,6).map(p=>p.x+'/'+p.y).join('; ')} mm</text>`+
    (o.kind==='under'?`<g><text x="82" y="557" fill="#294e66" font-size="13">Wspornik: wysięg ${o.projectionMm} mm · opad ${o.dropMm} mm</text><path d="M690 400v120h${Math.min(150,o.projectionMm*.32)}" fill="none" stroke="#236a8c" stroke-width="6" stroke-linecap="square"/></g>`:'')+
    `<text x="82" y="589" fill="#9c4d39" font-size="11">Kotwienie, rozstaw do krawędzi, spoiny i gatunek blachy wymagają weryfikacji.</text>`;
 }else extra=`<rect x="48" y="84" width="870" height="522" fill="#f9fbfc" stroke="#cbdce6"/><text x="82" y="145" fill="#40637b" font-size="22">Zaznacz blachę lub wspornik, aby wyświetlić detal.</text>`;
}
// Keep sheet metadata out of the zoomable drawing area.
if(view!=='sheet'){
 const box=view==='front'?'20 82 '+Math.max(410,Math.min(945,Math.ceil(sx(L)+95)))+' 442':'35 78 900 540';
 return '<svg xmlns="'+NS+'" viewBox="'+box+'" role="img" aria-label="Rysunek: '+E(d.name)+'"><defs><pattern id="papergrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#e4ebf0" stroke-width=".7"/></pattern></defs>'+(view==='front'?front:extra)+'</svg>';
}
return `<svg xmlns="${NS}" viewBox="${view==='sheet'?'0 0 1200 740':view==='front'?'20 90 945 440':'35 78 900 540'}" role="img" aria-label="Rysunek: ${E(d.name)}">${title}<defs><pattern id="papergrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#e4ebf0" stroke-width=".7"/></pattern></defs><text x="40" y="97" fill="#365976" font-size="11" font-weight="750">${E(view==='front'||view==='sheet'?'ELEWACJA ROZWINIĘTA · MOCOWANIA PRZESUWALNE':view==='plan'?'RZUT Z GÓRY · ODCINKI I KĄTY':view==='bom'?'LISTA MATERIAŁÓW': 'SZCZEGÓŁ MOCOWANIA')}</text>${view==='front'||view==='sheet'?front:extra}${view==='sheet'?det+plan:''}<rect x="17" y="640" width="1166" height="82" fill="#f4f7f9" stroke="#b0c4d1"/>${row('Projekt',d.name,30,661)}${row('Materiał',d.material,30,681)}${row('Powłoka',d.finish,30,701)}${row('Profil góra/dół',d.topRail+' / '+d.bottomRail,550,662)}${row('Słupki',d.postProfile,550,682)}${row('Sztuk / rewizja',d.quantity+' / '+d.revision,550,702)}<text x="1162" y="699" text-anchor="end" font-size="10" fill="#9d4c38">NIE ZWALNIA DO PRODUKCJI</text></svg>`;}

const mountKind=o=>o&&['plate','under','wall','hinge'].includes(o.kind);
const mountTargetLabels={profile:'Profil / słupek',wall:'Ściana',slab:'Płyta balkonowa',floor:'Posadzka / fundament',custom:'Własne podłoże'};
function mountDetailHTML(d,o){
 if(!o||!mountKind(o))return '';
 const E=C.esc,dt=C.detailDims(o),s=Math.min(3,620/Math.max(40,dt.w),265/Math.max(40,dt.h));
 const left=100+(620-dt.w*s)/2,top=76+(265-dt.h*s)/2,w=dt.w*s,h=dt.h*s;
 const holes=dt.holes.map((p,i)=>`<circle data-hole-grip="${i}" cx="${left+p.x*s}" cy="${top+p.y*s}" r="${Math.max(7,dt.dia*s/2)}" class="sv-hole-grip"><title>Przeciągnij otwór ${i+1}</title></circle><text x="${left+p.x*s+10}" y="${top+p.y*s-9}" font-size="11" fill="#6c4d2b">H${i+1}</text>`).join('');
 const options=(value,choices)=>choices.map(([v,t])=>`<option value="${v}" ${value===v?'selected':''}>${t}</option>`).join('');
 const coords=dt.holes.map((p,i)=>`<tr><td>${i+1}</td><td><input aria-label="Otwór ${i+1} X" data-detail-hole="${i}" data-axis="x" type="number" step="0.5" min="0" max="${dt.w}" value="${p.x}"></td><td><input aria-label="Otwór ${i+1} Y od góry" data-detail-hole="${i}" data-axis="y" type="number" step="0.5" min="0" max="${dt.h}" value="${p.y}"></td><td>${dt.dia} mm</td><td><button type="button" data-action="remove-detail-hole" data-hole="${i}" title="Usuń otwór">×</button></td></tr>`).join('');
 const sideLabel=o.assemblySide!=='single'?` / para: ${o.assemblySide}`:'';
 return `<div class="sv-detail-modal" role="dialog" aria-modal="true" aria-label="Edytor detalu mocowania"><div class="sv-detail-shell"><header class="sv-detail-header"><div><h3>Detal blaszki i mocowania <small>${E(d.productType)}${E(sideLabel)}</small></h3><span>${E(o.label||o.id)} · pozycja X ${o.xMm} / Z ${o.zMm} mm</span></div><div class="sv-detail-actions"><button type="button" data-action="make-plate-pair" title="Dwie blaszki po obu stronach profilu">⇔ Blaszki L/P</button><button type="button" data-action="duplicate" title="Kopiuj wybrany detal">⧉ Kopia</button><button type="button" class="primary" data-action="close-detail">✓ Wróć do projektu</button></div></header><div class="sv-detail-layout"><div class="sv-detail-paper"><div class="sv-detail-paper-title">Płaszczyzna blaszki · widok przed obrotem montażowym · wszystkie wymiary w mm</div><svg class="sv-detail-plate-svg" viewBox="0 0 840 440" xmlns="http://www.w3.org/2000/svg" aria-label="Edytowalny detal blaszki z otworami"><rect x="${left}" y="${top}" width="${w}" height="${h}" fill="#dbe9f2" stroke="#214962" stroke-width="2.5"/>${holes}<path d="M${left} ${top+h+27}v-13 M${left+w} ${top+h+27}v-13 M${left} ${top+h+20}H${left+w}" stroke="#bf7341" stroke-width="1.5" fill="none"/><text x="${left+w/2}" y="${top+h+41}" text-anchor="middle" font-size="17" fill="#8e4f2b">${Math.round(dt.w*10)/10}</text><path d="M${left+w+28} ${top}h-14 M${left+w+28} ${top+h}h-14 M${left+w+22} ${top}V${top+h}" stroke="#bf7341" stroke-width="1.5" fill="none"/><text x="${left+w+40}" y="${top+h/2}" font-size="17" fill="#8e4f2b">${Math.round(dt.h*10)/10}</text><text x="${left}" y="${top-15}" font-size="12" fill="#506577">Oś X → / Y ↓ · uchwyć otwór, by go przesunąć</text></svg><p class="sv-detail-hint">Otwory można przeciągać myszą lub wpisać współrzędne z dokładnością 0,5 mm. Geometria aktualizuje rzut, model 3D, DXF i dokumentację A3.</p><table class="sv-detail-hole-table"><thead><tr><th>#</th><th>X od lewej</th><th>Y od góry</th><th>Średnica</th><th></th></tr></thead><tbody>${coords}</tbody></table><div class="sv-detail-actions"><button type="button" data-action="manual-holes">✎ Edytuj osie ręcznie</button><button type="button" data-action="add-detail-hole">＋ Otwór</button><button type="button" data-action="auto-holes">↺ Rozmieść automatycznie</button></div></div><aside class="sv-detail-properties"><h4>1 · Gabaryty blaszki</h4><div class="sv-fields">${field('plateWidthMm','Szerokość W (mm)',o.plateWidthMm,'number')}${field('plateHeightMm','Wysokość H (mm)',o.plateHeightMm,'number')}${field('plateThicknessMm','Grubość t (mm)',o.plateThicknessMm,'number')}${field('holeDiaMm','Otwory Ø (mm)',o.holeDiaMm,'number')}</div><h4>2 · Montaż i orientacja</h4><div class="sv-fields"><label><span>Do czego mocujesz?</span><select data-detail-prop="mountTo">${options(o.mountTo,Object.entries(mountTargetLabels))}</select></label>${faceSelect(o.face,o.kind).replace('data-edit="face"','data-detail-prop="face"')}${field('xMm','Położenie X (mm)',o.xMm,'number')}${field('zMm','Położenie Z (mm)',o.zMm,'number')}${field('sideOffsetMm','Odsunięcie od osi profilu (mm)',o.sideOffsetMm,'number')}${field('rotationDeg','Obrót blaszki (°)',o.rotationDeg,'number')}${field('yawDeg','Kierunek wspornika (°)',o.yawDeg,'number')}</div><h4>3 · Otwory / połączenie</h4><div class="sv-fields">${field('holeCount','Otwory (liczba)',o.holeCount,'number')}${holePatternSelect(o.holePattern).replace('data-edit="holePattern"','data-detail-prop="holePattern"')}${field('holeEdgeMm','Margines od krawędzi (mm)',o.holeEdgeMm,'number')}${field('projectionMm','Wysięg wspornika (mm)',o.projectionMm,'number')}${field('dropMm','Opad wspornika (mm)',o.dropMm,'number')}</div><p class="sv-detail-hint">Blaszki parowane mają osobne strony i mogą mieć niezależne otwory. Stal, kotwy, nośność i spoiny wymagają weryfikacji inżynierskiej.</p></aside></div></div></div>`;
}
function mount(host,options={}){if(typeof host==='string')host=document.querySelector(host);if(!host)throw Error('Detailer mount host missing');host.innerHTML='';const ref={model:C.normalize(options.initial||C.base()),selected:'',view:'front',zoom:100,expanded:false,showAdvanced:false,showPoints:false,snapToPoints:false,helperKind:'under',panelOpen:new Set(['geometry','objects','selection']),detailOpen:false,detailScroll:0,detailDrag:null,hist:[],future:[],drag:null,rotationDrag:null,sceneDrag:null,cam:{yaw:.7,pitch:.53,zoom:1},expanded3d:false,selection:new Set(),clipboard:[],ignoreClick:false,id:++instance,silent:false};let wrap=document.createElement('div');wrap.id='sv-detailer';wrap.tabIndex=0;host.appendChild(wrap);
const change=(save=true)=>{ref.model=C.normalize(ref.model);ref.selection=new Set([...ref.selection].filter(id=>ref.model.objects.some(o=>o.id===id)));if(ref.selected&&!ref.model.objects.some(o=>o.id===ref.selected))ref.selected=[...ref.selection].at(-1)||'';if(save&&typeof options.onChange==='function')options.onChange(C.normalize(ref.model));render();};
const selectedIds=()=>ref.selection.size?[...ref.selection]:(ref.selected?[ref.selected]:[]);
const pick=(id,multi=false)=>{if(!multi){ref.selection=new Set([id]);ref.selected=id;return;}if(ref.selection.has(id)){ref.selection.delete(id);if(ref.selected===id)ref.selected=[...ref.selection].at(-1)||'';}else{ref.selection.add(id);ref.selected=id;}};
const snapshot=()=>{ref.hist.push(JSON.stringify(ref.model));if(ref.hist.length>80)ref.hist.shift();ref.future=[];};
const editModel=(fn)=>{snapshot();fn(ref.model);change();};
const list=()=>ref.model.objects.map(o=>`<button type="button" data-pick="${C.esc(o.id)}" class="${ref.selection.has(o.id)||o.id===ref.selected?'selected':''}"><span>${icon[o.kind]||'•'} ${C.esc(o.label||kinds[o.kind])}</span><span class="sv-dim">${Math.round(o.xMm)} mm</span></button>`).join('');
function pane(view,title,main=false){const focus=ref.view===view&&ref.expanded,scale=main?ref.zoom:100;return `<section class="sv-viewpanel ${main?'sv-mainpanel':''} ${focus?'sv-maximized':''}" data-pane="${view}"><div class="sv-panehead"><b>${title}</b><div class="sv-paneactions">${main?`<button type="button" data-zoom="out" title="Pomniejsz">−</button><span class="sv-zoomlabel">${ref.zoom}%</span><button type="button" data-zoom="in" title="Powiększ">+</button><button type="button" data-zoom="fit">Dopasuj</button>`:''}<button type="button" data-maximize="${view}" aria-label="${focus?'Zamknij powiększenie':'Powiększ widok'}">${focus?'✕ Zamknij':'⛶ Powiększ'}</button></div></div><div class="sv-paper"><div class="sv-paperinner" style="width:${scale}%;min-width:100%">${drawingSvg(ref.model,ref.selected,view,[...ref.selection],main&&ref.showPoints)}</div></div></section>`}

function drawPreview3D(){
 const canvas=wrap.querySelector('[data-sv-3d]');if(!canvas||!canvas.clientWidth)return;
 const w=Math.max(240,canvas.clientWidth||500),h=Math.max(220,canvas.clientHeight||430),dpr=Math.min(2,window.devicePixelRatio||1);
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 const ctx=canvas.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.fillStyle='#f7fafc';ctx.fillRect(0,0,w,h);
 const scene=C.sceneFrom(ref.model),pts=[];
 scene.lines.forEach(l=>pts.push(l.a,l.b));scene.panels.forEach(p=>pts.push(p.a,p.b,[p.a[0],p.a[1],p.a[2]+p.h],[p.b[0],p.b[1],p.b[2]+p.h]));scene.plates.forEach(p=>pts.push(p.p));scene.anchors.forEach(a=>pts.push(a.p));
 if(!pts.length)return;const bounds=[0,1,2].map(k=>[Math.min(...pts.map(p=>p[k])),Math.max(...pts.map(p=>p[k]))]),center=bounds.map(v=>(v[0]+v[1])/2);
 const yaw=ref.cam.yaw,pitch=ref.cam.pitch;
 const project3=p=>{const x=p[0]-center[0],y=p[1]-center[1],z=p[2]-center[2];const u=x*Math.cos(yaw)-y*Math.sin(yaw),v=x*Math.sin(yaw)+y*Math.cos(yaw);return [u,z*Math.cos(pitch)-v*Math.sin(pitch),v*Math.cos(pitch)+z*Math.sin(pitch)];};
 const rotated=pts.map(project3),spanX=Math.max(.25,Math.max(...rotated.map(p=>p[0]))-Math.min(...rotated.map(p=>p[0]))),spanY=Math.max(.25,Math.max(...rotated.map(p=>p[1]))-Math.min(...rotated.map(p=>p[1])));
 const fit=Math.min((w-48)/spanX,(h-66)/spanY)*ref.cam.zoom;
 const screen=p=>{const r=project3(p);return [w/2+r[0]*fit,h/2-r[1]*fit,r[2]];};
 // Panels first, then fixing plates and 3D metal profiles: all from sceneFrom().
 scene.panels.forEach(p=>{const points=[p.a,p.b,[p.b[0],p.b[1],p.b[2]+p.h],[p.a[0],p.a[1],p.a[2]+p.h]].map(screen);ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);points.slice(1).forEach(pt=>ctx.lineTo(pt[0],pt[1]));ctx.closePath();ctx.fillStyle='rgba(80,144,176,.23)';ctx.strokeStyle='#7898aa';ctx.fill();ctx.stroke();});
 scene.plates.forEach(pl=>{const axisU=pl.uAxis||pl.tangent||[1,0,0],axisV=pl.vAxis||(pl.orientation==='vertical'?[0,0,1]:pl.normal||[0,1,0]);const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([a,b])=>[pl.p[0]+a*pl.w*axisU[0]+b*pl.d*axisV[0],pl.p[1]+a*pl.w*axisU[1]+b*pl.d*axisV[1],pl.p[2]+a*pl.w*axisU[2]+b*pl.d*axisV[2]]).map(screen);ctx.fillStyle=pl.surface==='underside'?'rgba(130,99,161,.80)':'rgba(182,116,59,.81)';ctx.strokeStyle='#684e36';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(corners[0][0],corners[0][1]);corners.slice(1).forEach(v=>ctx.lineTo(v[0],v[1]));ctx.closePath();ctx.fill();ctx.stroke();});
 scene.lines.map(l=>({l,z:(screen(l.a)[2]+screen(l.b)[2])/2})).sort((a,b)=>a.z-b.z).forEach(({l})=>{const a=screen(l.a),b=screen(l.b);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=l.kind==='accent'?'#b27940':l.kind==='post'?'#466e86':l.kind==='infill'?'#8fa5b2':'#587f95';ctx.lineWidth=l.kind==='post'?5:l.kind==='accent'?5:3;ctx.lineCap='round';ctx.stroke();});
 scene.anchors.forEach(a=>{const p=screen(a.p),q=screen([a.p[0]+(a.vec?.[0]||0),a.p[1]+(a.vec?.[1]||0),a.p[2]+(a.vec?.[2]||0)]);ctx.strokeStyle='#bf8050';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();});
 ctx.fillStyle='#4c6b7f';ctx.font='12px Segoe UI,Arial,sans-serif';ctx.fillText('3D · ten sam model co szkic',15,22);
 ctx.font='10px Segoe UI,Arial,sans-serif';ctx.fillStyle='#7790a2';ctx.fillText('Przeciągnij, aby obracać · kółko, aby przybliżyć',15,h-13);
}
// Values typed here are a draft until the next apply, save, print or export.
// Retain only edited fields so unrelated edits in the inspector are preserved.
let draft={},totals=false;
const dirty=()=>Object.keys(draft).length>0;
const hasWing=()=>Object.hasOwn(draft,'returnMm')||Object.hasOwn(draft,'turn');
const clearDraft=()=>{draft={}};
const quickField=k=>wrap.querySelector('[data-quick="'+k+'"]');
function quickGeometry(d){
 const f=(key,label,value,step='any')=>'<label><span>'+label+'</span><input data-quick="'+key+'" type="number" inputmode="'+(step===1?'numeric':'decimal')+'" step="'+step+'" min="0" value="'+C.esc(draft[key]??C.rnd(value,6))+'"></label>';
 const b=(action,text,on=false)=>'<button type="button" data-action="'+action+'"'+(on?' aria-pressed="true"':'')+'>'+text+'</button>';
 const pick=(key,label,value,choices)=>'<label><span>'+label+'</span><select data-quick="'+key+'">'+choices.map(([v,name])=>'<option value="'+v+'" '+(String(draft[key]??value)===String(v)?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
 const group=buttons=>'<div class="sv10-choices">'+buttons+'</div>';
 let body='';
 if(d.productType==='stairs'){
  const t=C.stairParams(d);
  body=group(b('quick-step','Stopień',!totals)+b('quick-total','Cały bieg',totals))+
   (totals?f('totalRiseMm','Wysokość H [mm]',d.heightMm)+f('totalRunMm','Rzut poziomy L [mm]',C.length(d)):
    f('riseMm','Wys. stopnia [mm]',t.riseMm)+f('runMm','Głębokość [mm]',t.runMm))+
   f('steps','Liczba stopni',t.steps,1)+f('widthMm','Szer. biegu [mm]',t.widthMm)+f('stringers','Policzki [szt.]',t.stringers,1)+
   pick('sides','Poręcze',t.sides,[[0,'Brak'],[1,'Jedna strona'],[2,'Obie strony']])+
   f('railHeightMm','Wys. poręczy [mm]',t.railHeightMm)+
   '<small>Jeden prosty bieg bez podestu. Liczba stopnic i podstopnic jest taka sama. Przeliczenie wyrówna wszystkie stopnie. Wysokość poręczy liczona od linii biegu.</small>'+
   '<div data-variants></div>'+b('quick-flight','Przelicz i ustaw bieg');
 }else if(layoutType(d)){
  body=f('layoutL',d.productType==='gate'?'Światło [mm]':'Długość [mm]',C.length(d))+f('layoutH','Wysokość [mm]',d.heightMm)+
   '<div data-variants></div>'+b('quick-scale','Dopasuj rozmieszczenie')+
   '<small>Zmienia rozstaw i długości w elewacji. Zachowuje przekroje, blachy i otwory. Sprawdź położenie mocowań.</small>';
 }else if(['railing','screen','fence','custom'].includes(d.productType)){
  const front=d.segments.find(g=>g.name==='Front')||d.segments[0],layout=draft.layout||'keep';
  const wing=(angle)=>d.segments.find(s=>s.angleDeg===angle&&s!==front)?.lengthMm??380;
  body=group([['keep','Bieżący'],['I','I'],['L','L lewe'],['R','L prawe'],['U','U']].map(([key,title])=>b('layout-'+key,title,key===layout)).join(''))+
   f('frontMm',front.name==='Front'||layout!=='keep'?'Front [mm]':'Odcinek 1 [mm]',front.lengthMm)+f('spacingMm','Maks. rozstaw [mm]',d.postIntervalMm)+
   (['U','L'].includes(layout)?f('leftMm','Lewe [mm]',wing(90)):'')+(['U','R'].includes(layout)?f('rightMm','Prawe [mm]',wing(-90)):'')+
   '<div data-variants></div>'+b('quick-posts',layout==='keep'?'Rozstaw słupki':'Zastosuj układ i rozstaw')+
   (layout==='keep'?f('returnMm','Nowe skrzydło [mm]',380)+pick('turn','Skręt na końcu',90,[[90,'W lewo 90°'],[-90,'W prawo 90°']])+b('quick-return','Dodaj skrzydło i rozstaw słupki'):'')+
   '<small>Wspólny słupek w narożniku. Mocowania i panele ręczne zachowują X od początku rozwinięcia. Sprawdź ich położenie po zmianie.</small>';
 }else return '';
 return '<div class="sv9-fast"><strong>'+(d.productType==='stairs'?'Bieg prosty':layoutType(d)?'Gabaryty i rozmieszczenie':'Układ i podział na pola')+'</strong><div class="sv-fields">'+body+'</div><output data-quick-summary aria-live="polite"></output><div class="sv10-pending" hidden><span>Zmiany czekają na zastosowanie</span>'+b('quick-cancel','Odrzuć zmiany')+'</div></div>';
}
function quickInput(){
 const values=Object.fromEntries([...wrap.querySelectorAll('[data-quick]')].map(e=>[e.dataset.quick,e.value===''?NaN:Number(e.value)]));
 if(ref.model.productType!=='stairs'){
  values.layout=draft.layout||'keep';
  if(!hasWing())values.returnMm=0;
 }
 return values;
}
function quickError(message,jump=false){
 const el=wrap.querySelector('[data-quick-summary]');
 if(!el)return;
 el.textContent=message;el.dataset.error='1';
 if(jump&&tool!=='size'){openTool('size');quickError(message,true);return}
 if(jump){el.tabIndex=-1;el.focus();el.scrollIntoView({block:'center'})}
}
function railPreview(plan){
 let x=0,y=0;
 const pts=[[0,0]];
 for(const g of plan.runs){
  const a=g.angleDeg*Math.PI/180;
  x+=g.lengthMm*Math.cos(a);y-=g.lengthMm*Math.sin(a);pts.push([x,y]);
 }
 const X=pts.map(p=>p[0]),Y=pts.map(p=>p[1]),x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0,h=Math.max(...Y)-y0,k=Math.min(236/(w||1),72/(h||1));
 const points=pts.map(([a,b])=>[130+(a-x0-w/2)*k,46+(b-y0-h/2)*k]);
 let svg='<svg aria-label="Rzut proponowanego układu" viewBox="0 0 260 92"><polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#1b596e" stroke-width="3"/>';
 plan.fields.forEach(({count},i)=>{
  const [a,b]=points[i],[c,e]=points[i+1];
  for(let j=i?1:0;j<=count;j++)svg+='<circle cx="'+(a+(c-a)*j/count)+'" cy="'+(b+(e-b)*j/count)+'" r="'+(i===0&&!j?5:3)+'" fill="'+(i===0&&!j?'#bd5b25':'#1b596e')+'"/>';
 });
 return svg+'</svg><small>Pomarańczowy punkt oznacza początek X.</small>'+plan.fields.map(({count,pitch},i)=>'<div class="sv10-pitch"><span>'+C.esc(plan.runs[i].name)+'</span><b>'+count+' × '+C.rnd(pitch,3)+' mm</b></div>').join('');
}
function updateQuick(){
 const el=wrap.querySelector('[data-quick-summary]');if(!el)return;
 const t=quickInput(),d=ref.model,preview=wrap.querySelector('[data-variants]');
 const apply=wrap.querySelector('[data-action="apply-draft"]');
 if(apply){apply.hidden=!dirty();apply.textContent=hasWing()?'Sprawdź skrzydło':'Zastosuj wymiary'}
 wrap.querySelector('[data-action="undo"]').disabled=!ref.hist.length&&!dirty();
 wrap.querySelector('[data-action="redo"]').disabled=!ref.future.length||dirty();
 wrap.querySelector('.sv10-pending').hidden=!dirty();preview.innerHTML='';delete el.dataset.error;
 try{
  if(d.productType==='stairs'){
   const {L,H,runMm,riseMm}=C.stairDimensions(t),S=Math.hypot(L,H);
   el.textContent='Bieg '+L+' × '+H+' mm • skos '+C.rnd(S,2)+' mm • '+C.rnd(Math.atan2(H,L)*180/Math.PI,2)+'° • policzki '+C.rnd(S*t.stringers*d.quantity/1000,3)+' m łącznie • 2h + g = '+C.rnd(2*riseMm+runMm,2)+' mm';
   if(totals)preview.innerHTML='<small>Porównaj liczbę stopni przy tych samych H i L. Wymiary w mm.</small>'+[t.steps-1,t.steps,t.steps+1].filter(n=>n>0&&n<=100).map(n=>'<button type="button" data-action="count-'+n+'" aria-pressed="'+(n===t.steps)+'"><b>'+n+' szt.</b> h '+C.rnd(H/n,3)+' · g '+C.rnd(L/n,3)+'</button>').join('');
  }else if(layoutType(d)){
   C.resizeLayout(d,t.layoutL,t.layoutH);
   el.textContent='Przekątna obrysu '+C.rnd(Math.hypot(t.layoutL,t.layoutH),2)+' mm · '+d.objects.length+' elementów';
  }else{
   const plan=C.railPlan(d,t);
   preview.innerHTML=railPreview(plan);
   el.textContent='Rozwinięcie '+C.rnd(plan.lengthMm,3)+' mm • '+plan.bays+' pól • '+(plan.bays+1)+' słupków na komplet • '+(plan.bays+1)*d.quantity+' słupków razem';
  }
 }catch(e){quickError(e.message)}
}
function editQuick(input){
 draft[input.dataset.quick]=input.value;
 updateQuick();
}
function applyPending(action='save'){
 if(!dirty()&&action==='save')return true;
 try{
  const v=quickInput();
  if(hasWing()&&action!=='quick-return')throw Error('Zmieniono nowe skrzydło. Kliknij „Dodaj skrzydło” albo „Odrzuć zmiany”.');
  if(action==='quick-return'){
   v.returnMm=Number(quickField('returnMm').value);
   if(!v.returnMm)throw Error('Wpisz długość nowego skrzydła.');
  }
  const stairs=ref.model.productType==='stairs';
  if(stairs&&action==='save'&&C.validate(ref.model).some(w=>w.code==='STAIR_CUSTOM'))
   throw Error('Bieg ma ręczne zmiany. Aby wyrównać stopnie, kliknij „Przelicz i ustaw bieg”.');
  const next=stairs?C.rebuildStairs(ref.model,v):layoutType(ref.model)?C.resizeLayout(ref.model,v.layoutL,v.layoutH):C.arrangePosts(ref.model,v);
  clearDraft();if(narrow()&&action!=='save')tool='view';editModel(()=>{ref.model=next});return true;
 }catch(e){quickError(e.message,true);return false}
}
function switchQuickMode(mode){
 if(mode===totals)return;
 if(dirty()){
  try{
   const t=C.stairDimensions(quickInput());
   for(const k of ['runMm','riseMm','totalRunMm','totalRiseMm'])delete draft[k];
   Object.assign(draft,mode?{totalRunMm:t.L,totalRiseMm:t.H}:{runMm:C.rnd(t.runMm,6),riseMm:C.rnd(t.riseMm,6)});
  }catch(e){quickError(e.message,true);return}
 }
 totals=mode;render();
}

// One persistent tool strip. The drawing remains mounted next to the active inspector.
let tool=window.matchMedia('(max-width: 930px)').matches?'view':'size',placing='',insertKind='plate',lastTool='',lastSelection='';
const narrow=()=>window.matchMedia('(max-width: 930px)').matches;
let drawMode='',startPoint=null,multiPick=false;
const series={dx:0,dz:-120,n:1};
const cancelPlacement=()=>{placing='';drawMode='';startPoint=null};
const layoutType=d=>['frame','platform','gate'].includes(d.productType)&&d.segments.length===1;
function sketchTools(d){
 const titles={frame:'Stężenie ramy',gate:'Stężenie skrzydła',platform:'Zastrzał pomostu',stairs:'Stężenie biegu'};
 const line=(k,title,path)=>'<button type="button" data-action="draw-'+k+'"><svg viewBox="0 0 42 27" aria-hidden="true"><path d="'+path+'" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>'+title+'</button>';
 return '<div class="sv11-box"><b>Rysuj po dwóch punktach</b><div class="sv11-sketch">'+
  line('horizontal','Rygiel poziomy','M5 14H37M5 10V18M37 10V18')+
  line('beam','Belka skośna','M5 21L37 6M5 17V25M37 2V10')+
  line('brace',titles[d.productType]||'Stężenie','M6 22V5H36V22ZM6 22L36 5')+
  '</div><small>Dotknij początku i końca na elewacji. Przekrój oraz wymiary zmienisz w Edycji.</small></div>';
}
function preciseTools(o){
 const n=selectedIds().length;
 const button=(key,title,on=false)=>'<button type="button" data-action="'+key+'"'+(on?' aria-pressed="true"':'')+'>'+title+'</button>';
 const input=(key,title)=>'<label>'+title+'<input type="number" step="'+(key==='n'?'1" min="1':'any')+'" data-series="'+key+'" value="'+series[key]+'"></label>';
 return '<div class="sv11-box"><div class="sv11-buttons">'+button('multi-pick',multiPick?'✓ Wybór wielu':'Wybierz kilka',multiPick)+
  (o?button('same-kind','Ten sam typ'):'')+(o?.assemblyId?button('same-assembly','Cały zespół'):'')+(n?button('deselect','Odznacz ('+n+')'):'')+'</div>'+
  (multiPick?'<small>Dotykaj elementów na liście lub na rysunku. Kolejne dotknięcie odznacza element.</small>':'')+
  (o?'<details class="sv11-series" '+(ref.seriesOpen?'open':'')+'><summary>Przesuń lub powiel · '+n+' zazn.</summary><div class="sv11-inputs">'+input('dx','ΔX [mm]')+input('dz','ΔZ [mm]')+input('n','Kopie')+'</div>'+
   '<small>Krok od poprzedniego elementu. Minus przesuwa w lewo lub w dół.</small><div class="sv11-buttons">'+button('offset-move','Przesuń')+button('offset-copy','Utwórz kopie')+'</div><output role="alert"></output></details>':'')+'</div>';
}
function applyResult(result){
 cancelPlacement();tool='edit';multiPick=false;ref.expanded=false;ref.panelOpen.add('selection');
 editModel(()=>{ref.model=result.drawing;ref.selection=new Set(result.ids);ref.selected=result.ids.at(-1)});
 host.scrollTop=0;
}
function seriesAction(action){
 if(action==='multi-pick'){multiPick=!multiPick;render();return}
 if(action==='deselect'){ref.selection.clear();ref.selected='';multiPick=false;render();return}
 const o=ref.model.objects.find(x=>x.id===ref.selected);
 if(!o)return;
 if(action==='same-kind'||action==='same-assembly'){
  ref.selection=new Set(ref.model.objects.filter(x=>action==='same-kind'?x.kind===o.kind:x.assemblyId&&x.assemblyId===o.assemblyId).map(x=>x.id));render();return;
 }
 const box=wrap.querySelector('.sv11-series');
 try{
  for(const field of box.querySelectorAll('[data-series]'))series[field.dataset.series]=field.valueAsNumber;
  const copies=action==='offset-copy'?series.n:0;
  if(action==='offset-copy'&&!(copies>=1))throw Error('Podaj liczbę kopii.');
  ref.seriesOpen=true;applyResult(C.offsetSelection(ref.model,selectedIds(),series.dx,series.dz,copies));
 }catch(e){box.querySelector('output').textContent=e.message}
}
function placementPoint(ev,svg,g){
 const matrix=svg.getScreenCTM();if(!matrix)return;
 const local=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(matrix.inverse());
 const step=Number(ref.model.snapMm)||1,round=v=>C.rnd(Math.round(v/step)*step,3);
 const x=round((local.x-g.sx(0))/g.s),z=round((g.sy(0)-local.y)/g.s);
 if(x<0||x>g.L+step/2||z< -1000||z>30000)return;
 const pt=C.snapToReference(ref.model,Math.min(x,g.L),z,{enabled:ref.snapToPoints,radiusMm:65});
 return startPoint&&drawMode==='horizontal'?{...pt,zMm:startPoint.zMm}:pt;
}
wrap.addEventListener('pointermove',ev=>{
 if(!startPoint||!drawMode||!placing)return;
 const svg=ev.target.closest('.sv-mainpanel svg'),line=svg?.querySelector('[data-track]');
 if(!line)return;
 const g=geom(ref.model),pt=placementPoint(ev,svg,g);if(!pt)return;
 line.setAttribute('x2',g.sx(pt.xMm));line.setAttribute('y2',g.sy(pt.zMm));
 const len=C.rnd(Math.hypot(pt.xMm-startPoint.xMm,pt.zMm-startPoint.zMm),1);
 wrap.querySelector('.sv10-insert span').textContent='2/2 · Wskaż koniec · '+len+' mm · X '+pt.xMm+' · Z '+pt.zMm;
});
function openTool(next){
 cancelPlacement();tool=next;ref.expanded=false;ref.expanded3d=false;
 if(next==='edit'){ref.panelOpen.add('selection');ref.panelOpen.add('objects')}
 if(next==='size')ref.panelOpen.add('geometry');
 render();host.scrollTop=0;
}
function railInspector(d){
 const canLower=d.flight||['railing','fence','screen','custom'].includes(d.productType);
 const rows=d.extraProfiles.map((p,i)=>{
  const below=p.position==='below',cuts=C.extraCuts(d,p),size=C.profileSection(p.profile).b;
  const control=key=>' data-rail="'+i+'" data-rail-prop="'+key+'"';
  const field=(k,title,number=false)=>'<label>'+title+'<input'+control(k)+(number?' type="number" step="any"':'')+' value="'+C.esc(p[k])+'"></label>';
  const Z=C.extraProfileHeight(d,p);
  return '<article class="sv11-rail" data-rail-index="'+i+'"><div class="sv11-rail-head"><b>'+(below?'Pod pochwytem':'Nad konstrukcją')+' · '+(i+1)+'</b><button type="button" data-rail-remove="'+i+'" aria-label="Usuń profil '+(i+1)+'">Usuń</button></div>'+
   (below?'<svg viewBox="0 0 280 90" aria-label="Schemat prześwitu w mm"><g fill="#345a70"><rect x="10" y="6" width="157" height="16" rx="2"/><rect x="55" y="21" width="16" height="65"/></g><rect x="10" y="58" width="157" height="16" fill="#b46b33" rx="2"/><path d="M170 22h25m-25 36h25m-9 -36v36m-4 -30l4 -6 4 6m-8 24l4 6 4 -6" fill="none" stroke="#975226" stroke-width="1.5"/><text x="198" y="44" font-size="12" font-weight="700" fill="#83451c">'+C.rnd(p.gapMm,3)+' mm</text></svg>':'')+
   '<div class="sv-fields">'+field('gapMm','Prześwit Z [mm]',true)+field('profile','Przekrój [mm]')+
   (below&&!d.flight?'<label>Podział<select'+control('fit')+'><option value="bays" '+(p.fit==='bays'?'selected':'')+'>Między słupkami</option><option value="continuous" '+(p.fit!=='bays'?'selected':'')+'>Ciągły na odcinku</option></select></label>':'')+
   field('sideMm','Odsunięcie [mm]',true)+field('label','Opis')+
   '<label>Zakres<select'+control('fullLength')+'><option value="yes" '+(p.fullLength?'selected':'')+'>Całość</option><option value="no" '+(!p.fullLength?'selected':'')+'>Własny</option></select></label>'+
   (p.fullLength?'':field('fromMm','Od X [mm]',true)+field('toMm','Do X [mm]',true))+'</div>'+
   '<p>Oś Z '+Z+' mm'+(below&&d.flight?' przy X = 0':'')+' · '+cuts.length+' szt. · '+C.rnd(cuts.reduce((a,b)=>a+b.lengthMm,0)/1000,3)+' m / kpl.</p>'+
   (below?'<small>Prześwit od spodu pochwytu do góry rygla. Wysokość przekroju '+size+' mm. '+(d.flight?'Pomiar pionowy, po każdej wybranej stronie.':'')+'</small>':'')+'</article>';
 });
 return '<h3>Profile dodatkowe ('+rows.length+')</h3>'+
  (canLower?'<button class="sv11-primary" type="button" data-action="add-lower">'+(d.extraProfiles.some(r=>r.position==='below')?'＋ Kolejny rygiel poniżej':'＋ Drugi profil pod pochwytem')+'</button>':'')+
  '<button type="button" data-action="add-extra-profile">＋ Profil nad konstrukcją</button>'+rows.join('');
}
function jumpRail(index){
 tool='size';placing='';ref.expanded=false;ref.panelOpen.add('extra');render();
 const row=wrap.querySelector('[data-rail-index="'+index+'"]');
 row?.scrollIntoView({block:'center',inline:'nearest'});
 row?.querySelector('[data-rail-prop="gapMm"]')?.focus({preventScroll:true});
}
function railingActions(d){
 const lower=d.extraProfiles.findIndex(p=>p.position==='below');
 const canOpen=!d.flight&&(d.panelType!=='Brak'||d.bottomRail!=='Brak');
 return '<div class="sv11-pair"><button type="button" class="sv11-primary" data-action="'+(lower<0?'add-lower':'edit-lower')+'">'+
  '<svg viewBox="0 0 40 30" width="39" height="29" aria-hidden="true"><path d="M2 4H38M8 4V28M32 4V28" stroke="currentColor" stroke-width="3"/><path d="M2 13H38" stroke="#ffd398" stroke-width="4"/></svg>'+
  (lower<0?'＋ Podwójna poręcz':'Edytuj podwójną poręcz')+'</button>'+
  (lower>=0&&canOpen?'<button type="button" data-action="open-below">Usuń wypełnienie i dolny profil</button>':'')+
  (lower>=0?'<small>Prześwit '+C.rnd(d.extraProfiles[lower].gapMm,3)+' mm · '+C.esc(d.extraProfiles[lower].profile)+'</small>':'')+'</div>';
}
function organizeStudio(d,o,issues){
 const find=s=>wrap.querySelector(s),aside=find('.sv-sidebar'),top=find('.sv-top-right');
 const btn=(key,text,short=text)=>'<button type="button" aria-pressed="'+(tool===key)+'" data-action="tool-'+key+'"><span>'+text+'</span><i>'+short+'</i></button>';
 const rail='<nav class="sv10-strip" aria-label="Narzędzia projektu">'+
   btn('size','Wymiary i profile','Wymiary')+btn('add','＋ Dodaj element','＋ Dodaj')+btn('edit','Edycja'+(selectedIds().length?' ('+selectedIds().length+')':''),'Edycja')+
   btn('view','Rysunek i 3D','Rysunek')+btn('files','Kontrola i wydruk','Pliki')+
   '<div class="sv10-history"></div></nav>';
 wrap.dataset.tool=tool;
 wrap.insertAdjacentHTML('afterbegin',rail);
 const undo=find('[data-action="undo"]'),redo=find('[data-action="redo"]');
 undo.setAttribute('aria-label','Cofnij');redo.setAttribute('aria-label','Ponów');
 undo.disabled=!ref.hist.length&&!dirty();redo.disabled=!ref.future.length||dirty();
 find('.sv10-history').append(undo,redo);
 const section=(key,title,desc)=>{
  const box=document.createElement('div');box.className='sv10-section';box.dataset.group=key;
  box.innerHTML='<h3>'+title+'</h3><p>'+desc+'</p>';aside.append(box);return box;
 };
 const card=k=>find('[data-panel="'+k+'"]');
 const size=section('size','Wymiary i profile','Ustal geometrię. Zastosuj zmiany, aby odświeżyć rysunek.');
 const fast=find('.sv9-fast');
 const offerRail=d.flight||['railing','screen','fence','custom'].includes(d.productType);
 if(offerRail)size.insertAdjacentHTML('beforeend',railingActions(d));
 if(fast)size.append(fast);
 size.append(card('geometry'),card('segments'),card('extra'));
 if(d.flight){
  for(const key of ['heightMm','postIntervalMm','topRail','bottomRail','postProfile']){
   const input=size.querySelector('[data-edit="'+key+'"]');if(input)input.closest('label').hidden=true;
  }
  card('segments').querySelector('summary').textContent='Odcinki niestandardowe';
 }
 const bars=C.barLayout(d);
 if(bars){
  const infill=find('.sv8-simplebox');
  const label=bars.vertical?'Maks. rozstaw osi [mm]':'Rygli na pole [szt.]';
  const dim=bars.vertical?'infillSpacing':'hbarCount';
  infill.querySelector('small').innerHTML='<div class="sv10-bars">'+field(dim,label,d[dim],'number')+field('infillProfile','Profil wypełnienia',d.infillProfile)+'</div><b>'+bars.total+' szt. / komplet · '+C.rnd(bars.totalMm/1000,3)+' m</b><br>Podział między słupkami. Dolna krawędź na Z = 60 mm. Długości bez luzów montażowych.';
  const input=infill.querySelector('[data-edit="'+dim+'"]');input.min=bars.vertical?30:1;input.max=bars.vertical?10000:100;
  const stat=wrap.querySelectorAll('.sv-stat')[3];stat.innerHTML='<b>'+bars.total+' szt.</b><small>'+C.esc(d.panelType)+' / komplet</small>';
 }
 const add=section('add','Dodaj element','Wskaż pozycję na elewacji albo użyj przycisków poniżej, aby wstawić element na środku.');
 const picker=document.createElement('div');picker.className='sv10-picker';
 picker.innerHTML='<label>Element do wstawienia<select data-place-kind>'+Object.entries(kinds).map(([k,name])=>'<option value="'+k+'" '+(k===insertKind?'selected':'')+'>'+name+'</option>').join('')+'</select></label><button type="button" data-action="place-start">⌖ Wskaż na rysunku</button>';
 if(offerRail)add.insertAdjacentHTML('beforeend',railingActions(d));
 add.insertAdjacentHTML('beforeend',sketchTools(d));
 add.append(picker,find('.sv-toolbar'),find('.sv8-simplebar'),find('.sv-cadbar'));
 const edit=section('edit',o?C.esc(o.label||kinds[o.kind]):'Wybierz element',o?'Zmień współrzędne w mm lub przeciągnij element na elewacji.':'Kliknij element na rysunku lub wybierz go z listy.');
 const bulk=find('.sv-bulk');
 edit.insertAdjacentHTML('beforeend',preciseTools(o));
 if(o)edit.append(card('selection'));
 edit.append(card('objects'),bulk);
 if(!o)edit.append(card('selection'));
 for(const b of bulk.querySelectorAll('button')){
  const key=b.dataset.action;
  b.disabled=key==='paste'?!ref.clipboard.length:key==='space-x'?selectedIds().length<3:!o;
 }
 if(o&&!mountKind(o)){
  for(const btn of edit.querySelectorAll('[data-action="rotate-cw"],[data-action="rotate-ccw"]'))btn.hidden=true;
  if(o.kind==='post'){
   const z=edit.querySelector('[data-edit="zMm"]');if(z)z.closest('label').hidden=true;
   const shift=edit.querySelector('[data-series="dz"]');shift.value=0;shift.disabled=true;
   const side=edit.querySelector('[data-series="dx"]');if(!series.dx)side.value=100;
  }
  for(const el of edit.querySelectorAll('[data-edit]')){
   if(!['label','xMm','zMm','kind','spanMm','riseMm','profile'].includes(el.dataset.edit)&&!(el.dataset.edit==='dropMm'&&o.kind==='support'))el.closest('label').hidden=true;
  }
 }
 const files=section('files','Kontrola i wydruk','Sprawdź wymiary, dodaj uwagi i wybierz format zapisu.');
 const list=document.createElement('ul');list.className='sv10-checks';
 const errors=issues.filter(x=>x.level!=='info');
 list.innerHTML=errors.length?errors.map(x=>'<li>'+C.esc(x.message)+'</li>').join(''):'<li>Kontrola geometrii bez ostrzeżeń. Wymagana weryfikacja projektanta.</li>';
 files.append(list,card('notes'),top);
 find('.sv-top').remove();
 const status=document.createElement('div');status.className='sv10-state';status.setAttribute('role','status');
 const info=d.flight?d.flight.steps+' stopni · '+C.rnd(d.flight.widthMm,3)+' mm szer.':d.segments.length+' odc. · '+d.objects.filter(v=>v.kind==='post').length+' słupków';
 status.innerHTML='<span>'+C.rnd(C.length(d),3)+' × '+d.heightMm+' mm · '+info+' · '+d.quantity+' szt.</span><button type="button" data-action="apply-draft" hidden>Zastosuj wymiary</button>'+
   (errors.length?'<button type="button" data-action="tool-files">Uwagi ('+errors.length+')</button>':'');
 if(!placing&&tool==='view'&&d.extraProfiles.some(p=>p.position==='below')){
  const p=d.extraProfiles.find(p=>p.position==='below');
  status.insertAdjacentHTML('beforeend','<button type="button" data-action="edit-lower">Prześwit '+C.rnd(p.gapMm,3)+' mm ✎</button>');
 }
 if(placing){
  status.classList.add('sv10-insert');
  const guide=drawMode?(startPoint?'2/2 · Wskaż koniec · Start X '+startPoint.xMm+' Z '+startPoint.zMm:'1/2 · Wskaż początek na elewacji'):'Wskaż miejsce na elewacji';
  if(startPoint){
   const g=geom(d),x=g.sx(startPoint.xMm),z=g.sy(startPoint.zMm);
   find('.sv-mainpanel svg')?.insertAdjacentHTML('beforeend','<g pointer-events="none" stroke="#be5726"><line data-track x1="'+x+'" y1="'+z+'" x2="'+x+'" y2="'+z+'" stroke-width="4" stroke-dasharray="9 3"/><circle cx="'+x+'" cy="'+z+'" r="7" stroke-width="4" fill="white"/></g>');
  }
  status.innerHTML='<span>'+guide+' · '+C.esc(drawMode==='horizontal'?'Rygiel poziomy':kinds[placing])+'</span><button type="button" data-action="tool-add">Anuluj</button>';
 }
 wrap.classList.toggle('sv10-placing',!!placing);
 find('.sv10-strip').after(status);
 for(const group of aside.querySelectorAll('[data-group]'))group.hidden=group.dataset.group!==tool;
}
function insertAt(kind,x,z){
 if(!Object.hasOwn(kinds,kind))return;
 if(ref.model.objects.length>=400){alert('Limit 400 elementów. Podziel projekt na pozycje.');return}
 const L=C.length(ref.model),span=Math.min(750,L);
 if(['beam','brace','step','panel'].includes(kind))x=Math.min(x,L-1);
 const pos=Math.max(0,Math.min(L,x));
 placing='';tool='edit';ref.view='front';ref.expanded=false;ref.panelOpen.add('selection');
 editModel(d=>{
  const o={id:uuid(),kind,manualProfile:['beam','brace'].includes(kind),label:kinds[kind]+' '+(d.objects.length+1),xMm:pos,zMm:kind==='post'||kind==='under'?0:z,
   plateWidthMm:kind==='plate'?60:kind==='wall'?100:120,plateHeightMm:kind==='wall'?100:25,holeDiaMm:10,
   holeCount:kind==='plate'?1:kind==='wall'?4:2,projectionMm:440,dropMm:170,spanMm:Math.min(span,L-pos),
   riseMm:kind==='brace'?650:kind==='panel'?400:0,profile:d.postProfile,face:kind==='under'?'underside':kind==='wall'?'left':'front'};
  d.objects.push(o);ref.selected=o.id;ref.selection=new Set([o.id]);
 });
 host.scrollTop=0;
}
function placeOnDrawing(ev){
 const svg=ev.target.closest('.sv-mainpanel svg');
 if(!placing||!svg||ref.view!=='front')return false;
 const g=geom(ref.model),pt=placementPoint(ev,svg,g),hint=wrap.querySelector('.sv10-insert span');
 if(!pt){hint.textContent='Wskaż punkt w zakresie X 0–'+C.rnd(g.L,3)+' mm.';return true}
 if(drawMode){
  if(!startPoint){startPoint=pt;render();return true}
  try{applyResult(C.drawSpan(ref.model,drawMode,startPoint,pt))}catch(e){hint.textContent=e.message}
  return true;
 }
 insertAt(placing,pt.xMm,pt.zMm);return true;
}
function decoratePanels(){
 const aside=wrap.querySelector('.sv-sidebar');if(!aside)return;
 const ids=['geometry','extra','segments','objects','selection','notes'];
 [...aside.querySelectorAll(':scope > .sv-section')].forEach((section,i)=>{
  const id=ids[i]||'extra-'+i,heading=section.querySelector('h3'),title=heading?.textContent||'Narzędzia';
  const details=document.createElement('details');details.className='sv-panelcard';details.dataset.panel=id;details.open=ref.panelOpen.has(id);
  const summary=document.createElement('summary');summary.textContent=title;summary.setAttribute('aria-label','Rozwiń lub zwiń: '+title);
  section.before(details);details.append(summary,section);if(heading)heading.style.display='none';
 });
}
function render(){
 if(ref.selected&&ref.selected!==lastSelection&&!ref.detailOpen&&!ref.expanded&&!placing){
  tool='edit';ref.panelOpen.add('selection');
 }
 const switching=tool!==lastTool||ref.selected!==lastSelection;lastSelection=ref.selected;lastTool=tool;
 const previousSidebar=wrap.querySelector('.sv-sidebar'),lastScroll=previousSidebar?.scrollTop||0,outerScroll=host.scrollTop,oldDetailScroller=wrap.querySelector('.sv-detail-shell');if(oldDetailScroller)ref.detailScroll=oldDetailScroller.scrollTop;let d=ref.model,o=d.objects.find(x=>x.id===ref.selected),sm=C.summary(d),issues=C.validate(d);wrap.innerHTML=`<div class="sv-top"><div><h2>${C.esc(C.PRODUCT_TYPES?.[d.productType]||'Konstrukcja')} · Studio rysunku</h2><small>Wybierz element → przesuń → ustaw parametry → zapisz rysunek</small></div><div class="sv-top-right"><button type="button" data-action="undo" title="Cofnij">↶</button><button type="button" data-action="redo" title="Ponów">↷</button><button type="button" data-action="export-json">↓ JSON</button><button type="button" data-action="import-json">↑ Import</button><button type="button" data-action="export-svg">↓ SVG</button><button type="button" data-action="export-dxf">↓ DXF</button><button type="button" class="primary" data-action="print">Drukuj rysunki A3 / PDF</button><button type="button" data-action="download-pack">↓ Arkusze A3 (HTML)</button></div></div>
<div class="sv8-simplebar" role="group" aria-label="Szybka konfiguracja konstrukcji">
 <div class="sv8-simplebox"><strong>Wypełnienie</strong>
  <label class="sv8-choice"><span>Typ</span><select data-infill-choice aria-label="Rodzaj wypełnienia">
  ${[...new Set([...Object.values(C.infillNames),'Płyta HPL',d.panelType])].map(v=>`<option value="${C.esc(v)}" ${d.panelType===v?'selected':''}>${C.esc(v)}</option>`).join('')}
  </select></label><button type="button" data-action="remove-infill" class="${d.panelType==='Brak'?'sv8-on':''}">✕ Usuń / bez wypełnienia</button>
  <small>${d.panelType==='Brak'?'Brak panelu w rysunku, 3D i materiałówce.':'Wypełnienie widoczne w podglądach i zestawieniu.'}</small>
 </div>
 <div class="sv8-simplebox"><strong>Mocowania</strong>
  <button class="sv8-primary" type="button" data-action="add-underside-bracket">＋ Wspornik pod płytę · 2 blaszki</button>
  <button type="button" data-action="add-category-mount">Mocowanie typowe</button>
  <small>Dwie blaszki z otworami Ø10 i profil 40×40. Każdy element można edytować.</small>
 </div>
</div>
<div class="sv-toolbar">${Object.entries(kinds).filter(([k])=>ref.showAdvanced||(['post','plate','under','wall','support','note'].includes(k)||(['beam','brace','step','hinge','panel'].includes(k)&&['stairs','gate','frame','platform'].includes(d.productType)))).map(([k,v])=>`<button type="button" data-add="${k}">${icon[k]} ${v}</button>`).join('')}<button type="button" data-action="select-assembly" title="Zaznacz wszystkie elementy tej grupy">◎ Zaznacz komplet</button><button type="button" data-action="make-plate-pair" title="Wstaw blaszki po obu stronach profilu">⇔ Para blaszek L/P</button><button type="button" data-action="tools-more" class="sv-moretools">${ref.showAdvanced?'Mniej narzędzi':'＋ Więcej narzędzi'}</button></div><div class="sv-cadbar"><button type="button" data-action="show-points" aria-pressed="${ref.showPoints}">Punkty odniesienia: ${ref.showPoints?'ON':'OFF'}</button><button type="button" data-action="snap-points" aria-pressed="${ref.snapToPoints}">Przyciągaj do punktów: ${ref.snapToPoints?'ON':'OFF'}</button><label>Wstaw w punkcie <select data-helper-kind><option value="under" ${ref.helperKind==='under'?'selected':''}>Wspornik od spodu</option><option value="wall" ${ref.helperKind==='wall'?'selected':''}>Mocowanie do ściany</option><option value="plate" ${ref.helperKind==='plate'?'selected':''}>Blaszka</option><option value="support" ${ref.helperKind==='support'?'selected':''}>Podpora</option><option value="post" ${ref.helperKind==='post'?'selected':''}>Słupek</option></select></label><span>R — obrót o 15° · Shift+R — −15° · kliknij punkt, by dodać element</span></div><div class="sv-bulk"><span>${selectedIds().length} zaznaczone · Shift+klik: wybierz kilka</span><button type="button" data-action="duplicate">Duplikuj</button><button type="button" data-action="copy">Kopiuj</button><button type="button" data-action="paste">Wklej</button><label>Powtórzenia <input data-repeat-count type="number" min="1" max="30" value="3"></label><label>Co (mm) <input data-repeat-step type="number" min="-30000" max="30000" value="500"></label><button type="button" data-action="repeat">Powiel co X</button><button type="button" data-action="align-z">Wyrównaj wysokość</button><button type="button" data-action="space-x">Rozłóż równo</button></div>
<div class="sv-grid"><aside class="sv-sidebar" aria-label="Parametry rysunku">
${quickGeometry(d)}
<section class="sv-section"><h3>Dane i profile</h3><div class="sv-fields">${field('name','Nazwa projektu',d.name)}${field('quantity','Liczba sztuk',d.quantity,'number',1)}${field('heightMm','Wysokość (mm)',d.heightMm,'number')}${field('lowerExtensionMm','Opad podpory (mm)',d.lowerExtensionMm,'number')}${field('topRail','Profil górny',d.topRail)}${field('bottomRail','Profil dolny',d.bottomRail)}${field('postProfile','Profil słupka',d.postProfile)}${field('postIntervalMm','Limit rozstawu — informacyjny',d.postIntervalMm,'number')}${d.panelType==='Brak'||C.barLayout(d)?'':field('panelThicknessMm','Grubość wypełnienia (mm)',d.panelThicknessMm,'number')}${field('snapMm','Siatka / snap (mm)',d.snapMm,'number')}${field('leftRaiseMm','Lewy koniec + (mm)',d.leftRaiseMm,'number')}</div></section>
<section class="sv-section sv-extrarails">${railInspector(d)}</section>
<section class="sv-section"><div class="sv-side-line"><h3>Odcinki i kąty</h3><button type="button" data-action="add-segment">＋ odcinek</button></div><div class="sv-segments">${d.segments.map((s,i)=>`<div class="sv-seg"><input aria-label="Nazwa odcinka" data-seg="${i}" data-prop="name" value="${C.esc(s.name)}"><input aria-label="Długość mm" type="number" data-seg="${i}" data-prop="lengthMm" value="${s.lengthMm}"><input aria-label="Kąt stopnie" type="number" data-seg="${i}" data-prop="angleDeg" value="${s.angleDeg}"><button type="button" data-del-seg="${i}" aria-label="Usuń odcinek">×</button></div>`).join('')}</div><p class="sv-hint">Długości i kąty można zmieniać osobno dla każdego ramienia U/L.</p></section>
<section class="sv-section"><h3>Lista elementów (${d.objects.length})</h3><div class="sv-object-list">${list()}</div></section>
${o?`<section class="sv-section"><div class="sv-side-line"><h3>Wybrany element · ${kinds[o.kind]}</h3><div class="sv-side-line"><button type="button" data-action="rotate-ccw" title="Obróć -15°">↶ −15°</button><button type="button" data-action="rotate-cw" title="Obróć +15°">↷ +15°</button>${mountKind(o)?'<button type="button" class="sv-detail-open" data-action="edit-detail">▣ Otwórz detal blaszki</button>':''}<button type="button" data-action="duplicate">Duplikuj</button><button class="sv-btn-danger" data-action="delete">Usuń</button></div></div><div class="sv-fields">${field('label','Opis',o.label)}${field('xMm','Od początku X (mm)',o.xMm,'number')}${field('zMm','Wysokość Z (mm)',o.zMm,'number')}${o.kind==='post'||o.kind==='note'?'':`<label><span>Rodzaj elementu</span><select data-edit="kind">${Object.entries(kinds).filter(([k])=>k!=='post'&&k!=='note').map(([k,v])=>[k,v]).map(([k,n])=>`<option value="${k}" ${o.kind===k?'selected':''}>${n}</option>`).join('')}</select></label>${faceSelect(o.face||'front',o.kind)}${field('plateWidthMm','Szerokość blachy (mm)',o.plateWidthMm,'number')}${field('plateHeightMm','Wysokość blachy (mm)',o.plateHeightMm,'number')}${field('holeDiaMm','Średnica otworów Ø(mm)',o.holeDiaMm,'number')}${field('holeCount','Liczba otworów',o.holeCount,'number',1)}${holePatternSelect(o.holePattern)}${field('holeEdgeMm','Margines otworów (mm)',o.holeEdgeMm,'number')}${field('rotationDeg','Obrót blachy (°)',o.rotationDeg,'number',1)}${field('yawDeg','Kierunek wspornika w rzucie (°)',o.yawDeg,'number',1)}${field('projectionMm','Wysięg (mm)',o.projectionMm,'number')}${field('dropMm','Opad (mm)',o.dropMm,'number')}${['beam','brace','step','panel'].includes(o.kind)?`${field('spanMm','Długość w poziomie (mm)',o.spanMm,'number')}${field('riseMm','Różnica wysokości (mm)',o.riseMm,'number')}${field('profile','Profil elementu',o.profile)}`:''}`}</div><p class="sv-hint">Przeciągaj swobodnie elementy, duplikuj słupki i mocowania oraz ustawiaj mocowania pod balustradą albo do ściany.</p></section>`:'<section class="sv-section"><h3>Właściwości</h3><p class="sv-hint">Zaznacz słupek lub mocowanie w rysunku albo na liście.</p></section>'}
<section class="sv-section"><h3>Uwagi techniczne</h3><textarea data-notes rows="3">${C.esc(d.notes.join('\n'))}</textarea><p class="sv-note">Wymagania inżynierskie, nośność, kotwy i spoiny nie są zatwierdzane automatycznie.</p></section>
</aside><main class="sv-work"><div class="sv-view-tabs">${[['front','Elewacja'],['plan','Rzut z góry'],['detail','Detal mocowania'],['bom','Zestawienie']].map(([v,t])=>`<button type="button" data-view="${v}" class="${ref.view===v?'active':''}">${t}</button>`).join('')}<span class="sv-note">Shift+klik — kilka · Ctrl+D — duplikuj · strzałki — przesuń · siatka ${d.snapMm} mm</span></div><div class="sv5-dual">${pane(ref.view,{front:'Elewacja · edycja',plan:'Rzut z góry',detail:'Detal wybranego mocowania',bom:'Zestawienie elementów'}[ref.view],true)}<section class="sv-preview3d ${ref.expanded3d?'sv-maximized':''}"><div class="sv-panehead"><b>Model 3D · wspólne dane</b><div class="sv-paneactions"><button type="button" data-3d="reset">Izometria</button><button type="button" data-3d="front">Przód</button><button type="button" data-3d="top">Góra</button><button type="button" data-3d="maximize">${ref.expanded3d?'✕ Zamknij':'⛶ Powiększ'}</button></div></div><canvas data-sv-3d aria-label="Podgląd przestrzenny tego samego szkicu"></canvas></section></div><div class="sv-quickviews">${[['front','Elewacja'],['plan','Rzut z góry'],['detail','Detal']].filter(([v])=>v!==ref.view).map(([v,title])=>`<article class="sv-mini"><div class="sv-minihead"><strong>${title}</strong><button type="button" data-view="${v}">Otwórz ⤢</button></div><div class="sv-minipaper">${drawingSvg(d,ref.selected,v,[...ref.selection])}</div></article>`).join('')}</div><div class="sv-statrow"><div class="sv-stat"><b>${(sm.lengthMm/1000).toFixed(2)} m</b><small>Łączna długość</small></div><div class="sv-stat"><b>${sm.posts}</b><small>Słupki</small></div><div class="sv-stat"><b>${sm.plates+sm.under}</b><small>Mocowania</small></div><div class="sv-stat"><b>${sm.panelM2.toFixed(2)} m²</b><small>Powierzchnia orientacyjna / szt.</small></div><div class="sv-stat"><b>${sm.massKgEstimate.toFixed(0)} kg</b><small>Szacunek masy modelu / szt.</small></div></div><div class="sv-status"><b>Kontrola geometrii (${issues.length} wskazówek)</b><ul>${issues.length?issues.slice(0,8).map(x=>`<li>${C.esc(x.message)}</li>`).join(''):'<li>Brak wykrytych problemów w prostej kontroli geometrii.</li>'}</ul></div></main></div><div class="sv-footer">SteelVision 11 · Rysunek koncepcyjny. Przed produkcją wymagane są pomiar, obliczenia i weryfikacja mocowań przez projektanta.</div><input data-file type="file" accept=".json,application/json" hidden>`;if(ref.detailOpen){const mount=ref.model.objects.find(x=>x.id===ref.selected);if(mountKind(mount)){wrap.insertAdjacentHTML('beforeend',mountDetailHTML(ref.model,mount));const modal=wrap.querySelector('.sv-detail-shell');if(modal)modal.scrollTop=ref.detailScroll;}else ref.detailOpen=false;}decoratePanels();organizeStudio(d,o,issues);updateQuick();const sidebar=wrap.querySelector('.sv-sidebar');if(sidebar)sidebar.scrollTop=switching?0:lastScroll;host.scrollTop=switching?0:outerScroll;drawPreview3D();}
function selectedAction(action){
if(action==='edit-lower'){jumpRail(ref.model.extraProfiles.findIndex(p=>p.position==='below'));return}
if(action==='add-lower'||action==='add-extra-profile'){
 if(!applyPending())return;
 try{
  const d=ref.model;
  if(d.extraProfiles.length>=40)throw Error('Osiągnięto limit 40 profili.');
  const next=action==='add-lower'?C.addLowerRail(d):C.normalize({...d,extraProfiles:[...d.extraProfiles,{id:uuid(),label:'Profil górny '+(d.extraProfiles.length+1),profile:d.topRail,gapMm:80,sideMm:0,fullLength:true}]});
  editModel(()=>{ref.model=next});jumpRail(next.extraProfiles.length-1);
 }catch(e){alert(e.message)}
 return;
}
if(action==='open-below'){
 if(ref.model.objects.some(o=>o.kind==='panel')&&!confirm('Usunąć także panele dodane ręcznie?'))return;
 editModel(()=>{ref.model=C.setInfill(ref.model,'Brak');ref.model.bottomRail='Brak'});return;
}

if(['multi-pick','same-kind','same-assembly','deselect','offset-move','offset-copy'].includes(action)){seriesAction(action);return}
if(['undo','redo'].includes(action))cancelPlacement();
if(action.startsWith('tool-')){openTool(action.slice(5));return}
if(action==='apply-draft'){if(applyPending())openTool('view');return}
if(action==='place-start'||['draw-horizontal','draw-beam','draw-brace'].includes(action)){
 if(!applyPending())return;
 startPoint=null;drawMode=action.startsWith('draw-')?action.slice(5):'';
 placing=drawMode?(drawMode==='horizontal'?'beam':drawMode):insertKind;ref.view='front';ref.zoom=100;ref.expanded=false;tool='view';render();host.scrollTop=0;wrap.focus({preventScroll:true});return;
}

if(action==='quick-cancel'){clearDraft();render();return}
if(action==='quick-total'||action==='quick-step'){switchQuickMode(action==='quick-total');return}
if(action.startsWith('count-')){draft.steps=action.slice(6);quickField('steps').value=draft.steps;updateQuick();return}
if(action.startsWith('layout-')){
 if(hasWing()){quickError('Dodaj nowe skrzydło lub odrzuć zmiany przed wyborem układu.',true);return}
 const layout=action.slice(7);
 if(layout==='keep'){delete draft.layout;delete draft.leftMm;delete draft.rightMm}
 else draft.layout=layout;
 render();return;
}
if(['quick-flight','quick-posts','quick-return','quick-scale'].includes(action)){applyPending(action);return}
if(['print','download-pack','export-svg','export-json','export-dxf'].includes(action)&&!applyPending())return;
if(['undo','redo'].includes(action)&&dirty()){clearDraft();render();return}
let o=ref.model.objects.find(x=>x.id===ref.selected);if(action==='remove-infill'){editModel(()=>{ref.model=C.setInfill(ref.model,'Brak');ref.selection=new Set([...ref.selection].filter(id=>ref.model.objects.some(o=>o.id===id)));ref.selected=ref.model.objects.some(x=>x.id===ref.selected)?ref.selected:'';});return;}if(action==='add-underside-bracket'){editModel(()=>{const x=Number(ref.model.objects.find(o=>o.id===ref.selected)?.xMm);const r=C.insertUndersideBracket(ref.model,Number.isFinite(x)?x:C.length(ref.model)/2);ref.model=r.drawing;ref.selected=r.ids[0]||'';ref.selection=new Set(r.ids);});return;}if(action==='select-assembly'){if(!o?.assemblyId)return;ref.selection=new Set(ref.model.objects.filter(x=>x.assemblyId===o.assemblyId).map(x=>x.id));ref.selected=o.id;render();return;}if(action==='edit-detail'){if(mountKind(o)){ref.detailOpen=true;render();}return;}if(action==='close-detail'){ref.detailOpen=false;ref.detailDrag=null;render();return;}if(action==='add-category-mount'){editModel(()=>{const r=C.insertMountPreset(ref.model,'',ref.model.objects.find(x=>x.id===ref.selected)?.xMm,C.normalize(ref.model).heightMm/2);ref.model=r.drawing;ref.selected=r.ids[0]||'';ref.selection=new Set(r.ids);});if(mountKind(ref.model.objects.find(x=>x.id===ref.selected)))ref.detailOpen=true;render();return;}if(action==='make-plate-pair'){const id=o?.id||'';editModel(()=>{const r=C.makeBilateralPlates(ref.model,id);ref.model=r.drawing;ref.selected=r.ids[0]||'';ref.selection=new Set(r.ids);});ref.detailOpen=true;render();return;}if(action==='tools-more'){ref.showAdvanced=!ref.showAdvanced;render();return;}
if(action==='show-points'){ref.showPoints=!ref.showPoints;render();return;}
if(['manual-holes','auto-holes','add-detail-hole','remove-detail-hole'].includes(action)&&mountKind(o)){editModel(d=>{const a=d.objects.find(x=>x.id===ref.selected);if(!a)return;const holes=C.detailDims(a).holes.map(p=>({...p}));if(action==='manual-holes')a.holePoints=holes;else if(action==='auto-holes'){a.holePoints=[];a.holePattern='auto';}else if(action==='add-detail-hole'){a.holePoints=[...holes,{x:Math.round(a.plateWidthMm/2),y:Math.round(a.plateHeightMm/2)}].slice(0,16);a.holeCount=a.holePoints.length;}else if(action==='remove-detail-hole'){const i=Number(wrap.querySelector('.sv-detail-modal [data-hole-selected]')?.dataset.holeSelected||-1);if(i>=0){a.holePoints=holes.filter((_,j)=>j!==i);a.holeCount=a.holePoints.length;}}});return;}
if(action==='snap-points'){ref.snapToPoints=!ref.snapToPoints;render();return;}
if(['rotate-cw','rotate-ccw'].includes(action)){const ids=selectedIds();if(!ids.length)return;editModel(d=>{for(const o of d.objects.filter(x=>ids.includes(x.id)))o.rotationDeg=(((Number(o.rotationDeg)||0)+(action==='rotate-cw'?15:-15)+180)%360+360)%360-180;});return;}
if(action==='download-pack'){file((ref.model.name||'steelvision')+'_rysunki_A3.html',fabricationHTML(ref.model),'text/html;charset=utf-8');return;}if(action==='undo'){if(!ref.hist.length)return;ref.future.push(JSON.stringify(ref.model));ref.model=C.normalize(JSON.parse(ref.hist.pop()));change();return;}if(action==='redo'){if(!ref.future.length)return;ref.hist.push(JSON.stringify(ref.model));ref.model=C.normalize(JSON.parse(ref.future.pop()));change();return;}
if(action==='copy'){ref.clipboard=ref.model.objects.filter(o=>selectedIds().includes(o.id)).map(o=>JSON.parse(JSON.stringify(o)));render();return;}
if(action==='paste'){if(!ref.clipboard.length)return;editModel(d=>{const ids=[],taken=new Set(d.objects.map(o=>o.id));for(const original of ref.clipboard){if(d.objects.length>=400)break;let id=uuid();while(taken.has(id))id=uuid();taken.add(id);const o={...original,id,label:(original.label||kinds[original.kind]||'Element')+' (wklejony)',xMm:Math.min(C.length(d),Number(original.xMm)+Math.max(50,Number(d.snapMm)||10)),zMm:Number(original.zMm)};d.objects.push(o);ids.push(id);}ref.selection=new Set(ids);ref.selected=ids.at(-1)||'';});return;}
if(action==='repeat'){const ids=selectedIds();if(!ids.length)return;const count=Number(wrap.querySelector('[data-repeat-count]')?.value)||3,step=Number(wrap.querySelector('[data-repeat-step]')?.value)||500;editModel(()=>{const r=C.repeatObjects(ref.model,ids,count,step);ref.model=r.drawing;ref.selection=new Set(r.ids);ref.selected=r.ids.at(-1)||'';});return;}
if(action==='align-z'){const ids=selectedIds();if(!ids.length)return;const o=ref.model.objects.find(o=>o.id===ids[0]);editModel(()=>{ref.model=C.transformObjects(ref.model,ids,{alignZ:o.zMm});});return;}
if(action==='space-x'){const ids=selectedIds();if(ids.length<3)return;editModel(()=>{ref.model=C.transformObjects(ref.model,ids,{space:true});});return;}
if(action==='delete'&&o){const ids=new Set(selectedIds());editModel(d=>d.objects=d.objects.filter(x=>!ids.has(x.id)));ref.selected='';ref.selection.clear();return;}
if(action==='duplicate'&&o){const ids=selectedIds();editModel(()=>{const r=C.duplicateObjects(ref.model,ids,Math.max(50,Number(ref.model.snapMm)||10),0);ref.model=r.drawing;ref.selected=r.ids.at(-1)||'';ref.selection=new Set(r.ids);});return;}
if(action==='add-segment'){editModel(d=>d.segments.push({id:uuid(),name:'Nowy odcinek',lengthMm:1000,angleDeg:0}));return;}
if(action==='import-json'){wrap.querySelector('[data-file]')?.click();return;}
const name=(ref.model.name||'balustrada').replace(/[^\p{L}\p{N}_-]+/gu,'_').slice(0,45)||'SteelVision';if(action==='export-json'){file(name+'.steelvision.json',JSON.stringify(ref.model,null,2),'application/json');return;}if(action==='export-svg'){file(name+'.svg',drawingSvg(ref.model,ref.selected,'sheet'),'image/svg+xml;charset=utf-8');return;}if(action==='export-dxf'){file(name+'.dxf',C.toDXF(ref.model),'application/dxf;charset=utf-8');return;}
if(action==='print'){const w=window.open('','_blank');if(!w){file((ref.model.name||'steelvision')+'_rysunki_A3.html',fabricationHTML(ref.model),'text/html;charset=utf-8');alert('Przeglądarka zablokowała okno wydruku. Zapisano zestaw HTML do otwarcia i wydruku A3.');return;}w.document.open();w.document.write(fabricationHTML(ref.model));w.document.close();w.focus();return;}}

wrap.addEventListener('click',ev=>{ev.stopPropagation();if(ref.ignoreClick){ref.ignoreClick=false;return;}if(placeOnDrawing(ev))return;
const extra=ev.target.closest('[data-extra-profile]');
if(extra){jumpRail(ref.model.extraProfiles.findIndex(p=>p.id===extra.dataset.extraProfile));return}let t=ev.target.closest('[data-action],[data-pick],[data-add],[data-view],[data-zoom],[data-maximize],[data-del-seg],[data-rail-remove],[data-3d],[data-object-id],[data-helper],[data-detail-hole-remove]');if(!t)return;if(t.hasAttribute('data-helper')){const x=Number(t.dataset.helperX),z=Number(t.dataset.helperZ),kind=ref.helperKind;if(!Number.isFinite(x)||!Number.isFinite(z))return;editModel(d=>{const obj={id:uuid(),kind,label:kinds[kind]+' · punkt '+(d.objects.length+1),xMm:x,zMm:z,face:kind==='under'?'underside':kind==='wall'?'left':'front',plateWidthMm:kind==='wall'?100:120,plateHeightMm:kind==='wall'?100:25,holeDiaMm:10,holeCount:kind==='plate'?1:kind==='wall'?4:2,rotationDeg:0,yawDeg:0,holePattern:'auto',holeEdgeMm:10,projectionMm:440,dropMm:170};d.objects.push(obj);ref.selected=obj.id;ref.selection=new Set([obj.id]);});return;}
if(t.dataset.action){if(t.dataset.action==='remove-detail-hole'){const index=Number(t.dataset.hole);const mount=ref.model.objects.find(x=>x.id===ref.selected);if(mountKind(mount)){editModel(d=>{const a=d.objects.find(x=>x.id===ref.selected);const holes=C.detailDims(a).holes.filter((_,i)=>i!==index);a.holePoints=holes;a.holeCount=holes.length;});}return;}selectedAction(t.dataset.action);return}if(t.hasAttribute('data-rail-remove')){let idx=Number(t.dataset.railRemove);editModel(d=>d.extraProfiles.splice(idx,1));return;}if(t.hasAttribute('data-3d')){const a=t.dataset['3d'];if(a==='maximize')ref.expanded3d=!ref.expanded3d;else if(a==='front')ref.cam={yaw:0,pitch:0,zoom:1};else if(a==='top')ref.cam={yaw:0,pitch:Math.PI/2,zoom:1};else ref.cam={yaw:.7,pitch:.53,zoom:1};render();return;}if(t.hasAttribute('data-zoom')){ref.zoom=t.dataset.zoom==='fit'?100:Math.max(75,Math.min(260,ref.zoom+(t.dataset.zoom==='in'?25:-25)));render();return;}if(t.hasAttribute('data-maximize')){ref.view=t.dataset.maximize;ref.expanded=!ref.expanded;render();return;}if(t.dataset.view){cancelPlacement();placing='';if(narrow())tool='view';ref.view=t.dataset.view;ref.zoom=100;ref.expanded=false;render();return}if(t.dataset.pick||t.dataset.objectId){if(!ref.expanded)tool='edit';ref.panelOpen.add('selection');pick(t.dataset.pick||t.dataset.objectId,multiPick||ev.shiftKey||ev.ctrlKey||ev.metaKey);render();return}if(t.dataset.delSeg){let idx=Number(t.dataset.delSeg);if(ref.model.segments.length<=1)return;editModel(d=>d.segments.splice(idx,1));return;}if(t.dataset.add){insertAt(t.dataset.add,Math.round(C.length(ref.model)/2),Math.round(ref.model.heightMm/2));return;}});

wrap.addEventListener('input',ev=>{ev.stopPropagation();if(ev.target.matches('[data-quick]'))editQuick(ev.target);if(ev.target.matches('[data-series]')&&Number.isFinite(ev.target.valueAsNumber))series[ev.target.dataset.series]=ev.target.valueAsNumber});wrap.addEventListener('change',ev=>{ev.stopPropagation();const t=ev.target;if(t.matches('[data-place-kind]')){insertKind=t.value;return}if(t.matches('[data-quick]')){editQuick(t);return}if(t.matches('[data-infill-choice]')){editModel(()=>{ref.model=C.setInfill(ref.model,t.value);if(ref.model.panelType==='Brak'){ref.selected=ref.model.objects.some(o=>o.id===ref.selected)?ref.selected:'';ref.selection=new Set([...ref.selection].filter(id=>ref.model.objects.some(o=>o.id===id)));}});return;}if(t.matches('[data-helper-kind]')){ref.helperKind=t.value;return;}if(t.matches('[data-file]')){const f=t.files?.[0];if(!f)return;if(f.size>1_000_000){alert('Zbyt duży plik (maks. 1 MB).');return}f.text().then(txt=>{let raw=JSON.parse(txt);if(raw.app!=='steelvision-detailer'||raw.schema!==3)throw Error('Nieprawidłowy projekt');clearDraft();totals=false;editModel(()=>{ref.model=C.normalize(raw);ref.selected='';});}).catch(e=>alert('Błąd importu: '+e.message));return;}if(t.matches('[data-notes]')){editModel(d=>{d.notes=t.value.split('\n').slice(0,80)});return;}if(t.matches('[data-seg]')){const idx=Number(t.dataset.seg),k=t.dataset.prop;editModel(d=>{if(d.segments[idx])d.segments[idx][k]=k==='name'?t.value:Number(t.value)});return;}if(t.matches('[data-rail]')){
 const i=+t.dataset.rail,k=t.dataset.railProp,p=ref.model.extraProfiles[i];
 if(!p)return;
 const v=k==='fullLength'?t.value==='yes':['label','profile','fit'].includes(k)?t.value.trim():t.valueAsNumber;
 const L=C.length(ref.model);
 if(v===''||Number.isNaN(v)||k==='gapMm'&&(v<(p.position==='below'?0:-500)||v>30000)||k==='sideMm'&&Math.abs(v)>1000||k==='fromMm'&&(v<0||v>=p.toMm)||k==='toMm'&&(v>L||v<=p.fromMm)){
  t.value=p[k];alert('Sprawdź wymiar lub opis. Zakres musi mieścić się w długości '+L+' mm.');return;
 }
 editModel(d=>{d.extraProfiles[i][k]=v});return;
}if(t.matches('[data-detail-hole]')){const ix=Number(t.dataset.detailHole),axis=t.dataset.axis;editModel(d=>{const o=d.objects.find(x=>x.id===ref.selected);if(!mountKind(o))return;const holes=C.detailDims(o).holes.map(p=>({...p}));if(holes[ix])holes[ix][axis]=Number(t.value);o.holePoints=holes;o.holeCount=holes.length;});return;}if(t.matches('[data-detail-prop]')){const key=t.dataset.detailProp;editModel(d=>{const o=d.objects.find(x=>x.id===ref.selected);if(!mountKind(o))return;o[key]=['face','holePattern','mountTo'].includes(key)?t.value:Number(t.value);if(key==='holePattern')o.holePoints=[];});return;}if(t.matches('[data-edit]')){
 if(['infillSpacing','hbarCount'].includes(t.dataset.edit)&&(!t.value||!t.checkValidity())){t.value=ref.model[t.dataset.edit];return}
 let key=t.dataset.edit,old=ref.model.objects.find(x=>x.id===ref.selected),which=old&&['label','xMm','zMm','plateWidthMm','plateHeightMm','holeDiaMm','holeCount','projectionMm','dropMm','spanMm','riseMm','profile','face','kind','rotationDeg','yawDeg','holePattern','holeEdgeMm','plateThicknessMm','sideOffsetMm','mountTo'].includes(key);editModel(d=>{let v=['infillProfile','name','label','topRail','bottomRail','postProfile','panelType','profile','face','kind','holePattern','mountTo'].includes(key)?t.value:Number(t.value);if(which){const o=d.objects.find(x=>x.id===ref.selected);if(o){o[key]=v;if(key==='holeCount'||key==='holePattern')o.holePoints=[];if(key==='kind'){if(['beam','brace'].includes(v))o.manualProfile=true;if(v==='under')o.face='underside';else if(v==='wall')o.face='left';else if(o.face==='underside')o.face='front';}}}else d[key]=v;});}});
wrap.addEventListener('toggle',ev=>{const el=ev.target;if(el.matches?.('.sv11-series')&&el.isConnected)ref.seriesOpen=el.open;if(!el.matches?.('.sv-panelcard'))return;el.open?ref.panelOpen.add(el.dataset.panel):ref.panelOpen.delete(el.dataset.panel);},true);
const dragStart=ev=>{if(placing&&ev.target.closest('.sv-mainpanel svg'))return;const hole=ev.target.closest('[data-hole-grip]');if(hole&&ref.detailOpen){const svg=hole.closest('svg');const mount=ref.model.objects.find(x=>x.id===ref.selected);if(!mount||!svg)return;const index=Number(hole.dataset.holeGrip),p=C.detailDims(mount).holes[index];if(!p)return;ref.detailDrag={svg,index,x:p.x,y:p.y};try{wrap.setPointerCapture(ev.pointerId)}catch(_e){}ev.preventDefault();return;}const handle=ev.target.closest('[data-rotate-object]');if(handle&&ref.view==='front'){
 const id=handle.dataset.rotateObject,o=ref.model.objects.find(x=>x.id===id),svg=handle.closest('svg');
 if(!o||!svg)return;const bounds=svg.getBoundingClientRect(),vb=svg.viewBox.baseVal;
 const g=geom(ref.model),cx=g.sx(o.xMm),cy=g.sy(o.zMm),scaleX=bounds.width/vb.width,scaleY=bounds.height/vb.height;
 const m=svg.getScreenCTM();if(!m)return;const centerX=m.e+m.a*cx,centerY=m.f+m.d*cy;
 const angleFromPointer=(px,py)=>Math.atan2(px-centerX,centerY-py)*180/Math.PI;
 ref.selected=id;ref.selection=new Set([id]);ref.rotationDrag={id,start:o.rotationDeg,startAngle:angleFromPointer(ev.clientX,ev.clientY),centerX,centerY,moved:false};
 wrap.setPointerCapture?.(ev.pointerId);ev.preventDefault();return;
 }
 if(ev.target.matches('[data-sv-3d]')){ref.sceneDrag={x:ev.clientX,y:ev.clientY};ev.target.setPointerCapture?.(ev.pointerId);ev.preventDefault();return;}const g=ev.target.closest('[data-object-id]');if(!g||ref.view!=='front')return;const o=ref.model.objects.find(x=>x.id===g.dataset.objectId);if(!o)return;
 if(multiPick||ev.shiftKey||ev.ctrlKey||ev.metaKey){pick(o.id,true);render();ev.preventDefault();return;}
 if(!ref.selection.has(o.id))pick(o.id,false);else ref.selected=o.id;
 if(!ref.expanded){tool='edit';ref.panelOpen.add('selection')}
 const svg=g.closest('svg');if(!svg?.querySelector('#sv-front'))return;
 const screenMatrix=svg.getScreenCTM();if(!screenMatrix)return;const scaleX=1/screenMatrix.a,scaleY=1/screenMatrix.d;
 ref.drag={ids:selectedIds(),id:o.id,startModel:C.normalize(ref.model),startCX:ev.clientX,startCY:ev.clientY,scaleX,scaleY,units:1/geom(ref.model).s,moved:false};
 wrap.setPointerCapture?.(ev.pointerId);ev.preventDefault();};
wrap.addEventListener('pointerdown',dragStart);
wrap.addEventListener('pointermove',ev=>{if(ref.detailDrag){const r=ref.detailDrag,svg=r.svg,mount=ref.model.objects.find(x=>x.id===ref.selected);if(!mount||!svg.isConnected)return;const point=svg.createSVGPoint();point.x=ev.clientX;point.y=ev.clientY;const transform=svg.getScreenCTM();if(!transform)return;const local=point.matrixTransform(transform.inverse());const detail=C.detailDims(mount),scale=Math.min(3,620/Math.max(40,detail.w),265/Math.max(40,detail.h)),left=100+(620-detail.w*scale)/2,top=76+(265-detail.h*scale)/2;r.x=Math.max(0,Math.min(detail.w,Math.round(((local.x-left)/scale)*2)/2));r.y=Math.max(0,Math.min(detail.h,Math.round(((local.y-top)/scale)*2)/2));const circle=svg.querySelector('[data-hole-grip=\"'+r.index+'\"]');if(circle){circle.setAttribute('cx',left+r.x*scale);circle.setAttribute('cy',top+r.y*scale);}return;}if(ref.rotationDrag){const r=ref.rotationDrag,o=ref.model.objects.find(x=>x.id===r.id);if(!o)return;let degrees=Math.atan2(ev.clientX-r.centerX,r.centerY-ev.clientY)*180/Math.PI;degrees=r.start+degrees-r.startAngle;if(ev.shiftKey)degrees=Math.round(degrees/15)*15;else degrees=Math.round(degrees*10)/10;
 if(Math.abs(degrees-o.rotationDeg)>.01){if(!r.moved){snapshot();r.moved=true;}o.rotationDeg=((degrees+180)%360+360)%360-180;const svg=wrap.querySelector('.sv-mainpanel svg');if(svg)svg.outerHTML=drawingSvg(ref.model,ref.selected,ref.view,[...ref.selection],ref.showPoints);drawPreview3D();}return;}
 if(ref.sceneDrag){ref.cam.yaw+=(ev.clientX-ref.sceneDrag.x)*.006;ref.cam.pitch=Math.max(-1.45,Math.min(1.45,ref.cam.pitch+(ev.clientY-ref.sceneDrag.y)*.006));ref.sceneDrag.x=ev.clientX;ref.sceneDrag.y=ev.clientY;drawPreview3D();return;}if(!ref.drag)return;
 const dx=(ev.clientX-ref.drag.startCX)*ref.drag.scaleX*ref.drag.units,
 dz=-(ev.clientY-ref.drag.startCY)*ref.drag.scaleY*ref.drag.units,snap=Number(ref.model.snapMm)||1;
 let sx=Math.round(dx/snap)*snap,sz=Math.round(dz/snap)*snap;
 if(ref.snapToPoints){const moving=ref.drag.startModel.objects.find(x=>x.id===ref.drag.id);if(moving){const point=C.snapToReference(ref.drag.startModel,moving.xMm+sx,moving.zMm+sz,{radiusMm:65,enabled:true,excludeKind:moving.kind==='post'?'post':'mount'});if(point.matched){sx=point.xMm-moving.xMm;sz=point.zMm-moving.zMm;}}}
 if(sx===0&&sz===0&&!ref.drag.moved)return;
 if(!ref.drag.moved){snapshot();ref.drag.moved=true;}
 ref.model=C.transformObjects(ref.drag.startModel,ref.drag.ids,{dx:sx,dz:sz});
 const svg=wrap.querySelector('.sv-mainpanel svg');if(svg)svg.outerHTML=drawingSvg(ref.model,ref.selected,ref.view,[...ref.selection]);drawPreview3D();
});
const endDrag=()=>{if(ref.detailDrag){const r=ref.detailDrag;ref.detailDrag=null;editModel(d=>{const o=d.objects.find(x=>x.id===ref.selected);if(!mountKind(o))return;const holes=C.detailDims(o).holes.map(h=>({...h}));holes[r.index]={x:r.x,y:r.y};o.holePoints=holes;o.holeCount=holes.length;});return;}if(ref.rotationDrag){const changed=ref.rotationDrag.moved;ref.rotationDrag=null;if(changed){ref.ignoreClick=true;change();setTimeout(()=>{ref.ignoreClick=false;},0);}else render();return;}if(ref.sceneDrag){ref.sceneDrag=null;return;}if(ref.drag){const changed=ref.drag.moved;ref.drag=null;if(changed){ref.ignoreClick=true;change();setTimeout(()=>{ref.ignoreClick=false;},0);}else render();}};
wrap.addEventListener('pointerup',endDrag);wrap.addEventListener('pointercancel',endDrag);wrap.addEventListener('wheel',ev=>{if(!ev.target.matches('[data-sv-3d]'))return;ev.preventDefault();ref.cam.zoom=Math.max(.45,Math.min(3,ref.cam.zoom*(ev.deltaY>0?.9:1.1)));drawPreview3D();},{passive:false});
wrap.addEventListener('keydown',ev=>{
 const tag=document.activeElement?.tagName;if(['INPUT','TEXTAREA','SELECT'].includes(tag))return;
 if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('[data-extra-profile]')){ev.preventDefault();jumpRail(ref.model.extraProfiles.findIndex(p=>p.id===ev.target.dataset.extraProfile));return}
 if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('[data-object-id]')){
  ev.preventDefault();pick(ev.target.dataset.objectId,ev.shiftKey);openTool('edit');return;
 }
 if(ev.key==='Escape'&&placing){ev.preventDefault();openTool('add');return;}if(ev.key==='Escape'&&ref.detailOpen){ev.preventDefault();ref.detailOpen=false;render();return;}if(ev.key==='Escape'&&(ref.expanded||ref.expanded3d)){ev.preventDefault();ref.expanded=false;ref.expanded3d=false;render();return;}if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='z'){ev.preventDefault();selectedAction(ev.shiftKey?'redo':'undo');return;}
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='d'){ev.preventDefault();selectedAction('duplicate');return;}
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='c'){ev.preventDefault();selectedAction('copy');return;}
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='v'){ev.preventDefault();selectedAction('paste');return;}
 if(ev.key==='Delete'){selectedAction('delete');return;}if(ev.key.toLowerCase()==='r'&&selectedIds().length){ev.preventDefault();selectedAction(ev.shiftKey?'rotate-ccw':'rotate-cw');return;}
 const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
 if(directions[ev.key]&&selectedIds().length){ev.preventDefault();const unit=(Number(ref.model.snapMm)||1)*(ev.shiftKey?10:1),[ax,az]=directions[ev.key];editModel(()=>{ref.model=C.transformObjects(ref.model,selectedIds(),{dx:ax*unit,dz:az*unit});});}
});
const onResize=()=>drawPreview3D();window.addEventListener('resize',onResize);render();return {resize:drawPreview3D,applyPending,hasPending:dirty,getModel:()=>C.normalize(ref.model),setModel:m=>{clearDraft();snapshot();ref.model=C.normalize(m);ref.selected='';ref.selection.clear();tool='size';change(false)},getSheetSVG:()=>drawingSvg(ref.model,ref.selected,'sheet'),destroy:()=>{window.removeEventListener('resize',onResize);host.innerHTML='';},exportDXF:()=>C.toDXF(ref.model)};
}
root.SVDetailer={mount,drawingSvg,fabricationHTML,studioSheets,sheetSVG,studioCSS,version:'11.0'};
})(typeof window!=='undefined'?window:globalThis);