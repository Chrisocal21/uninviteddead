/**
 * Shows Chris a picture while the work goes on: `node tools/show.mjs <picture> "<what you see>" ["who"]`.
 * It goes on the branch `pictures`, newest first, and nowhere else: https://github.com/Chrisocal21/uninviteddead/tree/pictures
 * Nothing in your own copy changes, no branch is switched, and that branch never goes live.
 * The repo is public: no room code, no real names, nothing of the story, in the picture or in the words.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const [picture, words, who = ''] = process.argv.slice(2), BRANCH = 'pictures', MOST = 60;
if (!picture || !words || !existsSync(picture)) { console.error('node tools/show.mjs <picture> "<what you see>" ["who"]'); process.exit(1); }
const kind = extname(picture).toLowerCase();
if (!['.jpg', '.jpeg', '.png', '.webp'].includes(kind) || statSync(picture).size > 1.5e6) { console.error('A jpg, png or webp of at most 1.5 MB'); process.exit(1); }

const dir = mkdtempSync(join(tmpdir(), 'show-')), env = { ...process.env, GIT_INDEX_FILE: join(dir, 'index'), GIT_AUTHOR_NAME: 'Chris', GIT_COMMITTER_NAME: 'Chris', GIT_AUTHOR_EMAIL: '127828203+Chrisocal21@users.noreply.github.com', GIT_COMMITTER_EMAIL: '127828203+Chrisocal21@users.noreply.github.com' };
const git = (args, input) => execFileSync('git', args, { env, input, encoding: 'utf8', maxBuffer: 1e8, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const quiet = (args) => { try { return git(args); } catch { return null; } };
const put = (path, text) => git(['update-index', '--add', '--cacheinfo', `100644,${git(['hash-object', '-w', '--stdin'], text)},${path}`]);
const now = new Date(), part = (o) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', ...o }).format(now);
const day = part({ month: 'short', day: 'numeric', year: 'numeric' }), time = part({ hour: 'numeric', minute: '2-digit' }).replace(/\s/g, ' ');
const slug = words.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '');

try {
  const blob = git(['hash-object', '-w', '--no-filters', picture]); let done = false;
  for (let go = 0; go < 6 && !done; go++) {
    const there = quiet(['fetch', '-q', 'origin', BRANCH]) !== null, tip = there ? git(['rev-parse', 'FETCH_HEAD']) : null;
    rmSync(env.GIT_INDEX_FILE, { force: true }); if (tip) git(['read-tree', tip]);
    const list = tip ? JSON.parse(quiet(['show', `${tip}:list.json`]) ?? '[]') : [], file = `${now.toISOString().slice(0, 19).replace(/[:T]/g, '-')}-${slug}${kind}`;
    git(['update-index', '--add', '--cacheinfo', `100644,${blob},${file}`]); list.unshift({ file, day, time, words, who });
    for (const old of list.splice(MOST)) git(['update-index', '--force-remove', old.file]);
    put('list.json', JSON.stringify(list, null, 1) + '\n');
    put('README.md', `# What is being built right now\n\nNewest first. Reload the page to see more. Nothing here is live yet.\n\n${list.map((p) => `## ${p.words}\n\n${p.day}, ${p.time}${p.who ? `, ${p.who}` : ''}\n\n![${p.words.replace(/[[\]]/g, '')}](${p.file})\n`).join('\n')}`);
    // without these two Vercel would build this branch, and that uses up the day's pushes
    const off = JSON.stringify({ git: { deploymentEnabled: false } }) + '\n'; put('vercel.json', off); put('game/vercel.json', off);
    const commit = git(['commit-tree', git(['write-tree']), ...(tip ? ['-p', tip] : []), '-m', `[claude] Picture: ${words}\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`]);
    done = quiet(['push', '-q', 'origin', `${commit}:refs/heads/${BRANCH}`]) !== null; // somebody else was quicker: take theirs and try again
    if (done) console.log(`Shown: ${words} (${commit.slice(0, 7)})`);
  }
  if (!done) { console.error('Could not push the picture'); process.exitCode = 1; }
} finally { rmSync(dir, { recursive: true, force: true }); }
