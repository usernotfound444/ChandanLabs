import { projects as seed } from './seed.mjs';

export const OWNER = 'usernotfound444';
export const CATALOG_REPO = 'ChandanLabs';
export const TOPIC = 'chandan-labs';
export const CACHE_URL = 'https://raw.githubusercontent.com/usernotfound444/ChandanLabs/catalog-data/catalog.json';
export const REFRESH_MS = 60 * 60 * 1000;
const API = 'https://api.github.com';
const known = new Map(seed.map(p => [p.repo.toLowerCase(), p]));
const repoName = value => typeof value === 'string' && /^[a-zA-Z0-9_.-]{1,100}$/.test(value) && !['.','..'].includes(value);
const short = (value, fallback='', max=300) => typeof value === 'string' && value.trim() ? value.trim().slice(0,max) : fallback;
const cleanPath = value => typeof value === 'string' && value.length <= 500 && value.split('/').every(seg => seg && seg !== '.' && seg !== '..' && !/[\\?#\u0000-\u001f]/.test(seg)) && /\.(png|jpe?g|webp|gif)$/i.test(value);
const safeRef = s => typeof s === 'string' && s.length <= 200 && s.length > 0 && !/[\u0000-\u001f\\]/.test(s);
const enc = s => encodeURIComponent(s);
const repoUrl = p => 'https://github.com/'+OWNER+'/'+enc(p.repo);
export const repository = repoUrl;
export const release = p => p.releaseTag ? repoUrl(p)+'/releases/tag/'+enc(p.releaseTag) : repoUrl(p)+'/releases';
export const download = p => p.visibility === 'public' && p.releaseTag && p.asset ? repoUrl(p)+'/releases/download/'+enc(p.releaseTag)+'/'+enc(p.asset) : null;
export const checksum = p => p.visibility === 'public' && p.releaseTag && p.checksumAsset ? repoUrl(p)+'/releases/download/'+enc(p.releaseTag)+'/'+enc(p.checksumAsset) : null;
export function imageUrl(p) {
  const old = known.get(p.repo.toLowerCase());
  if (old) return 'assets/'+old.id+'.png';
  if (p.visibility==='public' && cleanPath(p.screenshot) && safeRef(p.branch)) return 'https://raw.githubusercontent.com/'+OWNER+'/'+enc(p.repo)+'/'+enc(p.branch)+'/'+p.screenshot.split('/').map(enc).join('/');
  return null;
}

export function fallbackProjects() {
  return seed.map(p=>({...p, releaseTag:'v'+p.version, visibility:p.visibility==='private'?'private':'public', checksumAsset:null, stale:true}));
}

export function isPublicRepo(r) {
  return r && repoName(r.name) && r.owner?.login?.toLowerCase()===OWNER.toLowerCase() &&
    r.private===false && (!r.visibility || r.visibility==='public');
}
function topics(r) { return Array.isArray(r.topics)?r.topics.filter(x=>typeof x==='string'):[]; }
export function included(r) {
  if (!isPublicRepo(r) || r.name.toLowerCase()===CATALOG_REPO.toLowerCase() || topics(r).includes('chandan-labs-hide')) return false;
  return known.has(r.name.toLowerCase()) || (!r.fork && !r.archived && !r.disabled && topics(r).includes(TOPIC));
}

// Public API only. No credentials; a failed or incomplete scan must never replace a good cache.
export async function api(path, {optional=false, fetchImpl=fetch}={}) {
  const response = await fetchImpl(API+path,{headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(15000)});
  if (optional && response.status===404) return null;
  if (!response.ok) throw new Error('GitHub API '+response.status+' for '+path);
  return response.json();
}

export async function listPublicRepos(fetchImpl=fetch) {
  const all=[];
  for (let page=1;page<=100;page++) {
    const batch=await api('/users/'+OWNER+'/repos?type=owner&sort=full_name&direction=asc&per_page=100&page='+page,{fetchImpl});
    if (!Array.isArray(batch)) throw new Error('Invalid repository response');
    all.push(...batch);
    if(batch.length<100) return [...new Map(all.filter(isPublicRepo).map(r=>[r.name.toLowerCase(),r])).values()];
  }
  throw new Error('Repository pagination limit reached');
}
function assetScore(a, old) {
  if (!a || typeof a.name!=='string' || a.state!=='uploaded' || !Number.isFinite(a.size) || a.size<=0) return -1;
  const n=a.name.toLowerCase();
  if (/(arm64|aarch64|linux|macos|darwin|osx|android|\.sig$|\.blockmap$|\.txt$|\.sha256$)/.test(n)) return -1;
  if (/(?:^|[_-])(?:x86|i686|32bit)(?:[_.-]|$)/.test(n) && !/(x86_64|x86-64)/.test(n)) return -1;
  if (old?.asset===a.name) return 100;
  const win=/(windows|win64|win32|win-x64|win_x64|x64|amd64|x86_64)/.test(n);
  const offline=/offline/.test(n)?-15:0;
  if (/\.(exe|msi)$/.test(n)) return (win?85:70)+offline;
  if (/\.zip$/.test(n) && win) return 65+offline;
  return -1;
}
export function chooseAssets(releaseData,old) {
  const assets=Array.isArray(releaseData?.assets)?releaseData.assets:[];
  const ranked=assets.map(a=>[a,assetScore(a,old)]).filter(x=>x[1]>=0).sort((a,b)=>b[1]-a[1]||a[0].name.localeCompare(b[0].name));
  const best=ranked[0]?.[0];
  const sum=assets.find(a=>a.state==='uploaded'&&/^(sha256sums(?:\.txt)?|checksums(?:\.txt)?|sha256\.txt)$/i.test(a.name));
  return {asset:best?.name??null,size:best?.size??null,checksumAsset:sum?.name??null};
}
export function newestRelease(releases) {
  return (Array.isArray(releases)?releases:[]).filter(r=>!r.draft && safeRef(r.tag_name) && r.published_at).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at))[0]??null;
}
async function manifestFor(r,fetchImpl) {
  const prefix='/repos/'+OWNER+'/'+enc(r.name)+'/contents/';
  const response=await api(prefix+'chandan-labs.json',{optional:true,fetchImpl});
  let m={};
  if(response?.encoding==='base64' && typeof response.content==='string' && response.content.length<60000){
    try {const bytes=Uint8Array.from(atob(response.content.replace(/\s/g,'')),c=>c.charCodeAt(0));const parsed=JSON.parse(new TextDecoder().decode(bytes));if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))m=parsed;}catch{}
  }
  if(!cleanPath(m.screenshot)){
    const shots=await api(prefix+'docs/screenshots',{optional:true,fetchImpl});
    const images=Array.isArray(shots)?shots.filter(f=>f.type==='file'&&cleanPath(f.path)).sort((a,b)=>a.path.localeCompare(b.path)):[];
    const chosen=images.find(f=>/overview|dashboard|main|title|menu/i.test(f.name))??images[0];
    m.screenshot=chosen?.path??null;
  }
  return m;
}

