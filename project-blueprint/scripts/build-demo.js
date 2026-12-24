#!/usr/bin/env node
// Export a project as a static, read-only copy of the dashboard (no server needed).
// Usage: node build-demo.js <projectDir> <outDir>
'use strict';
const fs = require('fs');
const path = require('path');
const bp = require('./blueprint.js');

function buildDemo(projectDir, outDir) {
  const base = path.join(path.resolve(projectDir), bp.BP_DIR);
  const out = path.resolve(outDir);
  const payload = bp.statePayload(projectDir);
  if (!payload.state) throw new Error(payload.error);
  if (fs.existsSync(out) && fs.readdirSync(out).length) throw new Error(`Output folder is not empty: ${out}`);

  // Same whitelist as the server: .md/.json files, plus images in showcase/.
  payload.files = payload.files.filter(({ name }) => {
    const image = name.startsWith('showcase/') && bp.ASSET_RE.test(name.slice('showcase/'.length));
    const real = bp.safeResolve(base, name, image ? /^showcase\/[^/]+$/ : bp.TEXT_FILE_RE);
    if (!real) return false;
    const target = path.join(out, 'demo', 'files', name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(real, target);
    return true;
  });
  fs.mkdirSync(path.join(out, 'demo'), { recursive: true });
  fs.writeFileSync(path.join(out, 'demo', 'state.json'), JSON.stringify(payload));
  fs.copyFileSync(path.join(__dirname, '..', 'ui', 'index.html'), path.join(out, 'index.html'));
  return payload.files.length;
}

if (require.main === module) {
  const [projectDir, outDir] = process.argv.slice(2);
  if (!projectDir || !outDir) {
    process.stderr.write('Usage: node build-demo.js <projectDir> <outDir>\n');
    process.exit(1);
  }
  try { process.stdout.write(`Demo written to ${outDir} (${buildDemo(projectDir, outDir)} project files)\n`); }
  catch (e) { process.stderr.write(e.message + '\n'); process.exit(1); }
}

module.exports = { buildDemo };
