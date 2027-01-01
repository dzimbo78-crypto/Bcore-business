import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { steelAttachments } from '../artifacts/api-server/src/lib/steel-exports.ts';
const root = new URL('../artifacts/sales-platform/public/', import.meta.url);
function read(n: string): string { return readFileSync(new URL(n,root),'utf8'); }
const mod = { exports: {} as Record<string, (...a:any[])=>any> };
runInNewContext(read('steelvision-detailer-core.js'), { module:mod, globalThis:{}, console, Math, Date });
const C = mod.exports;
const base=C.base();
test('sample balcony matches 380 + 5140 + 380 mm and 2 pieces',()=>{
 const s=C.summary(base);assert.equal(s.lengthMm,5900);assert.equal(s.quantity,2);assert.equal(s.posts,9);assert.equal(s.under,7);
 assert.equal(s.plates,8);assert.equal(s.topRailM,5.9);
});
test('profile mass per metre uses outer minus hollow area',()=>{
 const p=C.profileSection('60x40x3');assert.ok(p.kgPerM>4&&p.kgPerM<5);
});
test('normalization bounds suspicious coordinates and limits objects',()=>{
 const d=C.normalize({...base,objects:[{id:'bad',kind:'under',xMm:Infinity,zMm:-99999,holeCount:500,plateWidthMm:-20}],heightMm:-10});
 assert.equal(d.objects.length,1);assert.equal(d.objects[0].zMm,-1000);
 assert.equal(d.objects[0].holeCount,16);assert.equal(d.heightMm,350);
});
test('escaping labels leaves no raw HTML',()=>{
 const x=C.esc('<img src=x onerror=alert(1)>');assert.ok(x.includes('&lt;img'));assert.ok(!x.includes('<img'));
});
test('plan path uses segment angles',()=>{
 const p=C.pathPoints(base);assert.equal(p.length,4);assert.ok(Math.abs(p[1][1]-380)<1);
 assert.ok(Math.abs(p[2][0]-5140)<1);assert.ok(Math.abs(p[3][1]-0)<1);
});
test('mount plate hole geometry is deterministic',()=>{
 const v=C.detailDims({plateWidthMm:120,plateHeightMm:25,holeCount:2,holeDiaMm:10});assert.deepEqual(JSON.parse(JSON.stringify(v.holes)),[{x:40,y:12.5},{x:80,y:12.5}]);
});
test('DXF contains mounted objects and valid sections',()=>{
 const d=C.toDXF(base);assert.ok(d.startsWith('0\nSECTION'));assert.ok(d.includes('HOLES'));assert.ok(d.includes('MOUNTS'));assert.ok(d.endsWith('0\nEOF\n'));
});
test('duplicate posts yield geometry error',()=>{
 const d=structuredClone(base);d.objects.push({...d.objects[0],id:'duplicate'});
 assert.ok(C.validate(d).some((e:{code:string})=>e.code==='POST_DUP'));
});
test('quote portal still loads existing full-project email bridge exactly once',()=>{
 const html=read('bcore-steelvision.html');assert.equal((html.match(/bcore-steelvision-bridge\.js/g)||[]).length,1);
 assert.equal((html.match(/bcore-detailer-integration\.js/g)||[]).length,1);
 assert.ok(html.includes('steelvision-detailer-core.js')&&html.includes('steelvision-detailer-ui.js'));
});
test('bridge includes saved drawings in state and does not intercept server mail',()=>{
 const integration=read('bcore-detailer-integration.js');const bridge=read('bcore-steelvision-bridge.js');
 assert.ok(integration.includes('state.detailSheets=['));assert.ok(integration.includes('it.segments=drawing.segments.map'));
 assert.ok(bridge.includes('JSON.parse(JSON.stringify({'));assert.ok(bridge.includes('project,state,report:') && bridge.includes('detailerConsistency()'));
 assert.ok(bridge.includes('stageDraft(design,note)'));
});
const design={quoteId:'SV20261110-abcde',project:{projectName:'Balustrada 514'},state:{items:[{name:'Balustrada',type:'railing',qty:2,segments:[{length:.38,angle:90},{length:5.14,angle:0},{length:.38,angle:-90}]}],detailSheets:[{itemIndex:0,itemName:'Balustrada',drawing:base}]},report:{createdAt:'2026-11-10T09:00:00.000Z',issues:[],recommendations:[]}};
const contact={name:'Klient testowy',email:'test@example.invalid',category:'Balustrady',message:'Test zapytania',phone:''};
test('email attachment generation retains PDF CSV and JSON with detailer',()=>{
 const a=steelAttachments(contact,design,'BCS-000024');assert.equal(a.length,3);
 assert.deepEqual(a.map(x=>x.filename.split('.').pop()),['pdf','csv','json']);
 const pdf=Buffer.from(a[0].content,'base64').toString('latin1');
 assert.ok(pdf.startsWith('%PDF-1.4'));assert.ok(pdf.includes('DETAIL DRAWING'));
 assert.ok(pdf.includes('MOUNTING DETAIL'));
 assert.ok(pdf.includes('MOUNTING SCHEDULE'));
 assert.ok(pdf.includes('face left')&&pdf.includes('wall'));assert.ok(pdf.endsWith('%%EOF\n'));
 const csv=Buffer.from(a[1].content,'base64').toString('utf8');assert.ok(csv.includes('design.state.detailSheets[0].drawing.objects'));
 const json=JSON.parse(Buffer.from(a[2].content,'base64').toString('utf8'));
 assert.equal(json.design.state.detailSheets[0].drawing.schema,3);
});
test('email artifact generation is deterministic for identical retries',()=>{
 const x=steelAttachments(contact,design,'BCS-000024'),y=steelAttachments(contact,design,'BCS-000024');
 assert.deepEqual(x,y);
});

