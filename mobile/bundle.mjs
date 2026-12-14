import {build} from 'vite'
import fs from 'node:fs'
const result=await build({configFile:false,build:{write:false,target:'es2020',rollupOptions:{input:'mobile/app.tsx',output:{inlineDynamicImports:true}}},esbuild:{jsx:'automatic'}})
const code=result.output.find(x=>x.type==='chunk').code
const css=result.output.find(x=>x.fileName.endsWith('.css')).source
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101529"><meta name="referrer" content="no-referrer"><title>Study Desk · Companion</title><style>'+css+'</style></head><body><div id="root"></div><script>'+code.replace(/<\/script/gi,'<\\/script')+'</script></body></html>'
fs.mkdirSync('dist/mobile',{recursive:true})
fs.writeFileSync('dist/mobile/index.html',html)
fs.cpSync('desktop/vendor','dist/main/desktop/vendor',{recursive:true})

