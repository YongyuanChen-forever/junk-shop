function box(ctx, x, y, w, h, r, fill, stroke, lineWidth = 1) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}
function ellipse(ctx, x, y, rx, ry, fill, stroke, lineWidth = 1) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, color, width = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}

function drawItem(ctx, id, x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const ink = '#264345', light = '#f5f4e9', warm = '#f0bd76';
  ellipse(ctx, 0, 75, 73, 12, '#142e2b24');
  ctx.shadowColor = '#173f3c50'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 8;
  if (id === 'phone') {
    box(ctx, -43, -69, 86, 138, 15, '#344e57', ink, 4);
    ctx.shadowBlur = 0; box(ctx, -35, -57, 70, 107, 6, '#8cb6b3');
    box(ctx, -27, -48, 54, 82, 3, '#a8c9be');
    line(ctx, -16, -40, 18, 1, '#e4efde', 2); line(ctx, 17, 1, -10, 27, '#e4efde', 2);
    ellipse(ctx, 0, 59, 4, 4, warm); box(ctx, -10, -63, 20, 2, 1, '#d3ddd3');
  } else if (id === 'console') {
    box(ctx, -69, -42, 138, 84, 26, '#d98b68', '#965946', 4);
    ctx.shadowBlur = 0; box(ctx, -40, -33, 80, 66, 8, '#334f56');
    box(ctx, -34, -27, 68, 54, 4, '#a4c4bb');
    box(ctx, -58, -8, 22, 5, 2, light); box(ctx, -50, -16, 5, 22, 2, light);
    ellipse(ctx, 53, -12, 5, 5, warm); ellipse(ctx, 45, 7, 5, 5, light);
    ellipse(ctx, -50, 24, 3, 3, '#a34d40'); ellipse(ctx, 50, 24, 3, 3, '#a34d40');
  } else if (id === 'camera') {
    box(ctx, -67, -42, 134, 88, 12, '#6b7780', '#384c50', 4);
    ctx.shadowBlur = 0; box(ctx, -52, -55, 41, 15, 4, '#55666e');
    box(ctx, 28, -53, 24, 9, 3, warm);
    ellipse(ctx, 0, 1, 39, 39, '#d3d4c9', ink, 4);
    ellipse(ctx, 0, 1, 27, 27, '#39555c', '#9caeaa', 3);
    ellipse(ctx, 0, 1, 17, 17, '#183943');
    ellipse(ctx, -6, -7, 7, 8, '#98c9c5aa');
    ellipse(ctx, 47, -20, 7, 7, '#ded6b5');
  } else if (id === 'watch') {
    box(ctx, -25, -74, 50, 148, 12, '#b58e58', '#795f44', 3);
    ctx.shadowBlur = 0; for (let i = -58; i <= 58; i += 17) box(ctx, -13, i, 26, 4, 2, '#806448');
    ellipse(ctx, 0, 0, 48, 48, '#d6ae70', '#6b5b48', 4);
    ellipse(ctx, 0, 0, 38, 38, '#f5e8c3', '#8c7653', 2);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      line(ctx, Math.sin(a) * 29, -Math.cos(a) * 29, Math.sin(a) * 33, -Math.cos(a) * 33, ink, 2);
    }
    line(ctx, 0, 0, 0, -24, ink, 3); line(ctx, 0, 0, 17, 9, '#bf6a4e', 3); ellipse(ctx, 0, 0, 3, 3, ink);
  } else if (id === 'radio') {
    box(ctx, -68, -43, 136, 93, 10, '#b47d5b', '#74543f', 4);
    ctx.shadowBlur = 0; box(ctx, -60, -35, 120, 76, 4, '#d9b18a');
    ellipse(ctx, -22, 2, 30, 30, '#8e684f', '#5d5146', 3);
    for (let i = -24; i <= 24; i += 8) line(ctx, -45, i, 0, i, '#d5ae83', 2);
    box(ctx, 22, -24, 29, 11, 2, '#617475');
    ellipse(ctx, 32, 13, 11, 11, '#f3d49c', ink, 2);
    line(ctx, -45, -53, 42, -71, '#6d6256', 3);
  } else if (id === 'tv') {
    box(ctx, -72, -54, 144, 106, 13, '#8c9c98', '#4b6464', 5);
    ctx.shadowBlur = 0; box(ctx, -62, -44, 105, 87, 8, '#435d62');
    box(ctx, -55, -36, 91, 71, 6, '#a0c2ba');
    line(ctx, -44, -4, 30, 16, '#d4e5ce', 3); line(ctx, -14, -28, 13, 30, '#c4ded1', 2);
    ellipse(ctx, 56, -22, 6, 6, warm); ellipse(ctx, 56, 1, 6, 6, light);
    line(ctx, -45, 64, -26, 51, ink, 4); line(ctx, 45, 64, 26, 51, ink, 4);
    line(ctx, -5, -54, -35, -78, ink, 2); line(ctx, 5, -54, 32, -78, ink, 2);
  } else if (id === 'computer') {
    box(ctx, -66, -57, 132, 93, 8, '#5b7180', '#3c5961', 4);
    ctx.shadowBlur = 0; box(ctx, -57, -48, 114, 75, 3, '#91bcb8');
    box(ctx, -50, -41, 46, 39, 3, '#c6d9c2');
    box(ctx, 5, -40, 42, 8, 2, '#d9e3d4'); box(ctx, 5, -25, 31, 5, 2, '#d9e3d4');
    ctx.beginPath(); ctx.moveTo(-66, 39); ctx.lineTo(66, 39); ctx.lineTo(81, 60); ctx.lineTo(-81, 60); ctx.closePath();
    ctx.fillStyle = '#92a7a8'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke();
    for (let i = -50; i < 50; i += 15) box(ctx, i, 44, 11, 5, 1, '#557277');
  } else if (id === 'robot') {
    box(ctx, -45, -60, 90, 65, 14, '#dc8269', '#9b5647', 4);
    ctx.shadowBlur = 0; ellipse(ctx, -18, -34, 9, 10, '#ecdfb0'); ellipse(ctx, 18, -34, 9, 10, '#ecdfb0');
    ellipse(ctx, -18, -34, 3, 4, ink); ellipse(ctx, 18, -34, 3, 4, ink);
    line(ctx, -17, -12, 17, -12, '#f2d299', 4);
    box(ctx, -42, 10, 84, 56, 8, '#6b9f9e', '#426667', 4);
    ellipse(ctx, 0, 36, 15, 15, '#f2c475');
    line(ctx, -44, 20, -65, 44, '#678d8d', 9); line(ctx, 44, 20, 65, 44, '#678d8d', 9);
    line(ctx, -24, 65, -26, 78, '#4d7375', 10); line(ctx, 24, 65, 26, 78, '#4d7375', 10);
    line(ctx, 0, -61, 0, -76, '#6b7774', 3); ellipse(ctx, 0, -80, 5, 5, warm);
  } else if (id === 'vase') {
    ctx.beginPath(); ctx.moveTo(-25, -65); ctx.lineTo(25, -65); ctx.lineTo(22, -43);
    ctx.bezierCurveTo(75, 0, 42, 64, 21, 70); ctx.lineTo(-21, 70);
    ctx.bezierCurveTo(-42, 64, -75, 0, -22, -43); ctx.closePath();
    ctx.fillStyle = '#91b7aa'; ctx.fill(); ctx.strokeStyle = '#547d79'; ctx.lineWidth = 4; ctx.stroke();
    ctx.shadowBlur = 0; ellipse(ctx, 0, -65, 27, 7, '#d8e6cf', '#547d79', 3);
    ctx.beginPath(); ctx.moveTo(-30, -18); ctx.quadraticCurveTo(0, 6, 30, -18);
    ctx.moveTo(-36, 5); ctx.quadraticCurveTo(0, 34, 36, 5);
    ctx.strokeStyle = '#e5f1d9'; ctx.lineWidth = 5; ctx.stroke();
    ellipse(ctx, 0, 21, 10, 10, '#e4c27b');
  } else if (id === 'guitar') {
    ctx.rotate(-0.17);
    box(ctx, -9, -89, 18, 122, 6, '#8a5e43', '#5b4939', 2);
    box(ctx, -17, -91, 34, 18, 5, '#a47551', '#654d3a', 2);
    ellipse(ctx, 0, 43, 38, 46, '#c7915e', '#785238', 3);
    ellipse(ctx, 0, 16, 26, 26, '#dca772', '#785238', 2);
    ctx.shadowBlur = 0; ellipse(ctx, 0, 29, 12, 12, '#614e40', '#e2bc83', 3);
    for (let i = -5; i <= 5; i += 2) line(ctx, i, -81, i, 74, '#f2dec0', 1);
    box(ctx, -24, 68, 48, 7, 2, '#654b39');
  }
  ctx.restore();
}

