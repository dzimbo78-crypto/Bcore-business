import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const root=path.resolve("artifacts/sales-platform/dist/public");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8",".json":"application/json",".svg":"image/svg+xml",
  ".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".woff":"font/woff",".woff2":"font/woff2"};
if(!existsSync(path.join(root,"bcore-steelvision.html")))throw Error("Build first: public assets missing");
let testQuote=null;
const documents=new Map();
let quoteMode=false;
let fallbackMode=false;
const automationSteel="<script>\nwindow.addEventListener(\"load\",()=>{\n  try {\n    state.items[0].shape=\"I\";\n    state.items[0].segments=[{name:\"Front\",length:3.76,angle:0,jointType:\"Koniec\",jointGap:0}];\n    document.getElementById(\"projectName\").value=\"B-CORE QA BROWSER TEST\";\n    document.getElementById(\"projectRef\").value=\"QA-376\";\n    updateAll();\n    setTimeout(()=>document.getElementById(\"bcoreSteelVisionV19Quote\").click(),150);\n  } catch(error) { document.body.dataset.qaError=String(error); }\n});\n</script>";
const automationSteelDetailer = `<script>
window.addEventListener("load",()=>{
  try {
    window.alert=()=>{};
    state.items[0].shape="I";
    state.items[0].segments=[{name:"Front",length:3.76,angle:0,jointType:"Koniec",jointGap:0}];
    document.getElementById("projectName").value="STEELVISION DETAILER QA";
    document.getElementById("projectRef").value="QA-FIXINGS";
    updateAll();
    document.getElementById("bcDetailerButton").click();
    const host=document.getElementById("bcDetailerHost");
    host.querySelector("[data-add=wall]").click();
    const face=host.querySelector("[data-edit=face]");
    face.value="right";face.dispatchEvent(new Event("change",{bubbles:true}));
    // Edit the exact workshop plate in its own workspace, not just the
    // parent geometry calculator. This manual hole centre must survive RFQ.
    host.querySelector('[data-action="edit-detail"]').click();
    if(!host.querySelector('.sv-detail-plate-svg'))throw Error("Precise mount detail workspace not opened");
    host.querySelector('[data-action="manual-holes"]').click();
    const holeX=host.querySelector('[data-detail-hole="0"][data-axis="x"]');
    holeX.value="17.5";holeX.dispatchEvent(new Event("change",{bubbles:true}));
    if(!host.querySelector('.sv-detail-modal'))throw Error("Detail workspace closed while changing a hole");
    host.querySelector('[data-action="close-detail"]').click();
    const initialStep=state.step;
    const rotation=host.querySelector('[data-edit="rotationDeg"]');
    rotation.value="37";rotation.dispatchEvent(new Event("change",{bubbles:true}));
    const yaw=host.querySelector('[data-edit="yawDeg"]');
    yaw.value="25";yaw.dispatchEvent(new Event("change",{bubbles:true}));
    const geomPanel=host.querySelector('[data-panel="geometry"]');
    geomPanel.open=false;
    host.querySelector('[data-action="show-points"]').click();
    if(state.step!==initialStep||geomPanel.open)
      throw Error("Editing a mounting field navigates to Geometry or reopens collapsed panels");
    if(!host.querySelector("[data-helper]"))throw Error("Mount helper points are not available");
    host.querySelector('[data-action="add-extra-profile"]').click();
    const gap=host.querySelector('[data-rail-prop="gapMm"]');
    gap.value="120";gap.dispatchEvent(new Event("change",{bubbles:true}));
    // v8: an actual no-infill option, then a photograph-style 3-piece slab bracket.
    const infill=host.querySelector('[data-infill-choice]');
    infill.value="Brak";infill.dispatchEvent(new Event("change",{bubbles:true}));
    if(!host.querySelector('[data-action="remove-infill"]'))throw Error("No-infill quick action missing");
    host.querySelector('[data-action="add-underside-bracket"]').click();
    document.getElementById("bcSaveDetails").click();
    const saved=state.detailSheets?.[0]?.drawing;
    if(!saved?.extraProfiles?.length||saved.extraProfiles[0].gapMm!==120 ||
       saved.panelType!=="Brak" || saved.objects.some(o=>o.kind==="panel") || state.items[0].infill!=="none" ||
       !saved.objects.some(o=>o.kind==="support"&&o.assemblyId&&saved.objects.filter(x=>x.assemblyId===o.assemblyId).length===3) ||
       !saved.objects.some(o=>o.kind==="wall"&&o.rotationDeg===37&&o.yawDeg===25))
      throw Error("Cannot save extra top rail geometry | "+JSON.stringify({saved:!!saved,bracket:saved?.objects?.filter(x=>x.assemblyId).map(x=>({k:x.kind,group:x.assemblyId})).slice(-10),panel:saved?.panelType,panels:saved?.objects?.filter(x=>x.kind==="panel").length,gap:saved?.extraProfiles?.[0]?.gapMm,infill:state.items[0].infill,wall:saved?.objects?.filter(x=>x.kind==="wall").map(x=>({r:x.rotationDeg,y:x.yawDeg})),dialog:document.getElementById("bcDetailerDialog")?.open}));
    const sketchGeometry=SVDetailCore.sceneFrom(saved);
    const emailFile=decodeSteelProject(JSON.stringify({reference:"BCS-QA",design:JSON.parse(v15ProjectJson())}));
    if(!emailFile.state.detailSheets[0].drawing.objects.some(v=>v.holePoints?.[0]?.x===17.5))throw Error("E-mail project lost drawings on import");
    const schedule=v15AllMountCsv();
    renderMountSchedule();
    const exact=SVDetailCore.workshopPacket(saved).p.mounts;
    if(document.querySelectorAll('#mountScheduleBody tr').length!==exact.length||
      anchorsForPiece(current())!==exact.reduce((n,m)=>n+(m.kind==='support'?0:m.holes.length),0))
      throw Error("Mounting summary out of sync");
    if(!schedule.includes("17.5 / ")||!schedule.includes("Z1")||!schedule.includes("D1"))throw Error("CAD omitted in fixing CSV");
    const checkQty=v16IntegrityAudit().checks.filter(r=>['ANCHOR-QTY','PLATE-QTY'].includes(r.name));
    if(checkQty.length!==2||checkQty.some(r=>!r.ok))throw Error('CAD plate drilling failed quantity audit '+JSON.stringify(checkQty));
    const drilled=allProductionParts().filter(p=>p.itemIndex===0&&p.category==='Blacha');
    if(!drilled.length||drilled.reduce((n,p)=>n+p.totalQty*p.cadHolesPerPlate,0)!==anchorsForPiece(current())*current().qty)
      throw Error('Wrong drilling count');
    const revision=currentProjectHash();
    const before=saved.objects[0].xMm;
    saved.objects[0].xMm+=1;
    if(revision===currentProjectHash())throw Error("CAD not tracked by revision");
    saved.objects[0].xMm=before;
    for(const [name,html] of [["studio",SVDetailer.fabricationHTML(saved)],
        ["drawings",v15DocumentHtml("drawings","pl","A4")],["production",v15DocumentHtml("production","pl","A4")]]){
      const built=new DOMParser().parseFromString(html,"text/html");
      if(!built.querySelector(".svdoc")||!built.body.textContent.includes("17.5")||!built.body.textContent.includes("Zespoły"))
        throw Error(name+" missing CAD details");
      const req=new XMLHttpRequest();
      req.open("POST","/qa-sheet/"+name,false);req.send(html);
    }
    const sceneGeometry=buildGeom(state.items[0]);
    if(sketchGeometry.lines.length!==sceneGeometry.lines.length ||
       sketchGeometry.plates.length!==sceneGeometry.plates.length)
      throw Error("3D geometry does not match the saved 2D sketch");
    setStep(6);
    if(!document.getElementById("sv5SharedGrid") ||
       !document.getElementById("sv5SharedSketch").querySelector("svg"))
      throw Error("Shared side-by-side 2D and 3D workspaces not visible");
    setTimeout(()=>document.getElementById("bcoreSteelVisionV19Quote").click(),150);
  }catch(error){document.body.dataset.qaError=String(error);}
});
</script>`;
const automationSteelCategories = `<script>
window.addEventListener("load",async()=>{
  try{
    window.alert=()=>{};
    const families=["railing","fence","stairs","gate","frame","platform","screen","custom"];
    const pause=()=>new Promise(done=>setTimeout(done,80));
    for(const type of families){
      const item=state.items[0];item.type=type;
      // Preserve the previous drawing to verify that a new product gets a
      // category-specific template rather than reusing stale geometry.
      updateAll();await pause();
      const button=document.getElementById("bcDetailerButton");
      if(!button||button.closest(".actions"))throw Error("Launcher must be inside product choices, not header");
      button.click();
      const host=document.getElementById("bcDetailerHost");
      if(!document.getElementById("bcDetailerDialog").open||!host.querySelector(".sv-mainpanel"))
        throw Error("Drawing studio did not open for "+type);
      if(host.querySelectorAll(".sv-quickviews .sv-mini").length!==2)
        throw Error("Independent overview panes not mounted for "+type);
      for(const key of ["draw-horizontal","draw-beam","draw-brace","multi-pick"]){
        if(!host.querySelector('[data-action="'+key+'"]'))throw Error("Missing "+key+" for "+type);
      }
      if(["frame","gate","platform"].includes(type)){
        host.querySelector('[data-action="tool-size"]').click();
        const length=host.querySelector('[data-quick="layoutL"]');
        length.value="4200";length.dispatchEvent(new Event("input",{bubbles:true}));
        host.querySelector('[data-action="quick-scale"]').click();
      }
      if(type==="stairs"){
        host.querySelector('[data-view="plan"]').click();
        host.querySelector('[data-maximize="plan"]').click();
        if(!host.querySelector(".sv-maximized"))throw Error("Plan view cannot expand");
        host.querySelector("#sv-detailer").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
        if(host.querySelector(".sv-maximized"))throw Error("Expanded plan could not close");
      }
      document.getElementById("bcSaveDetails").click();
      const drawing=state.detailSheets?.find(sheet=>sheet.itemIndex===0)?.drawing;
      if(["frame","gate","platform"].includes(type)&&(SVDetailCore.length(drawing)!==4200||SVDetailCore.drawingConflicts(item,drawing).length))
        throw Error("Form size mismatch "+type+" "+JSON.stringify(SVDetailCore.drawingConflicts(item,drawing)));
      if(type==="stairs"&&Math.abs(drawing.heightMm-item.stairSteps*item.stairRise*10)>.01)
        throw Error("Studio stair rise does not match estimator");
      if(!drawing||drawing.productType!==type||drawing.objects.length<2)
        throw Error("Wrong product-specific drawing for "+type+": "+drawing?.productType);
    }
    document.querySelector("#dupItem").click();
    if(state.detailSheets.length!==2)throw Error("Duplicate lost drawing");
    state.selected=0;
    document.querySelector("#delItem").click();
    if(state.detailSheets.length!==1||state.detailSheets[0].itemIndex!==0)throw Error("Wrong sheet after deletion");
    const q=key=>document.querySelector('[data-quick="'+key+'"]');
    const action=name=>document.querySelector('[data-action="'+name+'"]').click();
    const create=type=>document.querySelector('[data-new-cad="'+type+'"]').click();
    const save=()=>document.querySelector("#bcSaveDetails").click();
    create("railing");
    q("frontMm").value=3760;q("spacingMm").value=900;q("returnMm").value=540;
    action("quick-return");
    if(document.querySelectorAll('[data-seg][data-prop="name"]').length!==2)throw Error("Wing missing");
    action("undo");
    if(document.querySelectorAll('[data-seg][data-prop="name"]').length!==1)throw Error("Undo failed");
    action("redo");save();
    const r=current();
    if(r.type!=="railing"||r.segments.length!==2||Math.abs(pieceLength(r)-4.3)>.0001||
        postsPerPiece(r)!==7||bomForItem(r).find(v=>v.name==="Słupki")?.count!==7||
        cutPiecesForItem(r).filter(v=>v.label==="słupek").length!==7||
        !productionPartsForItem(r,state.selected).some(v=>v.desc==="Słupek"&&v.totalQty===7))
      throw Error("Post schedule does not agree with CAD: "+JSON.stringify([r.type,r.segments.length,pieceLength(r),postsPerPiece(r)]));
    create("stairs");q("steps").value=12;q("runMm").value=280;q("riseMm").value=175;
    q("widthMm").value=1050;q("stringers").value=3;q("sides").value=1;action("quick-flight");save();
    const st=current(),expected=3*Math.hypot(3.36,2.1);
    const beams=bomForItem(st).find(v=>v.name==="Policzki / belki schodowe");
    if(st.type!=="stairs"||st.stairSteps!==12||st.stairWidth!==105||!beams||beams.count!==3||
       Math.abs(beams.length-expected)>.0001||cutPiecesForItem(st).filter(v=>v.label==="policzek").length!==3||
       !productionPartsForItem(st,state.selected).some(v=>v.category==="Stopień"&&v.totalQty===12))
      throw Error("Stair dimensions or quantities differ: "+JSON.stringify([st.type,st.stairSteps,st.stairWidth,beams]));
    renderCost();
    const cost=(item,key,v)=>{
      const input=document.querySelector('[data-line="'+state.items.indexOf(item)+'"][data-cost="'+key+'"]');
      input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}));
    };
    cost(r,'rate','703,27');cost(r,'extra','110');cost(st,'rate','150');
    const amounts=refreshCostTotals();
    if(amounts.rows[state.items.indexOf(r)].total!==313406||amounts.rows[state.items.indexOf(st)].total!==180000||
      amounts.sum!==493406||v15ProjectJson().includes('703,27'))throw Error("Invalid private estimate "+JSON.stringify(amounts.rows.map(x=>[x.amount,x.rate,x.extra,x.total])));
    cost(st,'rate','-8');
    if(refreshCostTotals().sum!==313406)throw Error('Negative rate accepted');
    document.querySelector('#svCurrency').value='DKK';renderCost();
    if(refreshCostTotals().sum!==0)throw Error('Currency rates mixed');
    if(anchorsForPiece(r)!==0||mountScheduleForQa(r).length!==0)throw Error('Non-existent CAD mount added');
    const typeIn=(key,value)=>{
      const input=q(key);input.value=value;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    };
    const studio=()=>document.querySelector("#sv-detailer");
    const dialog=document.querySelector("#bcDetailerDialog");
    const testWidth=()=>{
      const strip=studio().querySelector(".sv10-strip");
      if(!strip.offsetWidth||strip.scrollWidth>strip.clientWidth+1)throw Error('Studio toolbar overflow '+[innerWidth,strip.clientWidth,strip.scrollWidth]);
    };
    create("railing");action("tool-size");testWidth();
    action("layout-U");typeIn("frontMm",3200);typeIn("leftMm",850);typeIn("rightMm",1020);typeIn("spacingMm",900);
    action("tool-view");action("tool-size");
    if(q("rightMm").value!=="1020")throw Error("Pending wing lost on switching tools");
    save();
    if(dialog.open||current().shape!=="U"||postsPerPiece(current())!==8||Math.abs(pieceLength(current())-5.07)>.0001)
      throw Error("Direct save lost the pending U-shape "+JSON.stringify(current().segments));
    const checkBars=(vertical,expected)=>{
      const it=current(),doc=savedCad(it),bar=SVDetailCore.barLayout(doc);
      const desc=vertical?'Pionowe wypełnienie':'Poziome wypełnienie';
      const cuts=cutPiecesForItem(it).filter(v=>v.label===(vertical?'wypełnienie pionowe':'wypełnienie poziome'));
      const bom=bomForItem(it).find(v=>v.name===desc);
      const parts=productionPartsForItem(it,state.selected).filter(v=>v.desc.startsWith(vertical?'Wypełnienie pionowe':'Wypełnienie poziome'));
      if(!bar||bar.total!==expected||bom?.count!==expected||cuts.length!==expected||
         Math.abs(cuts.reduce((n,v)=>n+v.length,0)*1000-bar.totalMm)>.001||
         parts.reduce((n,v)=>n+v.totalQty,0)!==expected||
         SVDetailCore.sceneFrom(doc).lines.filter(v=>v.kind==='infill').length!==expected)
        throw Error('Infill quantity mismatch '+JSON.stringify([desc,expected,bar?.total,bom?.count,cuts.length,parts.length]));
    };
    checkBars(true,44);
    document.querySelector("#bcDetailerButton").click();action("tool-add");
    const choose=document.querySelector('[data-infill-choice]');choose.value='Profile poziome';choose.dispatchEvent(new Event('change',{bubbles:true}));
    const count=document.querySelector('[data-edit="hbarCount"]');count.value=4;count.dispatchEvent(new Event('change',{bubbles:true}));
    save();checkBars(false,28);
    document.querySelector("#bcDetailerButton").click();action("tool-add");testWidth();
    action("place-start");
    const svg=studio().querySelector(".sv-mainpanel svg"),g=svg.querySelector("#sv-front");
    const matrix=svg.getScreenCTM();
    const target=new DOMPoint(55+1500*Number(g.dataset.scale),435-700*Number(g.dataset.scale)).matrixTransform(matrix);
    svg.dispatchEvent(new MouseEvent("click",{bubbles:true,clientX:target.x,clientY:target.y}));
    if(studio().dataset.tool!=="edit"||!studio().querySelector('[data-edit="xMm"]'))throw Error("Point placement did not open the inspector");
    action("undo");action("redo");save();
    const plate=savedCad(current()).objects.find(v=>v.kind==="plate");
    if(!plate||Math.abs(plate.xMm-1500)>35||Math.abs(plate.zMm-700)>35)throw Error("Incorrect canvas-to-mm transform "+JSON.stringify(plate));
    create("stairs");action("tool-size");action("quick-total");
    typeIn("steps",16);typeIn("totalRunMm",4000);typeIn("totalRiseMm",2873);typeIn("widthMm",1100);
    action("count-17");typeIn("totalRiseMm","");save();
    if(!dialog.open||!studio().querySelector('[data-quick-summary][data-error]'))throw Error("Empty height saved");
    typeIn("totalRiseMm",2873);typeIn("sides",2);typeIn("railHeightMm",1070);save();
    const stairs=savedCad(current());
    if(dialog.open||!stairs?.flight||stairs.flight.steps!==17||stairs.heightMm!==2873||postsPerPiece(current())!==10||SVDetailCore.drawingConflicts(current(),stairs).length)
      throw Error("Total mode not synchronized "+JSON.stringify([stairs?.flight,postsPerPiece(current()),current().stairRun]));
    document.querySelector("#stairWidth").value="125";updateAll();
    document.querySelector("#bcDetailerButton").click();
    if(!document.querySelector("#bcUseForm"))throw Error("No conflict choice when measurements change");
    document.querySelector("#bcUseForm").click();action("tool-files");testWidth();save();
    if(dialog.open||savedCad(current()).flight.widthMm!==1250)throw Error("Width update not transferred");
    const stairDoc=SVDetailer.fabricationHTML(savedCad(current()));
    if(!stairDoc.includes("T17")||!stairDoc.includes("W 1250"))throw Error("Stair sheet dimensions missing");
    const send=new XMLHttpRequest();send.open("POST","/qa-sheet/stairs",false);send.send(stairDoc);
    create("paired");action("edit-lower");testWidth();
    const railGap=studio().querySelector('[data-rail-prop="gapMm"]');
    if(railGap?.value!=="80"||!railGap.offsetWidth)throw Error("Paired rail inspector missing");
    railGap.value="95";railGap.dispatchEvent(new Event('change',{bubbles:true}));
    action("tool-add");action("draw-horizontal");
    const tap=(x,z)=>{
      const s=studio().querySelector(".sv-mainpanel svg"),scale=Number(s.querySelector("#sv-front").dataset.scale);
      const pt=new DOMPoint(55+x*scale,435-z*scale).matrixTransform(s.getScreenCTM());
      s.dispatchEvent(new MouseEvent("click",{bubbles:true,clientX:pt.x,clientY:pt.y}));
    };
    tap(120,600);tap(850,700);
    const group=studio().querySelector(".sv11-series");
    if(!group)throw Error("Two-point drawing did not complete");
    group.open=true;group.querySelector('[data-series="n"]').value=2;
    action("offset-copy");
    if(studio().querySelectorAll('[data-pick].selected').length!==2)throw Error("Selection series not added");
    action("undo");action("undo");save();
    const pairedItem=current(),pair=savedCad(pairedItem),lower=pair?.extraProfiles?.[0];
    const isRail=v=>v.startsWith("profil dodatkowy");
    const pairCuts=cutPiecesForItem(pairedItem).filter(v=>isRail(v.label));
    const pairParts=productionPartsForItem(pairedItem,state.selected).filter(v=>isRail(v.desc));
    const pairBom=bomForItem(pairedItem).find(v=>isRail(v.name));
    if(dialog.open||lower?.gapMm!==95||pairedItem.infill!=="none"||pairedItem.bottomProfile!=="Brak"||
       pairCuts.length!==3||pairCuts.some(v=>Math.abs(v.length-.96)>.00001)||pairParts.length!==3||
       pairBom?.count!==3||Math.abs(pairBom.length-2.88)>.001||pair.objects.some(o=>o.manualProfile))
      throw Error("Double rail cut or estimator mismatch "+JSON.stringify([lower,pairedItem.bottomProfile,pairedItem.infill,pairCuts.length,pairParts.length,pairBom]));
    const pairHtml=SVDetailer.fabricationHTML(pair);
    if(!pairHtml.includes("Prześwit Z = 95 mm")||!pairHtml.includes("Rygle pod pochwytem")||!pairHtml.includes("895 / 895"))throw Error("Missing paired rail table");
    const printPair=new XMLHttpRequest();printPair.open("POST","/qa-sheet/paired",false);printPair.send(pairHtml);

    const marker=document.createElement("div");
    marker.id="bcore-qa-all-8-categories-passed";
    marker.textContent="V4 STUDIO CATEGORIES VERIFIED";
    document.body.appendChild(marker);
  }catch(error){document.body.dataset.qaError=String(error?.stack||error);}
});
</script>`;
const automationContact="<script>\n(function(){\n  let submitted=false;\n  const check=()=>{\n    const form=document.getElementById(\"bcore-contact-form\");\n    if(!form)return;\n    const status=form.querySelector(\".bcore-form-message\");\n    if(status&&status.textContent.includes(\"BCS-QA0001\")){\n      if(!document.getElementById(\"bcore-qa-end-to-end-complete\")){\n        const badge=document.createElement(\"div\");\n        badge.id=\"bcore-qa-end-to-end-complete\";\n        badge.textContent=\"QUOTE SUCCESS\";\n        document.body.appendChild(badge);\n      }\n      return;\n    }\n    if(submitted)return;\n    const draft=sessionStorage.getItem(\"bcore-steelvision-draft\")||sessionStorage.getItem(\"bcore-steelvision-draft-idb\");\n    const message=form.querySelector(\'textarea[name=\"message\"]\');\n    if(!draft||!message)return;\n    if(message.value.length<10)message.value=\"QA SteelVision railing request 3.76 meters\";\n        form.querySelector('input[name=\"name\"]').value=\"QA Browser\";\n    form.querySelector('input[name=\"email\"]').value=\"qa@example.com\";\n    submitted=true;\n    form.requestSubmit();\n  };\n  window.addEventListener(\"DOMContentLoaded\",()=>{check();setInterval(check,150)});\n})();\n</script>";
const fallbackInterceptor="<script>\n(function(){\nconst native=HTMLFormElement.prototype.submit;\nHTMLFormElement.prototype.submit=function(){\n if(String(this.action).startsWith('https://formsubmit.co/')){\n  const files=[...this.querySelectorAll('input[type=file]')];\n  if(files.length===3&&files.every(f=>f.files&&f.files.length===1&&f.files[0].size>0)){\n   const ok=document.createElement('div');ok.id='bcore-qa-native-multipart-ok';\n   ok.textContent='ALL 3 ATTACHMENTS PREPARED';document.body.append(ok);\n  }else document.body.dataset.qaFileError='wrong file input count';\n  return;\n }\n return native.call(this);\n};\nconst fetchOriginal=window.fetch.bind(window);\nwindow.fetch=(url,options)=>{\n if(String(url).startsWith('https://formsubmit.co/ajax/'))\n   return Promise.resolve(new Response(JSON.stringify({success:false,message:'QA simulated 403'}),{status:403,headers:{'Content-Type':'application/json'}}));\n return fetchOriginal(url,options);\n};\n})();\n</script>";