test('wall and underside mounting faces survive normalization and BOM',()=>{
 const d=structuredClone(base);
 d.objects.find((o:any)=>o.id==='m1').face='underside';
 d.objects.find((o:any)=>o.id==='w1').face='right';
 const normal=C.normalize(d);
 assert.equal(normal.objects.find((o:any)=>o.id==='m1').face,'underside');
 assert.equal(normal.objects.find((o:any)=>o.id==='w1').face,'right');
 const bill=C.bom(normal).map((x:any)=>x.name).join(' | ');
 assert.ok(bill.includes('Mocowanie do ściany (right)'));
 assert.ok(bill.includes('Wspornik od spodu'));
});
test('duplicate multiple supports makes unique copies preserving surfaces',()=>{
 const r=C.duplicateObjects(base,['w1','m1'],150,0);
 assert.equal(r.ids.length,2);
 assert.equal(new Set(r.drawing.objects.map((x:any)=>x.id)).size,r.drawing.objects.length);
 assert.equal(r.drawing.objects.find((o:any)=>o.id===r.ids[0]).kind,'wall');
 assert.equal(r.drawing.objects.find((o:any)=>o.id===r.ids[1]).kind,'under');
 assert.equal(r.drawing.objects.find((o:any)=>o.id===r.ids[0]).xMm,150);
});
test('repeat multiple objects at fixed increments without altering originals',()=>{
 const original=base.objects.find((o:any)=>o.id==='m1');
 const result=C.repeatObjects(base,['m1'],3,500);
 assert.equal(result.ids.length,3);
 const coords=result.ids.map((id:string)=>result.drawing.objects.find((o:any)=>o.id===id).xMm);
 assert.deepEqual(JSON.parse(JSON.stringify(coords)),[original.xMm+500,original.xMm+1000,original.xMm+1500]);
 assert.equal(base.objects.find((o:any)=>o.id==='m1').xMm,original.xMm);
});
test('bulk move and distribute respect coordinates and snap bounds',()=>{
 const moved=C.transformObjects(base,['p3','p4'],{dx:100,dz:20});
 assert.equal(moved.objects.find((o:any)=>o.id==='p3').xMm,base.objects.find((o:any)=>o.id==='p3').xMm+100);
 assert.equal(moved.objects.find((o:any)=>o.id==='p4').zMm,20);
 const evenly=C.transformObjects(base,['p3','p4','p5'],{space:true});
 assert.ok(evenly.objects.every((o:any)=>Number.isFinite(o.xMm)));
});
test('different top and bottom rail sections influence estimated mass independently',()=>{
 const heavy=structuredClone(base),lighter=structuredClone(base);
 heavy.topRail='60x40x3';heavy.bottomRail='60x40x3';
 lighter.topRail='60x40x3';lighter.bottomRail='40x40x2';
 assert.ok(C.summary(heavy).massKgEstimate>C.summary(lighter).massKgEstimate);
});
test('DXF includes separate layers for underside/wall mounts and supports',()=>{
 const dxf=C.toDXF(base);
 assert.ok(dxf.includes('MOUNTS_WALL')&&dxf.includes('MOUNTS_UNDERSIDE'));
 assert.ok(dxf.includes('SUPPORTS')&&dxf.includes('HOLES'));
});
test('editor UI has repeat, multi-select, clipboard and mount kind controls',()=>{
 const ui=read('steelvision-detailer-ui.js');
 const css=read('steelvision-detailer.css');
 for (const marker of ['data-action="duplicate"','data-action="copy"','data-action="paste"','data-action="repeat"','data-action="align-z"','data-action="space-x"','data-edit="kind"','faceSelect','ref.selection']) {
  assert.ok(ui.includes(marker),marker);
 }
 assert.ok(css.includes('.sv-bulk'));
});


test('v4 includes eight context-specific drafting templates with editable elements',()=>{
 for(const family of ['railing','fence','stairs','gate','frame','platform','screen','custom']){
  const drawing=C.productPreset(family,{name:family+' QA',quantity:2});
  const geom=C.summary(drawing);
  assert.equal(drawing.productType,family);
  assert.equal(drawing.name,family+' QA');
  assert.ok(drawing.objects.length>=2,family+' should initialize editable geometry');
  assert.ok(geom.lengthMm>0);
  assert.ok(!C.validate(drawing).some((x:any)=>x.level==='error'),family+' has blocking geometry');
  assert.ok(C.toDXF(drawing).includes('EOF'));
 }
});
test('v4 structural primitives survive JSON normalization and DXF export',()=>{
 const source=C.productPreset('stairs',{steps:8,lengthMm:2880});
 assert.ok(source.objects.some((x:any)=>x.kind==='step'));
 assert.ok(source.objects.some((x:any)=>x.kind==='beam'));
 const loaded=C.normalize(JSON.parse(JSON.stringify(source)));
 assert.ok(loaded.objects.some((x:any)=>x.kind==='beam'&&x.spanMm>0));
 assert.ok(C.toDXF(loaded).includes('STEPS'));
});
test('v4 gate drawings include hinge positions and export to vector geometry',()=>{
 const d=C.productPreset('gate',{lengthMm:3700,heightMm:1800});
 assert.equal(d.objects.filter((x:any)=>x.kind==='hinge').length,2);
 assert.ok(C.toDXF(d).includes('HINGES'));
});
test('v4 independent view panels clip correctly and support focus/zoom',()=>{
 const ui=read('steelvision-detailer-ui.js'),css=read('steelvision-detailer.css'),html=read('bcore-steelvision.html');
 for(const token of ['sv-quickviews','sv-mainpanel','data-maximize','data-zoom','view===\x27sheet\x27?det+plan:\x27\x27','sv-panehead'])
   assert.ok(ui.includes(token),'UI missing '+token);
 for(const token of ['overflow:hidden','sv-maximized','sv-minipaper','min-width:0'])
   assert.ok(css.includes(token),'CSS missing '+token);
 assert.ok(html.includes('bcore-studio-polish.css?v=4'));
});
test('v4 B-CORE drawing launcher follows product selection and keeps RFQ bridge',()=>{
 const integration=read('bcore-detailer-integration.js'),bridge=read('bcore-steelvision-bridge.js');
 for(const type of ['railing','fence','stairs','gate','frame','platform','screen','custom'])
   assert.ok(integration.includes(type),type);
 assert.ok(integration.includes("productArea.insertAdjacentElement('afterend',launcher)"));
 assert.ok(integration.includes('bcDetailerGeometryButton'));
 assert.ok(integration.includes('state.detailSheets=['));
 assert.ok(integration.includes('if(typeof linear===') && integration.includes('it.segments=drawing.segments.map'));
 assert.ok(bridge.includes('stageDraft(design,note)'));
});
test('v4 mail PDF includes category-specific sheets for stairs and gates',()=>{
 const stairs=C.productPreset('stairs',{steps:7,lengthMm:2800});
 const gate=C.productPreset('gate',{lengthMm:3800});
 const src={quoteId:'SV-4-PREVIEW',state:{items:design.state.items,detailSheets:[
  {itemIndex:0,productType:'stairs',drawing:stairs},{itemIndex:0,productType:'gate',drawing:gate}
 ]},report:design.report};
 const attachments=steelAttachments(contact,src,'BCS-000041');
 assert.equal(attachments.length,3);
 const pdf=Buffer.from(attachments[0].content,'base64').toString('latin1');
 assert.ok(pdf.includes('STAIRS')&&pdf.includes('GATE'));
 assert.ok(pdf.includes('MOUNTING SCHEDULE'));
 const json=JSON.parse(Buffer.from(attachments[2].content,'base64').toString('utf8'));
 assert.equal(json.design.state.detailSheets.length,2);
});


test('v4 stale-category quote guard is present on client and server',()=>{
 const bridge=read('bcore-steelvision-bridge.js');
 assert.ok(bridge.includes('saved drawing belongs to'));
 const server=readFileSync(new URL('../artifacts/api-server/src/routes/steel-enquiries.ts',import.meta.url),'utf8');
 assert.ok(server.includes('stale_detail_sheet'));
});


