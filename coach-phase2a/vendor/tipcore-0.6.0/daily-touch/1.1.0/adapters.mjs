// Reference adapters consume ONLY product-confirmed facts at the actual completion
// transition. They are not game validators or deployed consumers. Return null for
// non-qualifying activity; errors must not interrupt the originating product.
import {createEvent,QUALIFYING_ACTIVITIES} from './event.mjs';
import {instantMs, participationDate, dayMs} from './calendar.mjs';
const eventFor=(productId,completionKey,completedAt,options)=>createEvent({productId,activityType:QUALIFYING_ACTIVITIES[productId],completionKey,completedAt},options);
const dailyId=/^bb-daily-v1-(\d{4}-\d{2}-\d{2})-(easy|medium|hard|championship)$/;
export async function puzzleCompletion(f,options) {
  if (!f || f.fromDailyInventory!==true || f.resultOk!==true || f.wasComplete!==false ||
      f.isComplete!==true || f.persistedAndValidated!==true || typeof f.puzzleId!=='string') return null;
  const match=dailyId.exec(f.puzzleId);
  if (!match||match[0]!==f.puzzleId||match[1]!==f.puzzleDate||f.completedOn!==f.puzzleDate) return null;
  let day;
  try {
    day=participationDate(instantMs(f.completedAt));
    const weekend=[0,6].includes(new Date(dayMs(day)).getUTCDay());
    if(day!==f.puzzleDate || !(weekend?['medium','hard','championship']:['easy','medium','hard']).includes(match[2])) return null;
  } catch {return null;}
  // Stable canonical daily inventory ID across replays, tabs and retries.
  return eventFor('tippuzzle',f.puzzleId,f.completedAt,options);
}
export async function dotsCompletion(f,options) {
  if (!f || !['quick','match'].includes(f.mode) || f.isLab!==false ||
      f.previousPhase!=='resolve' ||
      f.phase!=='ended' || f.finalResultsValidated!==true) return null;
  // Producer-owned opaque identity stable for the SAME deal/hole and retries.
  // Must be recovered for saved unfinished matches; do not derive from scoring.
  return eventFor('tipdots',f.completionKey,f.completedAt,options);
}
export async function movementCompletion(f,options) {
  // Non-skipped, fully elapsed work for every prescribed movement index. Prep may
  // be skipped; elapsed work can be recovered by Back and completing that work.
  // A product timer is evidence of participation, not proof of physical exercise.
  if (!f || f.normalSession!==true || f.newCompletion!==true || f.progressSaved!==true ||
      f.reachedFinish!==true || !Array.isArray(f.completedWorkIndexes) ||
      f.completedWorkIndexes.some(x=>!Number.isInteger(x)||x<0||x>11) ||
      new Set(f.completedWorkIndexes).size!==12) return null;
  return eventFor('tip7',f.completionKey,f.completedAt,options);
}

// All additional reference adapters require product-confirmed new completion and
// persistence/acceptance. They do not parse saves or execute product mechanics.
// The originating product supplies an opaque stable completion key and UTC instant.
const confirmed=f=>f?.directUserAction===true && f.newCompletion===true &&
  f.persistedAndValidated===true && f.normalExperience===true;
export async function linksCompletion(f,options) {
  if (!confirmed(f)||f.mode!=='public-round'||!['1','3','9-front','9-back','18'].includes(f.format)||
      f.courseProductId!=='tiplinks'||f.wasComplete!==false||f.holed!==true||f.journalOwned!==true) return null;
  return eventFor('tiplinks',f.completionKey,f.completedAt,options);
}
export async function dailyCompletion(f,options) {
  if (!confirmed(f)||f.previewOnly!==true||f.officialDaily!==true||f.acceptedHoleResult!==true||
      f.wasComplete!==false||f.holed!==true||!['ace','three','nine','eighteen'].includes(f.mode)||
      (f.mode==='ace'&&f.aceConfirmed!==true)) return null;
  try {if(participationDate(instantMs(f.completedAt))!==f.challengeDay)return null;}catch{return null;}
  return eventFor('tipdaily',f.completionKey,f.completedAt,options);
}
export async function warsCompletion(f,options) {
  if (!confirmed(f)||!['classic','weekly-practice','weekly-official'].includes(f.mode)||
      !Number.isInteger(f.day)||f.day<1||f.day>30||f.dayCommitted!==true||
      !Number.isInteger(f.explicitActivityCount)||f.explicitActivityCount<0||
      typeof f.explicitDecision!=='boolean'||!(f.explicitActivityCount>0||f.explicitDecision)||
      (f.mode==='weekly-official'&&f.serverAccepted!==true)) return null;
  return eventFor('tipwars',f.completionKey,f.completedAt,options);
}
export async function coachCompletion(f,options) {
  if (!confirmed(f)||f.newEntry!==true||f.notePresent!==true) return null;
  let activityType;
  if(f.source==='coach-drill'&&f.entryType==='practice'&&f.validDrill===true) activityType='drill-completed';
  else if(f.source==='coach-tell'&&['note','round','practice','lesson'].includes(f.entryType)) activityType='coaching-journal-entry';
  else return null;
  return createEvent({productId:'tipcoach',activityType,completionKey:f.completionKey,completedAt:f.completedAt},options);
}
export async function tip9Completion(f,options) {
  if (!confirmed(f)||!['range','bay','green','short','noball'].includes(f.context)||
      f.completedBlocks!==3||f.recordedRepetitions!==9||f.progressIncremented!==true) return null;
  return eventFor('tip9',f.completionKey,f.completedAt,options);
}
