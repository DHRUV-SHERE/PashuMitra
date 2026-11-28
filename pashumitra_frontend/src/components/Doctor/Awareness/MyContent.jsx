import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Heart, MessageCircle, Eye, Download, Users, Pencil, Trash2, FileText, Image as ImageIcon,
  LayoutDashboard, Newspaper, Target,
} from "lucide-react";
import { api } from "../../../config/api";
import { Panel, StatCard, DataTable, EmptyState, Skeleton } from "../../Dashboard";
import {
  Modal, ConfirmDialog, errMsg, fmtDate, getDoctorId, inputCls, btnPrimary, btnSecondary,
} from "../common";
import CampaignsTab from "./Campaign";

const SUBTABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "posts", label: "Posts", icon: Newspaper },
  { id: "docs", label: "Blogs & documents", icon: FileText },
  { id: "campaigns", label: "Campaigns", icon: Target },
];

const thCls = "px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500";
const tdCls = "px-4 py-3 align-middle";

function TableSkeleton() {
  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-5" aria-busy="true">
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

function TopList({ title, rows, metric }) {
  return (
    <Panel title={title}>
      {rows?.length ? (
        <ol className="divide-y divide-gray-100">
          {rows.map((r) => (
            <li key={r._id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="truncate text-gray-800">{r.title}</span>
              <span className="shrink-0 text-xs text-gray-500">{metric(r)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-gray-500">Nothing here yet.</p>
      )}
    </Panel>
  );
}

function Overview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = getDoctorId();
    if (!id) {
      setLoading(false);
      return;
    }
    api
      .get(`/api/dashboard/doctor/${id}/engagement`)
      .then((r) => setData(r.data))
      .catch((e) => setError(errMsg(e, "Could not load engagement.")))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <TableSkeleton />;
  if (error) return <p role="alert" className="text-sm text-red-600">{error}</p>;
  if (!data) return <EmptyState icon={LayoutDashboard} title="No data yet" description="Publish content to see engagement." />;
  const t = data.totals || {};
  const top = data.top || {};

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Heart} tone="red" label="Likes" value={t.likes ?? 0} hint={`${t.posts ?? 0} posts`} />
        <StatCard icon={MessageCircle} tone="blue" label="Comments" value={t.comments ?? 0} />
        <StatCard icon={Eye} tone="green" label="Document views" value={t.views ?? 0} hint={`${t.docs ?? 0} documents`} />
        <StatCard icon={Download} tone="amber" label="Downloads" value={t.downloads ?? 0} />
        <StatCard icon={Users} tone="blue" label="Registrations" value={t.registrations ?? 0} hint={`${t.campaigns ?? 0} campaigns`} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <TopList title="Top posts" rows={top.posts} metric={(r) => `${r.likesCount} likes, ${r.commentsCount} comments`} />
        <TopList title="Top documents" rows={top.docs} metric={(r) => `${r.views} views, ${r.downloads} downloads`} />
        <TopList title="Top campaigns" rows={top.campaigns} metric={(r) => `${r.registrations} registered`} />
      </div>
    </div>
  );
}

function CommentsModal({ post, onClose, onDeleted }) {
  const [busyId, setBusyId] = useState(null);
  const remove = async (c) => {
    setBusyId(c._id);
    try {
      await api.delete(`/api/posts/${post._id}/comment/${c._id}`);
      onDeleted(post._id, c._id);
      toast.success("Comment deleted");
    } catch (e) {
      toast.error(errMsg(e, "Could not delete comment"));
    } finally {
      setBusyId(null);
    }
  };
  return (
    <Modal title={`Comments on "${post.title}"`} onClose={onClose}>
      {post.comments?.length ? (
        <ul className="divide-y divide-gray-100">
          {post.comments.map((c) => (
            <li key={c._id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900">{c.userName}</p>
                <p className="break-words text-sm text-gray-700">{c.text}</p>
                <p className="mt-0.5 text-xs text-gray-500">{new Date(c.createdAt).toLocaleString()}</p>
              </div>
              <button
                type="button"
                onClick={() => remove(c)}
                disabled={busyId === c._id}
                aria-label={`Delete comment by ${c.userName}`}
                className="shrink-0 rounded p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-500">No comments yet.</p>
      )}
      {post.likes?.length > 0 && (
        <div className="mt-4 border-t border-gray-100 pt-3">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Liked by</p>
          <p className="text-sm text-gray-700">{post.likes.map((l) => l.name).join(", ")}</p>
        </div>
      )}
    </Modal>
  );
}

function Posts() {
  const [posts, setPosts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(null);
  const [commentsFor, setCommentsFor] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get("/api/posts/mine");
      setPosts(r.data || []);
      setTotal(Number(r.headers?.["x-total-count"]) || (r.data || []).length);
    } catch (e) {
      toast.error(errMsg(e, "Could not load your posts"));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/api/posts/${edit._id}`, {
        title: edit.title,
        description: edit.description,
        hashtags: edit.hashtags,
      });
      setPosts((p) =>
        p.map((x) =>
          x._id === edit._id
            ? { ...x, title: edit.title, description: edit.description, hashtags: edit.hashtags.split(",").map((h) => h.trim()).filter(Boolean) }
            : x
        )
      );
      toast.success("Post updated");
      setEdit(null);
    } catch (e) {
      toast.error(errMsg(e, "Update failed"));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setSaving(true);
    try {
      await api.delete(`/api/posts/${del._id}`);
      setPosts((p) => p.filter((x) => x._id !== del._id));
      toast.success("Post deleted");
      setDel(null);
    } catch (e) {
      toast.error(errMsg(e, "Delete failed"));
    } finally {
      setSaving(false);
    }
  };

  const onCommentDeleted = (postId, commentId) => {
    const upd = (p) =>
      p._id === postId
        ? { ...p, comments: p.comments.filter((c) => c._id !== commentId), commentsCount: Math.max(0, p.commentsCount - 1) }
        : p;
    setPosts((p) => p.map(upd));
    setCommentsFor((cur) => (cur ? upd(cur) : cur));
  };

  if (loading) return <TableSkeleton />;
  if (!posts.length)
    return <EmptyState icon={Newspaper} title="No posts yet" description="Use Create post to publish your first awareness post." />;

  return (
    <>
      <p className="mb-2 text-sm text-gray-600">{total} posts</p>
      <DataTable caption="My posts">
        <thead className="border-b border-gray-200 bg-gray-50">
          <tr>
            <th className={thCls}>Post</th>
            <th className={thCls}>Likes</th>
            <th className={thCls}>Comments</th>
            <th className={thCls}>Date</th>
            <th className={`${thCls} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {posts.map((p) => (
            <tr key={p._id}>
              <td className={tdCls}>
                <div className="flex items-center gap-3">
                  {p.images?.[0]?.url ? (
                    <img src={p.images[0].url} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
                      <ImageIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                  )}
                  <span className="max-w-xs truncate font-medium text-gray-900">{p.title}</span>
                </div>
              </td>
              <td className={tdCls}>{p.likesCount}</td>
              <td className={tdCls}>{p.commentsCount}</td>
              <td className={tdCls}>{fmtDate(p.createdAt)}</td>
              <td className={`${tdCls} text-right`}>
                <div className="inline-flex gap-1">
                  <button type="button" className={btnSecondary} onClick={() => setCommentsFor(p)}>
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> Comments
                  </button>
                  <button
                    type="button"
                    className={btnSecondary}
                    onClick={() => setEdit({ _id: p._id, title: p.title, description: p.description, hashtags: (p.hashtags || []).join(", ") })}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                  </button>
                  <button type="button" className={`${btnSecondary} text-red-700`} onClick={() => setDel(p)}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>

      {edit && (
        <Modal
          title="Edit post"
          onClose={() => setEdit(null)}
          footer={
            <>
              <button type="button" className={btnSecondary} onClick={() => setEdit(null)}>Cancel</button>
              <button type="button" className={btnPrimary} disabled={saving || !edit.title.trim() || !edit.description.trim()} onClick={save}>
                {saving ? "Saving..." : "Save"}
              </button>
            </>
          }
        >
          <div className="space-y-3">
            <label className="block text-sm text-gray-700">
              Title
              <input className={`${inputCls} mt-1`} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
            </label>
            <label className="block text-sm text-gray-700">
              Description
              <textarea rows={6} className={`${inputCls} mt-1`} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            </label>
            <label className="block text-sm text-gray-700">
              Hashtags (comma separated)
              <input className={`${inputCls} mt-1`} value={edit.hashtags} onChange={(e) => setEdit({ ...edit, hashtags: e.target.value })} />
            </label>
          </div>
        </Modal>
      )}
      {del && (
        <ConfirmDialog
          title="Delete post"
          message={`Delete "${del.title}"? Its likes and comments will be lost. This cannot be undone.`}
          busy={saving}
          onConfirm={confirmDelete}
          onCancel={() => setDel(null)}
        />
      )}
      {commentsFor && <CommentsModal post={commentsFor} onClose={() => setCommentsFor(null)} onDeleted={onCommentDeleted} />}
    </>
  );
}

function Docs() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(null);

  useEffect(() => {
    api
      .get("/api/docs/mine")
      .then((r) => setDocs(r.data || []))
      .catch((e) => toast.error(errMsg(e, "Could not load your documents")))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/api/docs/${edit._id}`, { title: edit.title, caption: edit.caption, blogContent: edit.blogContent });
      setDocs((d) => d.map((x) => (x._id === edit._id ? { ...x, title: edit.title, caption: edit.caption, blogContent: edit.blogContent } : x)));
      toast.success("Document updated");
      setEdit(null);
    } catch (e) {
      toast.error(errMsg(e, "Update failed"));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setSaving(true);
    try {
      await api.delete(`/api/docs/${del._id}`);
      setDocs((d) => d.filter((x) => x._id !== del._id));
      toast.success("Document deleted");
      setDel(null);
    } catch (e) {
      toast.error(errMsg(e, "Delete failed"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <TableSkeleton />;
  if (!docs.length)
    return <EmptyState icon={FileText} title="No documents yet" description="Use Upload docs to publish a blog or document." />;

  return (
    <>
      <DataTable caption="My blogs and documents">
        <thead className="border-b border-gray-200 bg-gray-50">
          <tr>
            <th className={thCls}>Title</th>
            <th className={thCls}>Type</th>
            <th className={thCls}>Views</th>
            <th className={thCls}>Downloads</th>
            <th className={thCls}>Date</th>
            <th className={`${thCls} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {docs.map((d) => (
            <tr key={d._id}>
              <td className={tdCls}><span className="block max-w-xs truncate font-medium text-gray-900">{d.title}</span></td>
              <td className={tdCls}>{d.file?.fileType || (d.blogContent ? "blog" : "-")}</td>
              <td className={tdCls}>{d.views}</td>
              <td className={tdCls}>{d.downloads}</td>
              <td className={tdCls}>{fmtDate(d.createdAt)}</td>
              <td className={`${tdCls} text-right`}>
                <div className="inline-flex gap-1">
                  <button
                    type="button"
                    className={btnSecondary}
                    onClick={() => setEdit({ _id: d._id, title: d.title || "", caption: d.caption || "", blogContent: d.blogContent || "" })}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                  </button>
                  <button type="button" className={`${btnSecondary} text-red-700`} onClick={() => setDel(d)}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      {edit && (
        <Modal
          title="Edit document"
          onClose={() => setEdit(null)}
          footer={
            <>
              <button type="button" className={btnSecondary} onClick={() => setEdit(null)}>Cancel</button>
              <button type="button" className={btnPrimary} disabled={saving || !edit.title.trim()} onClick={save}>
                {saving ? "Saving..." : "Save"}
              </button>
            </>
          }
        >
          <div className="space-y-3">
            <label className="block text-sm text-gray-700">
              Title
              <input className={`${inputCls} mt-1`} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
            </label>
            <label className="block text-sm text-gray-700">
              Caption
              <input className={`${inputCls} mt-1`} value={edit.caption} onChange={(e) => setEdit({ ...edit, caption: e.target.value })} />
            </label>
            <label className="block text-sm text-gray-700">
              Blog content
              <textarea rows={8} className={`${inputCls} mt-1`} value={edit.blogContent} onChange={(e) => setEdit({ ...edit, blogContent: e.target.value })} />
            </label>
          </div>
        </Modal>
      )}
      {del && (
        <ConfirmDialog
          title="Delete document"
          message={`Delete "${del.title}"? This cannot be undone.`}
          busy={saving}
          onConfirm={confirmDelete}
          onCancel={() => setDel(null)}
        />
      )}
    </>
  );
}

export default function MyContent() {
  const [tab, setTab] = useState("overview");
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="My content sections" className="inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-gray-100 p-1">
        {SUBTABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex min-h-[32px] items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              tab === t.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <t.icon className="h-4 w-4" aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </div>
      <div key={tab}>
        {tab === "overview" && <Overview />}
        {tab === "posts" && <Posts />}
        {tab === "docs" && <Docs />}
        {tab === "campaigns" && <CampaignsTab />}
      </div>
    </div>
  );
}
