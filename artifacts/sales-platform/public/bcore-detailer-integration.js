/* B-CORE SteelVision Studio v4 – contextual, non-destructive drawing studio.
 * Adds concept drawings for every product family. Existing estimator and mail
 * handoff remain authoritative; state.detailSheets is carried with RFQs.
 */
(()=>{'use strict';
const C=window.SVDetailCore,U=window.SVDetailer;if(!C||!U)return;
let pendingItem=null,editor=null,activeIndex=0,baseline='';const $=id=>document.getElementById(id);
const T=(pl,en,de)=>{const l=typeof svPreferences==='undefined'?'pl':svPreferences.lang;return l==='en'?en:l==='de'?de:pl};
const labels={railing:['Balustradę','słupki, profile, podpory i mocowania'],fence:['Ogrodzenie','przęsła, słupki, panele i fundamenty'],stairs:['Schody','stopnie, policzki, podparcia i mocowania'],gate:['Bramę / furtkę','skrzydła, zawiasy, słupki i mocowania'],frame:['Konstrukcję stalową','belki, słupy, stężenia i łączniki'],platform:['Podest / pomost','podpory, rygle, poszycie i połączenia'],screen:['Ściankę / osłonę','panele, słupki i mocowania'],custom:['Dowolny element','profile, osie i dowolne mocowania']};
const validType=x=>Object.prototype.hasOwnProperty.call(labels,x)?x:'custom';
function drawingFor(it,index){const type=validType(it.type),saved=Array.isArray(state.detailSheets)?state.detailSheets.find(s=>s&&s.itemIndex===index)?.drawing:null;
 if(saved&&saved.app==='steelvision-detailer'&&(saved.productType||'railing')===type)return C.normalize(saved);
 const linearItem=['railing','fence','screen','custom'].includes(type);
 const height=type==='stairs'?it.stairSteps*it.stairRise*10:type==='gate'?it.gateHeight*10:type==='frame'?it.frameH*1000:type==='platform'?it.platformH*1000:it.height*10;
 const source={name:it.name,quantity:it.qty,material:it.material,finish:it.finish,topRail:it.topProfile||it.frameMainProfile,bottomRail:it.bottomProfile,postProfile:it.postProfile,
  heightMm:height>0?C.rnd(height,3):undefined,stringerProfile:it.stairStringerProfile};
 let segments=Array.isArray(it.segments)?it.segments.filter(s=>s&&Number(s.length)>0).slice(0,30):[];
 if(linearItem&&segments.length)source.segments=segments.map((s,i)=>({id:'seg-'+i,name:String(s.name||('Odcinek '+(i+1))),lengthMm:C.rnd(Number(s.length)*1000,3),angleDeg:Number(s.angle)||0}));
 if(!linearItem){let length=type==='gate'?it.gateOpening:type==='frame'?it.frameL:type==='platform'?it.platformL:type==='stairs'?Number(it.stairSteps)*Number(it.stairRun)/100:0;
  if(Number.isFinite(+length)&&+length>0)source.lengthMm=C.rnd(+length*1000,3);
  if(type==='stairs')source.steps=it.stairSteps;
 }
 let d=C.productPreset(type,source);
 if(type==='stairs')d.flight={steps:+it.stairSteps,runMm:+it.stairRun*10,riseMm:+it.stairRise*10,widthMm:+it.stairWidth*10,stringers:+it.stairStringers,sides:+it.stairSides,railHeightMm:(+it.height||105)*10,railProfile:it.stairHandrailProfile,railPostProfile:it.stairPostProfile,beamId:d.objects.find(o=>o.kind==='beam')?.id};
 if(linearItem&&source.segments?.length){const L=C.length(d),spacing=Math.max(250,Math.min(4000,(Number(it.postSpacing)||100)*10));const stations=new Set([0,L]);let offset=0;for(const seg of d.segments){const n=Math.max(1,Math.ceil(seg.lengthMm/spacing));for(let i=0;i<=n;i++)stations.add(C.rnd(offset+seg.lengthMm*i/n,3));offset+=seg.lengthMm;}
  // Derive the first draft from actual project dimensions, never copy the balcony demo.
  d.postIntervalMm=spacing;d.objects=d.objects.filter(o=>o.kind!=='post'&&o.kind!=='panel');d.objects.push(...[...stations].sort((a,b)=>a-b).map((x,i)=>({id:'post-'+i,kind:'post',xMm:x,zMm:0,label:'Słupek '+(i+1)})));
  d.notes=['Wstępne osie słupków wyznaczone wg rozstawu z kalkulatora. Ustal i zweryfikuj mocowania oraz detale na budowie.'];
 }
 if(linearItem&&it.infill){
  const infill=C.infillNames;
  Object.assign(d,{infillSpacing:+it.infillSpacing||100,hbarCount:+it.hbarCount||5,infillProfile:it.infillProfile});
  d=C.setInfill(d,infill[it.infill]||it.infill);
 }
 return C.normalize(d);
}
function conflictNote(it,doc){
 if(!doc)return '';
 const changes=C.drawingConflicts(it,doc);
 return changes.length?'Formularz i rysunek różnią się. '+changes.join(', ')+'.':'';
}
function compareAtOpen(it,doc){
 const message=conflictNote(it,doc);
 if(!message)return;
 const note=document.createElement('section');
 note.id='bcCompare';note.setAttribute('role','alert');
 note.innerHTML='<b></b><small>Wybierz dane do dalszej edycji. Zmiana odcinków lub rozstawu przeliczy słupki. Sprawdź położenie mocowań.</small><button type="button" id="bcUseForm">Przenieś dane z formularza</button><button type="button" id="bcUseDrawing">Zachowaj rysunek</button>';
 note.querySelector('b').textContent=message;
 $('bcDetailerHost').prepend(note);
 $('bcUseDrawing').onclick=()=>note.remove();
 $('bcUseForm').onclick=()=>{
  if(editor.hasPending()){note.querySelector('b').textContent='Zastosuj lub odrzuć oczekujące wymiary w Studiu.';return}
  try{const updated=C.applyItem(editor.getModel(),it);editor.setModel(updated);note.remove()}
  catch(e){note.querySelector('b').textContent=e.message}
 };
}
function save(){if(!editor||!state||!Array.isArray(state.items))return;const it=pendingItem||state.items[activeIndex];if(!it)return;
 if($('bcCompare')){$('bcCompare').scrollIntoView({block:'start'});$('bcUseForm').focus();return}
 if(!editor.applyPending())return;
 const drawing=editor.getModel(),invalid=C.validate(drawing).filter(x=>x.level==='error');if(invalid.length){alert(T('Popraw błędy rysunku: ','Fix drawing issues: ','Zeichnungsfehler beheben: ')+invalid.map(x=>x.message).join('; '));return;}
 if(typeof saveForm==='function')saveForm();
 if(pendingItem){
  const first=state.items.length===1&&state.items[0].type==='railing'&&!state.items[0].segments?.some(s=>+s.length>0)&&!state.detailSheets?.length;
  activeIndex=first?0:state.items.length;
  state.items[activeIndex]=it;state.selected=activeIndex;pendingItem=null;loadForm();
 }
 it.name=drawing.name||it.name;
 if($('itemName'))$('itemName').value=it.name;
 const oldSheets=Array.isArray(state.detailSheets)?state.detailSheets.filter(x=>x&&x.itemIndex!==activeIndex):[];
 state.detailSheets=[...oldSheets,{itemIndex:activeIndex,itemName:String(it.name||''),productType:validType(it.type),updatedAt:new Date().toISOString(),drawing,validated:false}].slice(0,60);
 // Only synchronize fields with the same units and semantics. Other products
 // keep their advanced calculation inputs intact; drawing is supplementary.
 if(typeof linear==='function'&&linear(it)){
  const old=Array.isArray(it.segments)?it.segments:[];
  it.segments=drawing.segments.map((s,i)=>({name:s.name,length:C.rnd(s.lengthMm/1000,6),angle:s.angleDeg,jointType:i===drawing.segments.length-1?'Koniec':(!old[i]?.jointType||old[i].jointType==='Koniec'?'Spawane':old[i].jointType),jointGap:Number(old[i]?.jointGap)||0}));
  it.shape=it.segments.length===1?'I':it.segments.length===2&&Math.abs(it.segments[1].angle-it.segments[0].angle)===90?'L':it.segments.map(s=>s.angle).join(',')==='90,0,-90'?'U':'CUSTOM';
  it.postSpacing=drawing.postIntervalMm/10;
  it.qty=drawing.quantity;it.height=drawing.heightMm/10;it.topProfile=drawing.topRail;it.bottomProfile=drawing.bottomRail;it.postProfile=drawing.postProfile;
  // The CAD drawing is authoritative for the infill after saving.  In
  // particular, selecting "Brak" must not leave the old estimator panel in
  // production reports or quotations.
  if(drawing.panelType==='Brak')it.infill='none';
  else if(C.infillKey(drawing.panelType))it.infill=C.infillKey(drawing.panelType);
  else if(/szk|glass/i.test(drawing.panelType))it.infill='glass';
  else if(drawing.panelType==='Blacha perforowana')it.infill='perforated';
  else if(/blacha|panel|płyta|hpl/i.test(drawing.panelType))it.infill='sheet';
  if(C.barLayout(drawing))Object.assign(it,{infillSpacing:drawing.infillSpacing,hbarCount:drawing.hbarCount,infillProfile:drawing.infillProfile});
  if(typeof renderSegments==='function')renderSegments();
 }else{
  it.qty=drawing.quantity;
  const L=C.rnd(C.length(drawing)/1000,6),H=C.rnd(drawing.heightMm/1000,6);
  if(it.type==='gate')Object.assign(it,{gateOpening:L,gateHeight:drawing.heightMm/10});
  if(it.type==='frame')Object.assign(it,{frameL:L,frameH:H});
  if(it.type==='platform')Object.assign(it,{platformL:L,platformH:H});
  if(it.type==='stairs'&&drawing.flight&&!C.validate(drawing).some(w=>w.code==='STAIR_CUSTOM')){
   const f=drawing.flight;
   Object.assign(it,{stairSteps:f.steps,stairRun:C.rnd(f.runMm/10,7),stairRise:C.rnd(f.riseMm/10,7),stairWidth:f.widthMm/10,height:f.railHeightMm/10,stairSides:String(f.sides),stairStringers:f.stringers});
   const profile=drawing.objects.find(o=>o.id===f.beamId)?.profile;
   if(profile)it.stairStringerProfile=profile;
   if(f.railProfile)it.stairHandrailProfile=f.railProfile;
   if(f.railPostProfile)it.stairPostProfile=f.railPostProfile;
  }
 }
 // updateAll() reads the visible form back into state. Update that form first,
 // otherwise its stale old value (e.g. bars) would resurrect deleted infill.
 if(typeof linear==='function'&&linear(it)){
  const select=document.getElementById('infill');
  if(select&&Array.from(select.options).some(o=>o.value===it.infill))select.value=it.infill;
 }
 for(const id of ['qty',...(linear(it)?['shape','postSpacing','height','topProfile','bottomProfile','postProfile','infillSpacing','infillProfile','hbarCount']:it.type==='stairs'?['height','stairSteps','stairRun','stairRise','stairWidth','stairSides','stairStringers','stairStringerProfile','stairPostProfile','stairHandrailProfile']:({gate:['gateOpening','gateHeight'],frame:['frameL','frameH'],platform:['platformL','platformH']})[it.type]||[])]){
  const el=$(id);if(!el)continue;
  if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===String(it[id])))el.add(new Option(it[id],it[id]));
  el.value=it[id];
 }
 if(typeof updateAll==='function')updateAll();
 editor.destroy();editor=null;$('bcDetailerDialog').close();baseline='';refresh();refreshSharedPreview();if(state.step===6&&typeof draw3D==='function'){draw3D($('view3d'),current(),mainCam,true);}
 const msg=$('bcStudioMessage');if(msg){msg.textContent=T('Rysunek zapisany w projekcie. PDF / CSV / JSON dołączy go do zapytania.','Drawing saved with the project and included in the RFQ.','Zeichnung mit dem Projekt gespeichert.');}
}
function open(){pendingItem=null;if(!state||!Array.isArray(state.items)||!state.items.length)return alert(T('Najpierw wybierz produkt.','Choose a product first.','Bitte zuerst ein Produkt auswählen.'));
 if(typeof saveForm==='function')saveForm();activeIndex=Math.max(0,Math.min(Number(state.selected)||0,state.items.length-1));const it=state.items[activeIndex];
 const doc=drawingFor(it,activeIndex),saved=state.detailSheets?.find(s=>s.itemIndex===activeIndex&&s.drawing?.productType===it.type)?.drawing;
 if(saved){
  for(const key of ['infillSpacing','infillProfile','hbarCount'])if(saved[key]==null&&it[key])doc[key]=it[key];
  doc.name=it.name||doc.name;doc.material=it.material||doc.material;doc.finish=it.finish||doc.finish;
  if(doc.flight){
   doc.flight.railProfile||=it.stairHandrailProfile;
   doc.flight.railPostProfile||=it.stairPostProfile;
  }
 }
 baseline=JSON.stringify(C.normalize(doc));editor?.destroy();editor=U.mount('#bcDetailerHost',{initial:doc});
 if(saved)compareAtOpen(it,doc);
 $('bcDetailerTitle').textContent='SteelVision · '+(C.PRODUCT_TYPES?.[validType(it.type)]||it.name||'Studio');
 $('bcDetailerDialog').showModal();$('bcDetailerHost').scrollTop=0;editor.resize();
}
function newItem(type,paired=false){
 if(state.items.length>=60)return alert('Limit 60 pozycji. Podziel zamówienie.');
 saveForm();
 const n=state.items.filter(it=>it.type===type&&pieceLength(it)>0).length+1;
 pendingItem=defaultItem(type,(type==='stairs'?'Schody ':'Balustrada ')+n,3);
 pendingItem.qty=1;pendingItem.shape='I';
 pendingItem.segments=[{name:'Front',length:3,angle:0,jointType:'Koniec',jointGap:0}];
 if(paired){pendingItem.infill='none';pendingItem.bottomProfile='Brak';pendingItem.name='Balustrada podwójna '+n}
 let model=drawingFor(pendingItem,-1);
 if(paired)model=C.addLowerRail(model);
 baseline=JSON.stringify(model);editor?.destroy();editor=U.mount('#bcDetailerHost',{initial:model});
 $('bcDetailerTitle').textContent='SteelVision · '+pendingItem.name+' • nowa pozycja';
 $('bcDetailerDialog').showModal();$('bcDetailerHost').scrollTop=0;editor.resize();
}
function close(){if(editor&&(editor.hasPending()||JSON.stringify(editor.getModel())!==baseline)&&!confirm(T('Odrzucić zmiany rysunku?','Discard drawing edits?','Änderungen verwerfen?')))return;
 pendingItem=null;editor?.destroy();editor=null;$('bcDetailerDialog').close();baseline='';}
