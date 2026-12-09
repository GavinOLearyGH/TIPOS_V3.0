import {recordedPlayDevice} from '../core/play-device.mjs';

export function playerLabel(entry){
 const label=document.createElement('span'),name=document.createElement('span');
 name.textContent=entry.name;
 label.append(name);
 const device=recordedPlayDevice(entry.device);
 if(device){
  const icon=document.createElement('span'),description=device==='mobile'?'Played on a phone or tablet':'Played on a computer';
  icon.className='device-badge';
  icon.dataset.device=device;
  icon.setAttribute('role','img');
  icon.setAttribute('aria-label',description);
  icon.setAttribute('title',description);
  label.append(icon);
 }
 return label;
}

export function closestResult({ace,mm}){
 if(ace)return 'Hole in one';
 return Number.isFinite(mm)?(mm/304.8).toFixed(1)+' ft':'—';
}

function cellRow(values,tag){
 const row=document.createElement('tr');
 for(const value of values){
  const cell=document.createElement(tag);
  if(tag==='th')cell.setAttribute('scope','col');
  cell.append(value);
  row.append(cell);
 }
 return row;
}

// Each caller supplies ranked rows and its own score columns.
export function renderLeaderboard(head,body,columns,rows){
 head.replaceChildren(cellRow(columns,'th'));
 body.replaceChildren(...rows.map(row=>cellRow([row.rank,playerLabel(row),...row.results],'td')));
}
