import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { blogApi } from "../api/blogApi";
import BlogContent from "../components/BlogContent";
import { useTranslation } from "react-i18next";
import { getLocale } from "../i18n";
import "./Blog.css";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function getCategoryName(category) {
  return typeof category === "string" ? category : category?.name;
}

function ArticleCover({ post, featured = false }) {
  const { t } = useTranslation();
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const coverImage = post.coverImage?.url && !imageUnavailable;

  return <div className={`blog-cover${featured ? " blog-cover--featured" : ""}`}>
    {coverImage
      ? <img src={post.coverImage.url} alt={post.coverImage.alt || post.title} onError={() => setImageUnavailable(true)} />
      : <div className="blog-cover-placeholder" aria-hidden="true">
        <BookOpen size={featured ? 34 : 27} strokeWidth={1.5} />
        <span>{t("ePriTracker Journal")}</span>
      </div>}
  </div>;
}

function PostMetadata({ post }) {
  useTranslation();
  const category = getCategoryName(post.category);
  const date = formatDate(post.publishedAt);

  if (!category && !date) return null;

  return <div className="blog-post-meta">
    {category && <span className="blog-category">{category}</span>}
    {date && <span className="blog-date"><CalendarDays size={14} aria-hidden="true" />{date}</span>}
  </div>;
}

function PostCard({ post }) {
  const { t } = useTranslation();
  return <Link to={`/blog/${post.slug}`} className="blog-post-card">
    <ArticleCover post={post} />
    <div className="blog-post-card-content">
      <PostMetadata post={post} />
      <h3>{post.title}</h3>
      {post.excerpt && <p>{post.excerpt}</p>}
      <span className="blog-card-link">{t("Read article")} <ArrowRight size={16} aria-hidden="true" /></span>
    </div>
  </Link>;
}

function LoadingCards() {
  const { t } = useTranslation();
  return <div className="blog-post-grid" role="status" aria-label={t("Loading articles…")}>
    {Array.from({ length: 3 }, (_, index) => <div className="blog-skeleton-card" key={index}>
      <div className="blog-skeleton-cover" />
      <div className="blog-skeleton-copy">
        <span />
        <span />
        <span />
      </div>
    </div>)}
  </div>;
}

