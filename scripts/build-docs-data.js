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
    .map((l) => l.replace('- [ ]', '').trim());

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
  { format: 'mermaid', extension: '.mmd', description: 'Mermaid.js graph TD', validation: 'Balanced brackets' },
  { format: 'plantuml', extension: '.iuml', description: 'PlantUML @startuml...@enduml', validation: 'Start/end markers' },
  { format: 'drawio', extension: '.drawio', description: 'Draw.io mxfile XML', validation: 'Valid mxfile root' },
  { format: 'vsdx', extension: '.vsdx', description: 'Visio XML skeleton', validation: 'VisioDocument root' },
  { format: 'miro', extension: '.miro.json', description: 'Miro board JSON', validation: 'Board + widgets' },
  { format: 'mural', extension: '.mural.json', description: 'Mural board JSON', validation: 'Title + nodes' },
  { format: 'lucidchart', extension: '.lucidchart.csv', description: 'Lucidchart CSV import', validation: 'Header row' },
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
    version: '0.2.1',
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
  const content = readOrNull(path) || '';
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
/* 8. Copy logo assets into site/assets                              */
/* ------------------------------------------------------------------ */

const ASSETS_DIR = `${ROOT}/site/assets`;
if (!existsSync(ASSETS_DIR)) {
  const { mkdirSync } = await import('node:fs');
  mkdirSync(ASSETS_DIR, { recursive: true });
}

for (const [srcName, dstName] of [['logo.jpg', 'logo.jpg'], ['logo-transparent.png', 'logo-transparent.png']]) {
  const src = `${ROOT}/assets/${srcName}`;
  const dst = `${ASSETS_DIR}/${dstName}`;
  try {
    copyFileSync(src, dst);
    console.log(`  Logo copied: ${src} → ${dst}`);
  } catch (_) {
    console.log(`  (logo copy skipped — source not found at ${src})`);
  }
}

console.log(`✓ Generated ${OUT_PATH}`);
console.log(`  Modules: ${modules.length}`);
console.log(`  Tools parsed: ${toolCount}`);
console.log(`  Workflows: ${workflowsData.length}`);
console.log(`  Badges: ${Object.keys(badges).length}`);
console.log(`✓ Generated ${DOCS_OUT_PATH}`);
console.log(`  Docs bundled: ${docs.length}`);