export function projectFrom(r,rel,m={}) {
  const old=known.get(r.name.toLowerCase()), t=topics(r);
  const kind=old?.kind??(m.kind==='game'||t.includes('game')||t.includes('games')||t.includes('chandan-labs-game')?'game':'utility');
  // Curated details and local artwork stay intact; GitHub supplies current releases/visibility.
  const p={id:old?.id??'repo-'+r.name.toLowerCase(),repo:r.name,name:old?.name??short(m.name,r.name,80),
    kind,category:old?.category??short(m.category,kind==='game'?'Indie game':'Utility',80),
    desc:old?.desc??short(m.description,short(r.description,'Explore this project on GitHub.'),650),
    features:old?.features??(Array.isArray(m.features)?m.features.filter(f=>typeof f==='string'&&f.trim()).slice(0,8).map(f=>short(f,'',200)):[]),
    limits:old?.limits?.replace(/^Private prerelease\.\s*/i,'')??short(m.limitations,'Check the release notes for compatibility and known limitations.',500),
    tone:old?.tone??(kind==='game'?'#d7acff':'#88b8ff'),art:!!old?.art,
    visibility:'public', branch:safeRef(r.default_branch)?r.default_branch:'main',
    screenshot:cleanPath(m.screenshot)?m.screenshot:null,
    version:rel?rel.tag_name.replace(/^v(?=\d)/i,''):null,releaseTag:rel?.tag_name??null,
    pre:!!rel?.prerelease,stale:false,
    ...chooseAssets(rel,old)};
  return p;
}

