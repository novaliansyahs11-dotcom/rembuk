/** Membuat halaman yang dijalankan di dalam iframe terisolasi (tanpa akses ke akun atau halaman utama). */
const CDN = 'https://cdn.jsdelivr.net/npm'
const LAPOR = `<script>
(()=>{const k=(j,t)=>parent.postMessage({rembuk:j,teks:String(t).slice(0,1500)},'*');
addEventListener('error',e=>k('galat',e.message||'Berkas gagal dimuat'),true);
addEventListener('unhandledrejection',e=>k('galat',e.reason&&e.reason.message||e.reason));window.__galat=t=>k('galat',t)})()
</script>`
const aman = (kode: string) => JSON.stringify(kode).replace(/</g, '\\u003c')
const bungkus = (kepala: string, badan: string) => `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${LAPOR}${kepala}</head><body>${badan}</body></html>`
const KONSOL = 'body{margin:0;padding:16px;font:14px/1.6 ui-monospace,Menlo,monospace;background:#fff;color:#171b2e}pre{white-space:pre-wrap;margin:0}.e{color:#b3261e}img{max-width:100%;display:block;margin:12px 0}'

export function dokumenPratinjau(bahasa: string, kode: string): string | null {
  switch (bahasa) {
    case 'html': {
      if (!/<(html|body|head)[\s>]/i.test(kode)) return bungkus('', kode)
      return /<head[^>]*>/i.test(kode) ? kode.replace(/<head[^>]*>/i, (h) => h + LAPOR) : LAPOR + kode
    }
    case 'svg': return bungkus('<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fff}svg{max-width:100%;max-height:100vh;height:auto}</style>', kode)
    case 'mermaid': return bungkus('<style>body{margin:0;padding:20px;background:#fff;text-align:center}</style>', `<div id="a">Menggambar diagram…</div><script type="module">
import m from '${CDN}/mermaid@13/dist/mermaid.esm.min.mjs';m.initialize({startOnLoad:false,theme:'neutral',securityLevel:'strict'});
try{a.innerHTML=(await m.render('g',${aman(kode)})).svg}catch(e){a.textContent='Diagram ini tidak bisa digambar.';__galat(e.message)}</script>`)
    case 'jsx': case 'tsx': return bungkus(`<script src="${CDN}/@babel/standalone@8/babel.min.js"></script><script src="${CDN}/@tailwindcss/browser@4"></script>
<script type="importmap">{"imports":{"react":"https://esm.sh/react@19","react/jsx-runtime":"https://esm.sh/react@19/jsx-runtime","react-dom":"https://esm.sh/react-dom@19","react-dom/client":"https://esm.sh/react-dom@19/client"}}</script>`, `<div id="root"></div><script type="module">
import {createElement} from 'react';import {createRoot} from 'react-dom/client';
try{let k=Babel.transform(${aman(kode)},{filename:'a.tsx',presets:[['react',{runtime:'automatic'}],'typescript']}).code;
k=k.replace(/(from\\s*|import\\s*)(["'])([^"'./][^"']*)\\2/g,(u,a,q,p)=>/^(react|react-dom|https?:)(\\/|$)/.test(p)||p.startsWith('http')?u:a+q+'https://esm.sh/'+p+'?external=react,react-dom'+q);
const m=await import(URL.createObjectURL(new Blob([k],{type:'text/javascript'})));
if(!m.default)throw new Error('Komponen harus memakai export default');createRoot(root).render(createElement(m.default))}catch(e){__galat(e.message)}</script>`)
    case 'javascript': case 'js': return bungkus(`<style>${KONSOL}</style>`, `<pre id="o"></pre><script>
for(const j of ['log','info','warn','error']){console[j]=(...a)=>{const d=document.createElement('div');if(j==='error')d.className='e';d.textContent=a.map(x=>typeof x==='object'?JSON.stringify(x,null,2):String(x)).join(' ');o.append(d)}}</script><script type="module">
try{await import(URL.createObjectURL(new Blob([${aman(kode)}],{type:'text/javascript'})))}catch(e){console.error(e.message);__galat(e.message)}</script>`)
    case 'python': case 'py': return bungkus(`<style>${KONSOL}</style>`, `<pre id="o"></pre><div id="s">Menyiapkan Python, sekali saja sekitar 10 detik…</div><script type="module">
import {loadPyodide} from 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs';
const t=(x,e)=>{const d=document.createElement('div');if(e)d.className='e';d.textContent=x;o.append(d)};
try{const p=await loadPyodide({indexURL:'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/',stdout:x=>t(x),stderr:x=>t(x,1),env:{MPLBACKEND:'agg',PYTHONWARNINGS:'ignore'}});const k=${aman(kode)};await p.loadPackagesFromImports(k,{messageCallback:()=>{}});s.textContent='';
await p.runPythonAsync(k);
if(/matplotlib|seaborn/.test(k)){const g=(await p.runPythonAsync(\`
import matplotlib.pyplot as _p, io as _i, base64 as _b
_h=[]
for _n in _p.get_fignums():
    _f=_i.BytesIO(); _p.figure(_n).savefig(_f,format='png',dpi=130,bbox_inches='tight'); _h.append(_b.b64encode(_f.getvalue()).decode())
_h\`)).toJs();for(const x of g){const i=new Image;i.src='data:image/png;base64,'+x;document.body.append(i)}}
if(!o.childNodes.length&&!document.images.length)t('Program selesai tanpa keluaran.')}catch(e){s.textContent='';const b=String(e.message).trim().split('\\n').slice(-3).join('\\n');t(b,1);__galat(b)}</script>`)
  }
  return null
}
