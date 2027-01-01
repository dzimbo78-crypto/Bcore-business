import "../../../sales-platform/public/steelvision-detailer-core.js";
/**
 * SteelVision quotation artefacts. No third-party PDF engine is required.
 * JSON is the lossless editable source; CSV contains every primitive field.
 * PDF is a human-readable concept / QA report, never a structural certificate.
 */
type ObjectMap = Record<string, unknown>;
const obj = (x: unknown): ObjectMap => x && typeof x === "object" && !Array.isArray(x) ? x as ObjectMap : {};
const arr = (x: unknown): unknown[] => Array.isArray(x) ? x : [];
const asText = (x: unknown) => x == null ? "" : String(x);

function flatten(value: unknown, path = "project", rows: string[][] = []): string[][] {
  if (Array.isArray(value)) {
    if (!value.length) rows.push([path, "[]"]);
    else value.forEach((v, i) => flatten(v, path + "[" + i + "]", rows));
  } else if (value && typeof value === "object") {
    const fields = Object.entries(value);
    if (!fields.length) rows.push([path, "{}"]);
    else fields.forEach(([key, v]) => flatten(v, path + "." + key, rows));
  } else {
    rows.push([path, value === null ? "null" : asText(value)]);
  }
  return rows;
}

function escapeCsv(cell: unknown): string {
  let text = asText(cell);
  // Protect spreadsheet applications from interpreting customer text as formulas.
  if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
function csvFromDesign(design: ObjectMap): string {
  const rows = [["Field / Pole", "Value / Wartosc"], ...flatten(design, "design")];
  return "\ufeff" + rows.map((r) => r.map(escapeCsv).join(";")).join("\r\n") + "\r\n";
}
// Reserve codes unused by Windows ANSI for Polish glyphs. All PDF streams
// remain ASCII so byte offsets, text extraction and retries stay deterministic.
const glyphs="ĄąĆćĘęŁłŃńÓóŚśŹźŻżØ°×–—Δ•";
const encoding="/Aogonek /aogonek /Cacute /cacute /Eogonek /eogonek /Lslash /lslash /Nacute /nacute /Oacute /oacute /Sacute /sacute /Zacute /zacute /Zdotaccent /zdotaccent /Oslash /degree /multiply /endash /emdash /Delta /bullet";
function pdfEscape(text:string){
  return Array.from(text.normalize("NFC")).map(ch=>{
    const index=glyphs.indexOf(ch);
    if(index>=0)return "\\"+(128+index).toString(8);
    if(/[\\()]/.test(ch))return "\\"+ch;
    if(ch.charCodeAt(0)>=160 && ch.charCodeAt(0)<=255)return "\\"+ch.charCodeAt(0).toString(8);
    return /[ -~]/.test(ch)?ch:"?";
  }).join("");
}
function wrap(text:string,width=96):string[]{
  const out:string[]=[];
  for(const part of text.split(/\r?\n/)){
    let current="",units=0;
    for(const char of part){
      const u=/[WM@%]/.test(char)?1.05:/[A-ZĄĆĘŁŃÓŚŹŻ]/.test(char)?.8:/[il., |:]/.test(char)?.34:.63;
      if(units+u>Math.min(54,width*.6)){
        const pos=current.lastIndexOf(" ");
        if(pos>current.length*.6){out.push(current.slice(0,pos));current=current.slice(pos+1);units=current.length*1.05}
        else {out.push(current);current="";units=0}
      }
      current+=char;units+=u;
    }
    out.push(current);
  }
  return out;
}
type PlanSheet = { title: string; geometry: string; notes: string[] };
function buildPlanSheets(design: ObjectMap): PlanSheet[] {
  const items = arr(obj(design.state).items);
  return items.flatMap((entry, index): PlanSheet[] => {
    const item = obj(entry);
    const rawSegments = arr(item.segments);
    const plan=studio.productView(item),elevation=studio.productView(item,true);
    if(plan&&elevation)return [{title:"PLAN I ELEWACJA / "+(index+1)+" / "+take(item.type,22),
      geometry:vectors(plan,355)+vectors(elevation,95),notes:[take(item.name,180),
      "Rzut u góry, widok z boku lub przodu poniżej. Geometria nominalna w mm, bez skali."]}];
    if(item.type==="custom"&&arr(item.customBeams).length){
      const rows=arr(item.customBeams).map((beam,j)=>{
        const objBeam=obj(beam),a=arr(objBeam.a).slice(0,3).map(Number),b=arr(objBeam.b).slice(0,3).map(Number);
        if(a.length!==3||b.length!==3||![...a,...b].every(Number.isFinite))return "E"+(j+1)+" / błędne współrzędne";
        const mm=(v:number)=>Number((1000*v).toFixed(3));
        return "E"+(j+1)+" / "+take(objBeam.profile,60)+" / "+a.map(mm).join(", ")+" / "+b.map(mm).join(", ")+
          " / L "+mm(Math.hypot(...a.map((v,k)=>v-b[k])))+" mm";
      });
      return [{title:"PROFILE 3D / "+(index+1),geometry:"",notes:["ID / profil / A (X,Y,Z) / B (X,Y,Z) / długość [mm]",...rows]}];
    }
    if (!rawSegments.length) return [];
    const points: number[][] = [[0,0]];
    const labels: string[] = [];
    for (const raw of rawSegments) {
      const segment = obj(raw), distance = Number(segment.length), angle = Number(segment.angle || 0);
      if (!Number.isFinite(distance) || !Number.isFinite(angle) || distance <= 0 || distance > 200) continue;
      const p = points[points.length - 1];
      points.push([p[0] + distance * Math.cos(angle * Math.PI / 180),
        p[1] + distance * Math.sin(angle * Math.PI / 180)]);
      labels.push(take(segment.name || "Segment", 35) + " " + distance.toFixed(3) + " m @ " + angle + " deg");
    }
    if (points.length < 2) return [];
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const width=Math.max(.15,maxX-minX),height=Math.max(.15,maxY-minY);
    const scale=Math.min(495/width,420/height,150);
    const tx=(595-width*scale)/2-minX*scale,ty=95+(420-height*scale)/2-minY*scale;
    const p=(xy:number[])=>[(tx+xy[0]*scale).toFixed(2),(ty+xy[1]*scale).toFixed(2)];
    const from=p(points[0]);
    const geom = ["q","6 w","0.72 0.49 0.29 RG",from[0]+" "+from[1]+" m",
      ...points.slice(1).map(xy=>{const v=p(xy);return v[0]+" "+v[1]+" l"}),
      "S","Q"].join("\n")+"\n";
    return [{ title:"TOP VIEW / RZUT Z GÓRY / "+(index+1),
      geometry:geom, notes:[take(item.name||item.type,100),...labels] }];
  });
}

function createPdf(lines: string[], plans: PlanSheet[], reference:string): Buffer {
  const pages:Array<{title:string;lines:string[];graphics?:string}>=[];
  function append(title:string,notes:string[],geometry=""){
    let rows:string[]=[];
    const capacity=()=>!geometry?47:title.startsWith("DETAIL DRAWING")?9:title.startsWith("TOP VIEW")?14:28;
    const flush=()=>{pages.push({title,lines:rows,graphics:geometry});geometry="";rows=[]};
    for(const note of notes){
      const part=wrap(note);
      if(rows.length&&rows.length+part.length>capacity())flush();
      for(const row of part){if(rows.length>=capacity())flush();rows.push(row)}
    }
    if(rows.length||geometry)flush();
  }
  append("B-CORE / STEELVISION    •    ZAPYTANIE OFERTOWE",lines);
  for(const plan of plans)append(plan.title,plan.notes,plan.geometry);
  // Object 1: catalog; 2: page tree; 3: font; pages then content streams.
  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding << /BaseEncoding /WinAnsiEncoding /Differences [128 "+encoding+"] >> >>",
  ];
  const kids: string[] = [];
  pages.forEach((page, index) => {
    const pageObject = 4 + index * 2, streamObject = pageObject + 1;
    kids.push(pageObject + " 0 R");
    const header=wrap(page.title,73);
    const stream = "q 0.09 0.24 0.35 rg 0 771 595 71 re f 1 1 1 rg BT /F1 11 Tf 14 TL 43 804 Td "+
      header.map(h=>"("+pdfEscape(h)+") Tj T*").join("\n")+" ET Q\n"+
      "0.09 0.21 0.29 rg BT\n/F1 9 Tf\n14 TL\n43 746 Td\n"+
      page.lines.map((line) => "(" + pdfEscape(line) + ") Tj\nT*\n").join("") +
      "ET\n"+(page.graphics||"")+
      "0.58 0.26 0.12 rg BT /F1 8 Tf 43 39 Td ("+pdfEscape("B-CORE     /     "+reference+"     /     Do weryfikacji • bez skali • wymaga zatwierdzenia przed wykonaniem")+" ) Tj ET\n"+
      "BT /F1 9 Tf 499 39 Td ("+(index+1)+" / "+pages.length+") Tj ET\n";
    objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] " +
      "/Resources << /Font << /F1 3 0 R >> >> /Contents " + streamObject + " 0 R >>");
    objects.push("<< /Length " + Buffer.byteLength(stream, "ascii") + " >>\nstream\n" + stream + "endstream");
  });
  objects[1] = "<< /Type /Pages /Count " + pages.length + " /Kids [" + kids.join(" ") + "] >>";
  const chunks = [Buffer.from("%PDF-1.4\n", "ascii")], offsets = [0];
  let offset = chunks[0].length;
  for (let i = 0; i < objects.length; i++) {
    offsets.push(offset);
    const chunk = Buffer.from((i + 1) + " 0 obj\n" + objects[i] + "\nendobj\n", "ascii");
    chunks.push(chunk); offset += chunk.length;
  }
  const xrefPosition = offset;
  const xref = "xref\n0 " + offsets.length + "\n0000000000 65535 f \n" +
    offsets.slice(1).map((n) => String(n).padStart(10, "0") + " 00000 n \n").join("") +
    "trailer\n<< /Size " + offsets.length + " /Root 1 0 R >>\n" +
    "startxref\n" + xrefPosition + "\n%%EOF\n";
  chunks.push(Buffer.from(xref, "ascii"));
  return Buffer.concat(chunks);
}
function take(x: unknown, max = 300): string {
  return asText(x).replace(/[\r\n]+/g, " ").slice(0, max);
}
function reportLines(contact: ObjectMap, design: ObjectMap, reference: string, generatedAt: string): string[] {
  const project = obj(design.project), state = obj(design.state), report = obj(design.report);
  const lines = [
    "B-CORE | STEELVISION STUDIO - QUOTATION REPORT",
    "Reference: " + reference + " | Generated: " + generatedAt,
    "WERSJA ROBOCZA • projekt do wyceny. Przed wykonaniem wymagane sprawdzenie i zatwierdzenie.",
    "",
    "CONTACT", "Name: " + take(contact.name), "Email: " + take(contact.email),
    "Phone: " + take(contact.phone),
    "Subject: " + take(contact.category),
    "Message: " + take(contact.message, 10000),
    "",
    "PROJECT",
  ];
  Object.entries(project).forEach(([key, value]) => lines.push(key + ": " + take(value, 350)));
  lines.push("", "ITEMS");
  arr(state.items).forEach((entry, i) => {
    const item = obj(entry);
    lines.push((i + 1) + ". " + take(item.name) + " / " + take(item.type) +
      " | qty " + take(item.qty) + " | shape " + take(item.shape));
    for (const field of ["height","stairSteps","stairRise","stairRun","stairWidth","stairStringers","stairStringerProfile",
      "frameL","frameW","frameH","platformL","platformW","platformH","gateOpening","gateHeight",
      "weld","tolerance","material","postProfile","topProfile","bottomProfile","infill",
      "postSpacing","designLineLoad","mountType","anchorType","substrate","finish","engineeringApproval"]) {
      const required:Record<string,string[]>={stairs:["stairSteps","stairRise","stairRun","stairWidth","stairStringers","stairStringerProfile"],frame:["frameL","frameW","frameH"],platform:["platformL","platformW","platformH"],gate:["gateOpening","gateHeight"]};
      const dimensions=Object.values(required).flat();
      const specs=required[String(item.type)]||[];
      if((dimensions.includes(field)&&!specs.includes(field))||(specs.length&&field==="height"))continue;
      const unit=["height","stairRise","stairRun","stairWidth","gateHeight","postSpacing"].includes(field)?" cm":
        ["frameL","frameW","frameH","platformL","platformW","platformH","gateOpening"].includes(field)?" m":"";
      if (item[field] !== undefined) lines.push("  " + field + ": " + take(item[field])+unit);
    }
    if(!["stairs","frame","platform","custom"].includes(String(item.type)))arr(item.segments).forEach((segment, j) => {
      const s = obj(segment);
      lines.push("  Segment " + (j + 1) + ": " + take(s.name) + " / " + take(s.length) +
        " m / angle " + take(s.angle) + " deg / joint " + take(s.jointType) +
        " / gap " + take(s.jointGap) + " mm");
    });
  });
  const drawings = arr(state.detailSheets);
  if (drawings.length) {
    lines.push("", "EDITABLE DETAILING SHEETS / RYSUNKI STUDIO");
    drawings.slice(0,60).forEach((entry,i) => {
      const v=obj(entry), d=obj(v.drawing), geometry=arr(d.segments);
      const amount=geometry.reduce<number>((n,x)=>n+Number(obj(x).lengthMm||0),0);
      lines.push("  Sheet "+(i+1)+": "+take(d.name||v.itemName)+
        " / "+amount.toFixed(0)+" mm / "+arr(d.objects).length+" objects / REV "+take(d.revision));
    });
    lines.push("Mounts are editable customer geometry; strength and anchors are not verified.");
  }
  arr(report.detailerWarnings).slice(0,60).forEach((entry) =>
    lines.push("DETAILER PROFILE DISCREPANCY: " + take(entry,250)));
  lines.push("", "AUTOMATIC GEOMETRY CORRECTIONS (before -> after)");
  const corrections = arr(report.corrections);
  if (!corrections.length) lines.push("None made automatically.");
  corrections.forEach((entry) => {
    const c = obj(entry);
    lines.push(take(c.item) + " | " + take(c.code) + " | " +
      take(c.field) + ": " + take(c.before) + " -> " + take(c.after) +
      " | " + take(c.reason, 250));
  });
  lines.push("", "ENGINEERING / INTEGRITY VALIDATION");
  const validation = obj(report.validation);
  lines.push("Blockers: " + take(validation.blockers) + " | Warnings: " + take(validation.warnings));
  arr(validation.issues).slice(0, 80).forEach((entry) => {
    const issue = obj(entry);
    lines.push(" - " + take(issue.itemName) + " / " + take(issue.sev) +
      " / " + take(issue.code) + ": " + take(issue.msg, 280));
  });
  const integrity = obj(report.integrity);
  lines.push("Consistency checks: " + take(integrity.passed) + "/" + take(integrity.total));
  arr(integrity.issues).slice(0, 80).forEach((entry) => {
    const issue = obj(entry);
    lines.push(" - " + take(issue.name) + ": " + take(issue.msg, 280));
  });
  lines.push("", "Open engineering questions and suggested checks:");
  arr(report.recommendations).slice(0, 80).forEach((entry) => lines.push(" - " + take(entry, 300)));
  lines.push("", "Full lossless project data: attached JSON; all source fields: attached CSV.",
    "No automatic structural capacity approval. Confirm EN 1990/1991/1993, EN 1090,",
    "connections, supports, anchors, materials, local regulations and site conditions.",
    "Geometry adjustments are preliminary and need designer / manufacturer review.");
  return lines;
}

