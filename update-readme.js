/**
 * Renders README.md from README_plugin.md + plugins.json.
 *
 * Used by .github/workflows/update-readme.yml on push to master, and
 * available locally via `pnpm run build:readme`.
 */

const fs = require('fs');
const { LISTS, OWNER, count } = require('./awesome');

const plugins = JSON.parse(fs.readFileSync('plugins.json', 'utf8'));
const year = new Date().getFullYear();
const yearExperience = year - 2007;
const filamentCount = Math.floor((plugins.filament.plugins.length + plugins.filament.collaborator.length) / 10) * 10;
const laravelCount = Math.floor(plugins.laravel.length / 10) * 10;
const legacyVersions = Object.keys(plugins.startkit.legacy).sort().reverse();
const totalRepos = LISTS.reduce((n, list) => n + count(list, plugins), 0);
const sorted = (arr) => arr.slice().sort((a, b) => a.package.localeCompare(b.package));
const totalCount = Math.floor(totalRepos / 10) * 10;

if (!fs.existsSync('README_plugin.md')) {
    console.error('ERROR: README_plugin.md does not exist');
    process.exit(1);
}

let readme = fs.readFileSync('README_plugin.md', 'utf8');

if (!readme || readme.trim() === '') {
    console.error('ERROR: README_plugin.md is empty or could not be read');
    process.exit(1);
}

// Each plugins.json section lives in its own awesome-* repo (see awesome.js); the
// profile only links to them, so this page carries no per-row badges.
const awesomeLists = LISTS.filter((list) => count(list, plugins) > 0).map((list) => `| ${list.emoji} [**${list.title}**](https://github.com/${OWNER}/${list.repo}) | ${count(list, plugins)} | ${list.description} |`).join('\n');

readme = readme.replace(/\[AWESOME_LISTS\]/g, `| List | Projects | Description |\n|:--|:--:|:--|\n${awesomeLists}`);
readme = readme.replace(/\[YEARS\]/g, yearExperience);
readme = readme.replace(/\[FILAMENT_COUNT\]/g, filamentCount);
readme = readme.replace(/\[LARAVEL_COUNT\]/g, laravelCount);
readme = readme.replace(/\[TOTAL_COUNT\]/g, totalCount);

fs.writeFileSync('README.md', readme);
console.log('README.md has been updated successfully');

function agentsSection(heading, items, githubPathOf) {
    if (!items.length) return '';
    const lines = sorted(items).map((item) => `- [${item.title}](https://github.com/${githubPathOf(item)})`).join('\n');
    return `## ${heading}\n\n${lines}\n\n`;
}

const byPackagePath = (item) => item.package;
const byRepoPath = (item) => item.repo || item.package;

let agents = `# AGENTS.md

Index of Jefferson Gonçalves' open source projects, grouped by ecosystem — generated from \`plugins.json\`, do not edit by hand (run \`pnpm run build:readme\` to regenerate).

`;
agents += agentsSection('Filakit Starter Kits (featured)', plugins.startkit.featured, byPackagePath);
for (const v of legacyVersions) {
    agents += agentsSection(`Filakit Starter Kits (legacy ${v})`, plugins.startkit.legacy[v], byPackagePath);
}
agents += agentsSection('Filament Plugins', plugins.filament.plugins, byPackagePath);
agents += agentsSection('Filament Plugins (collaborator)', plugins.filament.collaborator, byPackagePath);
agents += agentsSection('Laravel Packages', plugins.laravel, byPackagePath);
agents += agentsSection('Laravel for Rust Crates', plugins.laravelRust, byPackagePath);
agents += agentsSection('Laravel for Go Packages', plugins.laravelGo, byPackagePath);
agents += agentsSection('Laravel Zero Packages', plugins.laravelZero, byPackagePath);
agents += agentsSection('CLI Projects', plugins.cli, byPackagePath);
agents += agentsSection('Python CLI Projects', plugins.cliPython, byPackagePath);
agents += agentsSection('Go CLI Projects', plugins.cliGo, byPackagePath);
agents += agentsSection('Rust CLI Projects', plugins.cliRust, byPackagePath);
agents += agentsSection('CakePHP Packages', plugins.cakephp, byRepoPath);
agents += agentsSection('JetBrains Plugins', plugins.jetbrains, byPackagePath);
agents += agentsSection('VS Code Extensions', plugins.vscode, byPackagePath);
agents += agentsSection('Browser Extensions', plugins.browserExtensions, byPackagePath);
agents += agentsSection('Obsidian Plugins', plugins.obsidianPlugins, byPackagePath);
agents += agentsSection('Claude Code Plugins', plugins.claudeCodePlugins, byPackagePath);

fs.writeFileSync('AGENTS.md', agents.trimEnd() + '\n');
console.log('AGENTS.md has been updated successfully');
