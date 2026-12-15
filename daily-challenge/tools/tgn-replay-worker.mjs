import {parentPort,workerData} from 'node:worker_threads';
import {storiesForRound} from '../daily/tgn-stories.mjs';
import {replayTGNFinishes} from './replay-tgn-finishes.mjs';

const engines=new Map();
for(const {key,record,holes} of workerData){
    let finishes=[];
    try{
        const {build,kind}=record;
        if(!/^0\.3\.0-[a-f0-9]{10}$/.test(build))throw Error('Unknown replay build');
        if(!engines.has(build)){
            engines.set(build,import(new URL('../course/releases/'+build+'/core/competition.mjs',import.meta.url)));
        }
        const engine=await engines.get(build);
        const replayedFinishes=replayTGNFinishes(record,{build,engine});
        finishes=storiesForRound(kind,record,{replayedFinishes})
            .filter(story=>holes.includes(story.hole)&&story.finish)
            .map(({hole,finish})=>[hole,finish]);
    }catch{
        // Older rounds can have a missing engine or fail verification.
    }
    parentPort.postMessage({key,finishes});
}
