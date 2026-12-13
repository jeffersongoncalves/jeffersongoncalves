/**
 * One awesome-* repo per plugins.json key. Run directly (`pnpm run build:awesome`) to
 * render dist/<repo>/README.md for every list; .github/workflows/update-awesome.yml
 * pushes each one to jeffersongoncalves/<repo>. update-readme.js requires LISTS for the
 * profile summary.
 *
 * Metrics come as plain text from stats.jeffersongoncalves.dev.br/api/repos (cached
 * hourly there), not per-row shields.io badges: ~2k badges on one page exceed what
 * shields.io + GitHub's image proxy will load.
 */

const fs = require('fs');
const path = require('path');

const STATS_URL = process.env.STATS_URL || 'https://stats.jeffersongoncalves.dev.br/api/repos';
const OWNER = 'jeffersongoncalves';

// Display order + labels for the `category` field on laravel / laravelRust / laravelGo /
// filament.plugins entries. A missing or unknown category lands in "Other".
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

let stats = { repos: {}, packagist: {} };

const gh = (item) => (item.repo || item.package).toLowerCase();
const compact = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const TESTS = { SUCCESS: '✅ passing', FAILURE: '❌ failing', ERROR: '❌ failing', PENDING: '⏳ running', EXPECTED: '⏳ running' };

// Columns: [header, cell(item)]. Only stats cells are text; the few marketplace/PyPI cells stay badges.
const col = {
    // " Contribution" marks packages owned by someone else (same rule as before the split).
    title: (label) => [label, (i) => `[**${i.title}**](https://github.com/${i.repo || i.package})${/^jefferson(simao)?goncalves\//.test(i.package) ? '' : ' Contribution'}`],
    version: (label = 'Version') => [label, (i) => (stats.repos[gh(i)]?.version ? `\`${stats.repos[gh(i)].version}\`` : '—')],
    downloads: ['Downloads', (i) => (stats.packagist[i.package.toLowerCase()] ? compact(stats.packagist[i.package.toLowerCase()].downloads) : '—')],
    stars: ['Stars', (i) => (stats.repos[gh(i)] ? `⭐ ${compact(stats.repos[gh(i)].stars)}` : '—')],
    tests: ['Tests', (i) => TESTS[stats.repos[gh(i)]?.tests] || '—'],
    compat: ['Filament', (i) => ['v3', 'v4', 'v5'].filter((v) => i[v]).join(' · ')],
    pypiDownloads: ['Downloads', (i) => `![Downloads](https://img.shields.io/pypi/dm/${i.pypi}.svg?style=flat-square)`],
    releaseDownloads: ['Downloads', (i) => `![Downloads](https://img.shields.io/github/downloads/${i.package}/total?style=flat-square)`],
    jetbrains: [
        ['Marketplace', (i) => (i.jetbrainsId ? `[![Marketplace](https://img.shields.io/badge/JetBrains-Marketplace-FE2857?style=flat-square&logo=jetbrains&logoColor=white)](https://plugins.jetbrains.com/plugin/${i.jetbrainsId})` : '')],
        ['Downloads', (i) => (i.jetbrainsId ? `![Downloads](https://img.shields.io/jetbrains/plugin/d/${i.jetbrainsId}.svg?style=flat-square)` : '')],
    ],
    vscode: [
        ['Marketplace', (i) => (i.vscodeId ? `[![Marketplace](https://img.shields.io/badge/VS%20Code-Marketplace-007ACC?style=flat-square&logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=${i.vscodeId})` : '')],
        ['Installs', (i) => (i.vscodeId ? `![Installs](https://vsmarketplacebadges.dev/installs/${i.vscodeId}.svg)` : '')],
    ],
    chrome: ['Chrome Web Store', (i) => (i.chromeStoreId ? `[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Install-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/${i.chromeStoreId})` : '')],
};

