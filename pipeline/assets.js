// ---------- assets: GLBs embedded as base64 <script id="asset_NAME"> blocks by add_assets.py, decoded on first use ----------
// nothing waits on them: the world shows first and whoever asked gets a promise
// In the split build (split.py) a block missing from the page is a file listed in RAS_FILES (id -> url), fetched on first use.
const ASSETS=(()=>{
  const cache=new Map(),F=window.RAS_FILES||{};let libs=null;
  const lib=()=>libs||(libs=Promise.all([import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js'),import('three/addons/utils/SkeletonUtils.js')])
    .then(([G,M,S])=>{const L=new G.GLTFLoader();L.setMeshoptDecoder(M.MeshoptDecoder);ASSETS.SkeletonUtils=S;return L;}));
  const bytes=async id=>{const e=document.getElementById(id);
    if(!e){if(!F[id])throw new Error('no asset '+id);const r=await fetch(F[id]);if(!r.ok)throw new Error(F[id]+' '+r.status);return new Uint8Array(await r.arrayBuffer());}
    const s=atob(e.textContent.trim()),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b;};
  return{SkeletonUtils:null,
    has:name=>!!(document.getElementById('asset_'+name)||F['asset_'+name]),
    // any block by id (asset_*, agz_*, groundIn...): a promise of its bytes
    bytes,
    // an image block as something an <img> can load
    src(id,type){const e=document.getElementById(id);return e?'data:'+type+';base64,'+e.textContent.trim():F[id];},
    load(name){if(!cache.has(name))cache.set(name,Promise.all([lib(),bytes('asset_'+name)]).then(([L,b])=>L.parseAsync(b.buffer,'')));return cache.get(name);},
    // skinned meshes need their own skeleton per copy; only valid once a load has resolved
    clone:o=>ASSETS.SkeletonUtils.clone(o)};
})();