// Shared geometry and schedules, also used by the Studio print command.
type Cell = number | string;
type Plate = {mark:string; uses:string[]; mount:{widthMm:number; heightMm:number;
  plateThicknessMm:number; holeDiaMm:number; holes:Array<{x:number;y:number}>}};
type Packet = {
  d: { name:string; productType:string; revision:string; quantity:number; material:string; finish:string;
    panelType:string; panelThicknessMm:number; topRail:string; bottomRail:string; postProfile:string; heightMm:number };
  p: { lengthMm:number; mounts: Array<{mark:string; face:string; kind:string; mountTo:string; detail?:string;
    rotationDeg:number; yawDeg:number; sideOffsetMm:number; projectionMm:number; dropMm:number; xMm:number; zMm:number}> };
  tables: Array<{title:string;head:string[];rows:Cell[][]}>;
  plates: Plate[];
};
type View = {lines: Array<[number,number,number,number,number]>;
 circles:Array<[number,number,number]>;texts:Array<[number,number,string]>};
const studio = (globalThis as typeof globalThis & {SVDetailCore:{
 productView:(item:ObjectMap,front?:boolean)=>View|null;
 workshopPacket:(d:ObjectMap,item:ObjectMap)=>Packet;
 sheetView:(p:Packet,view:string,plate?:Plate)=>View;
}}).SVDetailCore;