test("v5: extra top rail geometry is shared by 2D, 3D, BOM and DXF",()=>{
 const d=structuredClone(base);
 d.extraProfiles=[{id:"extra1",label:"Second upper rail",profile:"60x40x3",fromMm:380,toMm:5520,gapMm:110,sideMm:45}];
 const model=C.normalize(d),sc=C.sceneFrom(model),mass=C.summary(model);
 const rails=sc.lines.filter((l:any)=>l.kind==="accent"&&l.profile==="60x40x3");
 assert.ok(rails.length>=4);
 assert.equal(mass.extraRailM,5.14);
 assert.ok(mass.massKgEstimate>C.summary(base).massKgEstimate);
 assert.ok(C.toDXF(model).includes("EXTRA_TOP_PROFILES"));
 assert.ok(C.bom(model).some((r:any)=>r.name.includes("Dodatkowy profil górny")&&r.lengthMm===5140));
 const z=C.extraProfileHeight(model,model.extraProfiles[0]);
 assert.ok(rails.some((r:any)=>Math.abs(r.a[2]-z/1000)<1e-6));
});
test("v5: saved legacy v4 project without extra profiles remains valid",()=>{
 const old=structuredClone(base);delete old.extraProfiles;
 const upgraded=C.normalize(old);
 assert.equal(upgraded.schema,3);assert.equal(upgraded.extraProfiles.length,0);
 assert.ok(C.sceneFrom(upgraded).lines.length>0);
});
test("v5: 3D scene shares exactly the sketch attachment location and panel geometry",()=>{
 const d=structuredClone(base);d.objects.find((x:any)=>x.kind==="under").xMm=990;
 d.objects.find((x:any)=>x.kind==="wall").face="right";
 const scene=C.sceneFrom(d);
 assert.equal(scene.plates.length,d.objects.filter((x:any)=>["plate","under","wall","hinge"].includes(x.kind)).length);
 assert.ok(scene.anchors.length>=scene.plates.length);
 assert.ok(scene.panels.length>0);
 const p=C.atStation(d,990);
 assert.ok(scene.plates.some((x:any)=>Math.abs(x.p[0]-p[0]/1000)<1e-4));
});
test("v5: studio has live 3D canvas alongside 2D with adaptive fitted layout",()=>{
 const ui=read("steelvision-detailer-ui.js"),css=read("steelvision-detailer.css"),integration=read("bcore-detailer-integration.js"),html=read("bcore-steelvision.html");
 for(const key of ["sv5-dual","data-sv-3d","drawPreview3D","add-extra-profile","data-rail-prop","sceneFrom"])
  assert.ok(ui.includes(key),key);
 for(const key of ["sv5-dual","minmax(0,1fr)","sv-preview3d","sv-extra-row"])
  assert.ok(css.includes(key),key);
 for(const key of ["sv5SharedGrid","sv5SharedSketch","svRefreshSharedPreview","mountSharedPreview"])
  assert.ok(integration.includes(key),key);
 assert.ok(html.includes("if(sheet?.drawing && window.SVDetailCore?.sceneFrom)"));
 assert.ok(html.includes("window.svRefreshSharedPreview?.()"));
 assert.ok(html.includes("profil dodatkowy"));
});
test("v5: PDF/CSV/JSON email artefacts contain extra rail drawing and exact editable values",()=>{
 const d=structuredClone(base);
 d.extraProfiles=[{id:"top-2",label:"Secondary rail",profile:"60x40x3",fromMm:0,toMm:5900,gapMm:90,sideMm:35}];
 const data=structuredClone(design);data.state.detailSheets[0].drawing=d;
 const attachments=steelAttachments(contact,data,"BCS-0055");
 assert.equal(attachments.length,3);
 const pdf=Buffer.from(attachments[0].content,"base64").toString("latin1");
 assert.ok(pdf.includes("EXTRA TOP PROFILES"));assert.ok(pdf.includes("Secondary rail"));
 const json=JSON.parse(Buffer.from(attachments[2].content,"base64").toString("utf8"));
 assert.equal(json.design.state.detailSheets[0].drawing.extraProfiles[0].gapMm,90);
 const csv=Buffer.from(attachments[1].content,"base64").toString("utf8");
 assert.ok(csv.includes("extraProfiles[0].sideMm"));
});


test('v6 CAD: rotating and orienting plates affects true 3D positions and DXF',()=>{
 const d=structuredClone(base);
 d.objects.push({id:'w3',kind:'wall',label:'QA rotated wall plate',face:'right',xMm:470,zMm:460,plateWidthMm:120,plateHeightMm:80,holeCount:4,holeDiaMm:10,holePattern:'grid',holeEdgeMm:15,rotationDeg:47,yawDeg:30});
 const model=C.normalize(d);
 const mount=model.objects.find((o:any)=>o.id==='w3');
 assert.equal(mount.rotationDeg,47);assert.equal(mount.yawDeg,30);
 const pts=C.mountPoints2D(mount);assert.equal(pts.holes.length,4);
 assert.ok(pts.corners[0].x!==470-60);
 const scene=C.sceneFrom(model),plate=scene.plates.find((p:any)=>p.mountId==='w3');
 assert.equal(plate.surface,'face_minus');assert.equal(plate.rotationDeg,47);assert.ok(plate.uAxis&&plate.vAxis);
 assert.ok(C.toDXF(model).includes('MOUNTS_WALL'));
});
test('v6 CAD: snap points are optional and use deterministic geometry',()=>{
 const points=C.referencePoints(base);assert.ok(points.some((p:any)=>p.kind==='end'&&p.xMm===0));
 assert.equal(C.snapToReference(base,7,0,{enabled:true,radiusMm:25}).xMm,0);
 assert.equal(C.snapToReference(base,7,0,{enabled:false}).xMm,7);
});
test('v6 CAD: workshop drawing data contains exact X/Z, holes and profile cuts',()=>{
 const d=structuredClone(base),o=d.objects.find((o:any)=>o.kind==='wall');o.rotationDeg=25;o.yawDeg=45;o.holePattern='grid';
 const report=C.fabricationPlan(d);
 assert.equal(report.lengthMm,5900);
 const mount=report.mounts.find((x:any)=>x.id===o.id);
 assert.equal(mount.rotationDeg,25);assert.equal(mount.yawDeg,45);
 assert.equal(mount.holes.length,o.holeCount);
 assert.ok(report.positions.length>0&&report.pieces.length>0);
});
test('v6 CAD: UI contains collapsible tool panels, angle controls and dimensioned A3 package',()=>{
 const ui=read('steelvision-detailer-ui.js'),css=read('steelvision-detailer.css');
 for(const word of ['decoratePanels','sv-panelcard',"field(\'rotationDeg\'",'data-action="show-points"','data-action="snap-points"','fabri'+'cationHTML','data-helper-kind','data-action="print"','sv-rotate-handle','rotationDrag'])assert.ok(ui.includes(word),word);
 assert.ok(ui.includes("ev.stopPropagation()"),'editor events must not trigger calculator navigation');
 assert.ok(css.includes('.sv-panelcard')&&css.includes('.sv-cadbar'));
});
test('v6 CAD: PDF email attachment includes rotated plate and dimensioned mount pages',()=>{
 const source=structuredClone(design);
 source.state.detailSheets[0].drawing.objects.find((o:any)=>o.kind==='wall').rotationDeg=37;
 source.state.detailSheets[0].drawing.objects.find((o:any)=>o.kind==='wall').yawDeg=25;
 const a=steelAttachments(contact,source,'BCS-0000QA6');
 assert.equal(a.length,3);
 const pdf=Buffer.from(a[0].content,'base64').toString('latin1');
 assert.ok(pdf.includes('DIMENSIONED MOUNT PLATE'));
 assert.ok(pdf.includes('Hole coordinates from left'));
 assert.ok(pdf.includes('Orientation in assembly'));
 const json=JSON.parse(Buffer.from(a[2].content,'base64').toString('utf8'));
 assert.equal(json.design.state.detailSheets[0].drawing.objects.find((o:any)=>o.kind==='wall').rotationDeg,37);
});

