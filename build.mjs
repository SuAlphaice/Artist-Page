import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, parse } from 'node:path';

const root = new URL('./', import.meta.url);
const output = new URL('dist/', root);
const fromRoot = path => new URL(path, root);

async function readText(path) {
  try {
    return (await readFile(fromRoot(path), 'utf8')).trim();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return '';
  }
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function paragraphs(value) {
  return value ? value.split(/\r?\n\s*\r?\n/).map(line => '<p>' + escapeHtml(line) + '</p>').join('') : '';
}

function instagramPost(value) {
  const match = value.trim().match(/^https:\/\/(?:www\.)?instagram\.com\/(p|reel|tv)\/([\w-]+)\/?(?:\?[^#\s]*)?$/);
  return match ? 'https://www.instagram.com/' + match[1] + '/' + match[2] + '/' : '';
}

async function media(folder, formats) {
  const entries = await readdir(fromRoot(folder + '/'), { withFileTypes: true });
  const names = entries.filter(entry => entry.isFile() && formats.includes(extname(entry.name).toLowerCase()))
    .map(entry => entry.name).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

  return Promise.all(names.filter(name => name !== 'su-logo.png').map(async name => {
    const stem = parse(name).name;
    const label = await readText('text/' + encodeURIComponent(stem) + '.txt')
      || stem.replace(/^\d+[ _-]+/, '').replace(/[_-]+/g, ' ');
    return { source: './' + folder + '/' + encodeURIComponent(name), label: escapeHtml(label), name };
  }));
}

const tracks = await media('audio', ['.mp3', '.wav', '.ogg', '.m4a', '.flac']);
const visuals = await media('images', ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.mp4', '.webm']);
const instagram = 'https://www.instagram.com/na_tetchi/';
const postLinks = (await readText('text/instagram.txt')).split(/\r?\n/)
  .map(instagramPost).filter(Boolean);

const release = paragraphs(await readText('text/release.txt'));
const audioCards = tracks.map(({ source, label }) =>
  '<figure><figcaption>' + label + '</figcaption><audio controls preload="none" aria-label="' + label + '" src="' + source + '"></audio></figure>');
const visualCards = await Promise.all(visuals.map(async ({ source, label, name }) => {
  if (/\.(mp4|webm)$/i.test(name)) {
    return '<figure><video controls playsinline preload="none" aria-label="' + label + '" src="' + source + '"></video>'
      + '<figcaption>' + label + '</figcaption></figure>';
  }
  const link = instagramPost(await readText('text/' + encodeURIComponent(parse(name).name) + '.url'));
  if (!link) {
    return '<figure><img loading="lazy" src="' + source + '" alt="' + label + '"><figcaption>' + label + '</figcaption></figure>';
  }
  return '<a class="visual-link" href="' + link + '" aria-label="Watch ' + label + ' on Instagram">'
    + '<span class="visual-frame"><img loading="lazy" src="' + source + '" alt="">'
    + '<span class="play" aria-hidden="true">▶</span></span><span class="visual-title">' + label + '</span></a>';
}));
const embeds = [...new Set(postLinks)].map(link =>
  '<figure><iframe loading="lazy" src="' + link + 'embed/" title="Su on Instagram" allowfullscreen></iframe>'
  + '<figcaption><a href="' + link + '">Open on Instagram ↗</a></figcaption></figure>');

const grid = cards => cards.length ? '<div class="grid">' + cards.join('') + '</div>' : '';
const featuredVideos = embeds.length ? '<details class="featured-videos"><summary>Watch featured videos here</summary>'
  + grid(embeds) + '</details>' : '';
const about = await readText('text/about.txt');
const template = await readFile(fromRoot('index.html'), 'utf8');
const html = template
  .replace('<!-- MUSIC -->', () => release + grid(audioCards) || '<p>Follow Su for new releases.</p><a class="button" href="' + instagram + '">Follow on Instagram ↗</a>')
  .replace('<!-- VISUALS -->', () => grid(visualCards) + featuredVideos || '<a class="button" href="' + instagram + '">See Su on Instagram ↗</a>')
  .replace('<!-- ABOUT -->', () => paragraphs(about));

await mkdir(output, { recursive: true });
for (const folder of ['images', 'audio']) {
  await mkdir(new URL(folder + '/', output), { recursive: true });
}
const assets = ['style.css', 'images/su-logo.png',
  ...tracks.map(item => item.source), ...visuals.map(item => item.source)];
await Promise.all(assets.map(path => cp(fromRoot(path), new URL(path, output))));
await writeFile(new URL('index.html', output), html);
