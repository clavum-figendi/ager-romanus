// Street encounters occupy one edge. Keep the centre line of the scene and the movement strip clear.
const styles = `
body.on-rounds .walk-over, body.photo #rounds, body.staged #rounds, body.fighting #rounds, body:has(#answer-card) #rounds { display:none }
body.on-rounds .walk-bar { background:#102823ed; box-shadow:0 6px 20px #0007,inset 0 0 0 1px #d5b879a6 }
#rounds {
  --gold:#edce90; --soft:#c5cebb; --line:#ddbd784d;
  position:fixed; z-index:42; top:max(16px,env(safe-area-inset-top)); right:16px; width:min(366px,42vw);
  max-height:calc(100dvh - 164px); overflow:auto; overscroll-behavior:contain;
  color:#fff5da; background:radial-gradient(ellipse at 75% 0%,#28463ffe,transparent 70%),#102823f5;
  box-shadow:0 12px 40px #0e171970,inset 0 0 0 3px #142720; border:1px solid #d5b879a6; border-radius:12px;
  font:500 calc(14px * var(--ts,1))/1.45 var(--sans); text-align:left; overflow-wrap:anywhere;
}
#rounds :is(button,summary) { color:var(--gold); cursor:pointer; font:600 1em/1.3 var(--sans); text-align:left }
#rounds button { min-height:40px; background:none; border:none; border-radius:6px; padding:6px }
#rounds :is(button, summary):hover { background:#fff3c512; color:#fff5da }
#rounds :focus-visible { outline:2px solid #ffdfa7; outline-offset:1px }
#rounds header { position:sticky; top:0; z-index:1; display:flex; align-items:center; gap:6px; background:#142a25; color:var(--gold); border-bottom:1px solid var(--line); padding:3px 4px 3px 16px }
#rounds [data-round="close"] { font:400 25px/1 var(--sans); text-align:center; width:40px; flex:none }
#rounds header>:last-child { margin-left:auto }
#rounds header .round-hours+button { margin-left:0 }
#rounds :is(small,header b) { display:block; font-size:max(.88em,var(--least)); color:var(--gold); font-weight:600 }
#rounds header b { text-transform:uppercase; letter-spacing:.12em }
#rounds .round-hours { display:flex; align-items:center; gap:8px; margin-left:auto; color:var(--soft); font-size:max(.88em,var(--least)) }
#rounds .round-hours i { display:inline-block; width:6px; height:12px; margin-right:2px; background:#fff6dc27; transform:skew(-12deg) }
#rounds .round-hours .free { background:var(--gold) }
#rounds [data-business-clock] { margin:0; border:0; border-radius:0; border-bottom:1px solid var(--line); padding:5px 10px 5px 16px; background:#0b211d70; color:var(--soft) }
#rounds [data-clock] { background:#ffedd60a; border:1px solid var(--line); color:#ffedc8 }
#rounds [data-clock]:hover { background:#ffedd621; border-color:var(--gold) }
#rounds section { padding:16px 18px 18px }
#rounds h2 { font:600 1.65em/1.14 var(--display); margin:0 0 6px; color:#fff3d4 }
#rounds p { margin:10px 0 }
#rounds .round-stops button { display:grid; width:100%; align-items:center; grid-template-columns:44px 1fr 24px; gap:12px; border-top:1px solid var(--line); border-radius:0; padding:12px 0; color:var(--soft); font-weight:400 }
#rounds .round-stops button:hover { box-shadow:0 0 0 6px #fff3c512 }
#rounds .round-stops b, #rounds .round-road b { display:block; font:600 1.2em/1.15 var(--display); color:#fff5da; margin:4px 0 }
#rounds .ico g { stroke:var(--gold) }
#rounds .face { width:42px; height:42px; flex:none; border:1px solid var(--gold) }
#rounds .round-who, #rounds .round-road { display:flex; align-items:center; gap:12px }
#rounds .round-road svg { flex:none; color:var(--gold) }
#rounds .round-who { padding:10px 0; margin-top:10px; border-block:1px solid var(--line) }
#rounds .round-who small, #rounds .pl-do small, #rounds details, #rounds .round-warning { color:var(--soft); font-size:max(.9em,var(--least)) }
#rounds .round-find, #rounds blockquote { margin:12px 0; padding:8px 12px; border-left:2px solid var(--gold); font:500 1.13em/1.35 var(--display); color:#fff1ce; background:#edd18a0d }
#rounds .round-find b { display:block; color:var(--gold) }
#rounds .round-choices { display:grid; gap:9px; margin:12px 0; scroll-margin-top:56px }
#rounds .pl-do { display:grid; gap:3px }
#rounds .pl-do.opt { background:#ffedd60a; box-shadow:inset 0 0 0 1px var(--line),inset 4px 0 0 var(--gold) }
#rounds .pl-do.opt:not(.shut):hover { background:#ffedd621; box-shadow:inset 0 0 0 1px var(--gold),inset 5px 0 0 var(--gold) }
#rounds .pl-do.opt>button { min-height:32px; padding:2px 0; color:#ffedc8; font-size:1.07em }
#rounds .pl-do.opt.shut>button { color:var(--soft) }
#rounds .pl-do.opt :is(.pl-terms,.pl-terms button) { color:var(--soft) }
#rounds .pl-do:not(.opt) button.secondary, #rounds .round-side button { color:#ffedc8; background:#ffedd60a; border:1px solid var(--line); width:100%; white-space:normal; height:auto; padding:10px 12px; box-shadow:none }
#rounds .pl-do:not(.opt) button.secondary:hover, #rounds .round-side button:hover { background:#ffedd621; border-color:var(--gold) }
#rounds .pl-do:not(.opt):only-child button.secondary:not([aria-disabled]), #rounds .round-side button[aria-pressed="true"], #rounds .round-side [data-round="pace"] { background:var(--gold); color:#132720 }
#rounds .pl-do:not(.opt):only-child button.secondary:hover, #rounds .round-side [data-round="pace"]:hover { background:#ffdd9e; color:#142a25 }
#rounds .pl-do .why-line { font-size:1em; padding:0; min-height:0; color:#ebc89a }
#rounds .round-side { display:flex; gap:6px; margin:12px 0 6px }
#rounds .round-side button { text-align:center }
#rounds details { border-top:1px solid var(--line); padding-top:10px }
@media (max-width:760px) and (orientation:portrait) {
  #rounds { top:max(8px,env(safe-area-inset-top)); left:8px; right:8px; width:auto; max-height:min(44dvh,calc(100dvh - 182px)) }
  #rounds section { padding:10px 14px 14px }
}
@media (max-height:520px) and (orientation:landscape) {
  #rounds { top:6px; right:6px; width:45vw; max-height:calc(100dvh - 12px) }
  body.on-rounds .walk-bar { right:46vw; left:6px; width:auto; bottom:6px; gap:6px; padding:6px; flex-wrap:wrap }
  body.on-rounds :is(.walk-keys,.walk-where) { display:none }
}
@media (max-width:360px) {
  #rounds .round-hours>span { display:none }
}
`;
export function installRoundsStyles() {
  if (document.getElementById('rounds-styles')) return;
  const style = document.createElement('style'); style.id = 'rounds-styles'; style.textContent = styles; document.head.append(style);
}
