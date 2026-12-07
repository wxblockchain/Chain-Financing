// Brand marks for each token, drawn on a 512px canvas centred at 256,256. Shared by the
// 3D tokens and the flat icons used on sub-pages.
export const TOKEN_COLORS = { BTC: '#f7931a', ETH: '#627eea', USDT: '#26a17b', USDC: '#2775ca', XRP: '#23292f', SOL: '#0c0c10', TRX: '#eb0029', XAUT: '#f4f1ea', RLUSD: '#0a84ff', HSK: '#101114' };
function tetherMark(ctx, fill) {
 ctx.fillStyle = fill; ctx.strokeStyle = fill;
 ctx.fillRect(150, 148, 212, 50); ctx.fillRect(228, 148, 56, 222);
 ctx.lineWidth = 20; ctx.beginPath(); ctx.ellipse(256, 238, 120, 30, 0, 0, Math.PI * 2); ctx.stroke();
}
export const marks = {
 BTC(ctx) {
  ctx.translate(256, 256); ctx.rotate(-.24); ctx.fillStyle = '#fff';
  for (const x of [-34, 10]) { ctx.fillRect(x, -150, 22, 46); ctx.fillRect(x, 104, 22, 46); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 250px Arial, sans-serif'; ctx.fillText('B', 6, 12);
 },
 ETH(ctx) {
  const facet = (pts, a) => { ctx.globalAlpha = a; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); };
  ctx.fillStyle = '#fff';
  facet([[256, 92], [256, 214], [158, 262]], .6); facet([[256, 92], [354, 262], [256, 214]], 1);
  facet([[158, 262], [256, 214], [256, 318]], .8); facet([[256, 214], [354, 262], [256, 318]], .55);
  facet([[158, 284], [256, 420], [256, 340]], .6); facet([[256, 340], [256, 420], [354, 284]], 1);
  ctx.globalAlpha = 1;
 },
 USDT(ctx) { tetherMark(ctx, '#fff'); },
 XAUT(ctx) { const g = ctx.createLinearGradient(150, 140, 360, 380); g.addColorStop(0, '#d9a93f'); g.addColorStop(1, '#94661a'); tetherMark(ctx, g); },
 USDC(ctx) {
  ctx.strokeStyle = ctx.fillStyle = '#fff'; ctx.lineWidth = 24; ctx.lineCap = 'round';
  for (const o of [0, Math.PI]) { ctx.beginPath(); ctx.arc(256, 256, 150, o + Math.PI / 2 + .45, o + Math.PI * 1.5 - .45); ctx.stroke(); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 210px Arial, sans-serif'; ctx.fillText('$', 256, 266);
 },
 XRP(ctx) {
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 30; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(150, 150); ctx.bezierCurveTo(210, 210, 230, 238, 256, 238); ctx.bezierCurveTo(282, 238, 302, 210, 362, 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(150, 362); ctx.bezierCurveTo(210, 302, 230, 274, 256, 274); ctx.bezierCurveTo(282, 274, 302, 302, 362, 362); ctx.stroke();
 },
 SOL(ctx) {
  const g = ctx.createLinearGradient(140, 380, 372, 130); g.addColorStop(0, '#9945ff'); g.addColorStop(1, '#14f195'); ctx.fillStyle = g;
  const bar = (y, dir) => { ctx.beginPath(); if (dir) { ctx.moveTo(180, y); ctx.lineTo(372, y); ctx.lineTo(332, y + 46); ctx.lineTo(140, y + 46); } else { ctx.moveTo(140, y); ctx.lineTo(332, y); ctx.lineTo(372, y + 46); ctx.lineTo(180, y + 46); } ctx.closePath(); ctx.fill(); };
  bar(150, 0); bar(233, 1); bar(316, 0);
 },
 TRX(ctx) {
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 20; ctx.lineJoin = 'round';
  const a = [148, 150], b = [380, 214], c = [244, 384], m = [300, 250];
  ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.closePath(); ctx.stroke();
  ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...m); ctx.lineTo(...c); ctx.moveTo(...m); ctx.lineTo(...b); ctx.stroke();
 },
 RLUSD(ctx) {
  ctx.strokeStyle = ctx.fillStyle = '#fff'; ctx.lineWidth = 24;
  const pts = [0, 1, 2].map(i => { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; return [256 + Math.cos(a) * 96, 262 + Math.sin(a) * 96]; });
  ctx.beginPath(); pts.forEach(p => { ctx.moveTo(256, 262); ctx.lineTo(...p); }); ctx.stroke();
  pts.forEach(p => { ctx.beginPath(); ctx.arc(p[0], p[1], 40, 0, Math.PI * 2); ctx.stroke(); });
 },
 HSK(ctx) {
  const g = ctx.createLinearGradient(0, 140, 0, 372); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#9aa0a8'); g.addColorStop(1, '#f2f3f5'); ctx.fillStyle = g;
  ctx.fillRect(160, 146, 54, 220); ctx.fillRect(298, 146, 54, 220); ctx.fillRect(214, 238, 84, 36);
 }
};

const icons = {};
// Flat coin icon as a data URL: brand-coloured disc with a soft highlight and the mark.
export function tokenIcon(name, size = 96) {
 const key = name + size; if (icons[key]) return icons[key];
 const c = document.createElement('canvas'); c.width = c.height = 512; const ctx = c.getContext('2d');
 const base = TOKEN_COLORS[name] || '#3fb8ff';
 ctx.fillStyle = base; ctx.beginPath(); ctx.arc(256, 256, 250, 0, Math.PI * 2); ctx.fill();
 const g = ctx.createRadialGradient(180, 150, 10, 256, 256, 260); g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(.45, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,.18)');
 ctx.fillStyle = g; ctx.beginPath(); ctx.arc(256, 256, 250, 0, Math.PI * 2); ctx.fill();
 if (marks[name]) { ctx.save(); marks[name](ctx); ctx.restore(); }
 const out = document.createElement('canvas'); out.width = out.height = size; out.getContext('2d').drawImage(c, 0, 0, size, size);
 return (icons[key] = out.toDataURL());
}