test('v6 interactive 3D preview renders true rotated mounting plate polygons',()=>{
 const ui=read('steelvision-detailer-ui.js');
 assert.ok(ui.includes('const axisU=pl.uAxis'));
 assert.ok(ui.includes('pl.vAxis'));
 assert.ok(ui.includes('corners.slice(1).forEach'));
});


test('v7 universal mounting detail templates are available in all 8 product categories',()=>{
 for(const category of Object.keys(C.PRODUCT_TYPES)){
  const project=C.productPreset(category);
  const result=C.insertMountPreset(project,'',Math.round(C.length(project)/2),500);
  assert.equal(result.ids.length,1,category);
  const o=result.drawing.objects.find((x:any)=>x.id===result.ids[0]);
  assert.equal(o.mountTo,C.MOUNT_PRESETS[category].mountTo);
  assert.equal(o.kind,C.MOUNT_PRESETS[category].kind);
  assert.ok(C.sceneFrom(result.drawing).plates.length>0);
 }
});
test('v7 paired mounting plates preserve right/left sides, local offset and group identity',()=>{
 const source=C.productPreset('frame'),result=C.makeBilateralPlates(source,source.objects[0].id,74);
 assert.equal(result.ids.length,2);
 const [left,right]=result.ids.map((id:string)=>result.drawing.objects.find((o:any)=>o.id===id));
 assert.equal(left.face,'left');assert.equal(right.face,'right');
 assert.equal(left.assemblySide,'left');assert.equal(right.assemblySide,'right');
 assert.equal(left.assemblyId,right.assemblyId);
 assert.equal(left.sideOffsetMm,-37);assert.equal(right.sideOffsetMm,37);
 const scene=C.sceneFrom(result.drawing);
 assert.ok(scene.plates.some((x:any)=>x.mountId===left.id&&x.assemblyId===left.assemblyId));
 assert.ok(scene.plates.some((x:any)=>x.mountId===right.id&&x.assemblyId===right.assemblyId));
 assert.notEqual(scene.plates.find((x:any)=>x.mountId===left.id).p[1],scene.plates.find((x:any)=>x.mountId===right.id).p[1]);
});
test('v7 custom hole centre positions survive normalization, DXF and workshop plan',()=>{
 const original=C.productPreset('gate'),r=C.insertMountPreset(original,'gate-hinge',700,950);
 const id=r.ids[0],o=r.drawing.objects.find((x:any)=>x.id===id);
 o.holeCount=3;o.plateWidthMm=150;o.plateHeightMm=90;o.plateThicknessMm=9;
 o.holePoints=[{x:17.5,y:12},{x:80.5,y:39},{x:137.5,y:78}];
 const d=C.normalize(JSON.parse(JSON.stringify(r.drawing))),p=d.objects.find((x:any)=>x.id===id);
 const dims=C.detailDims(p);
 assert.equal(dims.holes.length,3);
 assert.equal(dims.holes[0].x,17.5);
 assert.equal(dims.holes[1].y,39);
 assert.equal(C.fabricationPlan(d).mounts.find((x:any)=>x.id===id).plateThicknessMm,9);
 assert.ok(C.toDXF(d).includes('HOLES'));
 assert.equal(C.sceneFrom(d).anchors.filter((x:any)=>x.mountId===id).length,3);
});
test('v7 exact plate variants are not merged in BOM with different hole coordinates',()=>{
 const d=C.productPreset('screen');
 const a=C.insertMountPreset(d,'screen-wall',250,600);
 const b=C.insertMountPreset(a.drawing,'screen-wall',700,600);
 const x=a.ids[0],y=b.ids[0];
 b.drawing.objects.find((o:any)=>o.id===x).holePoints=[{x:18,y:18},{x:62,y:18}];
 b.drawing.objects.find((o:any)=>o.id===y).holePoints=[{x:22,y:18},{x:62,y:18}];
 const entries=C.bom(b.drawing).filter((r:any)=>String(r.name).startsWith('Mocowanie do ściany'));
 assert.ok(entries.length>=2,'Different hole-axis patterns need different production BOM items');
});
test('v7 HTML/CSS exposes exact editable detail dialog and category defaults',()=>{
 const ui=read('steelvision-detailer-ui.js'),css=read('steelvision-detailer.css'),html=read('bcore-steelvision.html');
 for(const marker of ['sv-detail-modal','sv-detail-plate-svg','data-detail-hole','data-detail-prop','make-plate-pair','add-category-mount','mountDetailHTML','detailDrag']){
  assert.ok(ui.includes(marker),marker);
 }
 assert.ok(css.includes('.sv-detail-layout')&&css.includes('sv-detail-hole-table'));
 assert.ok(html.includes('steelvision-detailer-ui.js?v=11'));
 assert.equal((html.match(/bcore-steelvision-bridge\.js/g)||[]).length,1);
});
test('v7 mail package carries manual hole layouts, mounting side and exact X/Y coordinates in PDF and CSV',()=>{
 const d=C.productPreset('stairs'),r=C.insertMountPreset(d,'stair-side',1100,700);
 const mount=r.drawing.objects.find((x:any)=>x.id===r.ids[0]);
 mount.holeCount=3;mount.holePoints=[{x:17.5,y:12.5},{x:66.5,y:55.5},{x:169,y:79.5}];mount.plateThicknessMm=11;
 const design2={quoteId:'SV-V7-TEST',project:{projectName:'Stairs technical sample'},state:{items:[{name:'Stairs',type:'stairs',qty:1,segments:[{length:3.2,angle:0}]}],detailSheets:[{itemIndex:0,itemName:'Stairs',drawing:r.drawing}]},report:{createdAt:'2026-11-10T14:00:00.000Z',issues:[]}};
 const attachments=steelAttachments(contact,design2,'BCS-V7-TEST');
 assert.equal(attachments.length,3);
 const pdf=Buffer.from(attachments[0].content,'base64').toString('latin1');
 assert.ok(pdf.includes('DIMENSIONED MOUNT PLATE'));
 assert.ok(pdf.includes('17.5'));
 assert.ok(pdf.includes('66.5'));
 assert.ok(pdf.includes('target profile'));
 const csv=Buffer.from(attachments[1].content,'base64').toString('utf8');
 assert.ok(csv.includes('holePoints[0].x'));
 const json=JSON.parse(Buffer.from(attachments[2].content,'base64').toString('utf8'));
 assert.equal(json.design.state.detailSheets[0].drawing.objects.find((x:any)=>x.id===mount.id).holePoints[1].y,55.5);
});


