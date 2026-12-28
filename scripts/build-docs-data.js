/**
 * scripts/build-docs-data.js
 *
 * Generates site/data/capabilities.json and site/data/docs.json from the real
 * CadenceOS MCP tool registry, docs/COMPLETE_CAPABILITY_MATRIX.md, and
 * docs/END_TO_END_WORKFLOWS.md.
 *
 * Run: node scripts/build-docs-data.js
 * Output:
 *   site/data/capabilities.json  (committed to repo, regenerated on every
 *         push to main via .github/workflows/deploy-docs.yml)
 *   site/data/docs.json          (bundled repo markdown docs for the Docs tab)
 *   site/assets/logo-transparent.png  (transparent logo asset for GitHub Pages)
 *
 * Everything in these JSON files is grounded in actual source files — no
 * invented tools, no placeholder URLs.
 */

import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { inflateSync, deflateSync } from 'node:zlib';

const ROOT = process.cwd();
const README_PATH = `${ROOT}/README.md`;
const MATRIX_PATH = `${ROOT}/docs/COMPLETE_CAPABILITY_MATRIX.md`;
const WORKFLOWS_PATH = `${ROOT}/docs/END_TO_END_WORKFLOWS.md`;
const OUT_PATH = `${ROOT}/site/data/capabilities.json`;
const DOCS_OUT_PATH = `${ROOT}/site/data/docs.json`;

function readOrNull(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch (_) {
    return null;
  }
}

// Normalize Windows line endings so regexes that split on \n work reliably.
function normalizeEOL(text) {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

/* ------------------------------------------------------------------ */
/* PNG transparency processor                                         */
/* Converts dark background pixels (R<22, G<26, B<38) to alpha=0      */
/* ------------------------------------------------------------------ */

// CRC-32 table (polynomial 0xEDB88320, reflected) for PNG chunk integrity.
const crc32Table = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crc32Table[i] = c >>> 0;
}

