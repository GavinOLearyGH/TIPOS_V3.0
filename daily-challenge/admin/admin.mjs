import {mountDashboard} from './dashboard.mjs?v=6-performance';
import {makeSample} from './sample-data.mjs?v=6-performance';
import {easternDay} from './model.mjs?v=2';
import {buildId} from '../core/build-info.mjs';

const isPreview=location.hostname.endsWith('.github.io')||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
if(isPreview)mountDashboard({...makeSample(easternDay()),buildId});
else document.getElementById('unavailable').hidden=false;
