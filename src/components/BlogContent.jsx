import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getLocale } from "../i18n";

function formatPublishedDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function BlogImage({ image, label }) {
  const { t } = useTranslation();
  const [state, setState] = useState("loading");
  return <figure className="blog-image my-5">
    {state === "loading" && <p role="status">{t("Loading image: {{label}}", { label })}</p>}
    {state === "error" && <p role="alert">{t("Could not load image: {{label}} ({{alt}})", { label, alt: image.alt })}</p>}
    {state !== "error" && <img src={image.url} alt={image.alt} onLoad={() => setState("loaded")}
      onError={() => setState("error")} className="blog-content-image max-w-full h-auto rounded-lg" />}
    {image.caption && <figcaption className="blog-image-caption text-sm text-slate-600 mt-2">{image.caption}</figcaption>}
  </figure>;
}

export default function BlogContent({ post }) {
  const { t } = useTranslation();
  return <article className="blog-content max-w-3xl mx-auto break-words">
    <header className="blog-article-header">
      {post.category && <p className="blog-article-category">{typeof post.category === "string" ? post.category : post.category.name}</p>}
      <h1 className="text-3xl font-bold mb-3">{post.title}</h1>
      {post.excerpt && <p className="blog-article-excerpt text-slate-600">{post.excerpt}</p>}
      {post.publishedAt && <p className="blog-article-date text-sm mt-2">{formatPublishedDate(post.publishedAt)}</p>}
    </header>
    {post.coverImage && <div className="blog-article-cover">
      <BlogImage key={post.coverImage.url} image={post.coverImage} label={t("Cover image")} />
    </div>}
    <div className="blog-content-body prose prose-slate prose-lg max-w-none text-slate-600 font-ggf leading-relaxed marker:text-orange-500">
    {post.blocks.map((block, index) => {
      switch (block.type) {
        case "heading": {
          const text = block.text.replace(/^\s*\d+(?:\.\d+)*[.)]?\s+/, "");
          return block.level === 2
            ? <h2 key={index}>{text}</h2>
            : <h3 key={index}>{text}</h3>;
        }
        case "paragraph": return <p className="whitespace-pre-wrap" key={index}>{block.text}</p>;
        case "image": return <BlogImage key={`${index}-${block.url}`} image={block} label={`blocks[${index}]`} />;
        case "list": {
          const List = block.style === "ordered" ? "ol" : "ul";
          return <List key={index}>{block.items.map((item, i) => <li key={i}>{item}</li>)}</List>;
        }
        case "quote": return <blockquote key={index}><p>{block.text}</p>{block.attribution && <cite>{block.attribution}</cite>}</blockquote>;
        case "code": return <pre key={index} className="bg-slate-900 text-white p-4 my-4 overflow-x-auto rounded"><code>{block.code}</code></pre>;
        default: return null;
      }
    })}
    </div>
  </article>;
}
