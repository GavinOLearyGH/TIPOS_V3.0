import {mountDashboard} from './dashboard.mjs?v=2';
import {makeSample} from './sample-data.mjs';
import {easternDay} from './model.mjs?v=2';

const isPreview=location.hostname.endsWith('.github.io')||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
if(isPreview)mountDashboard(makeSample(easternDay()));
else document.getElementById('unavailable').hidden=false;
