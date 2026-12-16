import {start,callTool,shutdown} from './mcp-client.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const evidence=[];
const root='http://127.0.0.1:4175/';
const tool=async(name,args={})=>{
  const r=await callTool('shaft_call_tool',{name,arguments:args},20000);
  if(r.error||r.result?.isError||!r.result?.content?.[0]?.text) throw Error(r.error?.message??r.result?.content?.[0]?.text??'Empty tool response');
  const d=JSON.parse(r.result.content[0].text); let v=d.result??d;
  if(typeof v==='string') {try{v=JSON.parse(v)}catch{}}
  return v;
};
const selector=(s)=>({locatorStrategy:'CSS',locatorValue:s});
const click=s=>tool('element_click',selector(s));
const txt=async s=>(await tool('element_get_text',selector(s))).text;
const count=async s=>{const r=await tool('element_count',selector(s));return typeof r==='number'?r:r.count;};
const want=async(s,n=1)=>{let a;for(let i=0;i<24;i++){a=await count(s);if(a===n)return;await new Promise(r=>setTimeout(r,120));}assert.equal(a,n,s);};
const nav=()=>tool('browser_navigate',{targetUrl:root});
const check=async(profile,id,fn)=>{try{const actual=await fn();evidence.push({profile,id,status:'passed',actual});}catch(e){evidence.push({profile,id,status:'failed',actual:e.message});}console.log(JSON.stringify(evidence.at(-1)));};
let serverInfo;
try {
  serverInfo=(await start()).serverInfo;
  for(const [p,viewport] of [['desktop','1280x900'],['mobile-width','390x844']]) {
    await tool('driver_initialize',{engine:'PLAYWRIGHT',headless:true,viewport,colorScheme:'dark',locale:'en-US'});
    const [width,height]=viewport.split('x').map(Number);
    await tool('browser_set_window_size',{mode:'CUSTOM',width,height});
    await nav();
    await check(p,'SMOKE-EN',async()=>{const a=await txt('h1');assert.match(a,/Mohamed\s+Ghazal/);await want('html[lang=en]',1);return a;});
    await check(p,'LANG-DE-AND-PERSIST',async()=>{await click('#cv-lang button');await want('html[lang=de]',1);await nav();await want('html[lang=de]',1);await click('#cv-lang button');await want('html[lang=en]',1);return 'EN → DE → reload (DE) → EN';});
    await check(p,'THEME-TOGGLE-AND-PERSIST',async()=>{const baseline=(await count('html[data-theme=dark]')) ? 'dark' : 'light';const next=baseline==='dark'?'light':'dark';await want(`html[data-theme=${baseline}]`);await click('#cv-theme button');await want(`html[data-theme=${next}]`);await nav();await want(`html[data-theme=${next}]`);await click('#cv-theme button');await want(`html[data-theme=${baseline}]`);return `${baseline} → ${next} → reload (${next}) → ${baseline}`;});
    await check(p,'NAV-CAREER',async()=>{if(p==='desktop'){await click('nav.cv-nav > a.cv-navic[data-id=career]');}else{await click('.cv-burger');await click('.cv-panel a[href="#career"]');}await want('#career:target',1);return 'Career anchor is active';});
    await check(p,'CAREER-ROLES',async()=>{const n=await count('.cv-gbar');assert.equal(n,6);const title=await txt('#career .cv-detail h3');await click('.cv-gbar >> nth=1');const next=await txt('#career .cv-detail h3');assert.notEqual(next,title);return {n,title,next};});
    await check(p,'PROJECT-EXPAND-COLLAPSE',async()=>{assert.equal(await count('.cv-proj'),8);await want('.cv-proj.is-open',0);const first='.cv-projgrid .cv-proj >> nth=0';await click(first);await want('.cv-proj.is-open',1);await click(first);await want('.cv-proj.is-open',0);return '8 initially collapsed, first expands and collapses';});
    await check(p,'CONTACT-AND-PDF-LINKS',async()=>{await want('#more a[href^="mailto:"]',1);await want('a.cv-fab-dl[href$="Mohamed_Ghazal_CV.pdf"]',1);await click('#cv-lang button');await want('a.cv-fab-dl[href$="Mohamed_Ghazal_CV_DE.pdf"]',1);await click('#cv-lang button');return 'Email link and language-specific CV download targets present';});
    await check(p,'LIVE-TEST',async()=>{await click('#tests .cv-runbtn');const by=Date.now()+25000;while(Date.now()<by){if(await count('#tests .cv-pipefoot.is-ok')){const t=await txt('#tests .cv-pipefoot');assert.match(t,/10 of 10 passed|10 von 10 bestanden/);return t;}await new Promise(r=>setTimeout(r,400));}throw Error(await txt('#tests .cv-pipefoot'));});
    await check(p,'SCREENSHOT',async()=>{await nav();await want('.cv-fab-dl');await new Promise(r=>setTimeout(r,1700));const f=`evidence/${p}.png`;await tool('browser_take_screenshot',{outputPath:f});return f;});
    await tool('driver_quit');
  }
} catch(e) {console.error(e);evidence.push({status:"failed",id:"RUNNER",actual:e.message});} finally {
  shutdown();fs.writeFileSync('project/evidence/shaft-mcp-results.json',JSON.stringify({serverInfo,evidence},null,2)+'\n');process.exit(evidence.length!==18||evidence.some(e=>e.status==='failed')?1:0);
}
