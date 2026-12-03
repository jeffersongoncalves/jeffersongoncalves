/**
 * Renders README.md from README_plugin.md + plugins.json.
 *
 * Used by .github/workflows/update-readme.yml on push to master, and
 * available locally via `pnpm run build:readme`.
 */

const fs = require('fs');

const plugins = JSON.parse(fs.readFileSync('plugins.json', 'utf8'));
const year = new Date().getFullYear();
const yearExperience = year - 2007;
const filamentCount = Math.floor((plugins.filament.plugins.length + plugins.filament.collaborator.length) / 10) * 10;
const laravelCount = Math.floor(plugins.laravel.length / 10) * 10;
const legacyVersions = Object.keys(plugins.startkit.legacy).sort().reverse();
const legacyCount = legacyVersions.reduce((sum, v) => sum + plugins.startkit.legacy[v].length, 0);
const totalRepos = plugins.startkit.featured.length + legacyCount
    + plugins.filament.plugins.length + plugins.filament.collaborator.length
    + plugins.laravel.length + plugins.laravelRust.length + plugins.laravelGo.length + plugins.laravelZero.length + plugins.cli.length + plugins.cliPython.length + plugins.cliGo.length
    + plugins.cakephp.length + plugins.jetbrains.length + plugins.vscode.length + plugins.browserExtensions.length
    + plugins.obsidianPlugins.length + plugins.claudeCodePlugins.length;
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

function isOwned(pkg) {
    return pkg.startsWith('jeffersongoncalves') || pkg.startsWith('jeffersonsimaogoncalves');
}

function generateStartkitRow(item) {
    const owner = isOwned(item.package) ? '' : ' Contribution';
    return `| [**${item.title}**](https://github.com/${item.package})${owner} | ![Version](https://img.shields.io/packagist/v/${item.package}.svg?style=flat-square) | ![Downloads](https://img.shields.io/packagist/dt/${item.package}.svg?style=flat-square) | ![Stars](https://img.shields.io/github/stars/${item.package}?style=flat-square) |\n`;
}

function generateFilamentRow(item) {
    const owner = isOwned(item.package) ? '' : ' Contribution';
    const versions = [];
    if (item.v3) versions.push('v3');
    if (item.v4) versions.push('v4');
    if (item.v5) versions.push('v5');
    const compatibility = versions.join(' · ');
    return `| [**${item.title}**](https://github.com/${item.package})${owner} | ![Downloads](https://img.shields.io/packagist/dt/${item.package}.svg?style=flat-square) | ![Stars](https://img.shields.io/github/stars/${item.package}?style=flat-square) | ${compatibility} |\n`;
}

function generateLaravelRow(item) {
    const owner = isOwned(item.package) ? '' : ' Contribution';
    return `| [**${item.title}**](https://github.com/${item.package})${owner} | ![Version](https://img.shields.io/packagist/v/${item.package}.svg?style=flat-square) | ![Downloads](https://img.shields.io/packagist/dt/${item.package}.svg?style=flat-square) | ![Stars](https://img.shields.io/github/stars/${item.package}?style=flat-square) |\n`;
}

// Laravel for Rust crates and Laravel for Go packages live on GitHub only: release + tests status + stars.
function generateLaravelRustRow(item) {
    const owner = isOwned(item.package) ? '' : ' Contribution';
    return `| [**${item.title}**](https://github.com/${item.package})${owner} | ![Release](https://img.shields.io/github/v/release/${item.package}?style=flat-square) | ![Tests](https://img.shields.io/github/actions/workflow/status/${item.package}/tests.yml?branch=main&label=tests&style=flat-square) | ![Stars](https://img.shields.io/github/stars/${item.package}?style=flat-square) |\n`;
}

function generateCakephpRow(item) {
    const gh = item.repo || item.package;
    const owner = isOwned(item.package) ? '' : ' Contribution';
    return `| [**${item.title}**](https://github.com/${gh})${owner} | ![Version](https://img.shields.io/packagist/v/${item.package}.svg?style=flat-square) | ![Downloads](https://img.shields.io/packagist/dt/${item.package}.svg?style=flat-square) | ![Stars](https://img.shields.io/github/stars/${gh}?style=flat-square) |\n`;
}

function generateJetbrainsRow(item) {
    const owner = isOwned(item.package) ? '' : ' Contribution';
    const marketplace = item.jetbrainsId
        ? `[![Marketplace](https://img.shields.io/badge/JetBrains-Marketplace-FE2857?style=flat-square&logo=jetbrains&logoColor=white)](https://plugins.jetbrains.com/plugin/${item.jetbrainsId})`
        : '';
    const downloads = item.jetbrainsId
        ? `[![Downloads](https://img.shields.io/jetbrains/plugin/d/${item.jetbrainsId}.svg?style=flat-square)](https://plugins.jetbrains.com/plugin/${item.jetbrainsId})`
        : '';
    return `| [**${item.title}**](https://github.com/${item.package})${owner} | ![Release](https://img.shields.io/github/v/release/${item.package}?style=flat-square) | ${marketplace} | ${downloads} | ![Stars](https://img.shields.io/github/stars/${item.package}?style=flat-square) |\n`;
}