export async function discover(fetchImpl=fetch) {
  const repos=await listPublicRepos(fetchImpl);
  const byName=new Map(repos.map(r=>[r.name.toLowerCase(),r]));
  const discovered=[];
  const candidates=repos.filter(included);
  for(let i=0;i<candidates.length;i+=4){
    const group=await Promise.all(candidates.slice(i,i+4).map(async r=>{
      const releases=[];
      for(let page=1;page<=100;page++){
        const batch=await api('/repos/'+OWNER+'/'+enc(r.name)+'/releases?per_page=100&page='+page,{fetchImpl});
        if(!Array.isArray(batch)) throw new Error('Invalid releases response');
        releases.push(...batch);
        if(batch.length<100)break;
        if(page===100)throw new Error('Release pagination limit reached');
      }
      const m=known.has(r.name.toLowerCase())?{}:await manifestFor(r,fetchImpl);
      return projectFrom(r,newestRelease(releases),m);
    }));
    discovered.push(...group);
  }
  const indexed=new Map(discovered.map(p=>[p.repo.toLowerCase(),p]));
  const result=[];
  for(const p of seed) {
    const key=p.repo.toLowerCase(), current=indexed.get(key);
    if(current){result.push(current);indexed.delete(key);}
    else if(!byName.has(key)){
      // Preserve only the already-published curated preview; no private-repo API calls.
      result.push({...p,visibility:'private',releaseTag:'v'+p.version,asset:null,size:null,checksumAsset:null,stale:true});
    }
  }
  result.push(...[...indexed.values()].sort((a,b)=>a.name.localeCompare(b.name)));
  return {schema:1,checkedAt:new Date().toISOString(),projects:result};
}

// Treat remote cache as untrusted data. Reconstruct all links from verified-shape fields.
export function validateCatalog(raw) {
  if(raw?.schema!==1 || !Array.isArray(raw.projects) || raw.projects.length>10000 || !Number.isFinite(Date.parse(raw.checkedAt)) || Date.parse(raw.checkedAt)>Date.now()+60000) throw new Error('Invalid catalog');
  const seen=new Set();
  const projects=raw.projects.map(p=>{
    if(!p || !repoName(p.repo) || !['public','private'].includes(p.visibility) || seen.has(p.repo.toLowerCase()) || p.repo.toLowerCase()===CATALOG_REPO.toLowerCase()) throw new Error('Invalid project');
    const old=known.get(p.repo.toLowerCase());
    if(p.visibility==='private'&&!old) throw new Error('Unexpected private entry');
    seen.add(p.repo.toLowerCase());
    const kind=p.kind==='game'?'game':'utility';
    return {id:old?.id??'repo-'+p.repo.toLowerCase(),repo:p.repo,name:short(p.name,p.repo,80),kind,category:short(p.category,'Project',80),
      desc:short(p.desc,'Explore on GitHub.',650),features:Array.isArray(p.features)?p.features.filter(f=>typeof f==='string').slice(0,8).map(f=>short(f,'',200)):[],
      limits:short(p.limits,'Check GitHub for release details.',650),tone:/^#[0-9a-f]{6}$/i.test(p.tone)?p.tone:'#88b8ff',art:!!old?.art,
      visibility:p.visibility,version:typeof p.version==='string'?short(p.version,'',100):null,releaseTag:safeRef(p.releaseTag)?p.releaseTag:null,
      pre:!!p.pre,stale:!!p.stale,branch:safeRef(p.branch)?p.branch:null,screenshot:cleanPath(p.screenshot)?p.screenshot:null,
      asset:p.visibility==='public'&&safeRef(p.asset)&&!p.asset.includes('/')?p.asset:null,
      checksumAsset:p.visibility==='public'&&safeRef(p.checksumAsset)&&!p.checksumAsset.includes('/')?p.checksumAsset:null,
      size:Number.isFinite(p.size)&&p.size>0?p.size:null};
  });
  return {schema:1,checkedAt:raw.checkedAt,projects};
}
