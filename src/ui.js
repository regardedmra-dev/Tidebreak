import {makeRadar} from './radar'
const $=id=>document.getElementById(id)
export function interfaceUI(islands){
const radar=makeRadar()
const icons=['M5 23l18-10 6 1 23-11 2 4-22 12-3 6-6 2 1-6-5 2-3 6-6 1 2-5zM3 19l14-7 3 1-14 8z','M17 15l21-11 10 1-5 7-21 11-9-1zM9 26l8-1-11 6zm8-12-9 2 5-6 12-2zM9 21L1 23l13-8zm18 3 15-8-3 6-15 6z','M27 0l5 12 22 4-22 3-5 12-5-12L0 16l22-4zM12 4l8 4-1 3zm30 0-7 7-1-3zM12 28l7-7 1 3zm30 0-8-4 1-3z']
$('arms').innerHTML=['PULSE','SALVO','SHOCK'].map((n,i)=>'<div class="weapon"><svg viewBox="0 0 54 32"><path d="'+icons[i]+'"/></svg><strong></strong><span>'+n+'</span><kbd>'+['LMB','RMB','C'][i]+'</kbd><i></i></div>').join('')
const weapons=[...document.querySelectorAll('#arms .weapon')]
const keys=[['Move','W A S D'],['Quick boost / Cruise','TAP / HOLD SHIFT'],['Jump','TAP SPACE'],['Charge jump','HOLD SPACE, THEN RELEASE'],['Crest jump','RELEASE ON WHITE FOAM'],['Giant wave','RELEASE SPACE ON GOLD'],['Fly in midair','HOLD SPACE AGAIN'],['Auto glide','ENTER A CURRENT IN AIR'],['Air dodge trick','SHIFT AT IMPACT'],['Dive','AUTOMATIC'],['Perfect skim','TAP SPACE ON GOLD'],['Atlas / Shipyard','9'],['Dive / Surface / Leave interior','5'],['Overdrive / Ultimate','6 / 7'],['Counter beam','HOLD 8'],['Execute staggered boss','E WITHIN 32 M'],['Performance stats','0'],['Fleet Command','I IN OPEN WORLD'],['Boss weapon / Depth charge','O IN OPEN WORLD'],['Seven Tides · Interact','E WITHIN 8 M'],['Rig loadout','Q'],['Level anywhere','L'],['Turret orders','T · HOLD FOR WHEEL'],['Heavy weapon','RMB · ALT + WHEEL TO SWAP'],['Fleet Overdrive','B AT RIG 25'],['Target pattern','N IN RANGE'],['Free heavy reload','I IN RANGE'],['Absorb Blood Oil','F'],['Return in Free Surf','B'],['Shooter / Melee','WHEEL UP / DOWN'],['Selected attack','LEFT CLICK'],['Switch pilot','TAB'],['Range · Auto turrets','F'],['Range · Return fire','G'],['Range · Reset','R'],['Graze','NEAR MISS · +2 BOOST'],['Convert enemy fire','PERFECT PARRY'],['Partner attack','N · SQUAD MODES'],['Gun to blade','HIT THEN SLASH'],['Blade to gun','SLASH THEN FIRE'],['Intercept missile','SHOOT GOLD RING'],['Main fire','J'],['Multi-lock','HOLD RMB THEN RELEASE'],['Naval barrage','LEFT + RIGHT'],['Torpedo','['],['Piercing blast','L L R'],['Cluster missiles','R L R'],['Flak cannon','Q · EQUIP FLAK'],['Lead marker','CYAN DIAMOND'],['L = Left · R = Right','MOUSE BUTTONS'],['Piercing Rush','HOLD W + L'],['Sky Breaker','L L R L'],['Blade Tornado','L R R L'],['Guillotine','R L L R'],['Dimensional Cut','R R L R'],['Thousand Blades','L R L R L'],['Guard / Counter','HOLD L + R / RELEASE ON BLOCK'],['Phantom Slash','SHIFT THEN R DURING DASH'],['Rising Crescent','HOLD SPACE + TAP L'],['Meteor Strike','TAP R IN AIR'],['Light chain','L L L L L'],['Heavy chain','R R R'],['Cross Slash','L L R or R R L'],['Cyclone / Crush','L R L / R L R'],['Perfect parry','RIGHT CLICK BEFORE HIT'],['Flash Step','LEFT AFTER MELEE KILL'],['Dash slash','SHIFT IN MELEE'],['Ocean split','HOLD RMB UNTIL READY'],['Equipped heavy','RMB IN SHOOTER / K'],['Shockwave','C'],['Melee combo','TAP OR HOLD V'],['Aerial finisher','AIR DODGE, THEN V'],['Carry speed','RELEASE V ON GOLD'],['Parry Reaver','FIRST V ON CUE'],['Joint attack','TAP V AGAIN AFTER PARRY'],['Intercept / Escort','1 / 2'],['Focus / Regroup','3 / 4'],['Whirl · clear shots','THIRD STRIKE'],['Torment · clear shots','C WITHIN 17 M'],['Torment · perfect dodge','SHIFT AT IMPACT'],['Toggle target lock','X / MIDDLE CLICK'],['Look and aim','MOUSE　/　ARROW KEYS'],['Cycle locked target','SHIFT + ALT + WHEEL'],['Sea chart','M IN OPEN WORLD'],['Defend threatened beacon','] IN OPEN WORLD'],['Start activity / resupply','G AT BEACON'],['Focus sight','Z'],['Repair hull','R'],['Photo mode','Y'],['Enemy awareness','U'],['Toggle HUD','H'],['Pause','ESC　/　P']]
$('keys').innerHTML=keys.map(([k,v])=>'<div class="row">'+k+'<span>'+v+'</span></div>').join('')
for(let j=0;j<44;j++){
 let el=document.createElement('b'),size=1+Math.random()*4
 el.style.cssText='top:'+Math.random()*115+'%;left:'+Math.random()*115+'%;width:'+size+'px;height:'+size+'px;animation-duration:'+(5+Math.random()*8)+'s;animation-delay:-'+Math.random()*15+'s'
 $('dust').append(el)
}
return function({p,c,travel,hp,maxHull,en,rep,cool,interval,foes,yaw,t,target,flash,auto,notice,practice,best,storm,range,nav}){
 $('num').textContent=hp+' / '+maxHull;$('hp').style.width=hp*100/maxHull+'%'
 $('en').style.width=en+'%';$('energy').textContent=Math.floor(en)
 $('charges').textContent='◆'.repeat(rep)+'◇'.repeat(Math.max(0,3-rep))
 if(!storm)$('goal').textContent=range?'5 S AVG':practice?'×'+best:(6-foes.length)+' / 6'
 $('mode').textContent=auto?'AUTO LOCK':'FREE LOOK'
 $('notice').textContent=notice;$('hit').style.opacity=flash
 weapons.forEach((o,i)=>{
  let locked=cool[i]>.15
  o.children[0].style.opacity=locked?.19:1
  o.children[1].textContent=locked?cool[i].toFixed(1):''
  o.children[4].style.width=(Math.max(0,100-100*cool[i]/[interval,3,1.4][i]))+'%'
 })
 radar(foes,p,yaw,nav,travel,islands,target)
 let tag=$('tag')
 tag.classList.toggle('locked',auto);tag.hidden=true
 if(target?.h>0){
  let q=target.o.position.clone().project(c)
  if(q.z<1&&Math.abs(q.x)<1&&Math.abs(q.y)<1){
   tag.hidden=false
   tag.style.left=(1+q.x)*50+'%';tag.style.top=(1-q.y)*50+'%'
   $('eid').textContent=target.stun>0?'STAGGER':target.deck>0?'DECK '+Math.ceil(target.deck):target.plates?(target.plates.some(Boolean)?'ARMOR  '+target.plates.filter(Boolean).length+' / 2':'EXPOSED CORE'):target.kind?.toUpperCase()||(target.boss?'FLAGSHIP':'SENTINEL')
   $('range').textContent=Math.round(target.o.position.distanceTo(p))+' m'
   $('eh').style.width=100*target.h/target.max+'%';$('heat').style.width=Math.min(100,target.heat*100/(target.limit||90))+'%'
  }
 }
}
}