test('v8: removing infill across all eight product families clears every representation',()=>{
 for(const family of Object.keys(C.PRODUCT_TYPES)){
  const model=C.productPreset(family),cleared=C.setInfill(model,'Brak');
  assert.equal(cleared.panelType,'Brak',family);
  assert.equal(cleared.objects.filter((o:any)=>o.kind==='panel').length,0,family);
  assert.equal(C.summary(cleared).panelM2,0,family);
  assert.equal(C.sceneFrom(cleared).panels.length,0,family);
  assert.ok(!C.bom(cleared).some((p:any)=>p.unit==='m²'),family);
  assert.ok(!C.toDXF(cleared).includes('\nPANELS\n'),family);
  const restored=C.setInfill(cleared,'Szkło');
  assert.equal(restored.panelType,'Szkło');
 }
});
test('v8: underside slab bracket is a real stem with two one-hole mounting tabs',()=>{
 for(const family of Object.keys(C.PRODUCT_TYPES)){
  const project=C.setInfill(C.productPreset(family),'Brak');
  const beforeCount=project.objects.length;
  const out=C.insertUndersideBracket(project,C.length(project)/2);
  assert.equal(out.ids.length,3,family);
  assert.equal(out.drawing.objects.length,beforeCount+3,family);
  const assembly=out.drawing.objects.filter((o:any)=>o.assemblyId===out.assemblyId);
  assert.equal(assembly.length,3,family);
  assert.equal(assembly.filter((o:any)=>o.kind==='support').length,1,family);
  const tabs=assembly.filter((o:any)=>o.kind==='plate');
  assert.equal(tabs.length,2,family);
  assert.ok(tabs.every((x:any)=>x.face==='underside'&&x.mountTo==='slab'&&x.holeCount===1));
  assert.notEqual(tabs[0].xMm,tabs[1].xMm);
  const rendered=C.sceneFrom(out.drawing);
  assert.equal(rendered.plates.filter((p:any)=>p.assemblyId===out.assemblyId).length,2,family);
  assert.ok(rendered.anchors.filter((p:any)=>out.ids.includes(p.mountId)).length>=2);
  assert.ok(C.fabricationPlan(out.drawing).pieces.some((p:any)=>p.label.includes('profil wspornika')));
 }
});
test('v8: removing just one bracket tab keeps support and other tab editable',()=>{
 const out=C.insertUndersideBracket(C.setInfill(C.productPreset('railing'),'Brak'),1450);
 const d=C.normalize(out.drawing);d.objects=d.objects.filter((o:any)=>o.id!==out.ids[1]);
 assert.equal(d.objects.filter((o:any)=>o.assemblyId===out.assemblyId).length,2);
 assert.equal(C.sceneFrom(d).plates.filter((o:any)=>o.assemblyId===out.assemblyId).length,1);
 assert.ok(C.toDXF(d).includes('MOUNTS_PLATES'));
});
test('v8: advanced calculator has quick configuration and authoritative CAD mounting BOM',()=>{
 const ui=read('steelvision-detailer-ui.js'),core=read('steelvision-detailer-core.js');
 const html=read('bcore-steelvision.html');
 const integration=read('bcore-detailer-integration.js');
 assert.ok(ui.includes('data-infill-choice'));
 assert.ok(ui.includes('data-action="remove-infill"'));
 assert.ok(ui.includes('data-action="add-underside-bracket"'));
 assert.ok(ui.includes('data-action="select-assembly"'));
 assert.ok(core.includes('function insertUndersideBracket'));
 assert.ok(core.includes('function setInfill'));
 assert.ok(html.includes('CAD · wspornik pionowy'));
 assert.ok(html.includes('if(detail&&Array.isArray(detail.objects))'));
 assert.ok(html.includes('steelvision-detailer-ui.js?v=11'));
 assert.ok(integration.includes("if(drawing.panelType==='Brak')it.infill='none'"));
 assert.ok(integration.includes('select.value=it.infill'),'form must not override CAD removal during updateAll');
 assert.equal((html.match(/bcore-steelvision-bridge\.js/g)||[]).length,1);
});
test('v8: email package receives explicit no-infill and both underside fixing tabs',()=>{
 const photo=C.insertUndersideBracket(C.setInfill(base,'Brak'),1200);
 const payload=structuredClone(design);
 payload.state.detailSheets=[{itemIndex:0,productType:'railing',drawing:photo.drawing}];
 const files=steelAttachments(contact,payload,'BCS-V8-PHOTO');
 assert.equal(files.length,3);
 const pdf=Buffer.from(files[0].content,'base64').toString('latin1');
 assert.ok(pdf.includes('Infill / wypelnienie: Brak'));
 assert.ok(pdf.includes('MOUNTING SCHEDULE'));
 const json=JSON.parse(Buffer.from(files[2].content,'base64').toString('utf8'));
 const received=json.design.state.detailSheets[0].drawing;
 assert.equal(received.panelType,'Brak');
 assert.equal(received.objects.filter((o:any)=>o.assemblyId===photo.assemblyId).length,3);
 assert.equal(received.objects.filter((o:any)=>o.assemblyId===photo.assemblyId&&o.holeCount===1).length,2);
 const csv=Buffer.from(files[1].content,'base64').toString('utf8');
 assert.ok(csv.includes('assemblyId'));
 assert.ok(csv.includes('underside'));
});

test('v9 bottom datum agrees in DXF, model, drawing and attached report',()=>{
 const d=C.productPreset('gate'),o=d.objects.find((v:any)=>v.kind==='wall');
 Object.assign(o,{plateWidthMm:160,plateHeightMm:90,holeCount:4,holePoints:[{x:20,y:14.5},{x:140,y:65.25}]});
 const pk=C.workshopPacket(d),plate=pk.plates.find((v:any)=>v.mount.widthMm===160);
 assert.equal(plate.mount.holeCount,2);
 assert.equal(C.mountPoints2D(o).holes[0].z,o.zMm+30.5);
 const hole=C.sceneFrom(d).anchors.find((a:any)=>a.mountId===o.id);
 assert.ok(Math.abs(hole.p[2]*1000-o.zMm-30.5)<.001);
 const v=C.sheetView(pk,'plate',plate);
 assert.ok(v.circles[0][1]>v.circles[1][1]);
 const source={state:{items:[{type:'gate'}],detailSheets:[{itemIndex:0,drawing:d}]}};
 const pdf=Buffer.from(steelAttachments(contact,source,'BCS-QA9')[0].content,'base64').toString('ascii');
 assert.match(pdf,/Y 75\.5 /);assert.match(pdf,/Y 24\.75 /);
 assert.equal(C.validate(d).filter((x:any)=>x.code==='HOLE_COLLISION').length,0);
 o.holePoints[1]={x:23,y:15};
 assert.ok(C.validate(d).some((x:any)=>x.level==='error'&&x.code==='HOLE_COLLISION'));
 o.holePoints[1]={x:1,y:15};
 assert.ok(C.validate(d).some((x:any)=>x.level==='error'&&x.code==='HOLE_OUTSIDE'));
});
test('v9 no omitted drawing variants, phantom rails, or support plates',()=>{
 const d=C.productPreset('stairs',{steps:20,heightMm:3600,lengthMm:5600});
 assert.equal(d.heightMm,3600);
 const pk=C.workshopPacket(d);
 assert.ok(!pk.p.pieces.some((x:any)=>/Profil (górny|dolny)/.test(x.label)));
 assert.equal(pk.p.pieces.filter((x:any)=>x.label.startsWith('Stopień')).length,20);
 assert.equal(pk.plates.length,0);
 assert.equal(pk.p.pieces.find((x:any)=>x.label.includes('Policzek')).lengthMm,C.rnd(Math.hypot(3600,5600),3));
 for(let j=0;j<39;j++)d.objects.push({kind:'plate',id:'X'+j,plateWidthMm:150+j,holeCount:1});
 const files=steelAttachments(contact,{state:{items:[{type:'stairs'}],detailSheets:[{itemIndex:0,drawing:d}]}},'QA-D39');
 assert.match(Buffer.from(files[0].content,'base64').toString('ascii'),/DIMENSIONED MOUNT PLATE D39/);
});
test('v9 Studio sheets support all products, long labels, and escaped project notes',()=>{
 const ctx:any={SVDetailCore:C};
 runInNewContext(read('steelvision-detailer-ui.js'),ctx);
 for(const family of Object.keys(C.PRODUCT_TYPES)){
  const d=C.insertUndersideBracket(C.productPreset(family),1000).drawing;
  d.notes=['<script>unsafe</script>'];
  const html=ctx.SVDetailer.fabricationHTML(d);
  assert.match(html,/Położenie|położenie/);assert.match(html,/Od góry/);assert.match(html,/Y od dołu/);
  assert.ok(html.includes('&lt;script&gt;')&&!html.includes('<script>'));
  assert.ok(!/NaN|undefined|Infinity/.test(html),family);
  assert.ok(C.drawingConflicts({type:family,qty:d.quantity+1},d).length);
 }
});