function refresh(){const it=state?.items?.[Math.max(0,Math.min(Number(state.selected)||0,(state.items?.length||1)-1))],type=validType(it?.type),l=labels[type],name=C.PRODUCT_TYPES?.[type]||type;
 const b=$('bcDetailerButton'),secondary=$('bcDetailerGeometryButton'),current=$('bcStudioCategory'),hint=$('bcStudioHint');
 if(b)b.textContent=T('✎ Rysuj '+l[0]+' · edytuj detale','✎ Draw '+name+' · edit details','✎ '+name+' zeichnen');
 if(secondary)secondary.textContent=T('Otwórz studio rysunku: '+name,'Open '+name+' drawing studio','Zeichenstudio öffnen: '+name);
 if(current)current.textContent=name;
 if(hint)hint.textContent=T('Dodawaj, przesuwaj i duplikuj: '+l[1]+'.','Add, move and duplicate '+l[1]+'.','Elemente zeichnen, verschieben und duplizieren.');
 const msg=conflictNote(it,state?.detailSheets?.find(s=>s.itemIndex===state.selected&&s.drawing?.productType===type)?.drawing);
 const info=$('bcStudioGeometryBar')?.querySelector('span');
 if(info){info.textContent=msg||'Studio produktu · rysunki, podpory, mocowania';info.style.color=msg?'#9b410b':''}
 if(msg&&hint)hint.textContent=msg+' Otwórz Studio i wybierz, które dane zachować.';
 const existing=Array.isArray(state?.detailSheets)&&state.detailSheets.some(x=>x&&x.itemIndex===state.selected);
 for(const el of [b,secondary])if(el){el.dataset.saved=existing?'1':'0';el.title=existing?'Edytuj zapisany rysunek':'Utwórz rysunek i detale';}
}
let sharedView='front';
function refreshSharedPreview(){const box=$('sv5SharedSketch'),caption=$('sv5SharedCaption');if(!box||!state||!state.items?.length)return;
 const idx=Math.max(0,Math.min(Number(state.selected)||0,state.items.length-1)),it=state.items[idx],saved=Array.isArray(state.detailSheets)?state.detailSheets.find(x=>x.itemIndex===idx&&(x.drawing?.productType||'railing')===it.type):null;
 const doc=saved?.drawing||drawingFor(it,idx);box.innerHTML=U.drawingSvg(doc,'',sharedView);
 const notice=conflictNote(it,saved?.drawing);
 if(notice&&caption){caption.textContent=notice+' Otwórz Studio, aby uzgodnić dane.';return}
 if(caption)caption.textContent=saved?T('2D i 3D: ten sam zapisany model','2D and 3D use one saved model','2D und 3D: gemeinsames Modell'):
 T('Szkic roboczy — zapisz w Studiu, aby zsynchronizować model 3D','Draft sketch — save it to synchronize 3D','Entwurf — speichern, um 3D zu synchronisieren');
}
function mountSharedPreview(){const canvas=$('view3d');if(!canvas||$('sv5SharedGrid'))return;
 const wrapper=canvas.closest('.canvasWrap');if(!wrapper)return;
 const grid=document.createElement('section');grid.id='sv5SharedGrid';grid.setAttribute('aria-label','Wspólne studio szkicu i modelu przestrzennego');
 wrapper.parentNode.insertBefore(grid,wrapper);
 const sketch=document.createElement('section');sketch.className='sv5-shared-sketch';sketch.innerHTML='<div class="sv5-shared-head"><b>Szkic 2D · bieżąca konstrukcja</b><div><button type="button" data-sketch-view="front">Elewacja</button><button type="button" data-sketch-view="plan">Rzut</button><button type="button" id="sv5SharedEdit">✎ Edytuj szczegóły</button><button type="button" id="sv5SharedMax">⛶</button></div></div><div id="sv5SharedSketch" class="sv5-shared-canvas"></div><div id="sv5SharedCaption" class="sv5-shared-caption"></div>';
 grid.append(sketch,wrapper);
 $('sv5SharedEdit').addEventListener('click',open);
 sketch.querySelectorAll('[data-sketch-view]').forEach(b=>b.addEventListener('click',()=>{sharedView=b.dataset.sketchView;refreshSharedPreview()}));
 $('sv5SharedMax').addEventListener('click',()=>{sketch.classList.toggle('sv5-shared-max');$('sv5SharedMax').textContent=sketch.classList.contains('sv5-shared-max')?'× Zamknij':'⛶';});
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(state.step===6&&typeof draw3D==='function')requestAnimationFrame(()=>draw3D(canvas,current(),mainCam,false));}):null;
 observer?.observe(wrapper);window.svRefreshSharedPreview=refreshSharedPreview;refreshSharedPreview();
}
function init(){if($('bcDetailerButton'))return;
 const css=document.createElement('style');css.textContent=`
 #bcCompare{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#fff2da;border:1px solid #deb679;padding:12px 16px;color:#752e10;font-size:13px}
 #bcCompare small{flex:1 1 270px;font-size:12px}
 #bcCompare button{min-height:42px;border-radius:8px;border:1px solid #a48f78;padding:9px;color:#193850;background:#fff;cursor:pointer}
 #bcCompare #bcUseForm{background:#166358;color:white;border-color:#166358}
 #bcDetailerDialog{border:0;padding:0;width:min(97vw,1800px);height:min(95vh,1200px);max-width:97vw;max-height:95vh;overflow:hidden;border-radius:16px;background:#f1f5f8;color:#173248;box-shadow:0 30px 100px #091d3288}
 #bcDetailerDialog::backdrop{background:rgba(5,20,34,.80);backdrop-filter:blur(5px)}
 #bcDetailerDialog .bc-head{position:sticky;top:0;z-index:35;padding:11px 17px;background:#173952;color:white;display:flex;justify-content:space-between;align-items:center;gap:12px}
 #bcDetailerDialog .bc-head strong{font-size:14px;letter-spacing:.2px}
 #bcDetailerDialog .bc-head span{display:block;font-size:10px;color:#c2d6e2;margin-top:2px}
 #bcDetailerDialog .bc-head>div:last-child{display:flex;gap:8px;flex-wrap:wrap}
 #bcDetailerDialog .bc-head button{font-size:12px;min-height:36px;border-radius:8px}
 #bcDetailerDialog #bcDetailerHost{overflow:auto;max-height:calc(95vh - 65px);min-height:0;overscroll-behavior:contain}
 #bcDetailerDialog #sv-detailer{border:0;border-radius:0;overflow:visible}
 #bcStudioLauncher [data-new-cad]{color:#173952;border:1px solid #93b4c6;border-radius:9px;padding:10px 13px;background:#fff;cursor:pointer;min-height:43px;white-space:nowrap}
 #bcStudioLauncher [data-new-cad]:hover{background:#d7e9f1}
 #bcStudioLauncher{background:linear-gradient(115deg,#f0f6fa,#f7fafc);border:1px solid #cbdce7;border-radius:12px;padding:12px 14px;margin:13px 0;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;box-shadow:0 5px 14px #1b4a6509}
 #bcStudioLauncher .bc-studio-copy{flex:1;min-width:220px}
 #bcStudioLauncher .bc-studio-kicker{font-weight:800;color:#17415b;letter-spacing:.6px;font-size:10px;text-transform:uppercase}
 #bcStudioLauncher .bc-studio-title{font-weight:800;font-size:15px;color:#18364d;margin:3px 0 2px}
 #bcStudioLauncher .bc-studio-hint{font-size:11px;color:#60798a;margin:0;line-height:1.5}
 #bcDetailerButton{background:#153f5e!important;border:1px solid #174866!important;color:white!important;min-height:43px;padding:10px 15px!important;border-radius:9px!important;white-space:normal;box-shadow:0 4px 13px #19415e1f}
 #bcDetailerButton[data-saved="1"]{background:#235b6e!important}
 #bcStudioGeometryBar{display:flex;justify-content:space-between;align-items:center;gap:9px;flex-wrap:wrap;margin:12px 0;padding:10px 13px;border:1px solid #d2e1eb;background:#f5f9fc;border-radius:10px}
 #bcStudioGeometryBar span{font-size:11px;color:#45677c;font-weight:650}
 #bcDetailerGeometryButton{background:#183d57;color:white;border:0;border-radius:8px;padding:10px 14px;min-height:40px;cursor:pointer;font-weight:700}
 #sv5SharedGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;min-width:0;align-items:stretch;margin:0 0 16px}
 #sv5SharedGrid>*{min-width:0;min-height:0}
 #sv5SharedGrid .canvasWrap{width:100%;min-width:0;max-width:100%;margin:0;overflow:hidden;border-radius:12px;align-self:stretch}
 #sv5SharedGrid #view3d{display:block;width:100%;height:clamp(390px,48vh,650px)}
 #sv5SharedGrid .sv5-shared-sketch{display:flex;flex-direction:column;min-width:0;overflow:hidden;background:white;border:1px solid #d3e1e8;border-radius:12px;box-shadow:0 7px 21px #17394d0e}
 #sv5SharedGrid .sv5-shared-head{display:flex;justify-content:space-between;gap:9px;align-items:center;flex-wrap:wrap;padding:11px 12px;background:#f3f7fa;border-bottom:1px solid #d9e7ee}
 #sv5SharedGrid .sv5-shared-head b{font-size:12px;color:#163a52}
 #sv5SharedGrid .sv5-shared-head>div{display:flex;flex-wrap:wrap;gap:4px}
 #sv5SharedGrid .sv5-shared-head button{border:1px solid #bfcfda;background:#fff;color:#254c64;min-height:29px;padding:4px 8px;font-size:10px;border-radius:6px}
 #sv5SharedGrid .sv5-shared-canvas{height:clamp(340px,42vh,610px);min-width:0;overflow:hidden;padding:8px;background:#fff;display:flex;align-items:center;justify-content:center}
 #sv5SharedGrid .sv5-shared-canvas svg{width:100%;height:100%;display:block;object-fit:contain;min-width:0}
 #sv5SharedGrid .sv5-shared-caption{font-size:11px;color:#5a7689;padding:8px 12px;border-top:1px solid #e2ebf1}
 #sv5SharedGrid .sv5-shared-max{position:fixed;inset:10px;z-index:2147483000;box-shadow:0 0 0 120vmax #071b2bcf,0 25px 70px #0007}
 #sv5SharedGrid .sv5-shared-max .sv5-shared-canvas{height:auto;min-height:0;flex:1}
 @media(max-width:1250px){#sv5SharedGrid{grid-template-columns:minmax(0,1fr)}#sv5SharedGrid .sv5-shared-canvas{height:360px}#sv5SharedGrid #view3d{height:500px}}
 @media(max-width:650px){#sv5SharedGrid .sv5-shared-canvas{height:260px}#sv5SharedGrid #view3d{height:380px}#sv5SharedGrid .sv5-shared-head{padding:8px}#sv5SharedGrid .sv5-shared-head button{font-size:10px}}
 #bcoreSteelVisionV19QuoteTop{display:none!important}
 @media(max-width:800px){#bcDetailerDialog{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border-radius:0}#bcDetailerDialog #bcDetailerHost{max-height:calc(100dvh - 62px)}#bcDetailerDialog .bc-head{padding:9px 11px}}
 `;document.head.appendChild(css);
 const dialog=document.createElement('dialog');dialog.id='bcDetailerDialog';dialog.innerHTML='<div class="bc-head"><div><strong id="bcDetailerTitle">SteelVision · Studio rysunku</strong><span>Studio 11 · rysunek koncepcyjny</span></div><div><button type="button" class="soft" id="bcSaveDetails">✓ Zapisz do projektu</button><button type="button" class="ghost" id="bcCloseDetails">Zamknij ✕</button></div></div><div id="bcDetailerHost"></div>';document.body.appendChild(dialog);
 $('bcSaveDetails').addEventListener('click',save);$('bcCloseDetails').addEventListener('click',close);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 const launcher=document.createElement('section');launcher.id='bcStudioLauncher';launcher.innerHTML='<div class="bc-studio-copy"><span class="bc-studio-kicker">STEELVISION · STUDIO RYSUNKÓW</span><div class="bc-studio-title">Projektuj: <span id="bcStudioCategory">Balustrada</span></div><p class="bc-studio-hint" id="bcStudioHint">Dodawaj i edytuj profile, podpory oraz mocowania.</p><p id="bcStudioMessage" aria-live="polite" style="font-size:10px;color:#2a745e;margin:5px 0 0"></p></div>';
 const b=document.createElement('button');b.type='button';b.id='bcDetailerButton';b.textContent='✎ Rysuj i edytuj detale';b.addEventListener('click',open);launcher.appendChild(b);
 for(const [type,label] of [['railing',T('＋ Balustrada','＋ Railing','＋ Geländer')],['stairs',T('＋ Schody','＋ Stairs','＋ Treppe')]]){
  const btn=document.createElement('button');btn.type='button';btn.dataset.newCad=type;btn.textContent=label;
  btn.addEventListener('click',()=>newItem(type));launcher.appendChild(btn);
 }
 const paired=document.createElement('button');paired.type='button';paired.dataset.newCad='paired';
 paired.textContent=T('＋ Podwójna poręcz','＋ Double rail','＋ Doppelhandlauf');
 paired.addEventListener('click',()=>newItem('railing',true));launcher.appendChild(paired);
 const productArea=document.querySelector('.productGrid');if(productArea)productArea.insertAdjacentElement('afterend',launcher);
 else document.querySelector('.step[data-step-pane="1"] .stepBody')?.appendChild(launcher);
 const bar=document.createElement('div');bar.id='bcStudioGeometryBar';bar.innerHTML='<span>Studio produktu · rysunki, podpory, mocowania</span>';
 const extra=document.createElement('button');extra.type='button';extra.id='bcDetailerGeometryButton';extra.textContent='Otwórz studio rysunku';extra.addEventListener('click',open);bar.appendChild(extra);
 const position=$('miniGeometry')?.closest('.inlinePreview')||$('segments')?.closest('.section');if(position)position.insertAdjacentElement('afterend',bar);
 // Product cards update selected item without navigating away; observe their class and
 // also update on input, selection, and step changes. No alteration of existing handlers.
 let scheduled=false;const queue=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;refresh()})}};
 document.addEventListener('click',queue);document.addEventListener('change',queue);document.addEventListener('input',queue);
 const obs=new MutationObserver(queue);const group=document.querySelector('.productGrid');if(group)obs.observe(group,{subtree:true,attributes:true,attributeFilter:['class']});
 mountSharedPreview();refresh();
 const start=new URLSearchParams(location.search).get('studio');
 if(start==='schody'||start==='balustrada'||start==='podwojna'){
  const launch=()=>{if(!editor)newItem(start==='schody'?'stairs':'railing',start==='podwojna')};
  if(document.readyState==='complete')launch();
  else window.addEventListener('load',launch,{once:true});
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();