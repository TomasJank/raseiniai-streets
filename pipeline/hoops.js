// ---------- hoops: the courts' basketball hoops are the hoop2 model, not boxes (add_hoops.py) ----------
// Post on the pitch's end edge, 60 cm behind the end line the base paints; the board faces down the court.
{const op=objPlace;objPlace=function(){op();const r=(OBJ.kinds.hoop2||[])[0];if(!r)return;const pl=r.post[1]*r.s[2];
  for(const{sp,hoops,R}of world.facR){if(sp!=='basketball'&&sp!=='multi')continue;const per=hoops>=4?2:1;
    for(const e of[-1,1])for(let k=0;k<per;k++){const[px,pz]=R.at(e*R.L/2,per===1?0:(k?.25:-.25)*R.W),h=Math.atan2(-e*R.ux,-e*R.uz);
      objPut(r,px-Math.sin(h)*pl,GY(px,pz),pz-Math.cos(h)*pl,objYaw(h),{h,solid:true,post:[px,pz],rad:.35,court:true});}}};}
