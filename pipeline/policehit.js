// ---------- policehit: a moving police car knocks a player on foot over and takes 3-4 of his 5 health;
// a car the police wreck in a chase is towed to the impound: the player is left on foot, pays a fee, loses health, the chase ends ----------
const PH={cd:0};
function phFoot(dt){
  if((PH.cd-=dt)>0||player.mode!=='foot'||fight.pDown>0)return;
  for(const c of cops){
    const sp=Math.abs(c.speed||0);if(sp<3)continue;
    const dx=player.x-c.x,dz=player.z-c.z,s=Math.sin(c.h),k=Math.cos(c.h),fwd=dx*s+dz*k,side=dx*k-dz*s;
    if(Math.abs(fwd)>2.5||Math.abs(side)>1.25)continue;
    const dmg=sp>12?4:3,sg=side<0?-1:1,push=clamp(sp*.15,1.2,4);
    let ux=s*Math.sign(c.speed)*.6+k*sg,uz=k*Math.sign(c.speed)*.6-s*sg;const l=Math.hypot(ux,uz);ux/=l;uz/=l;
    // hurtPlayer0 takes the last point and knocks the player out when it reaches 0
    player.hp=Math.max(1,player.hp-(dmg-1));hurtPlayer0();
    cmb.mv=null;cmb.pk={vx:ux*push/.3,vz:uz*push/.3,t:.3};fight.pStag=Math.max(fight.pStag,.6);
    c.speed*=.5;shake=Math.max(shake,.8);PH.cd=1.5;pedEvent(player.x,player.z,30,14);
    if(!(fight.pDown>0))toast('Partrenkė policija','−'+dmg+' HP');
    return;
  }
}
const phChase=()=>stars()>0||cops.some(c=>!c.dead&&Math.hypot(c.x-player.x,c.z-player.z)<30);
function phTow(c){
  const fee=Math.min(cash,150);cash-=fee;money();
  const lx=Math.cos(c.h),lz=-Math.sin(c.h);let x=c.x+lx*2.2,z=c.z+lz*2.2;
  if(world.inBuilding(x,z)){x=c.x-lx*2.2;z=c.z-lz*2.2;}
  // the fleet's one headlamp pair stays in the scene, or every lit material recompiles (fixfreeze)
  if(c.lamps)for(const l of c.lamps.sl){l.intensity=0;worldGroup.add(l,l.target);}
  worldGroup.remove(c.g);const i=world.cars.indexOf(c);if(i>=0)world.cars.splice(i,1);
  player.mode='foot';player.x=x;player.z=z;player.h=c.h;player.car=null;player.speed=0;personMesh.visible=true;
  player.hp=2;fight.hurtT=pedClock;
  heat=0;bustT=0;streak=0;showBonus();showWanted();while(cops.length)removeCop(cops[0]);clearBlocks();store();
  // the swap happens behind black: fadeT only starts fading in from the next frame
  fade(1);fadeT=.8;snapCamera();toast('Mašina nutempta',fee?`Policija ją sudaužė. Aikštelė €${fee}, −3 HP.`:'Policija ją sudaužė. −3 HP.');
}
// hurtCar runs inside driveCar's wrappers, which still read player.car: tow after the frame's driving, in updatePolice
{const up0=updatePolice,hc0=hurtCar;
  updatePolice=function(dt){up0(dt);const c=PH.tow;PH.tow=null;if(c&&c===player.car)phTow(c);phFoot(dt);};
  hurtCar=function(c,v){const tow=!c.dead&&c===player.car&&phChase();if(!tow)return hc0(c,v);
    // a car about to be towed gets 'Mašina nutempta' only, not 'Variklis neveikia' first
    const t=toast;toast=()=>{};try{hc0(c,v);}finally{toast=t;}if(c.dead)PH.tow=c;};}