const packagistCols = (label) => [col.title(label), col.version(), col.downloads, col.stars];
const githubCols = (label) => [col.title(label), col.version('Release'), col.tests, col.stars];
const releaseCols = (label) => [col.title(label), col.version('Release'), col.stars];

const flat = (items) => [{ heading: null, items }];
// Archived repos left plugins.json (the site sync and profile counts read it); they stay
// listed here so old links to the awesome list still land on something. [title, repo, successor]
const archived = (rows) => rows.map(([title, repo, successor]) => ({ title, package: `${OWNER}/${repo}`, successor }));
const replacedBy = ['Replaced by', (i) => `[**${i.successor}**](https://github.com/${OWNER}/${i.successor})`];
function byCategory(items) {
    const groups = {};
    for (const item of items) (groups[CATEGORIES[item.category] ? item.category : 'other'] ??= []).push(item);
    return Object.keys(CATEGORIES).filter((k) => groups[k]).map((k) => ({ heading: CATEGORIES[k], items: groups[k] }));
}

const LISTS = [
    {
        key: 'startkit', repo: 'awesome-filakit', emoji: '🚀', title: 'Filakit Starter Kits',
        description: 'Ready-to-use starter kits built on **Filament + Laravel**, for Filament v3, v4 & v5.',
        sections: (p) => [
            { heading: 'Latest', items: p.startkit.featured },
            ...Object.keys(p.startkit.legacy).sort().reverse().map((v) => ({ heading: `Legacy ${v}`, items: p.startkit.legacy[v] })),
        ],
        columns: packagistCols('Project'),
    },
    {
        key: 'filament', repo: 'awesome-filament-plugins', emoji: '🔌', title: 'Filament Plugins',
        description: 'Plugins for the **Filament** admin panel, grouped by category.',
        sections: (p) => [...byCategory(p.filament.plugins), { heading: '🤝 Maintained as collaborator', items: p.filament.collaborator }],
        columns: [...packagistCols('Plugin'), col.compat],
    },
    {
        key: 'laravel', repo: 'awesome-laravel-packages', emoji: '📦', title: 'Laravel Packages',
        description: 'Reusable packages for the **Laravel** framework, grouped by category.',
        sections: (p) => byCategory(p.laravel), columns: packagistCols('Package'),
    },
    {
        key: 'laravelRust', repo: 'awesome-laravel-rust', emoji: '🦀', title: 'Laravel for Rust Crates',
        description: 'Ports of Laravel packages to **[Laravel for Rust](https://laravel.com/rust)** (beta), grouped by category.',
        sections: (p) => byCategory(p.laravelRust), columns: githubCols('Crate'),
    },
    {
        key: 'laravelGo', repo: 'awesome-laravel-go', emoji: '🐹', title: 'Laravel for Go Packages',
        description: 'Ports of Laravel packages to **[Laravel for Go](https://laravel.com/go)** (beta), grouped by category.',
        sections: (p) => byCategory(p.laravelGo), columns: githubCols('Package'),
    },
    {
        key: 'laravelZero', repo: 'awesome-laravel-zero', emoji: '⚡', title: 'Laravel Zero Packages',
        description: 'Packages and components for the **Laravel Zero** micro-framework.',
        sections: (p) => flat(p.laravelZero), columns: packagistCols('Package'),
    },
    {
        key: 'cli', repo: 'awesome-php-cli', emoji: '💻', title: 'PHP CLI Projects',
        description: 'Command-line tools built with **Laravel Zero** for everyday development workflows.',
        sections: (p) => flat(p.cli), columns: packagistCols('Project'),
        archived: archived([
            ['Banners CLI', 'banners-cli', 'banners-rust'],
            ['BB CLI', 'bb-cli', 'bb-rust'],
            ['Context7 CLI', 'context7-cli', 'context7-rust'],
            ['DB CLI', 'db-cli', 'db-rust'],
            ['Deps CLI', 'deps-cli', 'deps-rust'],
            ['Filakit CLI', 'filakit-cli', 'filakit-rust'],
            ['Filament Plugin CLI', 'filament-plugin-cli', 'filament-plugin-rust'],
            ['Git Worktree CLI', 'git-worktree-cli', 'git-worktree-rust'],
            ['Jira CLI', 'jira-cli', 'jira-rust'],
            ['Jq CLI', 'jq-cli', 'jq-rust'],
            ['KV CLI', 'kv-cli', 'kv-rust'],
            ['Laravel Package CLI', 'laravel-package-cli', 'laravel-package-rust'],
            ['Laravel Zero CLI', 'laravel-zero-cli', 'laravel-zero-cli-rust'],
            ['Obsidian Notes CLI', 'obsidian-notes-cli', 'obsidian-notes-rust'],
            ['Packagist CLI', 'packagist-cli', 'packagist-rust'],
            ['Peek CLI', 'peek-cli', 'peek-rust'],
            ['Plump CLI', 'plump-cli', 'plump-rust'],
            ['Repos CLI', 'repos-cli', 'repos-rust'],
            ['Screentest CLI', 'screentest-cli', 'screentest-rust'],
            ['Secure Lock CLI', 'secure-lock-cli', 'secure-lock-rust'],
        ]),
    },
    {
        key: 'cliPython', repo: 'awesome-python-cli', emoji: '🐍', title: 'Python CLI Projects',
        description: 'Command-line tools built in **Python**, published on PyPI.',
        sections: (p) => flat(p.cliPython), columns: [col.title('Project'), col.version('Release'), col.pypiDownloads, col.stars],
        archived: archived([
            ['Pypdf Merge CLI', 'pypdf-merge-cli', 'pdf-merge-rust'],
            ['Svg2Png CLI', 'svg2png-cli', 'svg2png-rust'],
        ]),
    },
    {
        key: 'cliGo', repo: 'awesome-go-cli', emoji: '🐹', title: 'Go CLI Projects',
        description: 'Command-line tools, desktop apps and server agents built in **Go**, shipped as binaries on GitHub Releases.',
        sections: (p) => flat(p.cliGo), columns: [col.title('Project'), col.version('Release'), col.releaseDownloads, col.stars],
    },
    {
        key: 'cliRust', repo: 'awesome-rust-cli', emoji: '🦀', title: 'Rust CLI Projects',
        description: 'Command-line tools built in **Rust**, shipped as native binaries on GitHub Releases.',
        sections: (p) => flat(p.cliRust), columns: [col.title('Project'), col.version('Release'), col.releaseDownloads, col.stars],
    },
    {
        key: 'cakephp', repo: 'awesome-cakephp-plugins', emoji: '🍰', title: 'CakePHP Packages',
        description: 'Plugins and components for the **CakePHP** framework.',
        sections: (p) => flat(p.cakephp), columns: packagistCols('Package'),
    },
    {
        key: 'jetbrains', repo: 'awesome-jetbrains-plugins', emoji: '🧩', title: 'JetBrains Plugins',
        description: 'PhpStorm / IntelliJ plugins written in Kotlin.',
        sections: (p) => flat(p.jetbrains), columns: [col.title('Plugin'), col.version('Release'), ...col.jetbrains, col.stars],
    },
    {
        key: 'vscode', repo: 'awesome-vscode-extensions', emoji: '🧩', title: 'VS Code Extensions',
        description: 'Visual Studio Code extensions.',
        sections: (p) => flat(p.vscode), columns: [col.title('Extension'), col.version('Release'), ...col.vscode, col.stars],
    },
    {
        key: 'browserExtensions', repo: 'awesome-browser-extensions', emoji: '🧭', title: 'Browser Extensions',
        description: 'Chrome extensions (Manifest V3).',
        sections: (p) => flat(p.browserExtensions), columns: [col.title('Extension'), col.version('Release'), col.chrome, col.stars],
    },
    {
        key: 'obsidianPlugins', repo: 'awesome-obsidian-plugins', emoji: '🗒️', title: 'Obsidian Plugins',
        description: 'Plugins for the **Obsidian** note-taking app.',
        sections: (p) => flat(p.obsidianPlugins), columns: releaseCols('Plugin'),
    },
    {
        key: 'claudeCodePlugins', repo: 'awesome-claude-code-plugins', emoji: '🤖', title: 'Claude Code Plugins',
        description: 'Skills and commands that extend **Claude Code** workflows.',
        sections: (p) => flat(p.claudeCodePlugins), columns: releaseCols('Plugin'),
    },
];

