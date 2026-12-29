import {defineConfig} from 'vite'

// Pages publishes main at /. Vite serves the source entry during development
// and builds it for both the standalone dist/ and the checked-in Pages bundle.
export default defineConfig(({mode})=>{
 const pages=mode==='pages'
 return {
  publicDir:pages?false:'public',
  plugins:[{
   name:'pages-assets',
   enforce:'post',
   apply:()=>pages,
   generateBundle(_,files){
    // Pages uses the root HTML and the existing SVG collection directly.
    for(const key of Object.keys(files)){
     if(key.endsWith('.svg')||key==='index.html')delete files[key]
    }
   }
  },{
   name:'source-entry',
   transformIndexHtml:{
    order:'pre',
    handler:html=>html.replace('/site/game.js','/main.js').replace('/site/game.css','/style.css')
   }
  }],
  build:pages?{
   outDir:'site',
   rollupOptions:{
    output:{
     entryFileNames:'game.js',
     assetFileNames:asset=>asset.name?.endsWith('.css')?'game.css':'[name]-[hash][extname]'
    }
   },
  }:{},
  base:pages?'/site/':'/'
 }
})
