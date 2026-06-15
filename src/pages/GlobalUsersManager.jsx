import { useState, useEffect } from "react";
import { ShieldCheck, Plus, Trash2, Edit3, X, Check } from "lucide-react";
import { apiRequest } from "../utils/api";

const roles = ["superadmin", "core", "admin", "member", "volunteer"];

export default function GlobalUsersManager() {
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form states
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("volunteer");
  const [selectedGroups, setSelectedGroups] = useState([]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [usersRes, groupsRes] = await Promise.all([
        apiRequest("/api/users/manage"),
        apiRequest("/api/user-groups")
      ]);
      setUsers(usersRes.users || []);
      setGroups(groupsRes.groups || []);
    } catch (e) {
      console.error("Failed to load users/groups:", e);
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
    setEmail("");
    setPassword("");
    setRole("volunteer");
    setSelectedGroups([]);
  };

  const startEdit = (user) => {
    setIsEditing(true);
    setEditId(user.id);
    setName(user.name);
    setEmail(user.email);
    setPassword(""); // Leave blank unless changing
    setRole(user.role);
    setSelectedGroups(user.user_groups || []);
  };

  const handleToggleGroup = (groupId) => {
    if (selectedGroups.includes(groupId)) setSelectedGroups(selectedGroups.filter(x => x !== groupId));
    else setSelectedGroups([...selectedGroups, groupId]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email) return alert("Name and Email required.");
    if (!isEditing && !password) return alert("Password required for new user.");

    try {
      if (isEditing) {
        await apiRequest(`/api/users/manage/${editId}`, {
          method: "PUT",
          body: JSON.stringify({ name, email, password, role, user_groups: selectedGroups, active: true })
        });
      } else {
        await apiRequest("/api/users/manage", {
          method: "POST",
          body: JSON.stringify({ name, email, password, role, user_groups: selectedGroups })
        });
      }
      resetForm();
      loadData();
    } catch (e) {
      alert("Failed to save user: " + e.message);
    }
  };

  const handleDelete = async (id, userName) => {
    if (!window.confirm(`Are you sure you want to delete ${userName}?`)) return;
    try {
      await apiRequest(`/api/users/manage/${id}`, { method: "DELETE" });
      loadData();
    } catch (e) {
      alert("Failed to delete user: " + e.message);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
      {/* Form Panel */}
      <div className="xl:col-span-1">
        <div className="panel bg-zinc-950 border-zinc-900 sticky top-4 text-left">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-md font-bold uppercase tracking-wider text-blue-400">
              {isEditing ? "Edit User Access" : "Provision New User"}
            </h3>
            {isEditing && (
              <button type="button" onClick={resetForm} className="text-zinc-500 hover:text-white transition">
                <X size={18} />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider">Full Name</label>
              <input required type="text" value={name} onChange={e => setName(e.target.value)} placeholder="John Doe" />
            </div>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider">Email Address</label>
              <input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="john@example.com" />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider">
                Password {isEditing && "(Leave blank to keep current)"}
              </label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter secure password" />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider">Global Role</label>
              <select value={role} onChange={e => setRole(e.target.value)}>
                {roles.map(r => (
                  <option key={r} value={r}>{r.toUpperCase()}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider mb-1">User Groups Allocation</label>
              {groups.length === 0 ? (
                <p className="text-[10px] text-zinc-600 font-mono">No user groups defined yet. Use the User Groups tab.</p>
              ) : (
                <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-2 hide-scrollbar">
                  {groups.map(g => (
                    <label key={g.id} className={`text-xs p-3 border rounded cursor-pointer transition-colors flex items-center justify-between ${selectedGroups.includes(g.id) ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-black/30 border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}>
                      <div>
                        <span className="font-bold tracking-wide block text-[11px]">{g.name.toUpperCase()}</span>
                        <span className="text-[9px] opacity-70 block mt-0.5">{g.description}</span>
                      </div>
                      {selectedGroups.includes(g.id) && <Check size={16} />}
                      <input type="checkbox" className="hidden" checked={selectedGroups.includes(g.id)} onChange={() => handleToggleGroup(g.id)} />
                    </label>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="primary mt-4 py-3 flex items-center justify-center gap-2">
              <Plus size={16} /> {isEditing ? "Save Configuration" : "Provision User"}
            </button>
          </form>
        </div>
      </div>

      {/* Directory Panel */}
      <div className="xl:col-span-2">
        <div className="panel bg-zinc-950/80 border-zinc-900 glow-effect h-full flex flex-col text-left">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-black font-zentry tracking-wide uppercase flex items-center gap-2">
              <ShieldCheck className="text-blue-400" /> Users Directory
            </h3>
            <span className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full text-xs font-mono text-zinc-400">
              {users.length} nodes
            </span>
          </div>

          <div className="flex-1 overflow-x-auto relative">
            {isLoading ? (
              <p className="text-zinc-500 text-sm animate-pulse font-mono mt-4">SYNCING USERS_DB...</p>
            ) : (
              <table className="w-full text-left text-sm text-zinc-400 font-mono">
                <thead className="text-xs uppercase bg-zinc-950 border-b border-zinc-900 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-zinc-500">Identity</th>
                    <th className="px-4 py-3 text-zinc-500">Groups</th>
                    <th className="px-4 py-3 text-zinc-500 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="px-4 py-8 text-center text-zinc-600">
                        No users configured.
                      </td>
                    </tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user.id} className="border-b border-zinc-900/50 hover:bg-zinc-950/50 transition">
                        <td className="px-4 py-4 align-top">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded bg-zinc-900 flex items-center justify-center font-bold text-white uppercase">
                              {user.name.substring(0, 2)}
                            </div>
                            <div>
                              <span className="font-bold text-white tracking-wide block leading-none">{user.name}</span>
                              <span className="text-[10px] text-zinc-500 block mt-1">{user.email}</span>
                              <span className={`text-[9px] mt-1 inline-block uppercase font-bold tracking-widest ${user.role === 'superadmin' ? 'text-red-400' : 'text-blue-400'}`}>
                                ROLE: {user.role}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 align-top">
                          <div className="flex flex-wrap gap-1.5">
                            {user.user_groups?.length > 0 ? (
                              user.user_groups.map(gid => {
                                const g = groups.find(x => x.id === gid);
                                return (
                                  <span key={gid} className="bg-zinc-900 border border-zinc-800 text-[9px] px-2 py-0.5 rounded text-zinc-300 uppercase">
                                    {g ? g.name : gid.substring(0, 5)}
                                  </span>
                                );
                              })
                            ) : (
                              <span className="text-[10px] text-zinc-600">No Groups</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right align-top">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => startEdit(user)} className="p-2 bg-zinc-900 hover:bg-blue-500/20 text-zinc-400 hover:text-blue-400 border border-zinc-800 rounded transition" title="Modify Access">
                              <Edit3 size={14} />
                            </button>
                            <button onClick={() => handleDelete(user.id, user.name)} className="p-2 bg-zinc-900 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-800 rounded transition" title="Terminate Node">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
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
