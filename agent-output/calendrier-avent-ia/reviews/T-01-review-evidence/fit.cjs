const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({channel:'chrome'});
for (const h of [667,620,580,560,540]){const p=await b.newPage({viewport:{width:375,height:h}});await p.goto('http://localhost:4317/',{waitUntil:'networkidle'});
const r=await p.evaluate(()=>({sh:document.documentElement.scrollHeight,ih:innerHeight,soonBottom:Math.round(document.querySelector('.soon').getBoundingClientRect().bottom),footerBottom:Math.round(document.querySelector('footer').getBoundingClientRect().bottom)}));console.log(h,JSON.stringify(r));await p.close()}
await b.close()})();