function drawShopScene(ctx, state, time) {
  const walls = ['#b7d3c9', '#bad0d8', '#c7d6c4', '#d8c6cc', '#c4d4e0'];
  ctx.fillStyle = '#dce9dc'; ctx.fillRect(0, 98, 390, 258);
  ctx.fillStyle = walls[state.shopLevel]; ctx.fillRect(0, 139, 390, 180);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#f6e8ce' : '#e9755c';
    ctx.fillRect(i * 39, 98, 39, 42);
  }
  ctx.fillStyle = '#f9f4e6'; ctx.fillRect(0, 137, 390, 5);
  box(ctx, 13, 153, 94, 113, 8, '#e6eee2', '#8caf9f', 3);
  line(ctx, 59, 153, 59, 266, '#9dbaa8', 3);
  line(ctx, 13, 209, 107, 209, '#9dbaa8', 3);
  ellipse(ctx, 50, 189, 15, 22, '#ecc795');
  box(ctx, 32, 224, 46, 29, 6, '#d38468');
  box(ctx, 277, 161, 97, 76, 6, '#edf1df', '#8caf9f', 3);
  line(ctx, 277, 198, 374, 198, '#9dbaa8', 3);
  box(ctx, 287, 177, 19, 19, 3, '#d4a365'); box(ctx, 313, 174, 16, 22, 3, '#689696');
  ellipse(ctx, 347, 186, 13, 11, '#e8bf82');
  box(ctx, 287, 207, 24, 20, 4, '#db8e72'); box(ctx, 319, 208, 38, 19, 4, '#8ca7a5');
  ctx.fillStyle = '#e4b47a'; ctx.fillRect(0, 289, 390, 67);
  ctx.fillStyle = '#d19968'; ctx.fillRect(0, 304, 390, 52);
  line(ctx, 0, 302, 390, 302, '#ae7656', 3);
  for (let i = 0; i < 5; i++) line(ctx, 40 + i * 83, 316, 40 + i * 83, 351, '#b08061', 1);
  box(ctx, 104, 281, 182, 19, 6, '#f3d09b', '#b77f56', 2);
  if (state.item && state.stage !== 'summary') {
    const bob = Math.sin(time * 0.0024) * 2.5;
    drawItem(ctx, state.item.id, 195, 218 + bob, 0.75);
  } else {
    box(ctx, 149, 194, 92, 73, 7, '#2a6565', '#214849', 3);
    ctx.fillStyle = '#f7e4bb'; ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'center';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(state.shopLevel ? SHOP_STAGES[state.shopLevel].name : '收旧货', 195, 237);
  }
  if (state.shopLevel) {
    box(ctx, 119, 151, 151, 29, 5, '#2d6864');
    ctx.fillStyle = '#fbf0d9'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`拾光 · ${SHOP_STAGES[state.shopLevel].name}`, 195, 171);
    if (state.shopLevel >= 2) {
      box(ctx, 20, 272, 76, 17, 3, '#486f72');
      for (let i = 0; i < state.shopLevel; i++) ellipse(ctx, 31 + i * 18, 280, 4, 4, '#f3c674');
    }
  }
}
module.exports = { box, ellipse, line, drawItem, drawShopScene };
const { SHOP_STAGES } = require('./progression');
