const COLORS = Object.freeze({
  dark: '#283b34', teal: '#237d65', coral: '#e87360', ink: '#283b34',
  muted: '#677b73', cream: '#f7f8f5', line: '#dce6df', pale: '#eaf3ed',
  gold: '#e7b946', white: '#ffffff', blue: '#81bdd0'
});

const DESIGN_WIDTH = 750;
const DESIGN_HEIGHT = 1334;
const AUTHOR_WIDTH = 390;
const AUTHOR_TO_DESIGN = DESIGN_WIDTH / AUTHOR_WIDTH;

function layoutViewport(view) {
  const safeHeight = Math.max(1, view.height - view.safeTop - view.safeBottom);
  const designScale = view.width / DESIGN_WIDTH;
  const scale = designScale * AUTHOR_TO_DESIGN;
  return { scale, designScale, height: safeHeight / scale, offsetX: 0, offsetY: view.safeTop };
}

function text(ctx, value, x, y, size = 16, color = COLORS.ink, weight = 'normal', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function fitText(ctx, value, x, y, width, size = 14, color = COLORS.ink, weight = 'normal', align = 'left') {
  let fitted = size;
  ctx.font = `${weight} ${fitted}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  while (fitted > 11 && ctx.measureText(value).width > width) {
    fitted -= 0.5;
    ctx.font = `${weight} ${fitted}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  }
  text(ctx, value, x, y, fitted, color, weight, align);
}

function dashedLine(ctx, x, y, right, color = COLORS.line) {
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(right, y); ctx.stroke();
  ctx.restore();
}

module.exports = { COLORS, DESIGN_WIDTH, DESIGN_HEIGHT, AUTHOR_WIDTH, AUTHOR_TO_DESIGN, layoutViewport, text, fitText, dashedLine };
