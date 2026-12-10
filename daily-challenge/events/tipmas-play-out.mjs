import {createRound} from '../core/round.mjs';
import {ballRadius} from '../core/physics.mjs';

const refinedHoles=new Set(['pebble-beach-7','riviera-6','merion-east-13','royal-melbourne-west-5','royal-troon-8','tpc-scottsdale-16','augusta-national-12','lahinch-5','north-berwick-15','royal-portrush-16','cypress-point-16','tpc-sawgrass-17']);

// Copy the saved tee shot to a personal round. The original session
// remains complete, and only that tee shot belongs on the leaderboard.
export function tipmasPlayOut(course,session){
 const {state,setup}=session??{},id=course.id,seed=setup?.windSeed;
 const currentRiviera=id==='riviera-6'&&['tipmas-riviera-6-v3','tipmas-riviera-6-weather-v3'].includes(seed);
 const currentTroon=id==='royal-troon-8'&&setup?.terrainRevision==='postage-stamp-v2'&&
  ['tipmas-royal-troon-8-v1','tipmas-royal-troon-8-weather-v1'].includes(seed);
 const currentColiseum=id==='tpc-scottsdale-16'&&setup?.terrainRevision==='coliseum-v2'&&
  ['tipmas-tpc-scottsdale-16-v1','tipmas-tpc-scottsdale-16-weather-v1'].includes(seed);
 const currentGoldenBell=id==='augusta-national-12'&&setup?.pin==='sunday-right'&&
  ['tipmas-augusta-national-12-v1','tipmas-augusta-national-12-weather-v1'].includes(seed);
 const currentDell=id==='lahinch-5'&&setup?.terrainRevision==='dell-v2'&&
  ['tipmas-lahinch-5-v1','tipmas-lahinch-5-weather-v1'].includes(seed);
 const currentRedan=id==='north-berwick-15'&&setup?.terrainRevision==='redan-v2'&&
  ['tipmas-north-berwick-15-v1','tipmas-north-berwick-15-weather-v1'].includes(seed);
 const currentCalamity=id==='royal-portrush-16'&&setup?.terrainRevision==='calamity-v2'&&
  ['tipmas-royal-portrush-16-v1','tipmas-royal-portrush-16-weather-v1'].includes(seed);
 const currentSawgrass=id==='tpc-sawgrass-17'&&setup?.pin==='sunday-r4'&&
  ['tipmas-sawgrass-17-v1','tipmas-tpc-sawgrass-17-weather-v1'].includes(seed);
 const currentPacific=id==='cypress-point-16'&&['pacific-v2','pacific-v3'].includes(setup?.terrainRevision)&&
  ['tipmas-cypress-point-16-v1','tipmas-cypress-point-16-weather-v1'].includes(seed);
 if(!refinedHoles.has(id)||session?.holeId!==id||session.status!=='completed'||session.ace||
   (!currentSawgrass&&!currentPacific&&!currentCalamity&&!currentRedan&&!currentDell&&!currentGoldenBell&&!currentColiseum&&!currentTroon&&!currentRiviera&&seed!=='tipmas-'+id+'-v2'&&seed!=='tipmas-'+id+'-weather-v2')||
   !state?.complete||state.ball.mode!=='rest'||state.history.length!==1)return null;
 const earlierShore=currentPacific&&setup.terrainRevision==='pacific-v2';
 if(earlierShore){
  // Keep already recorded Cypress scores. A playable older lie can
  // continue from the same spot, but a removed outcrop cannot.
  const {x,z}=state.ball;
  if(course.surface(x,z)==='water'||course.isOutOfBounds?.(x,z))return null;
 }
 const round=createRound(course,{tee:setup.tee,pin:setup.pin,windProfile:setup,greenSpeed:Number(setup.speed),
  dailyWeather:setup.weather,windTick:state.windTick,allowChipShots:true});
 Object.assign(round.state,structuredClone(state),{complete:false});
 if(earlierShore||id==='riviera-6'&&!currentRiviera){
  // Keep the saved horizontal lie and score; only seat the bonus ball
  // on the new turf height when an older v2 result is replayed.
  const ball=round.state.ball;
  ball.y=course.ground(ball.x,ball.z)+ballRadius;
 }
 return round;
}

// Let players read the route without drawing an automatic line to the cup.
export function rivieraPlayOutHint(course,ball,pin){
 if(course.id!=='riviera-6'||course.surface(ball.x,ball.z)!=='green')return '';
 const dx=pin.x-ball.x,dz=pin.z-ball.z,steps=Math.ceil(Math.hypot(dx,dz)/.35);
 for(let i=1;i<steps;i++)if(course.surface(ball.x+dx*i/steps,ball.z+dz*i/steps)==='sand'){
  return 'Bunker in your line · Putt around or carry it with a wedge';
 }
 return '';
}

export function tipmasPlayOutHint(course,ball,pin){
 if(course.id==='tpc-sawgrass-17'){
  const drop=course.dropZone;
  if(Math.hypot(ball.x-drop.x,ball.z-drop.z)<=drop.radius)return 'Drop zone · Carry the water';
  if(course.surface(ball.x,ball.z)==='sand')return 'Front bunker · Use loft to clear the lip';
 }
 if(course.id==='cypress-point-16'){
  const lie=course.surface(ball.x,ball.z);
  if(lie==='sand'&&ball.x>pin.x)return 'Back bunker · Land the pitch on the green';
  if(lie==='fairway'&&ball.z< -18)return 'Left bailout · Leave your pitch on the point';
 }
 if(course.id==='royal-portrush-16'){
  const lie=course.surface(ball.x,ball.z);
  if(lie==='rough'&&ball.z>9&&course.ground(pin.x,pin.z)-course.ground(ball.x,ball.z)>4.5)
   return 'Chasm lie · Play out toward higher ground';
  if(lie==='surround'&&ball.x>201&&ball.x<228&&ball.z< -16&&ball.z> -28)
   return 'Locke’s Hollow · Use a lofted pitch';
 }
 if(course.id==='north-berwick-15'&&course.surface(ball.x,ball.z)==='sand'&&ball.x>132&&ball.z<1)
  return 'Redan bunker · Use loft or take the lower exit';
 if(course.id==='royal-troon-8'&&course.surface(ball.x,ball.z)==='sand'){
  if(ball.x>109&&ball.z<0)return 'Coffin bunker · If the lip blocks you, play sideways';
  return 'Pot bunker · Use loft or play away from the lip';
 }
 return rivieraPlayOutHint(course,ball,pin);
}
