export const displayNameLimit=18;

// Preserve spaces between pasted words, including words copied across lines.
export const singleLineName=value=>value.replace(/[\t\n\v\f\r\p{Z}]+/gu,' ');

export function normalizeDisplayName(value){
    const line=typeof value==='string'?singleLineName(value):'';
    if(/[\p{Cc}\p{Cf}]/u.test(line)){
        throw Error('Remove invisible characters from the display name.');
    }
    const name=line.trim().normalize('NFC');
    if(!name||[...name].length>displayNameLimit){
        throw Error('Enter a display name of up to '+displayNameLimit+' characters.');
    }
    return name;
}