function generateVscodeRow(item) {
    const owner = isOwned(item.package) ? '' : ' Contribution';
    const marketplace = item.vscodeId
        ? `[![Marketplace](https://img.shields.io/badge/VS%20Code-Marketplace-007ACC?style=flat-square&logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=${item.vscodeId})`
        : '';
    const installs = item.vscodeId
        ? `![Installs](https://vsmarketplacebadges.dev/installs/${item.vscodeId}.svg)`
        : '';
    return `| [**${item.title}**](https://github.com/${item.package})${owner} | ![Release](https://img.shields.io/github/v/release/${item.package}?style=flat-square) | ${marketplace} | ${installs} | ![Stars](https://img.shields.io/github/stars/${item.package}?style=flat-square) |\n`;
}

function generateBrowserExtensionRow(item) {
    const owner = isOwned(item.package) ? '' : ' Contribution';
    const chromeStore = item.chromeStoreId
        ? `[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Install-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/${item.chromeStoreId})`
        : '';
    return `| [**${item.title}**](https://github.com/${item.package})${owner} | ![Release](https://img.shields.io/github/v/release/${item.package}?style=flat-square) | ${chromeStore} | ![Stars](https://img.shields.io/github/stars/${item.package}?style=flat-square) |\n`;
}

function generateReleaseOnlyRow(item) {
    const owner = isOwned(item.package) ? '' : ' Contribution';
    return `| [**${item.title}**](https://github.com/${item.package})${owner} | ![Release](https://img.shields.io/github/v/release/${item.package}?style=flat-square) | ![Stars](https://img.shields.io/github/stars/${item.package}?style=flat-square) |\n`;
}

function generatePythonCliRow(item) {
    const owner = isOwned(item.package) ? '' : ' Contribution';
    return `| [**${item.title}**](https://github.com/${item.package})${owner} | ![Version](https://img.shields.io/pypi/v/${item.pypi}.svg?style=flat-square) | ![Downloads](https://img.shields.io/pypi/dm/${item.pypi}.svg?style=flat-square) | ![Stars](https://img.shields.io/github/stars/${item.package}?style=flat-square) |\n`;
}

// Go CLIs ship binaries on GitHub Releases: release, release-asset downloads and stars.
function generateGoCliRow(item) {
    const owner = isOwned(item.package) ? '' : ' Contribution';
    return `| [**${item.title}**](https://github.com/${item.package})${owner} | ![Release](https://img.shields.io/github/v/release/${item.package}?style=flat-square) | ![Downloads](https://img.shields.io/github/downloads/${item.package}/total?style=flat-square) | ![Stars](https://img.shields.io/github/stars/${item.package}?style=flat-square) |\n`;
}

const byPackage = (a, b) => a.package.localeCompare(b.package);
const byRepoName = (a, b) => a.package.split('/').pop().localeCompare(b.package.split('/').pop());
const sorted = (arr) => arr.slice().sort(byPackage);

// Display order + labels for the `category` field on laravel / filament.plugins entries.
// An entry with a missing or unknown category lands in "Other".
const CATEGORIES = {
    analytics: '📊 Analytics & Tracking',
    marketing: '📣 Marketing, CRM & Email',
    'ads-seo': '🎯 Ads, SEO & Reviews',
    privacy: '🛡️ Privacy & Consent',
    lgpd: '🇧🇷 Privacy — LGPD (Brazil)',
    gdpr: '🇪🇺 Privacy — GDPR (EU)',
    ccpa: '🇺🇸 Privacy — CCPA (California)',
    'us-privacy': '🇺🇸 Privacy — US state laws',
    quebec: '⚜️ Privacy — Quebec Law 25',
    brazil: '🇧🇷 Brazil',
    'auth-security': '🔐 Auth, SSO & Security',
    commerce: '💳 Payments, Commerce & Affiliates',
    support: '💬 Support & Help Desk',
    content: '📝 Content & Localization',
    integrations: '🔗 Integrations & Automation',
    infra: '⚙️ Infrastructure, Queues & Logging',
    ui: '🎨 UI, Fields & Themes',
    devtools: '🧰 Developer Tools & Utilities',
    other: '📦 Other',
};

function groupedTables(items, header, rowFn) {
    const groups = {};
    for (const item of sorted(items)) {
        const key = CATEGORIES[item.category] ? item.category : 'other';
        (groups[key] ??= []).push(item);
    }
    return Object.keys(CATEGORIES)
        .filter((key) => groups[key])
        .map((key) => `<details>\n<summary><b>${CATEGORIES[key]}</b> (${groups[key].length})</summary>\n\n${header}\n${groups[key].map(rowFn).join('').trim()}\n\n</details>`)
        .join('\n\n');
}

