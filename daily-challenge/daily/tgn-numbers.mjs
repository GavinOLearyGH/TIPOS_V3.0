const metrics=[['shots','Shots taken'],['attempts','Ace Attempts'],['birdies','Birdies'],
    ['aces','Aces'],['eagles','Eagles'],['albatrosses','Albatrosses']];
const number=new Intl.NumberFormat('en-US');

export function renderTGNNumbers(target,totals){
    target.replaceChildren(...metrics.map(([key,label])=>{
        const item=document.createElement('div');
        const title=document.createElement('dt'),value=document.createElement('dd');
        title.textContent=label;
        value.textContent=Number.isFinite(totals[key])?number.format(totals[key]):'—';
        item.append(title,value);
        return item;
    }));
}