test('v9 estimator-only plans use product units and correct projections',()=>{
 for(const item of [
  {type:'stairs',stairSteps:10,stairRun:28,stairRise:17.5,stairWidth:100},
  {type:'frame',frameL:8.5,frameH:6.25,frameW:4},
  {type:'platform',platformL:2,platformW:1.75,platformH:1.5},
  {type:'gate',gateOpening:4,gateHeight:180,gateLeaves:2}
 ]){
  const first=C.productView(item,false),second=C.productView(item,true);
  assert.notDeepEqual(first.lines,second.lines);
  const pdf=Buffer.from(steelAttachments(contact,{state:{items:[item]}},'QA-NO-STUDIO')[0].content,'base64').toString('ascii');
  assert.match(pdf,/PLAN I ELEWACJA/);
  if(item.type==='stairs')assert.ok(pdf.includes('2800 mm')&&pdf.includes('H 1750'));
  if(item.type==='frame')assert.ok(pdf.includes('8500 mm')&&pdf.includes('H 6250'));
  if(item.type==='gate')assert.ok(pdf.includes('4000 mm')&&pdf.includes('H 1800'));
  if(item.type==='platform')assert.ok(pdf.includes('W 1750')&&pdf.includes('H 1500'));
 }
});

test('quick rail tools split each segment independently and preserve plates and previous model',()=>{
 const original=C.insertUndersideBracket(C.productPreset('railing',{lengthMm:3000}),1750).drawing;
 const d=C.arrangePosts(original,{frontMm:3760,returnMm:540,turn:-90,spacingMm:900});
 const p=C.fabricationPlan(d);
 assert.equal(p.lengthMm,4300);assert.equal(d.segments[1].angleDeg,-90);
 assert.deepEqual([...p.positions.map((x:any)=>x.xMm)],[0,752,1504,2256,3008,3760,4300]);
 assert.equal(C.length(original),3000);assert.equal(p.mounts.length,3);
 assert.throws(()=>C.arrangePosts(d,{spacingMm:0}));
 assert.throws(()=>C.arrangePosts(d,{frontMm:500,spacingMm:900}));
});
test('quick stair rebuild links 12 treads, 3 stringers, width and rise into one model',()=>{
 const original=C.productPreset('stairs');
 const fields={steps:12,riseMm:175,runMm:280,widthMm:1050,stringers:3,sides:1};
 const d=C.rebuildStairs(original,fields),p=C.fabricationPlan(d);
 assert.equal(p.lengthMm,3360);assert.equal(p.heightMm,2100);
 assert.equal(p.pieces.filter((o:any)=>o.lengthMm===1050&&o.label.startsWith('Stopień')).length,12);
 const beam=p.pieces.find((o:any)=>o.label.includes('Policzek'));
 assert.equal(beam.count,3);assert.ok(Math.abs(beam.lengthMm-Math.hypot(3360,2100))<.001);
 assert.ok(C.summary(d).massKgEstimate>0);
 assert.ok(!C.validate(d).some((o:any)=>o.code==='STAIR_CUSTOM'));
 assert.throws(()=>C.rebuildStairs(d,{...fields,steps:0}));
 assert.throws(()=>C.rebuildStairs(d,{...fields,steps:1.5}));
 assert.ok(C.workshopPacket(d).tables.some((t:any)=>t.title.includes('Bieg prosty')));
});

test('step schedule uses the selected tread and fixings, never a fallback steel post profile',()=>{
 const d=C.rebuildStairs(C.productPreset('stairs'),{steps:12,riseMm:175,runMm:280,widthMm:1050,stringers:3,sides:1});
 const packet=C.workshopPacket(d,{type:'stairs',treadType:'Krata WEMA',stairBottomFix:'Blacha testowa',stairHandrailProfile:'50x40x2'});
 const elements=packet.tables.find((t:any)=>t.title.startsWith('Elementy')).rows;
 assert.equal(elements.filter((r:any)=>r[1]==='Krata WEMA').length,12);
 const spec=packet.tables.find((t:any)=>t.title.startsWith('Schody • specyfikacja')).rows;
 assert.ok(spec.some((r:any)=>r[1]==='Blacha testowa'));
 assert.ok(spec.some((r:any)=>r[1]==='50x40x2'));
});

