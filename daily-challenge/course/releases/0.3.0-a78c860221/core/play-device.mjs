export function recordedPlayDevice(value){
 return value==='mobile'||value==='computer'?value:null;
}

export function playDevice(browser=globalThis.navigator){
 const ua=browser?.userAgent??'',platform=browser?.userAgentData?.platform??'';
 // iPadOS can report a desktop Safari user agent. A touch-enabled Windows
 // laptop still reports Windows rather than a mobile operating system.
 if(browser?.userAgentData?.mobile===true||/^(Android|iOS)$/i.test(platform)||
    /\b(Android|iPhone|iPad|iPod|Windows Phone)\b/i.test(ua)||
    (/\bMacintosh\b/i.test(ua)&&browser.maxTouchPoints>1))return 'mobile';
 if(/^(Windows|macOS|Chrome OS|Chromium OS|Linux)$/i.test(platform)||
    /\b(Windows NT|Macintosh|CrOS|Linux|X11)\b/i.test(ua))return 'computer';
 return null;
}
