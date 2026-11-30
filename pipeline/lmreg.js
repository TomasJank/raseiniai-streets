// ---------- lmreg: one wrapper each for addBuilding, buildFacadeDetails and buildExtra; the landmark steps push into LMREG (add_lmreg.py) ----------
// ab: (p,s) => roof height when the footprint is the landmark's, else undefined; the last registered is asked first.
// fx: record => true when the facades step must leave it out. be: builds run in registration order after the previous buildExtra.
const LMREG={ab:[],fx:[],be:[]};
{const ab=addBuilding;addBuilding=function(B,p,s){for(let i=LMREG.ab.length-1;i>=0;i--){const h=LMREG.ab[i](p,s);if(h!==undefined)return h;}return ab(B,p,s);};}
{const bf=buildFacadeDetails;buildFacadeDetails=function(W){const all=FX.recs;FX.recs=all.filter(r=>!LMREG.fx.some(f=>f(r)));
  try{return bf(W);}finally{FX.recs=all;}};}
{const be=buildExtra;buildExtra=function(){be();for(const f of LMREG.be)f();};}
