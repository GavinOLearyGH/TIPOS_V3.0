// Set to the dedicated staging HTTPS origin after its health endpoint is verified.
// Never set this to the production Daily Challenge origin.
export const scoringOrigin='';
// Optional public seed ID, only when a shared staging origin is configured.
export const pilotEvent='';

// Custom shared events are enabled only by a host that serves the isolated API.
export const sharedEvents=false;

// Set only on the protected cPanel organizer. Never enable hosted reads on Pages.
export const hostedTipmasSeries='';
export const hostedOrganizerSession=false;
