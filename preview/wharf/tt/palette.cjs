'use strict';
// Reuse the V7.3 alpha-aware palette encoder in preview/bridge/tt/assets.cjs.
// Isolated here so packing a new version never runs an old game's release script.
const {execFileSync}=require('node:child_process');
const ff=(args,input)=>execFileSync('ffmpeg',['-v','error','-threads','1','-filter_threads','1',...args],{input,windowsHide:true,maxBuffer:32*1024*1024});

function pool(rgba, width, height) {
  const b = Buffer.from(rgba);
  for (let y = 0; y + 1 < height; y += 2) {
    for (let x = 0; x + 1 < width; x += 2) {
      const p = (y * width + x) * 4, q = p + width * 4;
      const a = b[p + 3], c = b[p + 7], d = b[q + 3], e = b[q + 7];
      const min = Math.min(a, c, d, e);
      if (!min || Math.max(a, c, d, e) - min > 12) continue;
      const n = a + c + d + e;
      for (let k = 0; k < 4; k++) {
        const v = k === 3 ? Math.round(n / 4) :
          Math.round((b[p + k] * a + b[p + 4 + k] * c + b[q + k] * d + b[q + 4 + k] * e) / n);
        b[p + k] = b[p + 4 + k] = b[q + k] = b[q + 4 + k] = v;
      }
    }
  }
  return b;
}

// Adapted from preview/dealer/tt/assets.cjs, retained here to avoid running its V6 build.
// FFmpeg's GIF palette filter thresholds alpha. Use weighted RGB and alpha for PNG
// so the palette preserves antialiased edges and translucent highlights.
function indexed(rgba, size = 256) {
  const count = rgba.length / 4;
  const pixels = new Uint32Array(count);
  const bins = new Map();
  for (let i = 0; i < count; i++) {
    const p = i * 4, a = rgba[p + 3];
    if (!a) continue;
    const r = 128 + (rgba[p] - 128) * a / 255;
    const g = 128 + (rgba[p + 1] - 128) * a / 255;
    const b = 128 + (rgba[p + 2] - 128) * a / 255;
    const key = (r >> 3) | ((g >> 3) << 5) | ((b >> 3) << 10) | ((a >> 3) << 15);
    let bin = bins.get(key);
    if (!bin) {
      bin = { id: bins.size + 1, v: [0, 0, 0, 0], n: 0 };
      bins.set(key, bin);
    }
    pixels[i] = bin.id;
    bin.v[0] += r; bin.v[1] += g; bin.v[2] += b; bin.v[3] += a; bin.n++;
  }
  const points = [...bins.values()];
  for (const p of points) p.v = p.v.map(x => x / p.n);
  const weights = [0.85, 1.25, 0.9, 1.5];
  function group(items) {
    const n = items.reduce((sum, p) => sum + p.n, 0);
    const center = weights.map((_, k) => items.reduce((sum, p) => sum + p.v[k] * p.n, 0) / n);
    const variance = weights.map((w, k) => w * items.reduce((sum, p) => sum + (p.v[k] - center[k]) ** 2 * p.n, 0));
    const score = Math.max(...variance);
    return { items, center, score, axis: variance.indexOf(score) };
  }
  const groups = [group(points)];
  while (groups.length < size - 1) {
    groups.sort((a, b) => a.score - b.score);
    const { items, axis, center } = groups.pop();
    const lo = [], hi = [];
    for (const p of items) (p.v[axis] < center[axis] ? lo : hi).push(p);
    if (!lo.length || !hi.length) throw Error('Cannot split palette');
    groups.push(group(lo), group(hi));
  }
  // Refine weighted means and assign indices. Index 0 stays fully transparent.
  const palette = groups.map(g => g.center);
  const indices = new Uint8Array(points.length + 1);
  for (let iteration = 0; iteration < 4; iteration++) {
    const sums = palette.map(() => [0, 0, 0, 0, 0]);
    for (const { v, n, id } of points) {
      let best = 0, error = Infinity;
      for (let j = 0; j < palette.length; j++) {
        const c = palette[j];
        const e = weights[0] * (v[0] - c[0]) ** 2 + weights[1] * (v[1] - c[1]) ** 2 +
          weights[2] * (v[2] - c[2]) ** 2 + weights[3] * (v[3] - c[3]) ** 2;
        if (e < error) { best = j; error = e; }
      }
      indices[id] = best + 1;
      for (let k = 0; k < 4; k++) sums[best][k] += v[k] * n;
      sums[best][4] += n;
    }
    sums.forEach((v, j) => {
      if (v[4]) palette[j] = v.slice(0, 4).map(x => x / v[4]);
    });
  }
  const raw = Buffer.alloc(count + 1024);
  for (let i = 0; i < count; i++) raw[i] = indices[pixels[i]];
  palette.forEach((v, j) => {
    const offset = count + (j + 1) * 4;
    for (let k = 0; k < 3; k++) {
      const color = Math.round(128 + (v[2 - k] - 128) * 255 / v[3]);
      raw[offset + k] = Math.max(0, Math.min(255, color));
    }
    raw[offset + 3] = Math.round(v[3]);
  });
  return raw;
}

function verifyAlpha(data, reference) {
  const alpha = ff(['-i', 'pipe:0', '-vf', 'format=rgba,alphaextract', '-f', 'rawvideo', 'pipe:1'], data);
  if (alpha.length * 4 !== reference.length) throw Error('Unexpected alpha dimensions');
  let min = 255, max = 0, total = 0, cleared = 0;
  const levels = new Set();
  for (let i = 0; i < alpha.length; i++) {
    const before = reference[i * 4 + 3], a = alpha[i];
    min = Math.min(a, min); max = Math.max(a, max);
    levels.add(a);
    if (!before && a !== 0) throw Error('Transparent pixel became visible');
    if (!a) cleared++;
    total += Math.abs(a - before);
  }
  const meanError = Number((total / alpha.length).toFixed(3));
  if (min > 60 || max < 235 || levels.size < 8 || meanError > 5) throw Error('Alpha check failed');
  return { min, max, levels: levels.size, cleared, meanError };
}


// Coalesce consecutive image-data chunks without changing the compressed image stream.
function joinData(input) {
  const {crc32}=require('node:zlib');
  const chunks=[],payload=[];
  for(let i=8;i<input.length;){
    const n=input.readUInt32BE(i);
    if(input.toString('ascii',i+4,i+8)==='IDAT')payload.push(input.subarray(i+8,i+8+n));
    else chunks.push(input.subarray(i,i+12+n));
    i+=12+n;
  }
  const end=chunks.pop(),data=Buffer.concat(payload);
  const idat=Buffer.alloc(12+data.length);
  idat.writeUInt32BE(data.length);idat.write('IDAT',4);data.copy(idat,8);
  idat.writeUInt32BE(crc32(idat.subarray(4,-4)),idat.length-4);
  return Buffer.concat([input.subarray(0,8),...chunks,idat,end]);
}

module.exports=function sprite(raw,width,height,colors,keepPixels=false){
  const reference=ff(['-i','pipe:0','-vf','scale='+width+':'+height+':flags=lanczos,format=rgba','-f','rawvideo','pipe:1'],raw);
  const packed=indexed(keepPixels?reference:pool(reference,width,height),colors);
  const data=joinData(ff(['-f','rawvideo','-pixel_format','pal8','-video_size',width+'x'+height,'-i','pipe:0',
    '-c:v','png','-pred','none','-compression_level','9','-f','image2pipe','pipe:1'],packed));
  return {data,alpha:verifyAlpha(data,reference)};
};