function vectors(view:View, bottom:number) {
  const scale=.5, x=(n:number)=>(47+n*scale).toFixed(2), y=(n:number)=>(bottom+n*scale).toFixed(2);
  const out=["q"];
  const colors=["0.07 0.26 0.38 RG 1.15 w","0.64 0.24 0.08 RG 0.78 w","0.45 0.55 0.6 RG 0.5 w"];
  let last=-1;
  for (const [a,b,u,v,k] of view.lines) {
    if(last!==k) {out.push(colors[k]);last=k}
    out.push(x(a)+" "+y(b)+" m "+x(u)+" "+y(v)+" l S");
  }
  out.push(colors[0],"0.75 w");
  for(const [a,b,r] of view.circles){
    const t=.55228475*r;
    const c=(i:number,j:number)=>x(a+i)+" "+y(b+j);
    out.push(c(r,0)+" m",c(r,t),c(t,r),c(0,r)+" c",c(-t,r),c(-r,t),c(-r,0)+" c",
      c(-r,-t),c(-t,-r),c(0,-r)+" c",c(t,-r),c(r,-t),c(r,0)+" c S");
  }
  out.push("0.52 0.19 0.08 rg");
  for(const [a,b,t] of view.texts)
    out.push("BT /F1 8 Tf "+x(a-t.length*4.4)+" "+y(b)+" Td ("+pdfEscape(t)+") Tj ET");
  return out.join("\n")+"\nQ\n";
}
// Break only between rows. Repeat the column headers on continuation pages.
function schedulePages(packet:Packet, tag:string): PlanSheet[]{
  const sheets:PlanSheet[]=[];
  let y=744, content:string[]=[];
  const put=(x:number,baseline:number,size:number,t:string)=>{
    content.push("BT /F1 "+size+" Tf "+x.toFixed(2)+" "+baseline+" Td ("+pdfEscape(t)+") Tj ET");
  };
  function flush(){
    if(content.length)sheets.push({title:"ZESTAWIENIA   /   "+take(packet.d.name,47)+tag,geometry:content.join("\n")+"\n",notes:[]});
    y=744;content=[];
  }
  for(const table of packet.tables){
    const header=table.head;
    // Keep repeated numeric columns compact and reserve more space for labels.
    const weights=header.map((name,i)=>{
      const longest=Math.max(name.length,...table.rows.map(r=>String(r[i]).length));
      return Math.max(6,Math.min(header.length<=3?55:23,longest+1));
    });
    const sum=weights.reduce((a,b)=>a+b,0),widths=weights.map(w=>w*511/sum);
    const layout=(row:Cell[])=>row.map((v,i)=>wrap(String(v),(widths[i]-9)/4.92));
    const height=(rows:string[][])=>Math.max(...rows.map(col=>col.length))*11+8;
    const head=layout(header);
    function draw(row:string[][],shade:boolean,isHeader=false){
      const h=height(row);
      if(shade)content.push((isHeader?"0.85 0.91 0.94":"0.95 0.97 0.98")+" rg 42 "+(y-h)+" 511 "+h+" re f");
      content.push("0.07 0.21 0.3 rg","0.69 0.77 0.81 RG 0.38 w");
      let x=42;
      row.forEach((col,i)=>{
        content.push(x.toFixed(2)+" "+(y-h)+" "+widths[i].toFixed(2)+" "+h+" re S");
        col.forEach((value,k)=>put(x+4,y-12-11*k,8.2,value));
        x+=widths[i];
      });
      y-=h;
    }
    let heading=true;
    table.rows.forEach((r,i)=>{
      const row=layout(r);
      if(y-height(row)-(heading?height(head)+23:0)<63){flush();heading=true}
      if(heading){
        content.push("0.09 0.27 0.39 rg");
        put(42,y-10,10.5,table.title+(table.title==="Profile dodatkowe"?(table.rows.some(row=>row[1]==="Pod pochwytem")?"  /  ADDITIONAL RAILS":"  /  EXTRA TOP PROFILES"):"")+(i?"    /    cd.":""));
        y-=20;draw(head,true,true);heading=false;
      }
      draw(row,i%2===1);
    });
    y-=17;
  }
  flush();return sheets;
}
function buildDetailerSheets(design: ObjectMap): PlanSheet[] {
  const state=obj(design.state), items=arr(state.items);
  return arr(state.detailSheets).slice(0,60).flatMap((sheet,idx):PlanSheet[]=>{
    const s=obj(sheet),raw=obj(s.drawing),i=Number(s.itemIndex);
    if(raw.app!=="steelvision-detailer" || raw.schema!==3 || !arr(raw.segments).some(v=>Number(obj(v).lengthMm)>0))
      return [{title:"CHECK DRAWING "+(idx+1),notes:["Unsupported drawing or missing dimensions. Check JSON before proceeding."],geometry:""}];
    const packet=studio.workshopPacket(raw,obj(items[i]));
    const {d,p,plates}=packet;
    const tag=" / "+(i+1)+" / REV "+take(d.revision,15);
    const caption=take(d.name,180)+" | "+d.quantity+" kpl. | "+d.material+" | "+d.finish;
    const out:PlanSheet[]=[{
      title:"DETAIL DRAWING / "+d.productType.toUpperCase()+tag,
      notes:[caption,"Length: "+Number(p.lengthMm.toFixed(3))+" mm | Elevation: "+d.heightMm+" mm",
        "Infill / wypelnienie: "+d.panelType+(["Pręty pionowe","Profile poziome"].includes(String(d.panelType))?" / "+take(raw.infillProfile||"20x20x2",80):d.panelType==="Brak"?"":" / "+d.panelThicknessMm+" mm"),
        "Rozwinięcie i rzut osi. X od początku rozwinięcia, Z od poziomu 0. Wymiary w mm, bez skali."],
      geometry:vectors(studio.sheetView(packet,"front"),357)+vectors(studio.sheetView(packet,"plan"),95)
    }];
    const pair=studio.sheetView(packet,"pair");
    if(pair.lines.length)out.push({
      title:"PRZEKRÓJ PIONOWY / PAIRED RAIL"+tag,geometry:vectors(pair,325),
      notes:[caption,"Pochwyt i pierwszy rygiel. Przekrój poprzeczny prostopadle do biegu poziomego.",
       "Prześwit między powierzchniami. Wymiar Z od poziomu 0, wymiary w mm. Bez skali."]
    });
    out.push(...schedulePages(packet,tag));
    if(p.mounts.length)out.push({
      title:"MONTAŻ / MOUNTING SCHEDULE / MOUNTING DETAIL"+tag,geometry:"",
      notes:["Orientation in assembly / mm. ROT = obrót, YAW = azymut. Mocowania wg detali D.",
        "face = strona, target = podłoże. Odczytaj z tabelą wymiarów i pozycjami M. ",
        ...p.mounts.map(m=>m.mark+" / "+(m.detail||"-")+" / "+m.kind+" / face "+m.face+
         " / target "+m.mountTo+" / X "+m.xMm+" / Z "+m.zMm+" / ROT "+m.rotationDeg+"° / YAW "+m.yawDeg+"° / bok "+m.sideOffsetMm)]
    });
    for(const plate of plates){
      const m=plate.mount;
      out.push({title:"DETAL BLACHY / DIMENSIONED MOUNT PLATE "+plate.mark+tag,
        geometry:vectors(studio.sheetView(packet,"plate",plate),Math.max(95,342-14*m.holes.length)),
        notes:[m.widthMm+" × "+m.heightMm+" × "+m.plateThicknessMm+" mm   /   "+plate.uses.length*d.quantity+" szt.   /   "+m.holes.length+" otw.",
         "Hole coordinates from left / BOTTOM plate edges, mm. X w prawo, Y do góry. Widok bez obrotu.",
         ...m.holes.map((o,j)=>"H"+(j+1)+"    X "+o.x+"    /    Y "+Number((m.heightMm-o.y).toFixed(3))+
          "    /    Ø"+m.holeDiaMm+"    /    od góry "+o.y),
         "Zastosowanie: "+plate.uses.join(", ")]});
    }
    return out;
  });
}
export function steelAttachments(contact: ObjectMap, design: ObjectMap, reference: string) {
  const prefix = reference.replace(/[^A-Za-z0-9_-]/g, "_");
  // Stable bytes matter for provider idempotency: a retry with identical
  // quoteId must not produce different timestamps and a 409 conflict.
  const report = obj(design.report);
  const date = typeof report.createdAt === "string" && !Number.isNaN(Date.parse(report.createdAt))
    ? new Date(report.createdAt).toISOString() : "1970-01-01T00:00:00.000Z";
  const json = JSON.stringify({ reference, contact, design, generatedAt: date }, null, 2);
  const csv = csvFromDesign({ reference, contact, ...design });
  const pdf = createPdf(reportLines(contact, design, reference, date), [...buildPlanSheets(design), ...buildDetailerSheets(design)],prefix.slice(0,32));
  return [
    { filename: prefix + "_SteelVision_Report.pdf", content: pdf.toString("base64") },
    { filename: prefix + "_SteelVision_Full_Data.csv", content: Buffer.from(csv, "utf8").toString("base64") },
    { filename: prefix + "_SteelVision_Full_Project.json", content: Buffer.from(json, "utf8").toString("base64") },
  ];
}
