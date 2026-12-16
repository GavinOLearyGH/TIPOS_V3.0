export function dailyPracticeCup(course,setup,day){
    const sheet=setup?.pinSheet;
    if(!day||sheet?.day!==day)return null;
    const selected=sheet.pins?.[course.number];
    if(!selected?.id||!Number.isFinite(selected.x)||!Number.isFinite(selected.z)||
        course.surface(selected.x,selected.z)!=='green')return null;
    return {id:'sheet-'+selected.id,name:selected.label||'Daily',x:selected.x,z:selected.z};
}
