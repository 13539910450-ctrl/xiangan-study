import fs from 'node:fs/promises';
const files=['index.html','styles.css','app.js','core.mjs','plan.json','manifest.webmanifest','sw.js','icons','.nojekyll'];
await fs.mkdir('dist',{recursive:true});
for(const name of files)await fs.cp(name,`dist/${name}`,{recursive:true});
console.log(`Built ${files.length} entries to dist/ (no dependencies, no server required).`);