test('total stair dimensions survive a repeating fraction, step schedule and PDF export',()=>{
 const input={steps:17,totalRiseMm:2873,totalRunMm:4000,widthMm:1100,stringers:3,sides:2,railHeightMm:1070};
 const d=C.rebuildStairs(C.productPreset('stairs'),input);
 const again=C.rebuildStairs(d,C.stairParams(d));
 for(const doc of [d,again]){
  const packet=C.workshopPacket(doc),table=packet.tables.find((t:any)=>t.title.startsWith('Poziomy stopnic'));
  assert.equal(C.length(doc),4000);assert.equal(doc.heightMm,2873);
  assert.equal(table.rows.length,17);
  assert.deepEqual([...table.rows.at(-1)],['T17',3764.706,4000,2873,0,1100]);
  assert.ok(!C.validate(doc).some((w:any)=>w.code==='STAIR_CUSTOM'));
  assert.ok(!JSON.stringify(packet.tables).includes('235.29411764'));
  const scene=C.sceneFrom(doc);
  assert.equal(scene.lines.filter((l:any)=>l.kind==='infill').length,68);
  assert.equal(scene.lines.filter((l:any)=>l.kind==='accent').length,5);
  assert.equal(C.summary(doc).posts,10);
  assert.equal(packet.p.pieces.find((r:any)=>r.label==='Słupek poręczy biegu').count,10);
  const pts=scene.lines.flatMap((l:any)=>[l.a,l.b]);
  assert.equal(Math.max(...pts.map((p:any)=>p[1])),.55);
  assert.equal(Math.max(...pts.map((p:any)=>p[2])),3.943);
  assert.ok(C.sheetView(packet,'plan').texts.some((r:any)=>r[2]==='W 1100'));
 }
 const pdf=Buffer.from(steelAttachments(contact,{state:{items:[{type:'stairs',stairSteps:17}],detailSheets:[{itemIndex:0,drawing:d}]}},'QA-SV10')[0].content,'base64').toString('ascii');
 assert.ok(pdf.includes('Poziomy stopnic')&&pdf.includes('T17')&&pdf.includes('2873'));
 assert.throws(()=>C.rebuildStairs(d,{...input,totalRunMm:NaN}));
 assert.throws(()=>C.rebuildStairs(d,{...input,totalRiseMm:200}));
 assert.throws(()=>C.rebuildStairs(d,{...input,railHeightMm:0}));
});
test('rail presets preserve one post at each corner and independent leg lengths',()=>{
 const original=C.productPreset('railing',{lengthMm:3000});
 for(const [layout,angles,bays] of [['I','0',4],['L','90,0',5],['R','0,-90',6],['U','90,0,-90',7]] as const){
  const options={layout,leftMm:850,frontMm:3200,rightMm:1020,spacingMm:900};
  const plan=C.railPlan(original,options),d=C.arrangePosts(original,options);
  assert.equal(d.segments.map((v:any)=>v.angleDeg).join(','),angles);
  assert.equal(plan.bays,bays);assert.equal(C.length(d),plan.lengthMm);
  assert.equal(new Set(C.fabricationPlan(d).positions.map((v:any)=>v.xMm)).size,bays+1);
  assert.equal(C.summary(d).posts,bays+1);
 }
 assert.throws(()=>C.arrangePosts(original,{layout:'U',frontMm:1000,spacingMm:900}));
 assert.throws(()=>C.arrangePosts(original,{layout:'U',frontMm:30000,leftMm:30000,rightMm:30000,spacingMm:100}));
 assert.equal(original.segments.length,1);
});
test('reconciliation keeps mount coordinates and avoids accidental shortening or loss of custom work',()=>{
 const before=C.insertUndersideBracket(C.productPreset('railing',{lengthMm:3250}),2020).drawing;
 const it={type:'railing',qty:3,height:112,infill:'glass',postSpacing:90,segments:[{length:4.7,angle:0}]};
 const after=C.applyItem(before,it);
 assert.equal(after.panelType,'Szkło');assert.equal(after.quantity,3);
 assert.equal(C.drawingConflicts(it,after).length,0);
 assert.deepEqual(C.fabricationPlan(before).mounts,C.fabricationPlan(after).mounts);
 assert.throws(()=>C.applyItem(after,{...it,segments:[{length:1.75}]}));
 assert.equal(C.length(before),3250);
 const stair=C.rebuildStairs(C.productPreset('stairs'),{steps:10,riseMm:180,runMm:290,widthMm:1200,stringers:2,sides:0});
 const item={type:'stairs',qty:2,stairSteps:11,stairRise:17,stairRun:28,stairWidth:95,stairSides:1,stairStringers:2,stairStringerProfile:'140x60x3'};
 const s=C.applyItem(stair,item);
 assert.equal(C.length(s),3080);assert.equal(s.flight.widthMm,950);
 assert.equal(C.drawingConflicts(item,s).length,0);
 stair.objects.find((o:any)=>o.kind==='step').zMm+=5;
 assert.throws(()=>C.applyItem(stair,item));
});

test('three 960 mm openings have 27 vertical bars, not a solid panel or a duplicate at each post',()=>{
 const d=C.setInfill(C.arrangePosts(C.productPreset('railing',{heightMm:1050,lengthMm:3000,quantity:2}),{spacingMm:1000}),'Pręty pionowe');
 const layout=C.barLayout(d);
 assert.equal(layout.total,27);assert.equal(layout.bays.length,3);
 assert.deepEqual([...layout.bays.map((b:any)=>b.count)],[9,9,9]);
 assert.equal(layout.bays[0].pitch,96);
 assert.equal(layout.bays[0].start,116);
 assert.equal(layout.totalMm,25650);
 assert.equal(C.sceneFrom(d).panels.length,0);
 assert.equal(C.sceneFrom(d).lines.filter((l:any)=>l.kind==='infill').length,27);
 assert.equal(C.summary(d).panelM2,0);
 assert.equal(C.bom(d).find((row:any)=>row.name.startsWith('Pręty')).qty,54);
 assert.equal(C.toDXF(d).split('\nINFILL\n').length-1,27);
 const packet=C.workshopPacket(d),schedule=packet.tables.find((t:any)=>t.title.startsWith('Pręty'));
 assert.deepEqual([...schedule.rows[0]],['P1–P2','20x20x2',950,9,116,96,18]);
 const pdf=Buffer.from(steelAttachments(contact,{state:{items:[{type:'railing',qty:2}],detailSheets:[{itemIndex:0,drawing:d}]}},'QA-BARS')[0].content,'base64').toString('ascii');
 assert.ok(pdf.includes('osie w polach')&&pdf.includes('20x20x2'));
 assert.equal(C.barLayout(C.setInfill(d,'Szkło')),null);
 assert.equal(C.barLayout(C.setInfill(d,'Brak')),null);
});
test('horizontal rails use actual bay widths. Conflicting sizes or excessive density stay visible',()=>{
 const d=C.setInfill(C.arrangePosts(C.productPreset('railing',{heightMm:1050}),{layout:'U',leftMm:850,frontMm:3200,rightMm:1020,spacingMm:900}),'Profile poziome');
 d.hbarCount=4;
 const layout=C.barLayout(d);
 assert.equal(layout.total,28);
 assert.equal(layout.totalMm,4*(5070-7*40));
 assert.deepEqual([...layout.bays.map((b:any)=>b.lengthMm)],[810,760,760,760,760,470,470]);
 assert.equal(C.sceneFrom(d).lines.filter((l:any)=>l.kind==='infill').length,28);
 assert.equal(C.barLayout(C.setInfill(d,'Pręty pionowe')).total,44);
 d.hbarCount=60;
 assert.ok(C.validate(d).some((w:any)=>w.code==='BAR_CLEARANCE'));
 assert.ok(C.drawingConflicts({type:'railing',infill:'hbars',hbarCount:4},d).length);
});

