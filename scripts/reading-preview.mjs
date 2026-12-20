import {build} from 'esbuild';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';

// Single-file, offline review build. Exclude Stripe, API modules and all paid downloads.
const output=resolve(process.argv[2]||'dist/Fogbound-V-Preview.html');
const config={
  stdin:{contents:`
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import Store from './src/reading/Store';
    createRoot(document.getElementById('root')).render(<Store standalone />);
  `,loader:'jsx',resolveDir:process.cwd()},
  define:{'process.env.NODE_ENV':'"production"','import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY':'""'},
  loader:{'.woff':'dataurl','.webp':'dataurl','.mp3':'dataurl'},
  plugins:[{name:'offline',setup(b){
    b.onResolve({filter:/EmbeddedCheckoutPanel$|^\.\/service$/},args=>({path:args.path,namespace:'offline'}));
    b.onLoad({filter:/.*/,namespace:'offline'},()=>({contents:`
      export default function NoCheckout(){return null}
      export const remember={
        get(k){try{return localStorage.getItem('fv-demo-'+k)}catch{return null}},
        set(k,v){try{localStorage.setItem('fv-demo-'+k,v)}catch{}}
      };
      export const startAnalytics=()=>()=>{}, request=()=>Promise.reject(),startCheckout=request;
    `}));
    b.onLoad({filter:/reading\/books.js$/},args=>({contents:readFileSync(args.path,'utf8').replace(/^ +(?:pdf|audio):.*$/gm,'')}));
  }}],
  minify:true,bundle:true,write:false,format:'iife',outdir:'offline',target:'es2020',
};
const bundle=await build(config);
const prerender=await build({...config,format:'cjs',platform:'node',packages:'external',
  stdin:{contents:`
    import React from 'react';
    import {renderToStaticMarkup} from 'react-dom/server';
    import {StaticHome} from './src/reading/Store';
    module.exports=renderToStaticMarkup(<StaticHome/>);
  `,loader:'jsx',resolveDir:process.cwd()},
});
const fallback={exports:''};
runInNewContext(prerender.outputFiles.find(f=>f.path.endsWith('.js')).text,{module:fallback,require:createRequire(import.meta.url)});
const file=ext=>bundle.outputFiles.find(f=>f.path.endsWith(ext)).text;
const licenses=['dm-sans','cormorant-garamond'].map(f=>readFileSync('src/reading/assets/'+f+'-license.txt','utf8')).join('\n');
const head=`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; media-src data:; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<title>Fogbound V · Private preview</title>
<style>${file('.css')}</style></head><body><div id="root">${fallback.exports}</div>
<noscript><p style="margin:24px">For reading, audio and sample orders, open this file in a browser with JavaScript enabled.</p></noscript>`;
mkdirSync(dirname(output),{recursive:true});
writeFileSync(output,head+'<script>'+file('.js').replace(/<\/script/gi,'<\\/script')+'</script></body></html>\n<!--\n'+licenses+'\n-->\n');
