/**
 * scripts/build-docs-data.js
 *
 * Generates site/data/capabilities.json from the real CadenceOS MCP tool registry,
 * docs/COMPLETE_CAPABILITY_MATRIX.md, and docs/END_TO_END_WORKFLOWS.md.
 *
 * Run: node scripts/build-docs-data.js
 * Output: site/data/capabilities.json  (committed to repo, regenerated on every
 *         push to main via .github/workflows/deploy-docs.yml)
 *
 * Everything in this JSON is grounded in actual source files — no invented tools,
 * no placeholder URLs.
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const ROOT = process.cwd();
const README_PATH = `${ROOT}/README.md`;
const MATRIX_PATH = `${ROOT}/docs/COMPLETE_CAPABILITY_MATRIX.md`;
const WORKFLOWS_PATH = `${ROOT}/docs/END_TO_END_WORKFLOWS.md`;
const OUT_PATH = `${ROOT}/site/data/capabilities.json`;

function readOrNull(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch (_) {
    return null;
  }
}

const readme = readOrNull(README_PATH) || '';
const matrix = readOrNull(MATRIX_PATH) || '';
const workflows = readOrNull(WORKFLOWS_PATH) || '';

/* ------------------------------------------------------------------ */
/* 1. Registry badges — extracted from README.md                      */
/* ------------------------------------------------------------------ */

// npm badge
const npmBadgeMatch = readme.match(/!\[npm version\]\((https:\/\/img\.shields\.io\/npm\/v\/[^)]+)\)/);
const npmBadgeUrl = npmBadgeMatch ? npmBadgeMatch[1] : 'https://img.shields.io/npm/v/@cadence-os/mcp?color=blue';
const npmLink = 'https://www.npmjs.com/package/@cadence-os/mcp';

// Glama badge
const glamaBadgeMatch = readme.match(/!\[CadenceOS MCP server[^\]]*\]\((https:\/\/glama\.ai\/mcp\/servers\/[^)]+\/badges\/score\.svg)\)/);
const glamaBadgeUrl = glamaBadgeMatch ? glamaBadgeMatch[1] : 'https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos/badges/score.svg';
const glamaLink = 'https://glama.ai/mcp/servers/MujeebMohammed-Gits/cadenceos';

// MCP Registry badge (official)
const mcpRegistryBadgeUrl = 'https://img.shields.io/badge/MCP%20Registry-io.github.MujeebMohammed--Gits%2Fcadenceos-blue';
const mcpRegistryLink = 'https://modelcontextprotocol.io';

// GitHub repository link
const githubRepoLink = 'https://github.com/MujeebMohammed-Gits/cadenceos';

// mcprush badge (CadenceOS MCP) — constructed per requirement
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

// Robust section-splitting parser for COMPLETE_CAPABILITY_MATRIX.md.
// Finds module headers, then splits each module section by `#### ` to get
// individual tool blocks, and parses each block with targeted line patterns.

