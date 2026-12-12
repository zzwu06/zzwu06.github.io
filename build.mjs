import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir,copyFile,cp} from 'node:fs/promises';
import {existsSync} from 'node:fs';
const c=JSON.parse(await readFile('content.json','utf8'));
const e=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const safe=u=>/^(https?:|mailto:)/i.test(u)||/^(?!\/\/)[\w./-]+$/.test(u);
const links=o=>Object.entries(o).filter(([,url])=>url&&safe(url)).map(([label,url])=>url&&safe(url)?`<a href="${e(url)}">${e(label)}</a>`:`<span class="unconfigured">${e(label)}</span>`).join('');
const styleVersion = createHash('sha256').update(await readFile('style.css')).digest('hex').slice(0,12);
const head=(title,css='style.css',extraHead='')=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${e(c.name)} — research, publications, and an interactive notebook.">${extraHead}<title>${e(title)}</title><link rel="stylesheet" href="${css}?v=${styleVersion}"></head>`;
const footer=`<footer class="foot"><p>${e(c.name)}</p><a href="#top">Back to top</a></footer>`;
await mkdir('dist/research-book',{recursive:true});
await mkdir('dist/notebook',{recursive:true});
await writeFile('dist/research-book/index.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Notebook</title>
<meta http-equiv="refresh" content="0; url=../notebook/"></head>
<body><a href="../notebook/">Notebook</a></body></html>`);
const portrait=c.photo&&safe(c.photo)?`<img class="portrait" src="${e(c.photo)}" alt="${e(c.name)}" width="935" height="924">`:`<div class="portrait portrait-empty" aria-hidden="true"></div>`;
function newsItem({text, date, url, linkText}) {
  let body = e(text);
  if (linkText && text.includes(linkText) && url && safe(url)) {
    const i = text.indexOf(linkText);
    body = e(text.slice(0, i)) + `<a href="${e(url)}">${e(linkText)}</a>` + e(text.slice(i + linkText.length));
  } else if (url && safe(url)) {
    body += ` <a href="${e(url)}">Read more</a>`;
  }
  return `<li>${body} <span class="date">(${e(date)})</span></li>`;
}
const newsList = entries => `<ul class="news">${entries.map(newsItem).join('\n')}</ul>`;
const recentNewsCount = 4;
await writeFile('dist/index.html',`${head(c.name,'style.css','<meta name="google-site-verification" content="4lVuXnudgCcTraSQdpFrQEYGQvPFJTneaw7AqiUvilU" />')}
<body id="top">
<a class="skip" href="#about">Skip to content</a>
<div class="page">
  <header class="profile">
    ${portrait}
    <h1>${e(c.name)}${c.nativeName ? ` <span class="native" lang="zh">${e(c.nativeName)}</span>` : ''}</h1>
    <nav class="navigation" aria-label="Main navigation">
      <a href="#about">About</a><a href="#news">News</a><a href="#research">Research</a><a href="notebook/">Notebook</a><a href="#contact">Contact</a>
    </nav>
  </header>
  <main id="about">
    <div class="about">${c.about.map(p=>`<p>${e(p)}</p>`).join('')}</div>
    <div class="social">${links(c.links)}</div>
    <section id="news">
      <h2>News</h2>
      ${newsList(c.news.slice(0, recentNewsCount))}
      ${c.news.length > recentNewsCount ? `<details><summary>Earlier news</summary>${newsList(c.news.slice(recentNewsCount))}</details>` : ''}
    </section>
    <section id="research"><h2>Research</h2>
      ${c.publications.map(p=>`
      <article class="research-paper">
        <figure><a href="${e(p.links.Paper)}" aria-label="Read ${e(p.title)}"><img src="${e(p.image)}" alt="${e(p.imageAlt)}" loading="lazy"></a></figure>
        <div class="paper-copy">
          <h3><a href="${e(p.links.Paper)}">${e(p.title)}</a></h3>
          <p class="authors">${e(p.authors).replaceAll(e(c.name),`<strong>${e(c.name)}</strong>`)}</p>
          <p class="venue"><em>${e(p.venue)}</em> <a href="${e(p.links.Paper)}">[Paper]</a></p>
          <p class="paper-summary">${e(p.summary)}</p>
        </div>
      </article>`).join('')}
    </section>
    <section id="research-book"><h2>Notebook</h2><p>I am often interested in a wide range of topics beyond my own research, and I enjoy reading books and sometimes learning mathematics and physics online. I find visualizations and interactive demonstrations especially helpful for understanding new ideas, so I use this notebook to support my own learning. Additionally, when I first started learning computational neuroscience, I often felt confused about how mathematics and models could help address neuroscience questions. I therefore hope to share my notebooks with the community, especially with students who are just starting out, so we can learn together.</p><p>Suggestions are always welcome!</p>
      <ul class="notes">${c.notebooks.map(n=>`<li><a href="${e(n.url)}">${e(n.title)}</a></li>`).join('')}</ul>
      <a href="notebook/">Explore all notebooks and reading series &rarr;</a>
    </section>
    <section id="contact"><h2>Contact</h2>
      <div class="contact-emails">${[c.contact.email,c.contact.personalEmail].filter(Boolean).map(email=>`<a href="mailto:${e(email)}">${e(email)}</a>`).join('')}</div>
    </section>
  </main>
  ${footer}
</div>
</body></html>`);
const topics = new Map(Object.entries(c.notebookTopics).map(([id, title]) => [id, {title, items: []}]));
for (const {topic, title, url} of c.notebooks) {
  if (!topics.has(topic)) throw new Error('Unknown notebook topic for ' + title);
  if (!url || !safe(url)) throw new Error('Invalid notebook link for ' + title);
  topics.get(topic).items.push(`<li><a href="${e(url)}">${e(title)}</a></li>`);
}
const topicCatalog = [...topics].map(([id, {title, items}]) => `
      <section class="notebook-group" aria-labelledby="${e(id)}-title">
        <h2 id="${e(id)}-title">${e(title)}</h2>
        ${items.length ? `<ul class="notebook-list">${items.join('\n          ')}</ul>` : '<p class="notebook-subtitle">No notes yet.</p>'}
      </section>`).join('');

const seriesCatalog = c.readingSeries.map(({slug, title, subtitle}) => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid reading series slug');
  const description = subtitle ? `<p class="notebook-subtitle">${e(subtitle)}</p>` : '';
  return `<li><a href="${e(slug)}/">${e(title)}</a>${description}</li>`;
}).join('\n          ');

await writeFile('dist/notebook/index.html', `${head('Notebook — ' + c.name, '../style.css')}
<body>
  <a class="skip" href="#book">Skip to content</a>
  <div class="page">
    <header class="book-header"><a href="../">Homepage</a></header>
    <main class="book-main" id="book">
      <div class="book-intro"><h1>Notebook</h1></div>${topicCatalog}
      <section class="notebook-group" aria-labelledby="series-title">
        <h2 id="series-title">Reading Series</h2>
        <ul class="notebook-list">${seriesCatalog}</ul>
      </section>
    </main>
  </div>
</body></html>`);
for (const { slug, title, chapters } of c.readingSeries) {
  const directory = 'dist/notebook/' + slug;
  await mkdir(directory, {recursive: true});
  const chapterCatalog = chapters.map(({ slug, number, title }) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid chapter slug');
    return '<li><a href="' + e(slug) + '/">Chapter ' + e(number) + '</a><p class="notebook-subtitle">' + e(title) + '</p></li>';
  }).join('\n');
  await writeFile(directory + '/index.html', `${head(title + ' — ' + c.name, '../../style.css')}
<body>
  <a class="skip" href="#book">Skip to content</a>
  <div class="page">
    <nav class="book-header" aria-label="Series navigation"><a href="../../">Homepage</a><a href="../">Notebook</a></nav>
    <main class="book-main" id="book">
      <div class="book-intro"><h1>${e(title)}</h1></div>
      <section class="notebook-group" aria-labelledby="chapters-title">
        <h2 id="chapters-title">Contents</h2>
        <ul class="notebook-list">${chapterCatalog}</ul>
      </section>
    </main>
  </div>
</body></html>`);
  for (const chapter of chapters) {
    const chapterDir = directory + '/' + chapter.slug;
    await cp('notes/' + slug + '/' + chapter.slug, chapterDir, {recursive: true});
    // Chapter HTML is copied directly, so it bypasses the shared head template.
    const file = chapterDir + '/index.html';
    const html = await readFile(file, 'utf8');
    const updated = html.replaceAll('href="../../../style.css"', `href="../../../style.css?v=${styleVersion}"`);
    await writeFile(file, updated);
  }
}

await copyFile('style.css','dist/style.css');
if(existsSync('assets')) await cp('assets','dist/assets',{recursive:true});
console.log('Built homepage, Notebook directory, and reading series.');
