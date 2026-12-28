import test from 'node:test';
import assert from 'node:assert/strict';
import { OWNER, included, isPublicRepo, newestRelease, chooseAssets, discover, validateCatalog, download, checksum, imageUrl, listPublicRepos, projectFrom } from '../catalog.mjs';

const repo=(name,overrides={})=>({name,owner:{login:OWNER},private:false,visibility:'public',topics:['chandan-labs'],default_branch:'main',description:'A practical new project',...overrides});
const asset=(name,size=1000,state='uploaded')=>({name,size,state});
const rel=(tag_name,published_at,assets=[],overrides={})=>({tag_name,published_at,assets,prerelease:false,draft:false,...overrides});
const live=rel('v2.1.0','2026-12-28T00:00:00Z',[asset('App_2.1.0_x64-setup.exe'),asset('App_2.1.0_x64-offline-setup.exe',5000),asset('SHA256SUMS.txt')],{prerelease:true});
test('only public, owner-owned, explicitly opted-in repositories are discovered',()=>{
 assert.equal(included(repo('NewApp')),true);
 assert.equal(included(repo('ChandanLabs')),false);
 assert.equal(included(repo('NewApp',{private:true})),false);
 assert.equal(included(repo('NewApp',{visibility:'private'})),false);
 assert.equal(included(repo('NewApp',{owner:{login:'someoneelse'}})),false);
 assert.equal(included(repo('NewApp',{topics:[]})),false);
 assert.equal(included(repo('NewApp',{fork:true})),false);
 assert.equal(included(repo('NewApp',{archived:true})),false);
 assert.equal(included(repo('NewApp',{topics:['chandan-labs','chandan-labs-hide']})),false);
 assert.equal(included(repo('FileSense',{topics:[]})),true);
 assert.equal(isPublicRepo(repo('../bad')),false);
});
test('release selection ignores drafts, picks latest published prerelease and preserves tag',()=>{
 assert.equal(newestRelease([rel('v1','2026-01-01T00:00:00Z'),live,rel('v3','2026-12-29T00:00:00Z',[],{draft:true})]).tag_name,'v2.1.0');
 assert.equal(newestRelease([]),null);
 const p=projectFrom(repo('NewApp'),live);
 assert.equal(p.pre,true);assert.equal(p.releaseTag,'v2.1.0');
 assert.match(download(p),/v2.1.0\/App_2.1.0_x64-setup.exe$/);
 assert.match(checksum(p),/SHA256SUMS.txt$/);
 assert.equal(projectFrom(repo('NewApp'),null).releaseTag,null);
});
test('asset selection excludes foreign platforms and source archives; standard installer wins',()=>{
 assert.equal(chooseAssets(live).asset,'App_2.1.0_x64-setup.exe');
 assert.equal(chooseAssets(rel('v1','x',[asset('app-linux-x64.zip'),asset('app-arm64.exe'),asset('app-x86.exe'),asset('source.zip')])).asset,null);
 assert.equal(chooseAssets(rel('v1','x',[asset('game-Windows-x64.zip')])).asset,'game-Windows-x64.zip');
 assert.equal(chooseAssets(rel('v1','x',[asset('game-x64.exe',100,'new')])).asset,null);
});
test('metadata handles screenshot, game type, arbitrary release tags and missing assets',()=>{
 const p=projectFrom(repo('Game',{topics:['chandan-labs','game']}),rel('beta/1','2026-12-28T00:00:00Z'),{name:'New Game',screenshot:'docs/screenshots/main.png'});
 assert.equal(p.kind,'game');assert.equal(p.name,'New Game');assert.equal(download(p),null);assert.match(imageUrl(p),/Game\/main\/docs\/screenshots\/main.png$/);
 assert.equal(imageUrl(projectFrom(repo('NewApp'),null,{screenshot:'https://evil.test/a.png'})),null);
});
test('pagination de-duplicates and filters private or foreign entries',async()=>{
 const pages=[];
 const fetched=await listPublicRepos(async url=>{
  const page=Number(new URL(url).searchParams.get('page'));pages.push(page);
  return Response.json(page===1?Array.from({length:100},(_,i)=>repo('R'+i)):[repo('R0'),repo('private',{private:true}),repo('last')]);
 });
 assert.deepEqual(pages,[1,2]);assert.equal(fetched.length,101);
});
test('complete sync retains original private previews, adds tagged releases and never queries private repos',async()=>{
 const paths=[];
 const fake=async url=>{
  const u=new URL(url);paths.push(u.pathname);
  if(u.pathname==='/users/'+OWNER+'/repos')return Response.json([repo('NewGame',{topics:['chandan-labs','game']}),repo('FileSense',{topics:[]}),repo('Hidden',{private:true}),repo('Unrelated',{topics:[]})]);
  if(u.pathname.endsWith('/releases'))return Response.json([live]);
  if(u.pathname.endsWith('/chandan-labs.json'))return new Response('',{status:404});
  if(u.pathname.endsWith('/docs/screenshots'))return Response.json([{name:'main.png',type:'file',path:'docs/screenshots/main.png'}]);
  throw new Error(url);
 };
 const c=validateCatalog(await discover(fake));
 assert.equal(c.projects.length,8);assert.equal(c.projects.find(p=>p.repo==='NewGame').kind,'game');
 assert.equal(c.projects.find(p=>p.repo==='NewGame').screenshot,'docs/screenshots/main.png');
 assert.equal(c.projects.find(p=>p.repo==='CampusPilot').visibility,'private');assert.equal(download(c.projects.find(p=>p.repo==='CampusPilot')),null);
 assert.ok(paths.every(p=>!p.includes('Hidden')&&!p.includes('CampusPilot')&&!p.includes('Unrelated')));
});
test('API errors stop publication instead of silently deleting projects',async()=>{
 await assert.rejects(discover(async()=>new Response('',{status:403})),/GitHub API 403/);
});
test('invalid cache is rejected and untrusted URLs not used',()=>{
 const checkedAt=new Date().toISOString();
 assert.throws(()=>validateCatalog({schema:1,checkedAt,projects:[{repo:'Secret',visibility:'private'}]}));
 assert.throws(()=>validateCatalog({schema:1,checkedAt,projects:[{repo:'App',visibility:'public'},{repo:'app',visibility:'public'}]}));
 const c=validateCatalog({schema:1,checkedAt,projects:[{repo:'App',visibility:'public',kind:'utility',releaseTag:'v1',asset:'../bad.exe',screenshot:'https://evil.test/a.png',tone:'red;other:bad'}]});
 assert.equal(download(c.projects[0]),null);assert.equal(imageUrl(c.projects[0]),null);assert.equal(c.projects[0].tone,'#88b8ff');
});