// Chrome's --dump-dom can stall when a page navigates during virtual time.
// Acknowledge the real DOM condition from the local QA page after navigation.
let finishBrowserCheck=null;
let activeRoute="";
function completionProbe(){
  const mode=JSON.stringify(activeRoute);
  return `<script>
   (()=>{
     const route=${mode};
     const done=()=>{
       if(document.body.dataset.qaError)return true;
       if(route.includes("studio="))return document.querySelector("#bcDetailerDialog[open] .sv10-strip");
       if(route.includes("categories"))return document.getElementById("bcore-qa-all-8-categories-passed");
       if(route.includes("fallback"))return document.body.innerText.includes("BCS-QA0002");
       if(route.includes("bcore_qa="))return document.getElementById("bcore-qa-end-to-end-complete");
       if(route.includes("kontakt"))return document.querySelector("#bcore-contact-form input[name=email]");
       return document.getElementById("bcoreSteelVisionV19Quote")&&document.getElementById("bcoreSteelVisionV19QuoteTop");
     };
     const started=Date.now();
     const poll=setInterval(()=>{
       if(!done()&&Date.now()-started<18000)return;
       clearInterval(poll);
       fetch("/qa-result",{method:"POST",body:document.documentElement.outerHTML});
     },120);
   })();
  </script>`;
}

