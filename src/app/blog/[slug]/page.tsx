import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { journalPosts, type JournalSlug } from "@/data/journal";
import { buildMetadata } from "@/lib/seo";
import { absoluteUrl, jsonLd } from "@/lib/site-url";
import "../journal.css";

function getPost(slug: string) {
  return Object.hasOwn(journalPosts, slug) ? journalPosts[slug as JournalSlug] : undefined;
}

export function generateStaticParams() { return Object.keys(journalPosts).map((slug) => ({ slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const metadata = buildMetadata({ title: post.title, description: post.description, path: `/blog/${slug}` });
  return { ...metadata, openGraph: { ...metadata.openGraph, type: "article", authors: [absoluteUrl("/about")] } };
}

export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const related = Object.entries(journalPosts).filter(([key]) => key !== slug).slice(0, 3);
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BlogPosting", "@id": absoluteUrl(`/blog/${slug}#article`), headline: post.title, description: post.description,
        mainEntityOfPage: absoluteUrl(`/blog/${slug}`), inLanguage: "en-IN",
        author: { "@type": "Organization", name: "Ahmedabad Ink Tattoo", url: absoluteUrl("/about") },
        publisher: { "@id": absoluteUrl("/#studio") }, image: absoluteUrl("/opengraph-image") },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Journal", item: absoluteUrl("/blog") },
        { "@type": "ListItem", position: 3, name: post.title, item: absoluteUrl(`/blog/${slug}`) },
      ] },
    ],
  };
  return <article className="inner-page article-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
    <header className="page-hero"><nav aria-label="Breadcrumb" className="journal-breadcrumb"><Link href="/">Home</Link><span aria-hidden="true"> / </span><Link href="/blog">Journal</Link><span aria-hidden="true"> / </span><span aria-current="page">{post.tag}</span></nav><p className="eyebrow gold-text">{post.tag} guide</p><h1>{post.title}</h1><p>{post.description}</p><p>By <Link href="/about">Ahmedabad Ink Tattoo</Link> · Nikol, Ahmedabad</p></header>
    <div className="article-body section">
      <nav aria-label="In this article" className="journal-toc"><h2>In this guide</h2><ul>{post.sections.map(([title], index) => <li key={title}><a href={`#section-${index + 1}`}>{title}</a></li>)}</ul></nav>
      {post.sections.map(([title, text], index) => <section key={title} id={`section-${index + 1}`}><span>{String(index + 1).padStart(2, "0")}</span><div><h2>{title}</h2><p>{text}</p></div></section>)}
      <nav className="journal-related" aria-label="Related tattoo guides"><h2>Keep exploring</h2><ul>{related.map(([key, entry]) => <li key={key}><Link href={`/blog/${key}`}>{entry.title}</Link></li>)}<li><Link href="/portfolio">Explore our tattoo portfolio</Link></li><li><Link href="/artists">Meet our artists</Link></li></ul></nav>
      <aside><h2>Have an idea in mind?</h2><Link href="/book" className="button gold">Request a consultation</Link></aside>
    </div>
  </article>;
}
