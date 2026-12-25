// Pages-only home navigation; Springhaven production/event paths remain on the legacy renderer.
const preview=location.protocol==="https:"&&location.hostname==="gavinolearygh.github.io";
const {fillProductPanel}=preview?await import("../../tipcore-panel-040.mjs"):await import("../../tipcore-panel-phase5.mjs?v=brand015");
fillProductPanel(document,"tipdaily");
