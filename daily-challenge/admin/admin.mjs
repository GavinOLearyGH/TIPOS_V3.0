import {mountDashboard} from './dashboard.mjs?v=4-mobile-date';
import {makeSample} from './sample-data.mjs?v=3-mobile';
import {easternDay} from './model.mjs?v=2';

const isPreview=location.hostname.endsWith('.github.io')||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
if(isPreview)mountDashboard(makeSample(easternDay()));
else document.getElementById('unavailable').hidden=false;
