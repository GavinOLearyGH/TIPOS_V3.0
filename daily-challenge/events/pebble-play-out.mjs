import {createRound} from '../core/round.mjs';

// Preserve the official session. Bonus strokes can never reach event storage.
export function pebblePlayOut(course,session){
 const {state,setup}=session??{};
 if(course.id!=='pebble-beach-7'||session?.holeId!==course.id||session.status!=='completed'||session.ace||
   !/^tipmas-pebble-beach-7-(?:weather-)?v2$/.test(setup?.windSeed??'')||
   !state?.complete||state.ball.mode!=='rest'||state.history.length!==1)return null;
 const round=createRound(course,{tee:setup.tee,pin:setup.pin,windProfile:setup,greenSpeed:Number(setup.speed),
  dailyWeather:setup.weather,windTick:state.windTick,allowChipShots:true});
 Object.assign(round.state,structuredClone(state),{complete:false});
 return round;
}
