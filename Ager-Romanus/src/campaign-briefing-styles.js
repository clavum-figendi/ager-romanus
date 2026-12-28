// The arrival scene is shared by the default openings, imagined towns and legacy campaigns.
// Ordinary briefing selectors are also used by the founding ceremony, so scope to .arrival.
const briefingCSS = `
dialog.campaign-briefing.arrival {
  --edge:clamp(20px,2.4vw,36px);
  width:min(1100px,96vw); max-width:none; max-height:94dvh; padding:0; overflow:auto;
  border:1px solid #e4c68a; border-radius:5px; background:radial-gradient(ellipse at 68% 34%,#294038,#0e2021);
  box-shadow:0 0 0 4px #18201d,0 0 0 5px #bf995b,0 22px 110px #000b; color:#efe7d4;
}
dialog.campaign-briefing.arrival[open] { display:grid; grid-template-columns:55% minmax(0,1fr); grid-template-areas:"art art" "report entry"; }
dialog.arrival::backdrop { background:#091515c9; backdrop-filter:none; }
.arrival .briefing-art {
  grid-area:art; position:relative; isolation:isolate; display:grid; align-items:end;
  min-height:clamp(212px,34dvh,372px); border-bottom:1px solid #caae75; background-color:#233b36;
}
.arrival .briefing-art > img,.arrival .briefing-art > svg {
  position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:50% 46%; z-index:-2;
}
.arrival .briefing-art::before { content:""; position:absolute; inset:0; z-index:-1;
  background:linear-gradient(90deg,#081613ab,transparent 76%),linear-gradient(transparent 25%,#0e201f08 40%,#0e201fe8); }
.arrival .brief-tour { top:18px; right:18px; bottom:auto; border-color:#efcf85a6; background:#0c1a18cf; }
.arrival-title { padding:26px var(--edge); text-shadow:0 2px 6px #000a; }
.arrival-title > span { display:flex; align-items:center; gap:13px; font:600 14px var(--sans); letter-spacing:.14em; color:#f6d794; }
.arrival-title > span::before { content:""; width:46px; height:1px; background:#e6be79; }
.arrival-title > span i { display:inline-flex; align-items:center; gap:6px; margin-left:4px; font-style:normal; letter-spacing:.03em; color:#fff6da; }
.arrival .arrival-title svg { position:static; width:20px; height:20px; min-height:0; flex:none; }
.arrival .arrival-trade { display:flex; align-items:center; gap:12px; max-width:62ch; margin:12px 0 0; font:calc(15px * var(--ts,1))/1.4 var(--sans); color:#f4e6c6; }
.arrival .arrival-title .arrival-trade svg { width:30px; height:30px; }
dialog.arrival .arrival-title h1 { font:500 calc(clamp(33px,3.8vw,52px) * var(--ts,1))/1.08 var(--display);
  text-wrap:balance; margin:9px 0; color:#fff1d2; }
dialog.arrival .arrival-title .briefing-office { margin:0; letter-spacing:0; font-size:calc(20px * var(--ts,1)); color:#fae3af; }
.arrival-entry { grid-area:entry; padding:var(--edge); display:grid; gap:10px; align-content:start; }
.arrival-entry .hearing-link { border:1px solid #b6965a; border-radius:3px; }
.arrival-entry .hearing-link small { color:#efce86; }
.arrival-entry .seal-invite { margin:0; }
.arrival-entry .arrival-rounds { display:flex; justify-content:center; gap:10px; align-items:center; min-height:48px;
  font:500 calc(17px * var(--ts,1)) var(--display); background:#e5ba730c; color:#ffe4a8; border:1px solid #c8ab6e87; border-radius:3px; }
.arrival .arrival-rounds:hover,.arrival .brief-tour:hover { background:#3d5246; }
dialog.arrival .arrival-entry .briefing-ways { display:grid; grid-template-columns:1fr; gap:10px; position:static; margin:0; padding:0; }
dialog.arrival .arrival-entry .briefing-ways button.cta { min-height:48px; padding:9px 14px; justify-content:center; font:600 calc(17px * var(--ts,1))/1.2 var(--display); }
dialog.arrival .arrival-entry .briefing-ways button.cta:not(.plain,.tale) { background:var(--do); }
dialog.arrival .arrival-entry .briefing-ways button.cta:hover { filter:brightness(1.16); }
.arrival-report { grid-area:report; padding:var(--edge) 0 var(--edge) var(--edge); }
.arrival-report .briefing-stakes { margin:0; padding:0; font:calc(15px * var(--ts,1))/1.46 var(--sans); color:#e7ded0; }
.arrival-report .briefing-stakes p { margin:0 0 12px; }
.arrival-report .briefing-stakes p:first-child { font:500 calc(20px * var(--ts,1))/1.27 var(--display); color:#fff1d2; }
.arrival-report details { border-top:1px solid #ffd3933b; margin:0; color:#e1d7bc; font:calc(14px * var(--ts,1))/1.45 var(--sans); }
.arrival-report summary { display:list-item; color:#f3d396; font-weight:600; padding:11px 0; cursor:pointer; }
.arrival-report summary:hover,.arrival-report a { color:#fff1c8; }
.arrival-report .briefing-cards { display:grid; grid-template-columns:1fr; gap:0; margin:0 0 12px; }
dialog.arrival .briefing-goal { grid-template-columns:36px 1fr; align-items:center; column-gap:8px; padding:8px 0; box-shadow:none; background:none; }
.arrival .briefing-goal span { grid-row:1 / 3; }
.arrival .briefing-goal p,.arrival .briefing-goal b { grid-column:2; }
.arrival :focus-visible { outline:2px solid #ffe4a0; outline-offset:3px; }
@media (max-width:760px) {
  dialog.campaign-briefing.arrival[open] { grid-template-columns:minmax(0,1fr); grid-template-areas:"art" "entry" "report"; --edge:16px; }
  .arrival .briefing-art { min-height:clamp(202px,32dvh,298px); }
  .arrival-title { padding:74px var(--edge) var(--edge); }
  .arrival .arrival-trade { display:none; }
  .arrival .brief-tour { right:12px; top:12px; }
  dialog.arrival .arrival-title .briefing-office { font-size:calc(17px * var(--ts,1)); }
  .arrival-report { padding:4px var(--edge) var(--edge); }
  .arrival-entry .hearing-link { min-height:108px; padding:14px; }
  .arrival-entry .hearing-link strong { font-size:calc(23px * var(--ts,1)); }
}
`;
export function installBriefingStyles() {
  if (typeof document === 'undefined' || document.getElementById('frontier-briefing-styles')) return;
  const style = document.createElement('style');
  style.id = 'frontier-briefing-styles';
  style.textContent = briefingCSS;
  document.head.append(style);
}