export function BlogList() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setData(null);
    blogApi.list(page).then((result) => {
      if (active) setData(result);
    }).catch(() => {
      if (active) setError("Unable to load articles.");
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => { active = false; };
  }, [page, retryToken]);

  useEffect(() => {
    document.title = t("Technology blog | ePriTracker");
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    meta.content = t("Insights, guides and technology news from ePriTracker.");
  }, [t]);

  const posts = data?.items ?? [];
  const featuredPost = page === 1 ? posts[0] : null;
  const visiblePosts = featuredPost ? posts.slice(1) : posts;
  const hasMorePages = data && page * data.pageSize < data.total;

  return <div className="blog-page">
    <section className="blog-hero">
      <div className="blog-container blog-hero-layout">
        <div className="blog-hero-copy">
          <p className="blog-eyebrow blog-eyebrow--light"><Sparkles size={14} aria-hidden="true" /> {t("EPRITRACKER JOURNAL")}</p>
          <h1>{t("Technology,")}<br /><span>{t("made clearer.")}</span></h1>
          <p className="blog-hero-description">{t("Practical insights to help you explore products, understand prices and make better-informed choices.")}</p>
          <a className="blog-hero-link" href="#blog-articles">{t("Explore articles")} <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
        <div className="blog-hero-art" aria-hidden="true">
          <div className="blog-hero-orbit blog-hero-orbit--outer" />
          <div className="blog-hero-orbit blog-hero-orbit--inner" />
          <div className="blog-hero-art-card">
            <span className="blog-hero-art-kicker">{t("IDEAS, IN CONTEXT")}</span>
            <div className="blog-hero-art-lines"><i /><i /><i /><i /><i /></div>
            <div className="blog-hero-art-footer"><span>{t("TECHNOLOGY")}</span><span>01 — 04</span></div>
          </div>
          <span className="blog-hero-art-index">01</span>
        </div>
      </div>
    </section>

    <div className="blog-container blog-content-container" id="blog-articles">
      {featuredPost && <section className="blog-featured-section" aria-labelledby="blog-featured-title">
        <div className="blog-section-kicker">{t("LATEST ARTICLE")}</div>
        <Link to={`/blog/${featuredPost.slug}`} className="blog-featured-card">
          <ArticleCover post={featuredPost} featured />
          <div className="blog-featured-copy">
            <PostMetadata post={featuredPost} />
            <h2 id="blog-featured-title">{featuredPost.title}</h2>
            {featuredPost.excerpt && <p>{featuredPost.excerpt}</p>}
            <span className="blog-card-link">{t("Read article")} <ArrowRight size={17} aria-hidden="true" /></span>
          </div>
        </Link>
      </section>}

      <section className="blog-list-section" aria-labelledby="blog-list-title">
        <div className="blog-list-heading">
          <div>
            <p className="blog-eyebrow">{t("READ AND EXPLORE")}</p>
            <h2 id="blog-list-title">{t("Latest stories")}</h2>
          </div>
          {data && <span className="blog-result-count">{t("{{count}} articles", { count: data.total })}</span>}
        </div>

        {loading && <LoadingCards />}
        {!loading && error && <div className="blog-state blog-state--error" role="alert">
          <strong>{t("Could not load articles")}</strong>
          <p>{t(error)} {t("Please check your connection and try again.")}</p>
          <button type="button" className="blog-retry-button" onClick={() => setRetryToken((value) => value + 1)}>{t("Try again")} <ArrowRight size={15} aria-hidden="true" /></button>
        </div>}
        {!loading && !error && !posts.length && <div className="blog-state">
          <BookOpen size={28} strokeWidth={1.5} aria-hidden="true" />
          <strong>{t("No articles yet.")}</strong>
          <p>{t("New articles will appear here.")}</p>
        </div>}
        {!loading && !error && visiblePosts.length > 0 && <div className="blog-post-grid">
          {visiblePosts.map((post) => <PostCard key={post.id} post={post} />)}
        </div>}

        {!loading && !error && data && data.total > data.pageSize && <nav className="blog-pagination" aria-label={t("Article pagination")}>
          <button type="button" onClick={() => setPage((value) => value - 1)} disabled={page === 1}>
            <ChevronLeft size={17} aria-hidden="true" /> {t("Previous")}
          </button>
          <span>{t("Page {{page}}", { page })}</span>
          <button type="button" onClick={() => setPage((value) => value + 1)} disabled={!hasMorePages}>
            {t("Next")} <ChevronRight size={17} aria-hidden="true" />
          </button>
        </nav>}
      </section>
    </div>
  </div>;
}

export function BlogDetail() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setPost(null);
    setError("");
    blogApi.get(slug).then((result) => {
      if (!active) return;
      setPost(result);
      document.title = `${result.title} | ePriTracker`;
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "description";
        document.head.appendChild(meta);
      }
      meta.content = result.excerpt;
    }).catch((e) => {
      if (active) setError(e.response?.status === 404 ? "Article not found." : "Unable to load article.");
    });

    return () => {
      active = false;
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.content = "ePriTracker";
    };
  }, [slug]);

  return <div className="blog-page blog-detail-page">
    <div className="blog-container blog-detail-container">
      <Link to="/blog" className="blog-back-link"><ArrowLeft size={16} aria-hidden="true" /> {t("Technology blog")}</Link>
      {error
        ? <div className="blog-state blog-state--error" role="alert"><strong>{t(error)}</strong><Link to="/blog" className="blog-inline-link">{t("Back to blog")} <ArrowRight size={15} aria-hidden="true" /></Link></div>
        : post
          ? <BlogContent post={post} />
          : <p className="blog-detail-loading" role="status">{t("Loading article…")}</p>}
    </div>
  </div>;
}