const filamentHeader = '| Plugin | Downloads | Stars | Compatibility |\n|:-------|:---------:|:-----:|:-------------:|';
const laravelHeader = '| Package | Latest Version | Downloads | Stars |\n|:--------|:-------------:|:---------:|:-----:|';

const startkitFeatured = sorted(plugins.startkit.featured).map(generateStartkitRow).join('');
const filamentPlugins = groupedTables(plugins.filament.plugins, filamentHeader, generateFilamentRow);
const filamentCollaborator = plugins.filament.collaborator.slice().sort(byRepoName).map(generateFilamentRow).join('');
const laravelList = groupedTables(plugins.laravel, laravelHeader, generateLaravelRow);
const laravelRustHeader = '| Crate | Release | Tests | Stars |\n|:------|:-------:|:-----:|:-----:|';
const laravelRustList = groupedTables(plugins.laravelRust, laravelRustHeader, generateLaravelRustRow);
const laravelGoHeader = '| Package | Release | Tests | Stars |\n|:--------|:-------:|:-----:|:-----:|';
const laravelGoList = groupedTables(plugins.laravelGo, laravelGoHeader, generateLaravelRustRow);
const laravelZeroList = sorted(plugins.laravelZero).map(generateStartkitRow).join('');
const cliList = sorted(plugins.cli).map(generateStartkitRow).join('');
const cliPythonList = sorted(plugins.cliPython).map(generatePythonCliRow).join('');
const cliGoList = sorted(plugins.cliGo).map(generateGoCliRow).join('');
const cakephpList = sorted(plugins.cakephp).map(generateCakephpRow).join('');
const jetbrainsList = sorted(plugins.jetbrains).map(generateJetbrainsRow).join('');
const vscodeList = sorted(plugins.vscode).map(generateVscodeRow).join('');
const browserExtensionsList = sorted(plugins.browserExtensions).map(generateBrowserExtensionRow).join('');
const obsidianPluginsList = sorted(plugins.obsidianPlugins).map(generateReleaseOnlyRow).join('');
const claudeCodePluginsList = sorted(plugins.claudeCodePlugins).map(generateReleaseOnlyRow).join('');

readme = readme.replace(/\[STARTKIT_FEATURED\]/g, startkitFeatured.trim());
for (const v of legacyVersions) {
    const rows = sorted(plugins.startkit.legacy[v]).map(generateStartkitRow).join('');
    readme = readme.replace(new RegExp(`\\[STARTKIT_LEGACY_${v.toUpperCase()}\\]`, 'g'), rows.trim());
}
readme = readme.replace(/\[FILAMENT_PLUGINS\]/g, filamentPlugins.trim());
readme = readme.replace(/\[FILAMENT_COLLABORATOR\]/g, filamentCollaborator.trim());
readme = readme.replace(/\[LARAVEL\]/g, laravelList.trim());
readme = readme.replace(/\[LARAVEL_RUST\]/g, laravelRustList.trim());
readme = readme.replace(/\[LARAVEL_GO\]/g, laravelGoList.trim());
readme = readme.replace(/\[LARAVEL_ZERO\]/g, laravelZeroList.trim());
readme = readme.replace(/\[CLI\]/g, cliList.trim());
readme = readme.replace(/\[CLI_PYTHON\]/g, cliPythonList.trim());
readme = readme.replace(/\[CLI_GO\]/g, cliGoList.trim());
readme = readme.replace(/\[CAKEPHP\]/g, cakephpList.trim());
readme = readme.replace(/\[JETBRAINS\]/g, jetbrainsList.trim());
readme = readme.replace(/\[VSCODE\]/g, vscodeList.trim());
readme = readme.replace(/\[BROWSER_EXTENSIONS\]/g, browserExtensionsList.trim());
readme = readme.replace(/\[OBSIDIAN_PLUGINS\]/g, obsidianPluginsList.trim());
readme = readme.replace(/\[CLAUDE_CODE_PLUGINS\]/g, claudeCodePluginsList.trim());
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
agents += agentsSection('CakePHP Packages', plugins.cakephp, byRepoPath);
agents += agentsSection('JetBrains Plugins', plugins.jetbrains, byPackagePath);
agents += agentsSection('VS Code Extensions', plugins.vscode, byPackagePath);
agents += agentsSection('Browser Extensions', plugins.browserExtensions, byPackagePath);
agents += agentsSection('Obsidian Plugins', plugins.obsidianPlugins, byPackagePath);
agents += agentsSection('Claude Code Plugins', plugins.claudeCodePlugins, byPackagePath);

fs.writeFileSync('AGENTS.md', agents.trimEnd() + '\n');
console.log('AGENTS.md has been updated successfully');
