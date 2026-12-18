/* Read-only aggregate for future Ask TIP work. Not connected to existing ranking. */
import {SWING_SEARCH_METADATA} from './swing-search-metadata.js';
import {SKILL_SEARCH_METADATA} from './skill-search-metadata.js';
import {STRETCH_SEARCH_METADATA} from './stretch-search-metadata.js';
import {STRENGTH_SEARCH_METADATA} from './strength-search-metadata.js';
export const DRILL_SEARCH_METADATA=Object.freeze({...SWING_SEARCH_METADATA,...SKILL_SEARCH_METADATA,...STRETCH_SEARCH_METADATA,...STRENGTH_SEARCH_METADATA});
export function getDrillSearchMetadata(id){return Object.hasOwn(DRILL_SEARCH_METADATA,id)?DRILL_SEARCH_METADATA[id]:null;}
