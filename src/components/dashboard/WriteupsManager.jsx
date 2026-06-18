import { useState, useEffect } from "react";
import { Edit3, Plus, Trash2, CheckSquare } from "lucide-react";
import { apiRequest } from "../../utils/api";

export default function WriteupsManager({ currentUser }) {
  const [writeups, setWriteups] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingWriteup, setEditingWriteup] = useState(null);
  
  // Form states
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [eventName, setEventName] = useState("");
  const [author, setAuthor] = useState(currentUser?.name || "");
  const [coverImage, setCoverImage] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");

  const loadWriteups = async () => {
    setIsLoading(true);
    try {
      const res = await apiRequest("/api/writeups");
      setWriteups(res.writeups || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWriteups();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      title,
      slug,
      event_name: eventName,
      author,
      cover_image_url: coverImage,
      content_markdown: content,
      tags: tags.split(",").map(t => t.trim()).filter(Boolean),
      published_at: new Date().toISOString()
    };

    try {
      if (editingWriteup) {
        await apiRequest(`/api/writeups/${editingWriteup.slug}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/api/writeups", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }
      setEditingWriteup(null);
      resetForm();
      loadWriteups();
    } catch (err) {
      alert("Error saving writeup: " + err.message);
    }
  };

  const startEdit = (w) => {
    setEditingWriteup(w);
    setTitle(w.title);
    setSlug(w.slug);
    setEventName(w.event_name || "");
    setAuthor(w.author || "");
    setCoverImage(w.cover_image_url || "");
    setContent(w.content_markdown || "");
    setTags((w.tags || []).join(", "));
  };

  const resetForm = () => {
    setTitle("");
    setSlug("");
    setEventName("");
    setCoverImage("");
    setContent("");
    setTags("");
    setEditingWriteup(null);
  };

  return (
    <div className="flex flex-col gap-6 text-left w-full max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
          <Edit3 size={13} /> CTF Writeups Management
        </h3>
        {editingWriteup && (
          <button onClick={resetForm} className="text-xs text-blue-400 hover:text-blue-300">
            Cancel Edit
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <form onSubmit={handleSave} className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-4">
            <h4 className="text-md font-bold uppercase tracking-wider text-green-400">
              {editingWriteup ? "Edit Writeup" : "Publish Writeup"}
            </h4>
            
            <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Title *
              <input type="text" required value={title} onChange={e => {
                setTitle(e.target.value);
                if (!editingWriteup) {
                  setSlug((eventName ? eventName + "-" : "") + e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                }
              }} />
            </label>

            <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Event Name
              <input type="text" value={eventName} onChange={e => {
                setEventName(e.target.value);
                if (!editingWriteup) {
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") + "-" + title.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                }
              }} placeholder="e.g. FinalTrace 2025" />
            </label>

            <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Slug (URL) *
              <input type="text" required value={slug} onChange={e => setSlug(e.target.value)} disabled={!!editingWriteup} className="disabled:opacity-50" />
            </label>

            <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Author
              <input type="text" value={author} onChange={e => setAuthor(e.target.value)} />
            </label>

            <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Cover Image CDN URL
              <input type="url" placeholder="https://cdn.example.com/img.jpg" value={coverImage} onChange={e => setCoverImage(e.target.value)} />
            </label>

            <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Tags (comma separated)
              <input type="text" placeholder="pwn, web" value={tags} onChange={e => setTags(e.target.value)} />
            </label>

            <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Content (Markdown) *
              <textarea rows={8} required value={content} onChange={e => setContent(e.target.value)} className="font-mono text-xs"></textarea>
            </label>

            <button type="submit" className="primary mt-2 flex items-center justify-center gap-2">
              <CheckSquare size={14} /> {editingWriteup ? "Update Writeup" : "Publish Writeup"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden shadow-xl">
            {isLoading ? (
              <div className="p-8 text-center text-zinc-500 text-sm">Loading writeups...</div>
            ) : writeups.length === 0 ? (
              <div className="p-8 text-center text-zinc-600 text-sm">No writeups published.</div>
            ) : (
              <div className="max-h-[800px] overflow-y-auto">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead>
                    <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20 sticky top-0">
                      <th className="p-4">Title</th>
                      <th className="p-4">Event</th>
                      <th className="p-4">Author</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900">
                    {writeups.map(w => (
                      <tr key={w.id} className="hover:bg-zinc-900/10 transition-colors">
                        <td className="p-4 text-white font-bold">{w.title}</td>
                        <td className="p-4 text-zinc-400">{w.event_name}</td>
                        <td className="p-4 text-zinc-500">{w.author}</td>
                        <td className="p-4 text-right">
                          <button onClick={() => startEdit(w)} className="secondary py-1 px-2 text-[10px] min-height-auto">
                            <Edit3 size={10} /> Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