const server=createServer(async(req,res)=>{
  try {
    const u=new URL(req.url||"/","http://localhost");
    if(req.method==="POST"&&u.pathname==="/qa-result"){
      const chunks=[];for await(const chunk of req)chunks.push(chunk);
      res.writeHead(204);res.end();
      finishBrowserCheck?.(Buffer.concat(chunks).toString("utf8"));
      return;
    }
    if(req.method==="POST"&&u.pathname.startsWith("/qa-sheet/")){
      const chunks=[];for await(const chunk of req)chunks.push(chunk);
      documents.set(u.pathname.split("/").pop(),Buffer.concat(chunks).toString("utf8"));
      res.writeHead(200);res.end("ok");return;
    }
    if(fallbackMode&&req.method==="POST"&&u.pathname==="/api/steel-enquiries/prepare-attachments"){
      const attachments=[
        {filename:"QA-geometry.pdf",content:Buffer.from("%PDF-1.4\nQA report\n").toString("base64")},
        {filename:"QA-fields.csv",content:Buffer.from("field;value\nsize;3.76\n").toString("base64")},
        {filename:"QA-full-project.json",content:Buffer.from('{"project":"QA"}').toString("base64")}
      ];
      res.writeHead(200,{"Content-Type":"application/json"});
      res.end(JSON.stringify({ok:true,reference:"BCS-QA0002",attachments}));
      return;
    }
    if(req.method==="POST" && u.pathname==="/api/steel-enquiries"){
      const chunks=[];
      for await(const chunk of req)chunks.push(chunk);
      testQuote=JSON.parse(Buffer.concat(chunks).toString("utf8"));
      res.writeHead(fallbackMode?202:201,{"Content-Type":"application/json"});
      res.end(JSON.stringify(fallbackMode?
        {ok:true,stored:true,emailed:false,fallbackNotified:false,reference:"BCS-QA0002",emailErrorCode:"email_auth_rejected"}:
        {ok:true,stored:true,emailed:true,reference:"BCS-QA0001"}));
      return;
    }
    if(u.pathname==="/bcore-steelvision.html" && ["1","fallback","detailer","categories"].includes(u.searchParams.get("bcore_qa"))){
      quoteMode=true;fallbackMode=u.searchParams.get("bcore_qa")==="fallback";
    }
    const requested=u.pathname==="/"?"/bcore-cinematic.html":u.pathname;
    const abs=path.resolve(root,"."+decodeURIComponent(requested));
    if(!abs.startsWith(root+path.sep))throw Error("invalid path");
    const info=await stat(abs);
    if(!info.isFile())throw Error("not found");
    res.writeHead(200,{"Content-Type":mime[path.extname(abs)]||"application/octet-stream"});
    const raw=await readFile(abs);
    if(path.extname(abs)===".html" && (requested==="/bcore-cinematic.html"||requested==="/bcore-steelvision.html")){
      const inject=!quoteMode?"":requested==="/bcore-steelvision.html"?(u.searchParams.get("bcore_qa")==="detailer"?automationSteelDetailer:u.searchParams.get("bcore_qa")==="categories"?automationSteelCategories:automationSteel):
        (fallbackMode?fallbackInterceptor:"")+automationContact;
      const original=raw.toString("utf8");
      const pos=original.lastIndexOf("</body>");
      if(pos<0)throw Error("HTML body closing tag missing");
      res.end(original.slice(0,pos)+inject+completionProbe()+original.slice(pos));
    }else res.end(raw);
  }catch{
    res.writeHead(404,{"Content-Type":"text/plain"});res.end("Not Found");
  }
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const port=server.address().port;
const candidates=["google-chrome","google-chrome-stable","chromium","chromium-browser"];
const browser=candidates.find(command=>spawnSync("which",[command],{encoding:"utf8"}).status===0);
if(!browser){server.close();throw Error("Chrome or Chromium is required for real-browser smoke tests");}
async function check(name,route,required){
  const profile=mkdtempSync(path.join(os.tmpdir(),"bcore-qa-"));
  try {
    activeRoute=route;
    const output=await new Promise((resolve,reject)=>{
      let stdout="",stderr="";
      const child=spawn(browser,[
        "--headless=new","--disable-gpu","--no-sandbox","--disable-dev-shm-usage","--disable-background-networking",
        "--no-first-run","--no-default-browser-check","--user-data-dir="+profile,route.includes("phone=1")?"--window-size=390,844":"--window-size=1440,970",
        "http://127.0.0.1:"+port+route
      ],{stdio:["ignore","ignore","pipe"]});
      const timer=setTimeout(()=>{child.kill("SIGKILL")},35000);
      finishBrowserCheck=html=>{stdout=html;child.kill("SIGTERM")};
      child.stderr.on("data",chunk=>{stderr=(stderr+chunk.toString()).slice(-900);});
      child.on("error",err=>{clearTimeout(timer);reject(err)});
      child.on("close",()=>{clearTimeout(timer);finishBrowserCheck=null;
        if(!stdout)reject(Error(name+" missing browser acknowledgement: "+stderr));
        else resolve({stdout,stderr});
      });
    });
    for(const token of required){
      if(!output.stdout.includes(token)){
        const formAt=output.stdout.indexOf('id="bcore-contact-form"');
        throw Error(name+" missing DOM token: "+token+
          "\nQA ERROR: "+(output.stdout.match(/data-qa-error="([^"]{1,1800})"/)?.[1]||"not set")+"\nFORM: "+(formAt>=0?output.stdout.slice(formAt,formAt+2800):"not mounted")+
          "\nDOM end: "+output.stdout.slice(-1200)+"\nChrome: "+output.stderr.slice(-500));
      }
    }
    console.log("PASS browser: "+name);
    return output.stdout;
  } finally {rmSync(profile,{force:true,recursive:true,maxRetries:8,retryDelay:120})}
}
try{
  await check("advanced SteelVision quote bridge visible","/bcore-steelvision.html",[
    'id="bcoreSteelVisionV19Quote"', 'id="bcoreSteelVisionV19QuoteTop"'
  ]);
  await check("direct staircase design link","/bcore-steelvision.html?studio=schody",['data-action="quick-total"','data-quick="stringers"']);
  await check("direct railing design link","/bcore-steelvision.html?studio=balustrada",['data-action="layout-U"','data-quick="frontMm"']);
  await check("paired railing deep link","/bcore-steelvision.html?studio=podwojna",['data-action="edit-lower"','data-rail-prop="gapMm"']);
  await check("cinematic contact form mounts","/#/kontakt",[
    'id="bcore-contact-form"','name="message"'
  ]);
  const finalDom=await check("complete advanced quote browser handoff with simulated provider",
    "/bcore-steelvision.html?bcore_qa=1",['id="bcore-contact-form"']);
  if(!testQuote || !finalDom.includes('<div id="bcore-qa-end-to-end-complete"')){
    const formPos=finalDom.indexOf('id="bcore-contact-form"');
    console.log("DEBUG form DOM:",formPos>=0?finalDom.slice(formPos,formPos+2600):"form missing");
    console.log("DEBUG QA error:",finalDom.match(/data-qa-error="[^"]{0,600}"/)?.[0]||"none");
    throw Error("Browser did not complete advanced quote API POST and client acknowledgement");
  }
  if(testQuote.design?.project?.projectName!=="B-CORE QA BROWSER TEST" ||
     testQuote.design?.state?.items?.[0]?.segments?.[0]?.length!==3.76 ||
     !testQuote.design?.report?.validation ||
     testQuote.email!=="qa@example.com")
    throw Error("Browser quotation payload is incomplete: "+JSON.stringify(testQuote).slice(0,1200));
  console.log("PASS browser: complete JSON project posted from advanced simulator through contact form");
  testQuote=null;
  const drawingDom=await check("editable wall fixing travels in the original RFQ + mail handoff",
    "/bcore-steelvision.html?bcore_qa=detailer",['id="bcore-contact-form"','id="bcore-qa-end-to-end-complete"']);
  const sheets=testQuote?.design?.state?.detailSheets;
  if(!sheets?.length || !sheets[0].drawing?.objects?.some(o=>o.kind==="wall"&&o.face==="right") ||
     sheets[0].drawing?.extraProfiles?.[0]?.gapMm!==120 ||
     sheets[0].drawing?.panelType!=="Brak" ||
     !sheets[0].drawing?.objects?.some(o=>o.kind==="support"&&o.assemblyId) ||
     !sheets[0].drawing?.objects?.some(o=>o.kind==="wall"&&o.rotationDeg===37&&o.yawDeg===25&&
       o.holePoints?.[0]?.x===17.5) ||
     testQuote?.design?.state?.items?.[0]?.segments?.[0]?.length!==3.76)
    throw Error("Drawing/fixings were not carried through the original e-mail RFQ flow: "+JSON.stringify(sheets||[]).slice(0,1000));
  console.log("PASS browser: edited wall fixing and detailSheets reach the existing RFQ endpoint");
  if(documents.size!==3)throw Error("Expected Studio A3, drawings and production A4");
  const categoryDom=await check("v4 product-specific editor in all eight categories",
    "/bcore-steelvision.html?bcore_qa=categories",["id=\"bcore-qa-all-8-categories-passed\""]);
  if(categoryDom.includes("data-qa-error="))throw Error("Category UI error: "+categoryDom.match(/data-qa-error="[^"]{0,500}"/)?.[0]);
  console.log("PASS browser: all eight contextual editors, independent panes and fullscreen plan");


  await check("Studio 11 narrow viewport, paired rails, two-point drawing and series, tap placement, U-rail, stair edits and form conflict",
    "/bcore-steelvision.html?bcore_qa=categories&phone=1",["id=\"bcore-qa-all-8-categories-passed\""]);
  if(!documents.has("stairs"))throw Error("Missing staircase PDF source");
  const {writeFileSync,readFileSync}=await import("node:fs");
  for(const [name,html] of documents){
    const temp=mkdtempSync(path.join(os.tmpdir(),"bcore-print-"));
    try{
      const input=path.join(temp,"print.html"),output=path.join(temp,"print.pdf");
      writeFileSync(input,html);
      const result=spawnSync(browser,["--headless=new","--no-sandbox","--disable-gpu","--no-first-run",
        "--user-data-dir="+temp+"/chrome","--no-pdf-header-footer","--print-to-pdf="+output,"file://"+input],{timeout:40000});
      if(result.status!==0)throw Error("PDF print failed "+name);
      const pdf=readFileSync(output).toString("latin1");
      const pages=(pdf.match(/\/Type\s*\/Page\b/g)||[]).length;
      const logical=(html.match(/<section class="svdoc/g)||[]).length;
      if(!pdf.startsWith("%PDF")||!logical||pages<logical||["studio","stairs","paired"].includes(name)&&pages!==logical)
        throw Error("Unexpected page count: "+name+" "+pages+" / "+logical);
      console.log("PASS printed "+name+" PDF: "+pages+" pages incl. "+logical+" CAD sheets");
    }finally{rmSync(temp,{force:true,recursive:true,maxRetries:8,retryDelay:120})}
  }
  // Simulate an unavailable mail provider. The browser must preserve the
  // project without redirecting the visitor to an unsafe third-party site.
  const fallbackDom=await check("stored project after provider error",
    "/bcore-steelvision.html?bcore_qa=fallback",['id="bcore-contact-form"']);
  if(!fallbackDom.includes("BCS-QA0002") ||
     !fallbackDom.includes("został zapisany w B-CORE"))
    throw Error("Customer must receive a clear saved-project receipt");
  if(fallbackDom.includes('id="bcore-qa-native-multipart-ok"'))
    throw Error("Unsafe external upload attempted");

}finally{await new Promise(resolve=>server.close(resolve))}
