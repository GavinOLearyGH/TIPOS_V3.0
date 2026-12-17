export const STATE_VERSION = '3.0';
export const LEGACY_KEY = 'TIP_V3_STATE';
export const STORAGE_KEY = 'TIP_COACH_PHASE2A_STATE';

export function createDefaultState() {
  const now = new Date().toISOString();
  return {
    version: STATE_VERSION,
    golfer: { createdAt: now, goal: '', handicap: null },
    journal: [],
    memory: {
      version: null,
      topics: {},
      summary: { known:0,totalEvidence:0,priority:null,strength:null,recentSignals:[] },
      updatedAt: null
    },
    tip7: {
      level:1, day:1, completed:[], dates:{}, feel:{}, currentStreak:0, bestStreak:0, lifetime:0, lastCompletedAt:null
    },
    tip9: { practices:{}, lifetime:0, recent:[] },
    preferences: { sound:true, vibration:true, welcomeSeen:false },
    meta: {
      createdAt:now, updatedAt:now, lastBackup:null, lastRestore:null, v2ImportedAt:null, v2ImportCount:0
    }
  };
}


export function validSnapshot(state) {
  if(!state || typeof state !== 'object' || Array.isArray(state) || (state.version && String(state.version)!=='3.0') ||
    !Array.isArray(state.journal) || state.journal.some(e=>!e || typeof e!=='object' || Array.isArray(e) || (e.id != null && typeof e.id !== 'string'))) {
    throw new Error('This is not a supported V3 golfer backup. No data was changed.');
  }
  for(const key of ['tip7','tip9','golfer','memory','meta','preferences']) {
    if(state[key] != null && (typeof state[key]!=='object'||Array.isArray(state[key]))) throw new Error('Invalid '+key+' data. No data was changed.');
  }
  return state;
}
export function readSnapshot(raw) {
  try { return validSnapshot(JSON.parse(raw)); }
  catch(e) { throw new Error('The saved golfer data could not be read. Export the original data before restoring a valid backup.'); }
}
export function createStore(storage) {
  // No startup writes, normalisation or mutation of TIP_V3_STATE. Copy on first edit.
  const fresh=createDefaultState();
  function read() {
    const own=storage.getItem(STORAGE_KEY);
    if(own!==null) return readSnapshot(own);
    const old=storage.getItem(LEGACY_KEY);
    return old===null ? structuredClone(fresh) : readSnapshot(old);
  }
  function write(next) {
    validSnapshot(next);
    storage.setItem(STORAGE_KEY,JSON.stringify(next));
    return structuredClone(next);
  }
  return {
    get:read,
    update(mutator) { const draft=read(); return write(mutator(draft)||draft); },
    exportSnapshot(){ return JSON.stringify(read(),null,2); },
    exportRaw(key){ if(![STORAGE_KEY,LEGACY_KEY].includes(key)) throw new Error('Invalid archive.'); return storage.getItem(key); },
    restoreSnapshot(raw){ let next; try{next=JSON.parse(raw);}catch{throw new Error('That file is not valid JSON.');} return write(validSnapshot(next)); }
  };
}
export const TIPState=createStore({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
