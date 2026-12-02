import { useCallback, useEffect, useRef, useState } from "react";
import { blogApi } from "../../api/blogApi";
import BlogContent from "../../components/BlogContent";
import { ArrowDown, ArrowUp, FileJson, FileText, FolderOpen, UploadCloud } from "lucide-react";
import { useTranslation } from "react-i18next";
import { confirmAdminAction } from "./dialog";

const button = "inline-flex items-center justify-center rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500";
const publishButton = "inline-flex items-center justify-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";
const secondaryButton = "inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500";
const inputClass = "rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 disabled:opacity-50";
const cardClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/40 sm:p-6";

function describeError(error, conflictMessage = "Slug or category already exists.") {
  const data = error.response?.data;
  if (data?.errors) {
    return Object.entries(data.errors)
      .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(", ") : messages}`)
      .join("\n");
  }
  if (error.response?.status === 409) return conflictMessage;
  return data?.message || data?.detail || data?.title || "Unable to complete this action. Please try again.";
}

function toDocument(post) {
  return { schemaVersion: 1, title: post.title, slug: post.slug, excerpt: post.excerpt,
    language: post.language, category: post.category.id, tags: post.tags,
    ...(post.coverImage ? { coverImage: post.coverImage } : {}), blocks: post.blocks };
}

export default function BlogPanel() {
  const { t } = useTranslation();
  const [posts, setPosts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [text, setText] = useState("");
  const [preview, setPreview] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const refresh = useCallback(async () => {
    const [list, cats] = await Promise.all([blogApi.adminList(page, status), blogApi.categories()]);
    setPosts(list); setCategories(cats);
  }, [page, status]);
  useEffect(() => { refresh().catch((e) => setError(describeError(e))); }, [refresh]);

  const run = async (action, conflictMessage) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError("");
    try { await action(); } catch (e) { setError(describeError(e, conflictMessage)); }
    finally { busyRef.current = false; setBusy(false); }
  };
  const createCategory = (event) => {
    event.preventDefault();
    const name = category.trim();
    if (!name) return;
    return run(async () => {
      await blogApi.createCategory(name);
      setCategory("");
      await refresh();
    }, "Category already exists.");
  };
  const changeText = (value) => { setText(value); setPreview(null); };
  const parse = () => {
    try { return JSON.parse(text); }
    catch { throw new Error(t("Invalid JSON.")); }
  };
  const readFile = async (file) => {
    if (!file || busyRef.current) return;
    setEditing(null); changeText(""); setError("");
    if (!file.name.toLowerCase().endsWith(".json")) { setError("Only .json files are supported."); return; }
    if (file.size > 1048576) { setError("File exceeds 1 MB."); return; }
    busyRef.current = true; setBusy(true);
    try {
      const contents = await file.text();
      JSON.parse(contents);
      changeText(contents);
    } catch { setError("Could not read the file or the JSON is invalid."); }
    finally { busyRef.current = false; setBusy(false); }
  };
  const validate = () => run(async () => {
    let doc;
    try { doc = parse(); } catch { setError("Invalid JSON."); return; }
    await blogApi.validate(doc);
    setPreview(doc);
  });
  const move = (index, direction) => {
    const next = index + direction;
    if (next < 0 || next >= preview.blocks.length) return;
    const blocks = [...preview.blocks];
    [blocks[index], blocks[next]] = [blocks[next], blocks[index]];
    const doc = { ...preview, blocks };
    setText(JSON.stringify(doc, null, 2)); setPreview(doc);
  };
  const save = () => run(async () => {
    if (!preview || !await confirmAdminAction({
      title: t(editing ? "Save changes" : "Save draft"),
      message: t(editing ? "Save changes to this article?" : "Save this article as a draft?"),
      confirmLabel: t(editing ? "Save changes" : "Save draft"),
    })) return;
    if (editing) await blogApi.update(editing.id, preview);
    else await blogApi.create(preview);
    setText(""); setPreview(null); setEditing(null); await refresh();
  });
  const publishEditing = () => run(async () => {
    if (!editing || !preview || !await confirmAdminAction({
      title: t("Save and publish"), message: t("Save changes and publish this article?"), confirmLabel: t("Save and publish"),
    })) return;
    await blogApi.update(editing.id, preview);
    await blogApi.publish(editing.id);
    setText(""); setPreview(null); setEditing(null); await refresh();
  });
  const edit = (id) => run(async () => {
    const post = await blogApi.adminGet(id);
    const doc = toDocument(post);
    setEditing(post); setText(JSON.stringify(doc, null, 2)); setPreview(doc);
  });
  const toggle = (post) => run(async () => {
    const publish = post.status === "draft";
    if (!await confirmAdminAction({
      title: t(publish ? "Publish article" : "Move to draft"),
      message: t(publish ? "Publish this article?" : "Move this article back to draft?"),
      confirmLabel: t(publish ? "Publish article" : "Move to draft"),
    })) return;
    if (publish) await blogApi.publish(post.id); else await blogApi.unpublish(post.id);
    await refresh();
  });

  return <section className="space-y-5">
    {error && <pre role="alert" className="whitespace-pre-wrap rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{t(error)}</pre>}
    <div className={cardClass}>
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700"><FolderOpen size={19} aria-hidden="true" /></span>
        <div>
          <h3 className="text-base font-bold text-slate-900">{t("Categories")}</h3>
          <p className="mt-1 text-sm text-slate-500">{categories.length ? categories.map((c) => c.name).join(", ") : t("No categories yet; create one before importing.")}</p>
        </div>
      </div>
      <form className="mt-4 flex flex-wrap gap-2" onSubmit={createCategory}>
        <input type="text" aria-label={t("Category name")} placeholder={t("Category name")} className={`${inputClass} min-w-0 flex-1 sm:max-w-sm`} value={category} onChange={(e) => setCategory(e.target.value)} />
        <button type="submit" className={button} disabled={busy || !category.trim()}>{t("Create category")}</button>
      </form>
    </div>
    <div className={cardClass}>
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700"><FileJson size={19} aria-hidden="true" /></span>
        <div className="min-w-0">
          <h3 className="break-words text-base font-bold text-slate-900">{editing ? t("Editing: {{title}}", { title: editing.title }) : t("Import JSON")}</h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">{t("Choose or drop a .json file up to 1 MB. Images require HTTPS URLs; assetId is not supported.")}</p>
        </div>
      </div>
      <div className="mt-5 rounded-xl border border-dashed border-blue-200 bg-blue-50/40 p-4 sm:p-5" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); readFile(e.dataTransfer.files[0]); }}>
        <div className="flex flex-wrap items-center gap-3">
          <UploadCloud size={20} className="shrink-0 text-blue-700" aria-hidden="true" />
          <input type="file" aria-label={t("Choose JSON file")} disabled={busy} accept=".json,application/json" className="min-w-0 max-w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-sm file:font-semibold file:text-blue-800 disabled:opacity-50" onChange={(e) => { readFile(e.target.files[0]); e.target.value = ""; }} />
        </div>
      </div>
      <label className="mt-5 block text-sm font-semibold text-slate-700" htmlFor="blog-json">{t("Edit the title, slug, category and content in JSON")}</label>
      <textarea id="blog-json" className={`${inputClass} mt-2 w-full resize-y font-mono leading-relaxed`} rows={18} value={text} onChange={(e) => changeText(e.target.value)} disabled={busy} spellCheck={false} />
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={secondaryButton} disabled={busy || !text} onClick={validate}>{t("Validate and preview")}</button>
        <button type="button" className={button} disabled={busy || !preview} onClick={save}>{t(busy ? "Processing..." : editing ? "Save changes" : "Save draft")}</button>
        {editing?.status === "draft" && <button type="button" className={publishButton} disabled={busy || !preview} onClick={publishEditing}>{t("Save and publish")}</button>}
        {editing && <button type="button" className={secondaryButton} onClick={() => { setEditing(null); changeText(""); }}>{t("Cancel editing")}</button>}
      </div>
      {preview && <div className="mt-6 border-t border-slate-200 pt-5">
        <h4 className="mb-3 text-sm font-bold text-slate-900">{t("Preview — reorder blocks")}</h4>
        <ol className="mb-6 space-y-2">{preview.blocks.map((block, i) => <li key={i} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
          <span className="min-w-0 flex-1 break-words">blocks[{i}] — {block.type}</span>
          <button type="button" className={secondaryButton} disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={t("Move block {{index}} up", { index: i })}><ArrowUp size={18} aria-hidden="true" /></button>
          <button type="button" className={secondaryButton} disabled={busy || i === preview.blocks.length - 1} onClick={() => move(i, 1)} aria-label={t("Move block {{index}} down", { index: i })}><ArrowDown size={18} aria-hidden="true" /></button>
        </li>)}</ol>
        <BlogContent post={preview} />
      </div>}
    </div>
    <div className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700"><FileText size={19} aria-hidden="true" /></span>
          <h3 className="text-base font-bold text-slate-900">{t("Articles")}</h3>
        </div>
        <select aria-label={t("Filter by status")} className={inputClass} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">{t("All")}</option><option value="draft">{t("Draft")}</option><option value="published">{t("Published")}</option>
        </select>
      </div>
      <div className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
        {posts?.items.map((post) => <div key={post.id} className="flex flex-wrap items-center gap-3 py-4">
          <div className="min-w-0 flex-1 basis-48">
            <p className="break-words text-sm font-semibold text-slate-900">{post.title}</p>
            <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${post.status === "draft" ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700"}`}>{t(post.status === "draft" ? "Draft" : "Published")}</span>
          </div>
          <button type="button" className={secondaryButton} disabled={busy} onClick={() => edit(post.id)}>{t("Edit / preview")}</button>
          <button type="button" className={post.status === "draft" ? publishButton : secondaryButton} disabled={busy} onClick={() => toggle(post)}>{t(post.status === "draft" ? "Publish article" : "Move to draft")}</button>
        </div>)}
        {posts && !posts.items.length && <p className="py-6 text-sm text-slate-500">{t("No articles yet.")}</p>}
      </div>
      {posts && <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600"><button type="button" className={secondaryButton} disabled={page === 1} onClick={() => setPage(page - 1)}>{t("Previous")}</button><span>{t("Page {{page}}", { page })}</span><button type="button" className={secondaryButton} disabled={page * posts.pageSize >= posts.total} onClick={() => setPage(page + 1)}>{t("Next")}</button></div>}
    </div>
  </section>;
}