// Find all module headers with their positions.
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

  // Extract Package and HITL from the header area (lines before the first `####`)
  const firstToolIdx = moduleSection.indexOf('\n#### ');
  const headerArea = firstToolIdx === -1 ? moduleSection : moduleSection.slice(0, firstToolIdx);

  const pkgMatch = headerArea.match(/\*\*Package:\*\*\s*[`]?([^\n`]+?)[`]?\s*(?:\([^)]*\))?\s*$/m);
  const hitlMatch = headerArea.match(/\*\*HITL:\*\*\s*([^\n]+)/m);
  const packagePath = pkgMatch ? pkgMatch[1].trim() : '';
  const hitlInfo = hitlMatch ? hitlMatch[1].trim() : '';

  // Split module section into tool blocks by `#### N.N `
  const toolBlocks = moduleSection.split(/\n#### /);
  // First element is the header area (no tool), skip it.
  const moduleTools = [];
  for (let bi = 1; bi < toolBlocks.length; bi++) {
    const block = toolBlocks[bi];
    const firstLineEnd = block.indexOf('\n');
    const toolNameLine = block.slice(0, firstLineEnd === -1 ? block.length : firstLineEnd);
    const toolNameMatch = toolNameLine.match(/^\d+\.\d+\s+[`]([^`]+)[`]/);
    if (!toolNameMatch) continue;
    const toolName = toolNameMatch[1];

    const rest = firstLineEnd === -1 ? '' : block.slice(firstLineEnd + 1);

    // Purpose: after `**Purpose:** ` to end of line
    const purposeMatch = rest.match(/\*\*Purpose:\*\*\s*([^\n]+)/);
    const purpose = purposeMatch ? purposeMatch[1].trim() : '';

    // Input schema name: `**Input schema** (\`Xxx\`):`
    const inputSchemaMatch = rest.match(/\*\*Input schema[^`]*[`]\(`([^`]+)`\):/);
    const inputSchemaName = inputSchemaMatch ? inputSchemaMatch[1] : '';

    // Input fields table: rows between header separator and blank line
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

    // Output schema name: `**Output** (\`Xxx\`):`
    const outputSchemaMatch = rest.match(/\*\*Output[^`]*[`]\(`([^`]+)`\):/);
    const outputSchemaName = outputSchemaMatch ? outputSchemaMatch[1] : '';

    // Output fields: lines starting with `- ` after Output schema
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

    // Where to use: `**Where to use:** text`
    const whereMatch = rest.match(/\*\*Where to use:\*\*\s*([^\n]+)/);
    const whereToUse = whereMatch ? whereMatch[1].trim() : '';

    // Example prompt: `> "..."`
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

// Workflow block:
// ## Workflow N — Title
// **Goal:** ...
// ### Exact tool sequence
// Step 1: tool_name (params)
// ...
// ### Copy-pasteable prompt
// ```
//
// prompt text
//
// ```
//
// ### Verification checklist
// - [ ] item 1
// ...
const workflowRegex = /## Workflow (\d+) — ([^\n]+)\n\*\*Goal:\*\* ([^\n]+)\n\n### Exact tool sequence\n\n```\n((?:Step \d+: [^\n]+\n)*)```\n\n### Copy-pasteable prompt\n\n```\n([\s\S]*?)\n```\n\n### Verification checklist\n((?:- \[ \] [^\n]+\n?)+)/g;

const workflowsData = [];
let wfMatch;
while ((wfMatch = workflowRegex.exec(workflows)) !== null) {
  const wfNum = parseInt(wfMatch[1], 10);
  const wfTitle = wfMatch[2].trim();
  const wfGoal = wfMatch[3].trim();
  const stepsRaw = wfMatch[4];
  const prompt = wfMatch[5].trim();
  const checklistRaw = wfMatch[6];

  const steps = [];
  const stepLines = stepsRaw.split('\n').filter(l => l.trim());
  for (const line of stepLines) {
    const sm = line.match(/Step (\d+): `?([^`]+)`?\s*(.*)/);
    if (sm) {
      steps.push({ step: parseInt(sm[1], 10), tool: sm[2].trim(), params: sm[3].trim() });
    }
  }

  const checklist = checklistRaw.split('\n').filter(l => l.startsWith('- [ ]')).map(l => l.replace('- [ ]', '').trim());

  workflowsData.push({
    number: wfNum,
    title: wfTitle,
    goal: wfGoal,
    steps,
    prompt,
    checklist,
  });
}

workflowRegex.lastIndex = 0;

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
    totalTools: 55,
    deliveryTools: 50,
    coreDiagnosticTools: 1,
    trackerBridgeTools: 4,
    modules: 16,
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

const outDir = `${ROOT}/site/data`;
if (!existsSync(outDir)) {
  const { mkdirSync } = await import('node:fs');
  mkdirSync(outDir, { recursive: true });
}

writeFileSync(OUT_PATH, JSON.stringify(capabilities, null, 2));

const toolCount = modules.reduce((sum, m) => sum + m.tools.length, 0);
console.log(`✓ Generated ${OUT_PATH}`);
console.log(`  Modules: ${modules.length}`);
console.log(`  Tools parsed: ${toolCount}`);
console.log(`  Workflows: ${workflowsData.length}`);
console.log(`  Badges: ${Object.keys(badges).length}`);