function crc32(buf, start, end) {
  let crc = 0xFFFFFFFF;
  for (let i = start; i < end; i++) {
    crc = crc32Table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function writePngChunk(type, data) {
  const len = data.length;
  const buf = Buffer.alloc(12 + len);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4, 4, 'latin1');
  data.copy(buf, 8);
  buf.writeUInt32BE(crc32(buf, 4, 8 + len), 8 + len);
  return buf;
}

function makeLogoTransparent(srcPath, dstPath) {
  const buf = readFileSync(srcPath);

  // Verify PNG signature
  const pngSig = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== pngSig[i]) {
      console.log(`  (logo copy skipped — not a valid PNG: ${srcPath})`);
      copyFileSync(srcPath, dstPath);
      return;
    }
  }

  let offset = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  const idatChunks = [];
  const otherChunks = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.slice(offset + 4, offset + 8).toString('latin1');
    const data = buf.slice(offset + 8, offset + 8 + length);
    const full = buf.slice(offset, offset + 12 + length);

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      otherChunks.push(full);
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      otherChunks.push(full);
      break;
    } else {
      otherChunks.push(full);
    }

    offset += 12 + length;
  }

  if (bitDepth !== 8) {
    console.log(`  (logo transparency skipped — bit depth ${bitDepth} not supported)`);
    copyFileSync(srcPath, dstPath);
    return;
  }

  let bytesPerPixel;
  if (colorType === 6) bytesPerPixel = 4; // RGBA
  else if (colorType === 2) bytesPerPixel = 3; // RGB (will expand to RGBA)
  else {
    console.log(`  (logo transparency skipped — color type ${colorType} not supported)`);
    copyFileSync(srcPath, dstPath);
    return;
  }

  // Decompress IDAT data
  const idatData = Buffer.concat(idatChunks);
  let rawData;
  try {
    rawData = inflateSync(idatData);
  } catch (_) {
    console.log(`  (logo transparency failed — IDAT decompression error)`);
    copyFileSync(srcPath, dstPath);
    return;
  }

  // Reverse PNG filters (types 0-4) into an unfiltered buffer.
  let modified = false;
  const unfiltered = Buffer.alloc(rawData.length);
  let srcPos = 0;
  let dstPos = 0;
  const stride = width * bytesPerPixel;
  const rowStride = 1 + stride; // filter byte + pixel data
  let prevRow = null; // unfiltered previous scanline (pixel data only, no filter byte)

  function paethPredictor(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  }

  for (let y = 0; y < height; y++) {
    const filterByte = rawData[srcPos];
    srcPos++; // skip filter byte
    unfiltered[dstPos] = 0; // output filter byte 0

    if (filterByte === 0) {
      // None — copy raw pixel data
      rawData.copy(unfiltered, dstPos + 1, srcPos, srcPos + stride);
    } else if (filterByte === 1) {
      // Sub: original[x] = (filtered[x] + original[x - bpp]) & 0xFF
      for (let i = 0; i < stride; i++) {
        const f = rawData[srcPos + i];
        const a = (i >= bytesPerPixel) ? unfiltered[dstPos + 1 + i - bytesPerPixel] : 0;
        unfiltered[dstPos + 1 + i] = (f + a) & 0xFF;
      }
    } else if (filterByte === 2) {
      // Up: original[x] = (filtered[x] + original_above[x]) & 0xFF
      for (let i = 0; i < stride; i++) {
        const f = rawData[srcPos + i];
        const a = prevRow ? prevRow[i] : 0;
        unfiltered[dstPos + 1 + i] = (f + a) & 0xFF;
      }
    } else if (filterByte === 3) {
      // Average: original[x] = (filtered[x] + floor((left + above) / 2)) & 0xFF
      for (let i = 0; i < stride; i++) {
        const f = rawData[srcPos + i];
        const left = (i >= bytesPerPixel) ? unfiltered[dstPos + 1 + i - bytesPerPixel] : 0;
        const above = prevRow ? prevRow[i] : 0;
        unfiltered[dstPos + 1 + i] = (f + Math.floor((left + above) / 2)) & 0xFF;
      }
    } else if (filterByte === 4) {
      // Paeth
      for (let i = 0; i < stride; i++) {
        const f = rawData[srcPos + i];
        const left = (i >= bytesPerPixel) ? unfiltered[dstPos + 1 + i - bytesPerPixel] : 0;
        const above = prevRow ? prevRow[i] : 0;
        const upperLeft = (i >= bytesPerPixel && prevRow) ? prevRow[i - bytesPerPixel] : 0;
        unfiltered[dstPos + 1 + i] = (f + paethPredictor(left, above, upperLeft)) & 0xFF;
      }
    } else {
      console.log(`  (logo transparency skipped — unsupported filter type ${filterByte})`);
      copyFileSync(srcPath, dstPath);
      return;
    }

    prevRow = unfiltered.slice(dstPos + 1, dstPos + 1 + stride);
    dstPos += rowStride;
    srcPos += stride;
  }

  // Expand RGB → RGBA if needed (on unfiltered data)
  let pixels;
  if (colorType === 2) {
    pixels = Buffer.alloc(height * width * 4);
    let pSrc = 1, pDst = 1; // skip filter bytes
    for (let y = 0; y < height; y++) {
      pSrc++; pDst++; // skip filter byte
      for (let x = 0; x < width; x++) {
        pixels[pDst] = unfiltered[pSrc];
        pixels[pDst + 1] = unfiltered[pSrc + 1];
        pixels[pDst + 2] = unfiltered[pSrc + 2];
        pixels[pDst + 3] = 255; // alpha = opaque
        pSrc += 3;
        pDst += 4;
      }
    }
    bytesPerPixel = 4;
    colorType = 6;
  } else {
    pixels = unfiltered;
  }

  // Convert dark pixels to transparent (R<22, G<26, B<38 → alpha=0)
  for (let y = 0; y < height; y++) {
    const rowStart = 1 + y * (1 + width * bytesPerPixel);
    for (let x = 0; x < width; x++) {
      const idx = rowStart + x * bytesPerPixel;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];

      if (r < 25 && g < 30 && b < 45) {
        pixels[idx + 3] = 0; // alpha = 0
        modified = true;
      }
    }
  }

  if (!modified) {
    console.log(`  (logo already transparent — no dark pixels found)`);
    copyFileSync(srcPath, dstPath);
    return;
  }

  // Recompress IDAT
  const compressed = deflateSync(pixels);

  // Update IHDR color type if we expanded RGB→RGBA
  if (colorType === 6 && bitDepth === 8) {
    // Find and update the IHDR chunk
    for (let i = 0; i < otherChunks.length; i++) {
      const chunk = otherChunks[i];
      const cType = chunk.slice(8, 12).toString('latin1');
      if (cType === 'IHDR') {
        const ihdrData = chunk.slice(12, 12 + chunk.readUInt32BE(0));
        ihdrData[9] = 6; // color type = RGBA
        break;
      }
    }
  }

  // Rebuild PNG
  const idatChunk = writePngChunk('IDAT', compressed);
  const iendChunk = writePngChunk('IEND', Buffer.alloc(0));

  const out = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    ...otherChunks.map((c) => {
      const cType = c.slice(4, 8).toString('latin1');
      if (cType === 'IDAT') return idatChunk;
      return c;
    }),
    iendChunk,
  ]);

  writeFileSync(dstPath, out);
  console.log(`  Logo transparency processed: ${src} → ${dst}`);
}

