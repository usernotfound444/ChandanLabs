import { OWNER, CACHE_URL, REFRESH_MS, fallbackProjects, validateCatalog, discover, repository, release, download, checksum, imageUrl } from './catalog.mjs';

let projects=fallbackProjects();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const external='target="_blank" rel="noopener noreferrer"';
const container=document.getElementById("projects");
const search=document.getElementById("search");
const syncStatus=document.getElementById("sync-status");
const refreshButton=document.getElementById("refresh-catalog");
let activeFilter="all",lastTrigger=null,busy=false,lastChecked=0;
const status=p=>!p.releaseTag?'No release':p.pre?'Prerelease':'Release';
const version=p=>p.releaseTag??'Unreleased';
const size=p=>p.size?(p.size/1048576).toFixed(p.size>10485760?1:2)+" MiB":null;
const format=p=>p.asset?.toLowerCase().endsWith('.zip')?'ZIP package':p.asset?.toLowerCase().endsWith('.msi')?'MSI installer':p.asset?.toLowerCase().endsWith('.exe')?'EXE installer':null;
const metadata=p=>p.visibility!=='public'?'Restricted or unavailable on GitHub':p.asset?[format(p),size(p)].filter(Boolean).join(' · '):p.releaseTag?'See available release assets':'Source available · no published release';
const imageDescription=p=>p.art?'Original game artwork':'Project screenshot';
const primaryLink=p=>download(p)??(p.releaseTag?release(p):repository(p));
const primaryText=p=>p.visibility!=='public'?'Private release':download(p)?'Download':p.releaseTag?'View release':'View source';
const noImage=p=>'<span class="project-placeholder"><strong>'+esc(p.name)+'</strong><span>'+esc(p.category)+'</span></span>';
const imageMarkup=p=>imageUrl(p)?'<img src="'+esc(imageUrl(p))+'" alt="'+esc(p.name+' '+imageDescription(p).toLowerCase())+'" loading="lazy">'+noImage(p):noImage(p);
const imageClass=p=>imageUrl(p)?' has-image':'';
function card(p){
 return '<article class="project-card" style="--tone:'+esc(p.tone)+'">'+
  '<button type="button" class="card-image image-trigger'+(p.kind==='game'?' pixel':'')+imageClass(p)+'" data-project="'+esc(p.id)+'" aria-label="View '+esc(p.name)+' details">'+imageMarkup(p)+(imageUrl(p)?'<span class="image-caption">'+esc(imageDescription(p))+'</span>':'')+'</button>'+
  '<div class="card-body"><div class="card-heading"><h3>'+esc(p.name)+'</h3><span class="version">'+esc(version(p))+'</span></div><p class="category">'+esc(p.category)+'</p><p class="description">'+esc(p.desc)+'</p>'+
  '<div class="card-status"><span class="chip '+p.visibility+'">'+(p.visibility==='public'?'Public':'Private / unavailable')+'</span><span class="chip">'+esc(status(p))+'</span></div>'+
  '<p class="meta-line">'+esc(metadata(p))+'</p>'+
  '<div class="card-actions"><a class="primary '+(p.visibility!=='public'?'private-action':'')+'" href="'+esc(primaryLink(p))+'" '+external+'>'+esc(primaryText(p))+'</a><a class="outline" href="'+esc(repository(p))+'" '+external+'>Source</a></div>'+
  '<button class="detail-btn" type="button" data-project="'+esc(p.id)+'">Project details</button></div></article>';
}
function render(){
 const q=search.value.trim().toLowerCase();
 const result=projects.filter(p=>(activeFilter==='all'||activeFilter===p.kind||(activeFilter==='public'&&p.visibility==='public'&&download(p)))&&([p.name,p.category,p.desc,...p.features].join(' ')).toLowerCase().includes(q));
 container.innerHTML=result.map(card).join('');
 document.getElementById('result-count').textContent=result.length+' '+(result.length===1?'project':'projects');
 document.getElementById('empty').hidden=result.length!==0;
 document.getElementById('utility-count').textContent=projects.filter(p=>p.kind==='utility').length;
 document.getElementById('game-count').textContent=projects.filter(p=>p.kind==='game').length;
 const featured=projects.find(p=>p.id==='filesense');
 const panel=document.getElementById('featured');
 panel.hidden=!featured;
 if(featured){
  document.getElementById('featured-version').textContent=featured.name+' '+version(featured);
  document.getElementById('featured-visibility').textContent=featured.visibility==='public'?'Public':'Restricted';
  document.getElementById('featured-meta').textContent=featured.name+' · Utility · '+status(featured);
  document.getElementById('featured-release').href=release(featured);
 }
}
function filter(value,resetSearch=false){
 activeFilter=value;if(resetSearch)search.value='';
 document.querySelectorAll('[data-filter]').forEach(el=>{const selected=el.dataset.filter===value;el.classList.toggle('active',selected);el.setAttribute('aria-pressed',String(selected));});render();
}
document.querySelectorAll('[data-filter]').forEach(el=>el.addEventListener('click',()=>filter(el.dataset.filter)));
document.querySelectorAll('[data-filter-nav]').forEach(el=>el.addEventListener('click',()=>filter(el.dataset.filterNav,true)));
search.addEventListener('input',render);
const dialog=document.getElementById('project-dialog');
function openProject(p,trigger){
 lastTrigger=trigger;document.getElementById('dialog-title').textContent=p.name+' · '+version(p);
 const img=imageUrl(p)?'<div class="dialog-art has-image"><img class="dialog-image '+(p.kind==='game'?'pixel':'')+'" src="'+esc(imageUrl(p))+'" alt="'+esc(p.name+' '+imageDescription(p))+'">'+noImage(p)+'</div>':'';
 const notes=(p.stale?'This is a previously listed project. Current release availability is not confirmed. ':'')+p.limits+(p.visibility!=='public'?' Only authorized GitHub users can access private releases.':'');
 document.getElementById('dialog-content').innerHTML=img+'<div class="dialog-body"><p>'+esc(p.desc)+'</p>'+(p.features.length?'<ul>'+p.features.map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul>':'')+'<p class="meta-line">'+esc(metadata(p))+' · '+esc(status(p))+'</p><div class="dialog-note">'+esc(notes)+'</div><div class="dialog-actions"><a class="primary" href="'+esc(primaryLink(p))+'" '+external+'>'+esc(primaryText(p))+'</a>'+(p.releaseTag?'<a class="outline" href="'+esc(release(p))+'" '+external+'>Release notes</a>':'')+(checksum(p)?'<a class="outline" href="'+esc(checksum(p))+'" '+external+'>Checksums</a>':'')+'<a class="outline" href="'+esc(repository(p))+'" '+external+'>Source code</a></div></div>';
 dialog.showModal();
}
document.addEventListener('click',e=>{const t=e.target.closest('button[data-project]');if(t){const p=projects.find(x=>x.id===t.dataset.project);if(p)openProject(p,t);}});
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement){const parent=e.target.closest('.has-image');if(parent){parent.classList.remove('has-image');e.target.hidden=true;}}},true);
document.getElementById('close-dialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
dialog.addEventListener('close',()=>{if(lastTrigger?.isConnected)lastTrigger.focus()});
function setCatalog(c,label){
 projects=c.projects;lastChecked=Date.parse(c.checkedAt);
 render();syncStatus.textContent=label+' · '+new Date(lastChecked).toLocaleString();
}
const cacheKey='chandan-labs-public-catalog-v1';
function loadLocal(){
 try{const c=validateCatalog(JSON.parse(localStorage.getItem(cacheKey)));setCatalog(c,'Last successful check');return c;}catch{return null;}
}
function saveLocal(c){try{localStorage.setItem(cacheKey,JSON.stringify(c));}catch{}}
async function refresh(force=false){
 if(busy)return;busy=true;refreshButton.disabled=true;syncStatus.textContent='Checking public GitHub projects…';
 try{
  if(!force){
   try{
    const r=await fetch(CACHE_URL,{cache:'no-cache',signal:AbortSignal.timeout(8000)});
    if(r.ok){const c=validateCatalog(await r.json());if(Date.now()-Date.parse(c.checkedAt)<REFRESH_MS+15*60000 && Date.parse(c.checkedAt)>=lastChecked){setCatalog(c,'GitHub catalog updated');saveLocal(c);return;}}
   }catch{}
   if(lastChecked&&Date.now()-lastChecked<REFRESH_MS){syncStatus.textContent='GitHub catalog updated · '+new Date(lastChecked).toLocaleString();return;}
  }
  const c=validateCatalog(await discover());setCatalog(c,'Live GitHub check');saveLocal(c);
 }catch{
  syncStatus.textContent=lastChecked?'Refresh unavailable · last checked '+new Date(lastChecked).toLocaleString():'Live check unavailable · showing the original catalog';
 }finally{busy=false;refreshButton.disabled=false;}
}
refreshButton.addEventListener('click',()=>refresh(true));
render();loadLocal();refresh();
setInterval(()=>refresh(),REFRESH_MS);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastChecked>=REFRESH_MS)refresh();});
