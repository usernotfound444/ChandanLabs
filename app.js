"use strict";
const owner="usernotfound444";
const projects=[
 {id:"filesense",name:"FileSense",repo:"FileSense",version:"1.1.0",kind:"utility",category:"File management",visibility:"public",pre:true,asset:"FileSense_1.1.0_x64-setup.exe",size:5539255,tone:"#88b8ff",desc:"See what is taking up space, find duplicate files, and preview safer ways to organize and clean up your computer.",features:["Interactive drive and storage analysis","BLAKE3 duplicate detection","Preview-first organization and journaled recovery","Persistent local file search"],limits:"Unsigned installer; clean-machine verification remains limited. Review cleanup candidates before modifying files."},
 {id:"campuspilot",name:"CampusPilot",repo:"CampusPilot",version:"1.1.0",kind:"utility",category:"Academic workspace",visibility:"private",pre:true,asset:"CampusPilot_1.1.0_x64-setup.exe",size:3119801,tone:"#6fd9be",desc:"Stay ahead of classes, attendance, GPA, exams and deadlines with institution-specific academic rules.",features:["Configurable attendance and GPA policies","Timetable, exams and assignments","Study planning and learning resources","Local reminders and backup"],limits:"Private prerelease. Course-specific grade tables and some notification scenarios remain unverified or incomplete."},
 {id:"lifeledger",name:"LifeLedger",repo:"LifeLedger",version:"2.0.0",kind:"utility",category:"Personal organization",visibility:"private",pre:true,asset:"LifeLedger_2.0.0_x64-setup.exe",size:2815453,tone:"#66d7c3",desc:"Bring finances, subscriptions, bills, reminders, documents and goals into one local-first workspace.",features:["Transaction and budget tracking","Subscriptions and recurring bills","Calendar, tasks and goals","Encrypted document vault and portable backups"],limits:"Private prerelease. Cloud sync and encrypted notes are deferred; visible notification receipt needs further verification."},
 {id:"netsense",name:"NetSense",repo:"NetSense",version:"1.0.0",kind:"utility",category:"Network diagnostics",visibility:"private",pre:true,asset:"NetSense_1.0.0_x64-setup.exe",size:3207241,tone:"#76bdff",desc:"Understand latency spikes, network performance and connection interruptions using real diagnostic measurements.",features:["Live adapter throughput and latency","Gaming and hotspot diagnostics","Wi-Fi, DNS and supported speed tests","Session history, alerts and exportable reports"],limits:"Private prerelease. Physical tethering and network interruption tests remain outstanding. Does not guarantee faster internet."},
 {id:"powerwatch",name:"PowerWatch",repo:"PowerWatch",version:"1.0.0",kind:"utility",category:"Hardware & battery",visibility:"private",pre:true,asset:"PowerWatch_1.0.0_x64-setup.exe",size:3357735,tone:"#77e4ac",desc:"Understand battery health, resource usage and available hardware telemetry with a lightweight monitoring workspace.",features:["Reported battery capacity and cycles","CPU, memory and GPU monitoring","Supported NVIDIA temperature and power","Diagnostics, charging history and reports"],limits:"Private prerelease. Sensor availability varies; CPU package temperature, CPU power and wall power are unavailable."},
 {id:"descent",name:"Endless Descent",repo:"EndlessDescent",version:"1.0.0",kind:"game",category:"Action roguelike",visibility:"public",pre:false,asset:"EndlessDescent-Windows-x64.zip",size:36406972,tone:"#d7acff",desc:"Venture into the Hollow, fight guardians, discover loot and descend through an endlessly generated dungeon.",features:["Procedural dungeon floors","Combat, loot and character progression","Six changing biomes","Offline play and controller mappings"],limits:"The game is unsigned; physical controller and sustained frame-rate testing remain outstanding.",art:true},
 {id:"tower",name:"The Infinite Tower",repo:"InfiniteTower",version:"1.0.0",kind:"game",category:"Vertical platformer",visibility:"private",pre:true,asset:"InfiniteTower_1.0.0_Windows_x64.zip",size:35614152,tone:"#f2c37e",desc:"Climb through shifting fantasy realms, master jumps and dashes, and escape the rising Hollow Mist.",features:["Procedural vertical climbing","Six biomes and four playable characters","Standard, Hardcore and Practice modes","Local records and achievements"],limits:"Private prerelease. Controller hardware and extended human playtesting remain outstanding. Active runs cannot resume after quitting."}
];
const repository=p=>"https://github.com/"+owner+"/"+p.repo;
const release=p=>repository(p)+"/releases/tag/v"+p.version;
const download=p=>repository(p)+"/releases/download/v"+p.version+"/"+p.asset;
const checksum=p=>repository(p)+"/releases/download/v"+p.version+"/SHA256SUMS.txt";
const size=p=>(p.size/1048576).toFixed(p.size>10485760?1:2)+" MiB";
const format=p=>p.kind==="utility"?"Installer":"ZIP";
const status=p=>p.pre?"Prerelease":"Release";
const imgDescription=p=>p.art?"Original game artwork from Endless Descent": "Actual "+p.name+" screenshot";
const external='target="_blank" rel="noopener noreferrer"';
const container=document.getElementById("projects");
const search=document.getElementById("search");
let activeFilter="all",lastTrigger=null;
function card(p){
 return `<article class="project-card" style="--tone:${p.tone}">
  <button type="button" class="card-image image-trigger ${p.kind==="game"?"pixel":""}" data-project="${p.id}" aria-label="View ${p.name} details"><img src="assets/${p.id}.png" alt="${imgDescription(p)}" loading="lazy"><span class="image-caption">${p.art?"Original game art":"Screenshot"}</span></button>
  <div class="card-body"><div class="card-heading"><h3>${p.name}</h3><span class="version">v${p.version}</span></div><p class="category">${p.category}</p><p class="description">${p.desc}</p>
  <div class="card-status"><span class="chip ${p.visibility}">${p.visibility==="public"?"Public":"Private access"}</span><span class="chip">${status(p)}</span></div>
  <p class="meta-line">Windows x64 · ${format(p)} · ${size(p)}</p>
  <div class="card-actions"><a class="primary ${p.visibility==="private"?"private-action":""}" href="${p.visibility==="public"?download(p):release(p)}" ${external}>${p.visibility==="public"?"Download":"Private release"}</a><a class="outline" href="${repository(p)}" ${external}>Source</a></div>
  <button class="detail-btn" type="button" data-project="${p.id}">Project details</button></div></article>`;
}
function render(){
 const q=search.value.trim().toLowerCase();
 const result=projects.filter(p=>(activeFilter==="all"||activeFilter===p.kind||(activeFilter==="public"&&p.visibility==="public"))&&(`${p.name} ${p.category} ${p.desc} ${p.features.join(" ")}`).toLowerCase().includes(q));
 container.innerHTML=result.map(card).join("");
 document.getElementById("result-count").textContent=result.length+" "+(result.length===1?"project":"projects");
 document.getElementById("empty").hidden=result.length!==0;
}
function filter(value,resetSearch=false){
 activeFilter=value;
 if(resetSearch)search.value="";
 document.querySelectorAll("[data-filter]").forEach(el=>{const selected=el.dataset.filter===value;el.classList.toggle("active",selected);el.setAttribute("aria-pressed",String(selected));});render();
}
document.querySelectorAll("[data-filter]").forEach(el=>el.addEventListener("click",()=>filter(el.dataset.filter)));
document.querySelectorAll("[data-filter-nav]").forEach(el=>el.addEventListener("click",()=>filter(el.dataset.filterNav,true)));
search.addEventListener("input",render);
const dialog=document.getElementById("project-dialog");
function openProject(p,trigger){
 lastTrigger=trigger;document.getElementById("dialog-title").textContent=p.name+" · v"+p.version;
 document.getElementById("dialog-content").innerHTML=`<img class="dialog-image ${p.kind==="game"?"pixel":""}" src="assets/${p.id}.png" alt="${imgDescription(p)}"><div class="dialog-body"><p>${p.desc}</p><ul>${p.features.map(f=>"<li>"+f+"</li>").join("")}</ul><p class="meta-line">Windows x64 · ${format(p)} · ${size(p)} · ${status(p)}</p><div class="dialog-note">${p.limits} ${p.visibility==="private"?"Only authorized GitHub users can access this project's release.":""}</div><div class="dialog-actions"><a class="primary" href="${p.visibility==="public"?download(p):release(p)}" ${external}>${p.visibility==="public"?"Download":"Open private release"}</a><a class="outline" href="${release(p)}" ${external}>Release notes</a><a class="outline" href="${checksum(p)}" ${external}>Checksums</a><a class="outline" href="${repository(p)}" ${external}>Source code</a></div></div>`;
 dialog.showModal();
}
document.addEventListener("click",e=>{const t=e.target.closest("button[data-project]");if(t){const p=projects.find(x=>x.id===t.dataset.project);if(p)openProject(p,t);}});
document.getElementById("close-dialog").addEventListener("click",()=>dialog.close());
dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});
dialog.addEventListener("close",()=>{if(lastTrigger?.isConnected)lastTrigger.focus()});
render();