function pairedExample(){
 const raw=C.productPreset('railing',{heightMm:1050,lengthMm:3000,quantity:2,
  topRail:'50x40x2',postProfile:'40x40x2',bottomRail:'Brak'});
 return C.addLowerRail(C.setInfill(C.arrangePosts(raw,{spacingMm:1000}),'Brak'));
}
test('paired rail separates the clear gap from the centreline and cuts to post faces',()=>{
 const d=pairedExample(),p=d.extraProfiles[0],s=C.summary(d);
 assert.equal(p.position,'below');assert.equal(p.gapMm,80);
 assert.equal(C.extraProfileHeight(d,p),910);assert.equal(s.extraRailM,2.88);
 assert.equal(s.panelM2,0);assert.equal(s.bottomRailM,0);
 assert.deepEqual([...C.profileCuts(d)].map((v:any)=>[v.x1,v.x2,v.z1,v.lengthMm]),[[20,980,910,960],[1020,1980,910,960],[2020,2980,910,960]]);
 assert.equal(C.sceneFrom(d).lines.filter((v:any)=>v.a[2]===.91).length,3);
 assert.equal(C.toDXF(d).split('\nLOWER_RAIL\n').length-1,3);
 const table=C.workshopPacket(d).tables.find((t:any)=>t.title.startsWith('Rygle pod'));
 assert.equal(table.rows.length,3);assert.deepEqual([...table.rows[0]].slice(1),[20,980,'910 / 910',0,960,2]);
 assert.equal(C.bom(d).find((v:any)=>v.name.startsWith('Rygiel pod')).lengthMm,2880);
 const pdf=Buffer.from(steelAttachments(contact,{state:{items:[{type:'railing',qty:2}],detailSheets:[{itemIndex:0,drawing:d}]}},'QA-PAIRED')[0].content,'base64').toString('ascii');
 assert.ok(pdf.includes('Rygle pod pochwytem')&&pdf.includes('910 / 910')&&pdf.includes('PAIRED RAIL'));
});
test('full rails resize with the layout, custom ranges affect only the intended bays',()=>{
 const d=pairedExample();
 const wide=C.arrangePosts(d,{spacingMm:1000,frontMm:4000});
 assert.equal(C.profileCuts(wide).length,4);assert.equal(wide.extraProfiles[0].toMm,4000);
 assert.equal(wide.quantity,2);
 const p=d.extraProfiles[0];p.fit='continuous';assert.equal(C.profileCuts(d)[0].lengthMm,3000);
 p.fullLength=false;p.toMm=1000;
 const bars=C.barLayout(C.setInfill(d,'Pręty pionowe'));
 assert.deepEqual([...bars.bays].map((v:any)=>v.lengthMm),[830,950,950]);
 const old=C.normalize({...d,extraProfiles:[{fromMm:100,toMm:1200,profile:'40x40x2',gapMm:80}]});
 assert.equal(C.extraProfileHeight(old,old.extraProfiles[0]),1150);assert.equal(C.profileCuts(old)[0].lengthMm,1100);
});
test('paired rails warn about collisions, missing space and empty spans',()=>{
 const d=pairedExample(),again=C.addLowerRail(d);
 assert.equal(again.extraProfiles[1].gapMm,200);
 again.extraProfiles[1].gapMm=81;
 assert.ok(C.validate(again).some((w:any)=>w.code==='LOWER_COLLISION'));
 assert.throws(()=>C.addLowerRail(d,{gapMm:1250}));
 Object.assign(d.extraProfiles[0],{fullLength:false,toMm:10});
 assert.ok(C.validate(d).some((w:any)=>w.code==='LOWER_SPAN'));
});
test('second stair rail follows the pitch and counts the selected sides',()=>{
 const d=C.rebuildStairs(C.productPreset('stairs'),{steps:10,riseMm:180,runMm:290,widthMm:1200,stringers:2,sides:2});
 const pair=C.addLowerRail(d),cuts=C.profileCuts(pair);
 assert.equal(cuts.length,2);
 assert.equal(cuts[0].z2-cuts[0].z1,1800);
 assert.equal(cuts[0].lengthMm,C.rnd(Math.hypot(2900,1800),3));
 assert.deepEqual([...cuts].map((o:any)=>o.offsetMm),[-600,600]);
 d.flight.sides=0;assert.throws(()=>C.addLowerRail(d));
});
test('all eight families draw, move and repeat stock with signed rise and no silent clipping',()=>{
 for(const category of ['stairs','frame','platform','railing','gate','fence','screen','custom']){
  const d=C.productPreset(category),a={xMm:1000,zMm:500},b={xMm:100,zMm:700};
  const r=C.drawSpan(d,'brace',a,b),o=r.drawing.objects.at(-1);
  assert.equal(o.xMm,100);assert.equal(o.zMm,700);assert.equal(o.riseMm,-200);
  assert.equal(o.manualProfile,true);assert.equal(C.drawSpan(d,'horizontal',a,b).drawing.objects.at(-1).zMm,500);
  assert.throws(()=>C.drawSpan(d,'beam',a,a));
  const result=C.offsetSelection(r.drawing,r.ids,0,-120,3);
  assert.deepEqual([...result.drawing.objects.slice(-3)].map((o:any)=>o.zMm),[580,460,340]);
  assert.equal(new Set(result.ids).size,3);
  assert.equal(C.offsetSelection(result.drawing,result.ids,50,0).drawing.objects.at(-1).xMm,150);
  assert.throws(()=>C.offsetSelection(r.drawing,r.ids,1000,0,10));
  assert.throws(()=>C.offsetSelection(r.drawing,r.ids,1,1,400));
  assert.equal(d.objects.length+1,r.drawing.objects.length);
 }
});
test('each copy is an independent mounting assembly and keeps its bolt layout',()=>{
 const d=pairedExample();
 d.objects.push(...['a','b'].map((id,i)=>({id,assemblyId:'unit',kind:'plate',xMm:200+i*50,zMm:200,holePoints:[{x:12,y:14}]})));
 const result=C.offsetSelection(d,['a','b'],200,0,2).drawing.objects.slice(-4);
 assert.equal(result[0].assemblyId,result[1].assemblyId);
 assert.notEqual(result[0].assemblyId,result[3].assemblyId);
 assert.notEqual(result[0].assemblyId,'unit');assert.equal(result[3].holePoints[0].x,12);
});
test('fit envelope preserves physical fixing dimensions and reconciles form units',()=>{
 for(const type of ['gate','platform','frame']){
  const d=C.productPreset(type,{lengthMm:3000,heightMm:1500});
  d.objects.push({id:'m',kind:'plate',xMm:1200,zMm:300,plateWidthMm:70,holePoints:[{x:15,y:12}]});
  const item={type,qty:2,gateOpening:4,gateHeight:200,frameL:4,frameH:2,platformL:4,platformH:2};
  const next=C.applyItem(d,item),plate=next.objects.at(-1);
  assert.equal(C.drawingConflicts(item,next).length,0);
  assert.deepEqual([plate.xMm,plate.zMm,plate.plateWidthMm,plate.holePoints[0].y],[1600,400,70,12]);
  assert.throws(()=>C.resizeLayout(d,0,NaN));
 }
});
test('the pair cross-section contains only the two profiles and a true face-to-face dimension',()=>{
 const d=pairedExample(),view=C.sheetView(C.workshopPacket(d),'pair');
 assert.equal(view.lines.length,23);
 assert.equal(view.texts.length,8);
 assert.ok(view.texts.some((t:any)=>t[2]==='Prześwit Z = 80 mm'));
 assert.ok(view.texts.some((t:any)=>t[2]==='Oś Z = 910'));
 assert.equal(C.sheetView(C.workshopPacket(C.base()),'pair').lines.length,0);
 const boundary=view.lines[20],edge=view.lines[1];
 assert.equal(Math.abs(boundary[3]-boundary[1]),2*Math.abs(edge[3]-edge[1]));
});
test('a short lower rail reduces only its own panel, in both the area and scene',()=>{
 const d=C.setInfill(pairedExample(),'Blacha / panel');
 Object.assign(d.extraProfiles[0],{fullLength:false,toMm:1000});
 const panels=C.panelBays(d);
 assert.deepEqual([...panels].map((p:any)=>[p.width,p.height]),[[960,830],[960,950],[960,950]]);
 assert.deepEqual([...C.sceneFrom(d).panels].map((p:any)=>p.h),[.83,.95,.95]);
 assert.equal(C.summary(d).panelM2,2.621);
});