const sorted = (items) => items.slice().sort((a, b) => a.package.localeCompare(b.package));
const count = (list, plugins) => list.sections(plugins).reduce((n, s) => n + s.items.length, 0);
// GitHub's heading anchor: lowercase, drop everything but letters/digits/space/-/_, spaces → '-'.
const anchor = (h) => h.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/ /g, '-');

function table(columns, items) {
    const head = `| ${columns.map(([h]) => h).join(' | ')} |\n|:--|${columns.slice(1).map(() => ':--:').join('|')}|`;
    return [head, ...sorted(items).map((i) => `| ${columns.map(([, cell]) => cell(i)).join(' | ')} |`)].join('\n');
}

function renderAwesome(list, plugins) {
    const sections = list.sections(plugins).filter((s) => s.items.length);
    const total = sections.reduce((n, s) => n + s.items.length, 0);
    const toc = sections.length > 1
        ? `## Contents\n\n${sections.map((s) => `- [${s.heading}](#${anchor(s.heading)}) (${s.items.length})`).join('\n')}\n\n`
        : '';
    // An emptied list (e.g. every Python CLI moved to Rust) still overwrites the old rows.
    const body = sections.length
        ? sections.map((s) => `${s.heading ? `## ${s.heading}\n\n` : ''}${table(list.columns, s.items)}`).join('\n\n')
        : `_No projects in this list right now. The tools that were here moved to [Awesome Rust CLI Projects](https://github.com/${OWNER}/awesome-rust-cli)._`;
    const old = list.archived || [];
    const archivedBlock = old.length
        ? `\n\n## 🗄️ Archived (${old.length})\n\nRead-only on GitHub, no longer maintained. Use the replacement instead.\n\n${table([col.title('Project'), replacedBy], old)}`
        : '';
    const updated = stats.updated_at ? stats.updated_at.slice(0, 10) : 'n/a';

    return `<!-- Generated by jeffersongoncalves/jeffersongoncalves (awesome.js) from plugins.json. Do not edit: changes are overwritten. -->

# ${list.emoji} Awesome ${list.title}

> ${list.description}

**${total}** open source projects by [Jefferson Gonçalves](https://github.com/${OWNER}). [Sponsor the work](https://github.com/sponsors/${OWNER}) 💜

${toc}${body}${archivedBlock}

---

<sub>Generated from [\`plugins.json\`](https://github.com/${OWNER}/${OWNER}/blob/master/plugins.json) — updated on every change and daily. Last refreshed ${updated}. See every list on [my profile](https://github.com/${OWNER}).</sub>
`;
}

async function main() {
    const plugins = JSON.parse(fs.readFileSync(path.join(__dirname, 'plugins.json'), 'utf8'));

    // No stats = fail, so the workflow never pushes lists full of "—".
    const res = await fetch(STATS_URL, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`GET ${STATS_URL} → HTTP ${res.status}`);
    stats = await res.json();

    for (const list of LISTS) {
        const dir = path.join(__dirname, 'dist', list.repo);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'README.md'), renderAwesome(list, plugins));
        console.log(`dist/${list.repo}/README.md (${count(list, plugins)} items)`);
    }
}

module.exports = { LISTS, OWNER, count, main };

if (require.main === module) {
    main().catch((e) => {
        console.error(e.message);
        process.exit(1);
    });
}