const readme = normalizeEOL(readOrNull(README_PATH) || '');
const matrix = normalizeEOL(readOrNull(MATRIX_PATH) || '');
const workflows = normalizeEOL(readOrNull(WORKFLOWS_PATH) || '');

/* ------------------------------------------------------------------ */
/* 1. Registry badges — extracted from README.md                      */
/* ------------------------------------------------------------------ */

const npmBadgeMatch = readme.match(/!\[npm version\]\((https:\/\/img\.shields\.io\/npm\/v\/[^)]+)\)/);
const npmBadgeUrl = npmBadgeMatch ? npmBadgeMatch[1] : 'https://img.shields.io/npm/v/@cadence-os/mcp?color=blue';
const npmLink = 'https://www.npmjs.com/package/@cadence-os/mcp';

const glamaBadgeMatch = readme.match(/!\[CadenceOS MCP server[^\]]*\]\((https:\/\/glama\.ai\/mcp\/servers\/[^)]+\/badges\/score\.svg)\)/);
const glamaBadgeUrl = glamaBadgeMatch ? glamaBadgeMatch[1] : 'https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos/badges/score.svg';
const glamaLink = 'https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos';

const mcpRegistryBadgeUrl = 'https://img.shields.io/badge/MCP%20Registry-io.github.MujeebMohammed--Gits%2Fcadenceos-blue';
const mcpRegistryLink = 'https://modelcontextprotocol.io';

const githubRepoLink = 'https://github.com/MujeebMohammed-Gits/cadenceos';

const mcprushBadgeUrl = 'https://img.shields.io/badge/mcprush-CadenceOS--MCP-blue';
const mcprushLink = 'https://mcprush.com/server/MujeebMohammed-Gits/cadenceos';

const badges = {
  mcprush: { name: 'mcprush', badgeUrl: mcprushBadgeUrl, link: mcprushLink, label: 'CadenceOS MCP' },
  glama:   { name: 'glama',   badgeUrl: glamaBadgeUrl,   link: glamaLink,   label: 'Glama Directory' },
  mcpRegistry: { name: 'mcp-registry', badgeUrl: mcpRegistryBadgeUrl, link: mcpRegistryLink, label: 'MCP Registry' },
  npm: { name: 'npm', badgeUrl: npmBadgeUrl, link: npmLink, label: 'npm Registry' },
  github: { name: 'github', badgeUrl: null, link: githubRepoLink, label: 'GitHub Repository' },
};

