/**
 * render.js — Mermaid diagram renderer for /docs/diagrams/
 *
 * Requires: Node.js (already present for frontend dev)
 * Uses npx @mermaid-js/mermaid-cli (installed on-demand via npx)
 *
 * Usage (from repository root):
 *   node docs/diagrams/render.js
 *
 * Output: PNG files alongside each .mmd source file
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const DIAGRAMS_DIR = path.resolve(__dirname);

const diagrams = [
  {
    input:  '01_system_architecture.mmd',
    output: '01_system_architecture.png',
    theme:  'dark',
    width:  1600,
    height: 900,
  },
  {
    input:  '02_component_module.mmd',
    output: '02_component_module.png',
    theme:  'dark',
    width:  1800,
    height: 1100,
  },
  {
    input:  '03_data_flow.mmd',
    output: '03_data_flow.png',
    theme:  'dark',
    width:  1400,
    height: 1800,
  },
  {
    input:  '04_sequence.mmd',
    output: '04_sequence.png',
    theme:  'dark',
    width:  1400,
    height: 2200,
  },
];

console.log('Rendering Mermaid diagrams via @mermaid-js/mermaid-cli...\n');

let allOk = true;

for (const d of diagrams) {
  const inputPath  = path.join(DIAGRAMS_DIR, d.input);
  const outputPath = path.join(DIAGRAMS_DIR, d.output);

  if (!fs.existsSync(inputPath)) {
    console.error(`  [SKIP] Source not found: ${d.input}`);
    allOk = false;
    continue;
  }

  const cmd = [
    'npx',
    '--yes',
    '@mermaid-js/mermaid-cli',
    'mmdc',
    `-i "${inputPath}"`,
    `-o "${outputPath}"`,
    `--theme ${d.theme}`,
    `--width ${d.width}`,
    `--height ${d.height}`,
    '--backgroundColor transparent',
  ].join(' ');

  console.log(`  Rendering: ${d.input} → ${d.output}`);
  try {
    execSync(cmd, { stdio: 'inherit' });
    console.log(`  ✓ Done: ${d.output}\n`);
  } catch (err) {
    console.error(`  ✗ Failed: ${d.input}\n  ${err.message}\n`);
    allOk = false;
  }
}

if (allOk) {
  console.log('All diagrams rendered successfully.');
} else {
  console.warn('One or more diagrams failed to render. Check output above.');
  process.exit(1);
}
