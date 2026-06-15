import { useState, useEffect } from "react";
import { Cpu, Plus, Trash2, Edit3, X, Check } from "lucide-react";
import { apiRequest } from "../utils/api";

const MEMBERS_HUB_TABS = [
  { id: "events", name: "Events Desk Access" },
  { id: "finance", name: "Finance Tracking" },
  { id: "manage_intake", name: "Recruitments & Intake" }
];

const OPENSRC_HUB_TABS = [
  { id: "projects", name: "Projects Catalog" },
  { id: "leaderboard", name: "Leaderboard DB" },
  { id: "certificates", name: "Certificates Registry" },
  { id: "hall_of_fame", name: "Hall of Fame" },
  { id: "legacy", name: "Legacy System" }
];

const EVENT_CAPS = [
  { id: "can_scan", name: "Scan QR" },
  { id: "can_verify", name: "Verify Ticket" },
  { id: "can_register", name: "On-spot Register" },
  { id: "can_view_attendees", name: "View Attendees" },
  { id: "event_admin", name: "Full Event Admin" }
];

export default function UserGroupsManager() {
  const [groups, setGroups] = useState([]);
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form states
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [membersHubPerms, setMembersHubPerms] = useState([]);
  const [opensrcHubPerms, setOpensrcHubPerms] = useState([]);
  const [eventPermissions, setEventPermissions] = useState({});

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [groupsRes, eventsRes] = await Promise.all([
        apiRequest("/api/user-groups"),
        apiRequest("/api/events")
      ]);
      setGroups(groupsRes.groups || []);
      setEvents(eventsRes.events || []);
    } catch (e) {
      console.error("Failed to load user groups/events:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setIsEditing(false);
    setEditId(null);
    setName("");
    setDescription("");
    setMembersHubPerms([]);
    setOpensrcHubPerms([]);
    setEventPermissions({});
  };

  const startEdit = (group) => {
    setIsEditing(true);
    setEditId(group.id);
    setName(group.name);
    setDescription(group.description || "");
    const p = group.permissions || {};
    setMembersHubPerms(p.hubs?.members || []);
    setOpensrcHubPerms(p.hubs?.opensrc || []);
    setEventPermissions(p.events || {});
  };

  const toggleArrayItem = (setter, item) => {
    setter(prev => prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]);
  };

  const handleToggleCapability = (eventSlug, capability) => {
    setEventPermissions(prev => {
      const perms = prev[eventSlug] || [];
      const updated = perms.includes(capability)
        ? perms.filter(c => c !== capability)
        : [...perms, capability];
      
      if (updated.length === 0) {
        const next = { ...prev };
        delete next[eventSlug];
        return next;
      }
      return { ...prev, [eventSlug]: updated };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name) return alert("Group name required.");

    const permissions = {
      hubs: {
        members: membersHubPerms,
        opensrc: opensrcHubPerms
      },
      events: eventPermissions
    };

    try {
      if (isEditing) {
        await apiRequest(`/api/user-groups/${editId}`, {
          method: "PUT",
          body: JSON.stringify({ name, description, permissions })
        });
      } else {
        await apiRequest("/api/user-groups", {
          method: "POST",
          body: JSON.stringify({ name, description, permissions })
        });
      }
      resetForm();
      loadData();
    } catch (e) {
      alert("Failed to save group: " + e.message);
    }
  };

  const handleDelete = async (id, groupName) => {
    if (!window.confirm(`Are you sure you want to delete the group ${groupName}? Users in this group will lose these permissions.`)) return;
    try {
      await apiRequest(`/api/user-groups/${id}`, { method: "DELETE" });
      loadData();
    } catch (e) {
      alert("Failed to delete group: " + e.message);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
      {/* Form Panel */}
      <div className="xl:col-span-1">
        <div className="panel bg-zinc-950 border-zinc-900 sticky top-4 text-left overflow-y-auto max-h-[85vh] hide-scrollbar">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-md font-bold uppercase tracking-wider text-purple-400">
              {isEditing ? "Edit User Group" : "Create New Group"}
            </h3>
            {isEditing && (
              <button type="button" onClick={resetForm} className="text-zinc-500 hover:text-white transition">
                <X size={18} />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider">Group Name *</label>
              <input required type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Design Team" />
            </div>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider">Description</label>
              <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} placeholder="What does this group do?" />
            </div>

            <div className="flex flex-col gap-3">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider">Members Hub Access</label>
              <div className="grid grid-cols-1 gap-2">
                {MEMBERS_HUB_TABS.map(tab => (
                  <label key={tab.id} className={`text-xs p-2 border rounded cursor-pointer transition-colors flex items-center justify-between ${membersHubPerms.includes(tab.id) || membersHubPerms.includes("*") ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' : 'bg-black/30 border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}>
                    <span>{tab.name.toUpperCase()}</span>
                    {(membersHubPerms.includes(tab.id) || membersHubPerms.includes("*")) && <Check size={14} />}
                    <input type="checkbox" className="hidden" disabled={membersHubPerms.includes("*")} checked={membersHubPerms.includes(tab.id)} onChange={() => toggleArrayItem(setMembersHubPerms, tab.id)} />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider">Open Source Hub Access</label>
              <div className="grid grid-cols-1 gap-2">
                {OPENSRC_HUB_TABS.map(tab => (
                  <label key={tab.id} className={`text-xs p-2 border rounded cursor-pointer transition-colors flex items-center justify-between ${opensrcHubPerms.includes(tab.id) || opensrcHubPerms.includes("*") ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' : 'bg-black/30 border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}>
                    <span>{tab.name.toUpperCase()}</span>
                    {(opensrcHubPerms.includes(tab.id) || opensrcHubPerms.includes("*")) && <Check size={14} />}
                    <input type="checkbox" className="hidden" disabled={opensrcHubPerms.includes("*")} checked={opensrcHubPerms.includes(tab.id)} onChange={() => toggleArrayItem(setOpensrcHubPerms, tab.id)} />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider border-t border-zinc-900 pt-4 mt-2">
                Event Desk Permissions
              </label>
              
              {events.length === 0 ? (
                <p className="text-xs text-zinc-600 font-mono">No active events available.</p>
              ) : (
                <div className="flex flex-col gap-4">
                  {events.map(ev => {
                    const slug = ev.slug;
                    const perms = eventPermissions[slug] || [];
                    const isAll = perms.includes("*");
                    return (
                      <div key={slug} className="bg-zinc-955 p-3 rounded-xl border border-zinc-900">
                        <div className="flex justify-between items-center mb-3">
                          <span className="font-bold text-blue-400 text-sm tracking-wide">{ev.name}</span>
                          <label className="text-[10px] flex items-center gap-1.5 cursor-pointer text-zinc-400 hover:text-white transition uppercase font-mono">
                            <input 
                              type="checkbox" 
                              checked={isAll}
                              onChange={() => {
                                if (isAll) {
                                  const next = {...eventPermissions};
                                  delete next[slug];
                                  setEventPermissions(next);
                                } else {
                                  setEventPermissions({...eventPermissions, [slug]: ["*"]});
                                }
                              }}
                            /> All Access
                          </label>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                          {EVENT_CAPS.map(cap => (
                            <label key={cap.id} className={`text-[10px] p-2 border rounded cursor-pointer transition-colors flex items-center justify-between ${isAll || perms.includes(cap.id) ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-black/40 border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}>
                              <span>{cap.name.toUpperCase()}</span>
                              <input 
                                type="checkbox" 
                                className="hidden" 
                                disabled={isAll}
                                checked={perms.includes(cap.id)} 
                                onChange={() => handleToggleCapability(slug, cap.id)} 
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button type="submit" className="primary mt-4 py-3 flex items-center justify-center gap-2">
              <Plus size={16} /> {isEditing ? "Save Configuration" : "Deploy Group Template"}
            </button>
          </form>
        </div>
      </div>

      {/* Registry Panel */}
      <div className="xl:col-span-2">
        <div className="panel bg-zinc-950/80 border-zinc-900 glow-effect h-full flex flex-col text-left">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-black font-zentry tracking-wide uppercase flex items-center gap-2">
              <Cpu className="text-purple-400" /> Active System Groups
            </h3>
            <span className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full text-xs font-mono text-zinc-400">
              {groups.length} nodes
            </span>
          </div>

          <div className="flex-1 overflow-x-auto relative">
            {isLoading ? (
              <p className="text-zinc-500 text-sm animate-pulse font-mono mt-4">SYNCING REGISTRY_DB...</p>
            ) : (
              <table className="w-full text-left text-sm text-zinc-400 font-mono">
                <thead className="text-xs uppercase bg-zinc-950 border-b border-zinc-900 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-zinc-500">Group Node</th>
                    <th className="px-4 py-3 text-zinc-500 w-1/3">Hub Access</th>
                    <th className="px-4 py-3 text-zinc-500 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="px-4 py-8 text-center text-zinc-600">
                        No groups configured.
                      </td>
                    </tr>
                  ) : (
                    groups.map((group) => {
                      const p = group.permissions || {};
                      const memHub = p.hubs?.members || [];
                      const openHub = p.hubs?.opensrc || [];
                      
                      return (
                        <tr key={group.id} className="border-b border-zinc-900/50 hover:bg-zinc-950/50 transition">
                          <td className="px-4 py-4 align-top">
                            <span className="font-bold text-white tracking-wide block">{group.name}</span>
                            <span className="text-[10px] text-zinc-500 leading-tight block mt-1">{group.description}</span>
                          </td>
                          <td className="px-4 py-4 align-top">
                            <div className="flex flex-wrap gap-1.5">
                              {memHub.map(h => <span key={`m-${h}`} className="bg-purple-950/30 text-purple-400 border border-purple-500/20 text-[9px] px-1.5 py-0.5 rounded">M:{h}</span>)}
                              {openHub.map(h => <span key={`o-${h}`} className="bg-blue-950/30 text-blue-400 border border-blue-500/20 text-[9px] px-1.5 py-0.5 rounded">O:{h}</span>)}
                              {Object.keys(p.events || {}).map(e => <span key={`e-${e}`} className="bg-green-950/30 text-green-400 border border-green-500/20 text-[9px] px-1.5 py-0.5 rounded">{e}</span>)}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right align-top">
                            <div className="flex items-center justify-end gap-2">
                              {group.name === 'Superadmins' ? (
                                <span className="text-[10px] text-zinc-600 uppercase tracking-widest border border-zinc-800 px-2 py-1 rounded">Locked System Node</span>
                              ) : (
                                <>
                                  <button onClick={() => startEdit(group)} className="p-2 bg-zinc-900 hover:bg-blue-500/20 text-zinc-400 hover:text-blue-400 border border-zinc-800 rounded transition" title="Modify Group">
                                    <Edit3 size={14} />
                                  </button>
                                  <button onClick={() => handleDelete(group.id, group.name)} className="p-2 bg-zinc-900 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-800 rounded transition" title="Terminate Group">
                                    <Trash2 size={14} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
