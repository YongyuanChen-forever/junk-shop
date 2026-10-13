const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const name = path.join(dir, entry.name);
    return entry.isDirectory() ? files(name) : name.endsWith('.js') ? [name] : [];
  });
}
const modules = files(path.join(root, 'src')).map((file) => {
  const id = path.relative(root, file).replaceAll('\\', '/');
  return `${JSON.stringify(id)}: function(module, exports, require) {\n${fs.readFileSync(file, 'utf8')}\n}`;
}).join(',\n');
const output = `/* Generated from src by scripts/build.js. */\n(function() {\n'use strict';\nconst modules = {\n${modules}\n};\nconst cache = {};\nfunction load(id) {\n  if (cache[id]) return cache[id].exports;\n  if (!modules[id]) throw new Error('Module missing: ' + id);\n  const module = { exports: {} };\n  cache[id] = module;\n  const localRequire = (name) => {\n    if (!name.startsWith('.')) throw new Error('External dependency: ' + name);\n    const parts = id.split('/').slice(0, -1).concat(name.split('/'));\n    const clean = [];\n    for (const part of parts) { if (part === '..') clean.pop(); else if (part !== '.') clean.push(part); }\n    return load(clean.join('/') + '.js');\n  };\n  modules[id](module, module.exports, localRequire);\n  return module.exports;\n}\nload('src/main.js');\n})();\n`;
fs.writeFileSync(path.join(root, 'game.js'), output);
const release = path.join(root, 'douyin-release');
fs.mkdirSync(release, { recursive: true });
for (const name of ['game.js', 'game.json', 'project.config.json']) {
  fs.copyFileSync(path.join(root, name), path.join(release, name));
}
const icon = path.join(root, 'assets', 'icon.png');
if (fs.existsSync(icon)) fs.copyFileSync(icon, path.join(release, 'icon.png'));
const uiAssets = path.join(root, 'assets', 'ui');
if (fs.existsSync(uiAssets)) fs.cpSync(uiAssets, path.join(release, 'assets', 'ui'), { recursive: true });
console.log(`Built game.js (${Math.round(Buffer.byteLength(output) / 1024)} KB)`);
console.log(`Douyin import folder: ${release}`);
