import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

function load(path, dependencies = {}) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, URL, require: name => {
    assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency ${name}`);
    return dependencies[name];
  } });
  return exports;
}
const urls = load('../src/lib/site-url.ts');
const journal = load('../src/data/journal.ts');
test('canonical and social URLs share the production hostname and drop campaign parameters', () => {
  const { buildMetadata } = load('../src/lib/seo.ts', { '@/lib/site-url': urls });
  const metadata = buildMetadata({ title: 'Test', description: 'Test description', path: '/book/?utm_source=instagram#enquiry' });
  assert.equal(metadata.alternates.canonical, 'https://www.ahmedabadinktattoo.com/book');
  assert.equal(metadata.openGraph.url, metadata.alternates.canonical);
  assert.equal(metadata.twitter.images[0], `${urls.SITE_URL}/opengraph-image`);
});
test('structured-data serialization cannot close its script element', () => {
  const encoded = urls.jsonLd({ text: '</script><script>alert(1)</script>' });
  assert.ok(!encoded.includes('<'));
  assert.equal(JSON.parse(encoded).text, '</script><script>alert(1)</script>');
});
test('sitemap includes all published posts but excludes account pages and drafts', () => {
  const sitemap = load('../src/app/sitemap.ts', { '@/lib/site-url': urls, '@/data/journal': journal, '@/data/studio': { artists: [] } }).default();
  const entries = sitemap.map(item => item.url);
  assert.equal(new Set(entries).size, entries.length);
  for (const slug of Object.keys(journal.journalPosts)) assert.ok(entries.includes(`${urls.SITE_URL}/blog/${slug}`));
  for (const path of ['/admin', '/login', '/dashboard', '/blog/tattoo-cost-ahmedabad']) assert.ok(!entries.includes(`${urls.SITE_URL}${path}`));
});
test('five complete original drafts remain outside public routes', () => {
  const directory = new URL('../docs/blog-drafts/', import.meta.url);
  const files = readdirSync(directory).filter(name => /^\d{2}-.*\.md$/.test(name));
  assert.equal(files.length, 5);
  for (const file of files) {
    const body = readFileSync(new URL(file, directory), 'utf8');
    assert.ok(body.split(/\s+/).length >= 350, file);
    assert.ok(body.includes('owner approval required'));
    assert.ok(body.includes('](/book)'));
    assert.ok(body.includes('Meta description:'));
  }
});
test('built blog HTML contains crawlable metadata, breadcrumbs and article schema', () => {
  for (const slug of Object.keys(journal.journalPosts)) {
    const html = readFileSync(new URL(`../.next/server/app/blog/${slug}.html`, import.meta.url), 'utf8');
    assert.ok(html.includes(`rel="canonical" href="${urls.SITE_URL}/blog/${slug}"`));
    assert.ok(html.includes('content="article"'));
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
    const graph = schemas.find(schema => schema['@graph'])['@graph'];
    assert.equal(graph[0]['@type'], 'BlogPosting');
    assert.equal(graph[0].headline, journal.journalPosts[slug].title);
    assert.equal(graph[1]['@type'], 'BreadcrumbList');
    assert.ok(html.includes('aria-label="Related tattoo guides"'));
    assert.ok(html.includes('id="section-1"'));
  }
});