/* ------------------------------------------------------------------ */
/* 2. Modules & tools — extracted from COMPLETE_CAPABILITY_MATRIX.md  */
/* ------------------------------------------------------------------ */

const moduleHeaderRegex = /^### Module (\d+) — (.+?)(?: \((\d+) tools\))?\s*$/gm;
const moduleHeaders = [];
let mh;
while ((mh = moduleHeaderRegex.exec(matrix)) !== null) {
  moduleHeaders.push({
    index: mh.index,
    number: parseInt(mh[1], 10),
    name: mh[2].trim(),
    toolCount: mh[3] ? parseInt(mh[3], 10) : 0,
  });
}
moduleHeaderRegex.lastIndex = 0;

const modules = [];
for (let i = 0; i < moduleHeaders.length; i++) {
  const hdr = moduleHeaders[i];
  const moduleStart = hdr.index;
  const moduleEnd = i + 1 < moduleHeaders.length ? moduleHeaders[i + 1].index : matrix.length;
  const moduleSection = matrix.slice(moduleStart, moduleEnd);

  const firstToolIdx = moduleSection.indexOf('\n#### ');
  const headerArea = firstToolIdx === -1 ? moduleSection : moduleSection.slice(0, firstToolIdx);

  const pkgMatch = headerArea.match(/\*\*Package:\*\*\s*[`]?([^\n`]+?)[`]?\s*(?:\([^)]*\))?\s*$/m);
  const hitlMatch = headerArea.match(/\*\*HITL:\*\*\s*([^\n]+)/m);
  const packagePath = pkgMatch ? pkgMatch[1].trim() : '';
  const hitlInfo = hitlMatch ? hitlMatch[1].trim() : '';

  const toolBlocks = moduleSection.split(/\n#### /);
  const moduleTools = [];
  for (let bi = 1; bi < toolBlocks.length; bi++) {
    const block = toolBlocks[bi];
    const firstLineEnd = block.indexOf('\n');
    const toolNameLine = block.slice(0, firstLineEnd === -1 ? block.length : firstLineEnd);
    const toolNameMatch = toolNameLine.match(/^\d+\.\d+\s+[`]([^`]+)[`]/);
    if (!toolNameMatch) continue;
    const toolName = toolNameMatch[1];

    const rest = firstLineEnd === -1 ? '' : block.slice(firstLineEnd + 1);

    const purposeMatch = rest.match(/\*\*Purpose:\*\*\s*([^\n]+)/);
    const purpose = purposeMatch ? purposeMatch[1].trim() : '';

    const inputSchemaMatch = rest.match(/\*\*Input schema[^`]*[`]\(`([^`]+)`\):/);
    const inputSchemaName = inputSchemaMatch ? inputSchemaMatch[1] : '';

    const tableMatch = rest.match(/\| Field \| Required \| Type \| Description \|[\s\S]*?\|[-| :]+\|([\s\S]*?)(?=\n\s*\n|\*\*Output|\*\*Where|$)/);
    const inputFields = [];
    if (tableMatch) {
      const tableBody = tableMatch[1];
      const fieldRows = tableBody.split('\n').filter(line => line.trim().startsWith('|'));
      for (const row of fieldRows) {
        const cells = row.split('|').map(c => c.trim()).filter((_, i) => i > 0 && i < 4);
        if (cells.length >= 3) {
          inputFields.push({
            name: cells[0],
            required: cells[1].toLowerCase() === 'yes',
            type: cells[2],
            description: cells[3] || '',
          });
        }
      }
    }

    const outputSchemaMatch = rest.match(/\*\*Output[^`]*[`]\(`([^`]+)`\):/);
    const outputSchemaName = outputSchemaMatch ? outputSchemaMatch[1] : '';

    const outputFields = [];
    const outputSection = rest.split(/\*\*Output[^`]*[`][^`]*`\):/)[1] || '';
    const outputEnd = outputSection.search(/\*\*Where to use:|$/);
    const outputText = outputEnd === -1 ? outputSection : outputSection.slice(0, outputEnd);
    const outputLines = outputText.split('\n').filter(line => line.trim().startsWith('- '));
    for (const line of outputLines) {
      const om = line.match(/^- [`]?([^`]+)[`]?\s*—\s*(.+)/);
      if (om) {
        outputFields.push({ name: om[1].trim(), description: om[2].trim() });
      }
    }

    const whereMatch = rest.match(/\*\*Where to use:\*\*\s*([^\n]+)/);
    const whereToUse = whereMatch ? whereMatch[1].trim() : '';

    const promptMatch = rest.match(/>\s*"([^"]+)"/);
    const examplePrompt = promptMatch ? promptMatch[1] : '';

    moduleTools.push({
      name: toolName,
      purpose,
      inputSchemaName,
      inputFields,
      outputSchemaName,
      outputFields,
      whereToUse,
      examplePrompt,
      hitl: hitlInfo.includes('Yes'),
    });
  }

  modules.push({
    number: hdr.number,
    name: hdr.name,
    toolCount: hdr.toolCount,
    package: packagePath,
    hitl: hitlInfo,
    tools: moduleTools,
  });
}

/* ------------------------------------------------------------------ */
/* 3. Workflows — extracted from END_TO_END_WORKFLOWS.md              */
/* ------------------------------------------------------------------ */

const workflowHeaderRegex = /## Workflow (\d+)\s*[—-]\s*([^\n]+)/g;
const workflowHeaders = [];
let wh;
while ((wh = workflowHeaderRegex.exec(workflows)) !== null) {
  workflowHeaders.push({
    index: wh.index,
    number: parseInt(wh[1], 10),
    title: wh[2].trim(),
  });
}
workflowHeaderRegex.lastIndex = 0;

const workflowsData = [];
for (let i = 0; i < workflowHeaders.length; i++) {
  const hdr = workflowHeaders[i];
  const sectionStart = hdr.index;
  const sectionEnd =
    i + 1 < workflowHeaders.length ? workflowHeaders[i + 1].index : workflows.length;
  const section = workflows.slice(sectionStart, sectionEnd);

  const goalMatch = section.match(/\*\*Goal:\*\*\s*([^\n]+)/);
  const wfGoal = goalMatch ? goalMatch[1].trim() : '';

  // Steps: inside the ``` block after "### Exact tool sequence"
  const stepsSeq = section.split('### Exact tool sequence')[1] || '';
  const stepsBlock = stepsSeq.match(/```\r?\n([\s\S]*?)\r?\n```/);
  const stepsRaw = stepsBlock ? stepsBlock[1] : '';
  const steps = [];
  const stepLines = stepsRaw.split('\n').filter((l) => l.trim());
  for (const line of stepLines) {
    const sm = line.match(/Step (\d+): `?([^`]+)`?\s*(.*)/);
    if (sm) {
      steps.push({ step: parseInt(sm[1], 10), tool: sm[2].trim(), params: sm[3].trim() });
    }
  }

  // Copy-pasteable prompt: inside the ``` block after "### Copy-pasteable prompt"
  const promptSeq = section.split('### Copy-pasteable prompt')[1] || '';
  const promptBlock = promptSeq.match(/```\r?\n([\s\S]*?)\r?\n```/);
  const wfPrompt = promptBlock ? promptBlock[1].trim() : '';

  // Verification checklist
  const checklistSeq = section.split('### Verification checklist')[1] || '';
  const checklist = checklistSeq
    .split('\n')
    .filter((l) => l.startsWith('- [ ]'))
    .map((l) => l.replace('- [ ]', '').replace(/`/g, '').trim());

  workflowsData.push({
    number: hdr.number,
    title: hdr.title,
    goal: wfGoal,
    steps,
    prompt: wfPrompt,
    checklist,
  });
}

/* ------------------------------------------------------------------ */
/* 4. Tracker adapters & environment variables (from README.md table) */
/* ------------------------------------------------------------------ */

const trackerAdapters = [
  {
    name: 'Jira',
    required: ['JIRA_BASE_URL', 'JIRA_API_TOKEN (or JIRA_TOKEN)'],
    optional: ['JIRA_EMAIL', 'CADENCE_WORKSPACE_ID'],
    fallback: 'MockSandbox',
    description: 'Base URL e.g. https://{site}.atlassian.net/rest/api/3',
  },
  {
    name: 'Azure DevOps',
    required: ['AZDO_ORG_URL', 'AZDO_PAT'],
    optional: ['AZDO_PROJECT (default: default)'],
    fallback: 'MockSandbox',
    description: 'https://dev.azure.com/{org}',
  },
  {
    name: 'GitHub',
    required: ['GITHUB_TOKEN'],
    optional: ['GITHUB_OWNER (default: owner)', 'GITHUB_BASE_URL (default: https://api.github.com)'],
    fallback: 'MockSandbox',
    description: 'GitHub personal access token',
  },
  {
    name: 'Asana',
    required: ['ASANA_TOKEN'],
    optional: ['ASANA_WORKSPACE_GID', 'ASANA_BASE_URL (default: https://app.asana.com/api/1.0)'],
    fallback: 'MockSandbox',
    description: 'Asana personal access token',
  },
  {
    name: 'Custom REST/GraphQL',
    required: ['CADENCEOS_CUSTOM_CONNECTORS'],
    optional: [],
    fallback: 'N/A',
    description: 'Comma-separated paths to ConnectorSpec JSON files',
  },
];

/* ------------------------------------------------------------------ */
/* 5. Exporter & diagram formats (from COMPLETE_CAPABILITY_MATRIX.md) */
/* ------------------------------------------------------------------ */

const exporterFormats = [
  { format: 'docx', extension: '.docx', library: 'docx', description: 'ZIP with word/document.xml', validation: 'Parsable document.xml' },
  { format: 'xlsx', extension: '.xlsx', library: 'exceljs', description: 'ZIP with workbook.xml + sheet XML', validation: 'Valid XLSX structure' },
  { format: 'pdf', extension: '.pdf', library: 'pdf-lib', description: '%PDF- header + %%EOF trailer', validation: 'Valid PDF bytes' },
  { format: 'markdown', extension: '.md', library: 'Pure JS', description: '.md text', validation: 'Well-formed markdown' },
  { format: 'json', extension: '.json', library: 'Pure JS', description: '.json text', validation: 'Valid JSON' },
  { format: 'csv', extension: '.csv', library: 'Pure JS', description: '.csv text', validation: 'Well-formed CSV' },
];

const diagramFormats = [
  { format: 'mermaid', extension: '.mmd', library: 'Mermaid.js', description: 'Mermaid.js graph TD', validation: 'Balanced brackets' },
  { format: 'plantuml', extension: '.iuml', library: 'PlantUML', description: 'PlantUML @startuml...@enduml', validation: 'Start/end markers' },
  { format: 'drawio', extension: '.drawio', library: 'Draw.io (mxfile XML)', description: 'Draw.io mxfile XML', validation: 'Valid mxfile root' },
  { format: 'vsdx', extension: '.vsdx', library: 'Visio XML', description: 'Visio XML skeleton', validation: 'VisioDocument root' },
  { format: 'miro', extension: '.miro.json', library: 'Miro REST', description: 'Miro board JSON', validation: 'Board + widgets' },
  { format: 'mural', extension: '.mural.json', library: 'Mural REST', description: 'Mural board JSON', validation: 'Title + nodes' },
  { format: 'lucidchart', extension: '.lucidchart.csv', library: 'Lucidchart CSV', description: 'Lucidchart CSV import', validation: 'Header row' },
];

const sectors = ['public_gds', 'private_enterprise', 'global_consulting', 'custom'];
const methodologies = ['scrum', 'kanban', 'xp', 'crystal', 'safe', 'less', 'prince2', 'msp', 'agilepm', 'itil4'];
const complianceFrameworks = ['gds_14_point', 'iso_27001', 'iso_9001', 'soc2_type_ii', 'wcag_2_2_aa'];
const targetSectors = ['Public Sector', 'Private Enterprise', 'Global Consulting', 'Software & Audit Delivery'];

/* ------------------------------------------------------------------ */
/* 6. Assemble capabilities.json                                      */
/* ------------------------------------------------------------------ */

const toolCount = modules.reduce((sum, m) => sum + m.tools.length, 0);

const capabilities = {
  generatedAt: new Date().toISOString(),
  source: {
    readme: README_PATH,
    capabilityMatrix: MATRIX_PATH,
    endToEndWorkflows: WORKFLOWS_PATH,
  },
  registry: {
    package: '@cadence-os/mcp',
    version: '0.2.5',
    mcpName: 'io.github.MujeebMohammed-Gits/cadenceos',
    entryPoint: 'npx @cadence-os/mcp',
    totalTools: 1 + toolCount + 4,
    deliveryTools: toolCount,
    coreDiagnosticTools: 1,
    trackerBridgeTools: 4,
    modules: modules.length,
  },
  badges,
  sectors,
  methodologies,
  complianceFrameworks,
  targetSectors,
  modules,
  trackerAdapters,
  exporterFormats,
  diagramFormats,
  workflows: workflowsData,
};

const dataDir = `${ROOT}/site/data`;
if (!existsSync(dataDir)) {
  const { mkdirSync } = await import('node:fs');
  mkdirSync(dataDir, { recursive: true });
}

writeFileSync(OUT_PATH, JSON.stringify(capabilities, null, 2));

/* ------------------------------------------------------------------ */
/* 7. Bundle repo markdown docs into site/data/docs.json             */
/* ------------------------------------------------------------------ */

const DOCS = [
  { id: 'readme', title: 'CadenceOS README', path: README_PATH },
  { id: 'architecture', title: 'Architecture', path: `${ROOT}/docs/ARCHITECTURE.md` },
  { id: 'security', title: 'Security Policy', path: `${ROOT}/SECURITY.md` },
  { id: 'connectors', title: 'Custom Connector YAML Guide', path: `${ROOT}/docs/CONNECTORS.md` },
  { id: 'capability-matrix', title: 'Complete Capability Matrix', path: MATRIX_PATH },
  { id: 'end-to-end-workflows', title: 'End-to-End Workflows', path: WORKFLOWS_PATH },
];

function extractHeadings(markdown) {
  const headings = [];
  let idCounter = 0;
  for (const line of markdown.split('\n')) {
    const h = line.match(/^(#{1,6})\s+(.+)/);
    if (h) {
      headings.push({
        level: h[1].length,
        title: h[2].trim(),
        id: `heading-${++idCounter}`,
      });
    }
  }
  return headings;
}

const docs = DOCS.map(({ id, title, path }) => {
  let content = readOrNull(path) || '';
  // Portal renders in dark theme; README's logo.jpg must resolve to the transparent PNG
  if (id === 'readme') {
    content = content.replace(/\.\/assets\/logo\.jpg/g, './assets/logo-transparent.png');
  }
  return {
    id,
    title,
    source: path,
    content,
    headings: extractHeadings(content),
    lastUpdated: new Date().toISOString(),
  };
});

const docsData = {
  generatedAt: new Date().toISOString(),
  docs,
};

writeFileSync(DOCS_OUT_PATH, JSON.stringify(docsData, null, 2));

/* ------------------------------------------------------------------ */
/* 8. Inline fallback bundles for resilient data loading             */
/* ------------------------------------------------------------------ */

const bundleDir = `${ROOT}/site/data`;
const docsBundle = `window.__docsBundle = ${JSON.stringify(docsData, null, 2)};\n`;
writeFileSync(`${bundleDir}/docs-bundle.js`, docsBundle);
console.log(`  Bundle written: ${bundleDir}/docs-bundle.js`);

const capabilitiesBundle = `window.__capabilitiesBundle = ${JSON.stringify(capabilities, null, 2)};\n`;
writeFileSync(`${bundleDir}/capabilities-bundle.js`, capabilitiesBundle);
console.log(`  Bundle written: ${bundleDir}/capabilities-bundle.js`);

/* ------------------------------------------------------------------ */
/* 9. Copy logo assets into site/assets                              */
/* ------------------------------------------------------------------ */

const ASSETS_DIR = `${ROOT}/site/assets`;
if (!existsSync(ASSETS_DIR)) {
  const { mkdirSync } = await import('node:fs');
  mkdirSync(ASSETS_DIR, { recursive: true });
}

// Copy logo.jpg as-is
const jpgSrc = `${ROOT}/assets/logo.jpg`;
const jpgDst = `${ASSETS_DIR}/logo.jpg`;
try {
  copyFileSync(jpgSrc, jpgDst);
  console.log(`  Logo copied: ${jpgSrc} → ${jpgDst}`);
} catch (_) {
  console.log(`  (logo copy skipped — source not found at ${jpgSrc})`);
}

// Process logo-transparent.png: convert dark pixels to true alpha transparency.
// GUARD: never overwrite or delete an existing site/assets/logo-transparent.png.
// If it already exists in site/assets/, leave it untouched.
const pngSrc = `${ROOT}/assets/logo-transparent.png`;
const pngDst = `${ASSETS_DIR}/logo-transparent.png`;
if (existsSync(pngDst)) {
  console.log(`  Logo preserved: ${pngDst} already exists — skipping overwrite.`);
} else {
  try {
    makeLogoTransparent(pngSrc, pngDst);
  } catch (_) {
    console.log(`  (logo transparency skipped — source not found at ${pngSrc})`);
  }
}

/* ------------------------------------------------------------------ */
/* 10. Download official SVG scorecards locally                       */
/* Downloads mcprush.com and glama.ai scorecard SVGs into site/assets/
 * so the Insights tab scorecards never hotlink cross-origin.
 * Best-effort: if a remote is unreachable, any existing cached SVG is preserved.
 * ------------------------------------------------------------------ */

async function downloadSvg(url, dst) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'CadenceOS-Build/1.0 (https://github.com/MujeebMohammed-Gits/cadenceos)',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.arrayBuffer();
    writeFileSync(dst, Buffer.from(body));
    console.log(`  Scorecard downloaded: ${url} → ${dst}`);
  } catch (err) {
    if (existsSync(dst)) {
      console.log(`  Scorecard preserved: ${dst} already exists (remote unreachable: ${err.message})`);
    } else {
      console.log(`  (scorecard download failed — ${url} unreachable, no cached copy at ${dst})`);
    }
  }
}

// Download both official scorecards side-by-side (best-effort; cached SVGs preserved on failure).
await downloadSvg(
  'https://mcprush.com/badge/cadenceos-mcp/card.svg',
  `${ASSETS_DIR}/mcprush-card.svg`
);
await downloadSvg(
  'https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos/badges/card.svg',
  `${ASSETS_DIR}/glama-card.svg`
);

console.log(`✓ Generated ${OUT_PATH}`);
console.log(`  Modules: ${modules.length}`);
console.log(`  Tools parsed: ${toolCount}`);
console.log(`  Workflows: ${workflowsData.length}`);
console.log(`  Badges: ${Object.keys(badges).length}`);
console.log(`✓ Generated ${DOCS_OUT_PATH}`);
console.log(`  Docs bundled: ${docs.length}`);
