import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../../utils/api";
import { Calendar, ShieldAlert, Plus, ArrowRight, Radio } from "lucide-react";
import Button from "../../components/Button";

export default function EventsProtocol() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState("catalog");
  const [newEvent, setNewEvent] = useState({
    slug: "",
    name: "",
    description: "",
    banner_url: "",
    logo_url: "",
    start_date: "",
    end_date: "",
    status: "active",
    is_public: false
  });

  async function loadEvents() {
    try {
      setLoading(true);
      const res = await apiRequest("/api/events");
      setEvents(res.events || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events catalog from gateway server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
  }, []);

  async function handleCreateEvent(e) {
    e.preventDefault();
    if (!newEvent.slug || !newEvent.name) return;

    // Sanitize slug
    const cleanSlug = newEvent.slug.toLowerCase().replace(/[^a-z0-9-]/g, "");

    try {
      await apiRequest("/api/events", {
        method: "POST",
        body: JSON.stringify({
          ...newEvent,
          slug: cleanSlug
        })
      });

      setShowModal(false);
      setNewEvent({
        slug: "",
        name: "",
        description: "",
        banner_url: "",
        logo_url: "",
        start_date: "",
        end_date: "",
        status: "active",
        is_public: false
      });
      loadEvents();
    } catch (err) {
      alert("Failed to bootstrap event suite: " + err.message);
    }
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-6xl mx-auto">
      {/* Header */}
      <header className="relative z-10 flex flex-col md:flex-row justify-between items-center mb-12 border-b border-zinc-900 pb-8 gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center font-bold text-lg text-green-400 border border-green-500/20 shadow-[0_0_15px_rgba(0,255,65,0.15)]">
            Ξ
          </div>
          <div>
            <h1 className="text-xl font-black font-zentry tracking-wider uppercase text-glow">Events Catalog</h1>
            <p className="text-[9px] uppercase text-zinc-500 font-mono tracking-widest">Operation desks registry</p>
          </div>
        </div>

        <button 
          onClick={() => setShowModal(true)}
          className="primary flex items-center gap-2 cursor-target py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 text-black border-none"
        >
          <Plus size={14} /> Add Event Desk
        </button>
      </header>

      {/* Main List */}
      <main className="relative z-10">
        {loading ? (
          <div className="flex justify-center py-24">
            <div className="w-10 h-10 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
          </div>
        ) : error ? (
          <div className="p-6 bg-red-950/20 border border-red-500/30 rounded-xl flex items-center gap-4 text-red-300">
            <ShieldAlert size={20} />
            <p className="font-mono text-xs">{error}</p>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-zinc-800 rounded-2xl">
            <p className="text-zinc-500 mb-4 font-mono text-xs">No active event desks registered in system database.</p>
            <button className="primary" onClick={() => setShowModal(true)}>
              Initialize First Desk
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map((event) => (
              <article key={event.slug} className="group relative overflow-hidden bg-zinc-950 border border-zinc-900 rounded-2xl hover:border-green-500/20 transition-all duration-300 flex flex-col h-full glow-effect">
                {/* Banner */}
                <div className="h-40 w-full relative overflow-hidden bg-zinc-900">
                  {event.banner_url ? (
                    <img 
                      src={event.banner_url} 
                      alt={event.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-tr from-zinc-950 to-zinc-900 flex items-center justify-center text-zinc-600 font-mono text-[10px]">
                      NO BANNER ASSET
                    </div>
                  )}
                  
                  {/* Status Badge */}
                  <span className={`absolute top-4 right-4 text-[9px] font-bold uppercase px-3 py-1 rounded-full border ${
                    event.status === "active" ? "bg-green-500/10 text-green-400 border-green-500/20" :
                    event.status === "completed" ? "bg-blue-500/10 text-blue-400 border-blue-500/20" :
                    "bg-zinc-500/10 text-zinc-400 border-zinc-500/20"
                  }`}>
                    {event.status}
                  </span>
                </div>

                {/* Content */}
                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    {event.logo_url && (
                      <img src={event.logo_url} alt="logo" className="w-6 h-6 rounded object-contain border border-zinc-800" />
                    )}
                    <h4 className="text-lg font-bold tracking-tight text-white group-hover:text-green-400 transition-colors">
                      {event.name}
                    </h4>
                  </div>

                  <p className="text-zinc-500 text-xs font-mono line-clamp-3 mb-6 flex-1">
                    {event.description || "No specific details cataloged for this event suite."}
                  </p>

                  {/* Dates */}
                  <div className="flex items-center gap-2 text-zinc-500 text-xs font-mono mb-6 border-t border-zinc-900 pt-4">
                    <Calendar size={13} />
                    <span>
                      {event.start_date ? new Date(event.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : "TBD"}
                      {event.end_date && ` - ${new Date(event.end_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`}
                    </span>
                  </div>

                  {/* Action link */}
                  <Link 
                    to={`/events/${event.slug}`} 
                    className="cursor-target w-full text-center py-2.5 rounded-xl bg-gradient-to-r from-green-500/10 to-emerald-500/5 hover:from-green-500 hover:to-emerald-600 border border-green-500/20 hover:border-transparent text-green-400 hover:text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  >
                    Open Desk Suite <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Bootstrap Event Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 select-none">
          <div className="w-full max-w-lg bg-zinc-950 border border-zinc-900 p-8 rounded-2xl flex flex-col gap-6 glow-effect">
            <div className="flex justify-between items-center border-b border-zinc-900 pb-3">
              <h3 className="text-md font-bold uppercase tracking-wide text-green-400">Bootstrap Event Suite</h3>
              <button 
                className="text-zinc-500 hover:text-white bg-transparent p-0 min-height-auto border-none" 
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Event Name *
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. ValoOWASP 2025"
                    value={newEvent.name} 
                    onChange={e => setNewEvent({...newEvent, name: e.target.value})} 
                  />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  URL Slug *
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. valo-owasp-2025"
                    value={newEvent.slug} 
                    onChange={e => setNewEvent({...newEvent, slug: e.target.value})} 
                  />
                </label>
              </div>

              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                Description
                <textarea 
                  placeholder="Summary of checkpoints..."
                  value={newEvent.description} 
                  onChange={e => setNewEvent({...newEvent, description: e.target.value})} 
                />
              </label>

              <div className="grid grid-cols-2 gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Start Date
                  <input 
                    type="date" 
                    value={newEvent.start_date} 
                    onChange={e => setNewEvent({...newEvent, start_date: e.target.value})} 
                  />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  End Date
                  <input 
                    type="date" 
                    value={newEvent.end_date} 
                    onChange={e => setNewEvent({...newEvent, end_date: e.target.value})} 
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Banner Image URL
                  <input 
                    type="text" 
                    placeholder="https://example.com/banner.jpg"
                    value={newEvent.banner_url} 
                    onChange={e => setNewEvent({...newEvent, banner_url: e.target.value})} 
                  />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Logo Image URL
                  <input 
                    type="text" 
                    placeholder="https://example.com/logo.png"
                    value={newEvent.logo_url} 
                    onChange={e => setNewEvent({...newEvent, logo_url: e.target.value})} 
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Status
                  <select value={newEvent.status} onChange={e => setNewEvent({...newEvent, status: e.target.value})}>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                    <option value="draft">Draft</option>
                  </select>
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5 justify-center mt-6">
                  <div className="flex items-center gap-2">
                    <input 
                      type="checkbox" 
                      checked={newEvent.is_public} 
                      onChange={e => setNewEvent({...newEvent, is_public: e.target.checked})}
                      className="w-4 h-4"
                    />
                    Make Event Public
                  </div>
                </label>
              </div>

              <button type="submit" className="primary mt-4 w-full">
                Establish Desk Subsystem
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
