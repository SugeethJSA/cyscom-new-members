import { useState, useEffect } from "react";
import { Users, Search, Filter, AlertTriangle, ArrowRight, X, Check, XCircle, Star, MessageSquare, Send } from "lucide-react";
import Button from "../components/Button";
import { apiRequest } from "../utils/api";

export default function RecruitmentsAdmin({ currentUser }) {
  const [applications, setApplications] = useState([]);
  const [settings, setSettings] = useState({ stages: ['pending', 'review', 'accepted', 'rejected'], competencies: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [selectedApp, setSelectedApp] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  
  // Comments state
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [newRatings, setNewRatings] = useState({});
  const [isPostingComment, setIsPostingComment] = useState(false);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");

  const userRoles = Array.isArray(currentUser?.role) ? currentUser.role : [currentUser?.role].filter(Boolean);
  const userPermissions = currentUser?.permissions || [];
  
  const isSuperadmin = userRoles.includes("superadmin") || currentUser?.global;
  const canManageIntake = isSuperadmin || userPermissions.includes("manage_intake");

  useEffect(() => {
    if (canManageIntake) {
      loadData();
    } else {
      setError("Permission denied. You do not have access to view applications.");
      setIsLoading(false);
    }
  }, [canManageIntake]);

  useEffect(() => {
    if (selectedApp) {
      loadComments(selectedApp.id);
      setNewComment("");
      setNewRatings({});
    } else {
      setComments([]);
    }
  }, [selectedApp]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [appRes, setRes] = await Promise.all([
        apiRequest("/api/intake/candidates").catch(e => ({ candidates: [] })),
        apiRequest("/api/intake/settings").catch(e => ({ stages: ['pending', 'review', 'accepted', 'rejected'], competencies: [] }))
      ]);
      
      if (appRes.candidates) setApplications(appRes.candidates);
      if (setRes) {
        setSettings({
          stages: setRes.stages || ['pending', 'review', 'accepted', 'rejected'],
          competencies: setRes.competencies || []
        });
      }
    } catch (err) {
      setError("Failed to load applications. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  const loadComments = async (id) => {
    try {
      const res = await apiRequest(`/api/intake/candidates/${id}/comments`);
      setComments(res.comments || []);
    } catch (err) {
      console.error("Failed to load comments", err);
    }
  };

  const handleStatusUpdate = async (id, newStatus) => {
    setIsUpdating(true);
    try {
      const res = await apiRequest(`/api/intake/candidates/${id}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus })
      });
      if (res.candidate) {
        setApplications(applications.map(app => app.id === id ? res.candidate : app));
        setSelectedApp(res.candidate); 
      } else {
        setApplications(applications.map(app => app.id === id ? { ...app, status: newStatus } : app));
        if (selectedApp && selectedApp.id === id) setSelectedApp({ ...selectedApp, status: newStatus });
      }
    } catch (err) {
      alert("Failed to update status: " + err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handlePostComment = async () => {
    if (!newComment.trim()) return;
    setIsPostingComment(true);
    try {
      const res = await apiRequest(`/api/intake/candidates/${selectedApp.id}/comments`, {
        method: "POST",
        body: JSON.stringify({
          comment: newComment,
          ratings: newRatings,
          stage: selectedApp.status
        })
      });
      if (res.comment) {
        setComments([...comments, res.comment]);
        setNewComment("");
        setNewRatings({});
      }
    } catch (err) {
      alert("Failed to post comment.");
    } finally {
      setIsPostingComment(false);
    }
  };

  const filteredApplications = applications.filter((app) => {
    const matchesSearch = 
      app.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      app.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.reg_number && app.reg_number.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === "all" || app.status === statusFilter;
    const matchesDept = deptFilter === "all" || app.department_primary === deptFilter;

    return matchesSearch && matchesStatus && matchesDept;
  });

  return (
    <div className="w-full text-blue-50">
      <div className="mb-4 border-b border-green-400/20 pb-4 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h3 className="text-sm font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
            <Users size={14} /> Intake & Applications ({applications.length})
          </h3>
        </div>
        <div className="flex gap-2">
          <Button title="Sync Database" leftIcon={<Users size={16} />} onClick={loadData} containerClass="bg-blue-600/20 text-blue-400 hover:bg-blue-600/40 py-1.5 text-xs" />
        </div>
      </div>

      {error ? (
        <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-6 flex flex-col items-center justify-center text-center">
          <AlertTriangle size={48} className="text-red-400 mb-4" />
          <h2 className="text-xl font-bold text-red-400 mb-2">Access Denied or Error</h2>
          <p className="text-red-300/70">{error}</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row gap-4 bg-gray-900/50 p-4 rounded-lg border border-gray-800">
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search by name, email, or reg no..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-black border border-gray-700 rounded-md py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-green-400 transition-colors"
              />
            </div>
            <div className="flex gap-4">
              {isSuperadmin && (
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="bg-black border border-gray-700 rounded-md py-2 px-4 text-sm focus:outline-none focus:border-green-400"
                >
                  <option value="all">All Departments</option>
                  <option value="dev">Developers & Ops</option>
                  <option value="des">Design</option>
                  <option value="tec">Technical</option>
                  <option value="soc">Social Media</option>
                  <option value="eve">Events</option>
                  <option value="con">Content</option>
                </select>
              )}
              
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-black border border-gray-700 rounded-md py-2 px-4 text-sm focus:outline-none focus:border-green-400"
              >
                <option value="all">All Statuses</option>
                {settings.stages.map(s => (
                  <option key={s} value={s}>{s.toUpperCase()}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-gray-900/50 rounded-lg border border-gray-800 overflow-x-auto">
            {isLoading ? (
              <div className="p-12 text-center text-gray-500">Loading applications...</div>
            ) : filteredApplications.length === 0 ? (
              <div className="p-12 text-center text-gray-500">No applications found matching your criteria.</div>
            ) : (
              <table className="w-full text-left text-sm border-collapse min-w-[800px]">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-400 bg-black/40">
                    <th className="p-4 font-medium uppercase tracking-wider text-xs">Candidate</th>
                    <th className="p-4 font-medium uppercase tracking-wider text-xs">Contact</th>
                    <th className="p-4 font-medium uppercase tracking-wider text-xs">Dept</th>
                    <th className="p-4 font-medium uppercase tracking-wider text-xs">Status</th>
                    <th className="p-4 font-medium uppercase tracking-wider text-xs">Date</th>
                    <th className="p-4 font-medium uppercase tracking-wider text-xs text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/50">
                  {filteredApplications.map((app) => (
                    <tr key={app.id} className="hover:bg-gray-800/30 transition-colors">
                      <td className="p-4">
                        <div className="font-semibold text-gray-200">{app.name}</div>
                        <div className="text-xs text-gray-500">{app.reg_number || 'N/A'}</div>
                      </td>
                      <td className="p-4">
                        <div className="text-gray-300">{app.email}</div>
                        <div className="text-xs text-gray-500">{app.phone || 'N/A'}</div>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          {app.department_primary || 'Unspecified'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border
                          ${app.status === 'accepted' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 
                            app.status === 'rejected' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                            app.status === 'pending' ? 'bg-gray-500/10 text-gray-400 border-gray-500/20' : 
                            'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'}`}
                        >
                          {app.status || 'pending'}
                        </span>
                      </td>
                      <td className="p-4 text-gray-400 whitespace-nowrap">
                        {new Date(app.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-right">
                        <button 
                          onClick={() => setSelectedApp(app)}
                          className="text-green-400 hover:text-green-300 text-xs uppercase tracking-wider font-semibold transition-colors flex items-center justify-end w-full gap-1"
                        >
                          Review <ArrowRight size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Review Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[90vh]">
            
            {/* Left side: Application Data */}
            <div className="w-full md:w-1/2 flex flex-col border-r border-zinc-800">
              <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                <div>
                  <h2 className="text-xl font-bold text-white">{selectedApp.name}</h2>
                  <p className="text-zinc-400 text-sm">{selectedApp.email} • {selectedApp.reg_number || 'N/A'}</p>
                </div>
                <button onClick={() => setSelectedApp(null)} className="md:hidden text-zinc-500 hover:text-white transition-colors">
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto flex-1 text-sm space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800/50">
                    <div className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Target Department</div>
                    <div className="text-blue-400 font-bold">{selectedApp.department_primary || 'Unspecified'}</div>
                    {selectedApp.department_secondary && (
                      <div className="text-zinc-400 text-xs mt-1">Secondary: {selectedApp.department_secondary}</div>
                    )}
                  </div>
                  <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800/50">
                    <div className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Current Status</div>
                    <div className="text-white font-bold uppercase tracking-widest">{selectedApp.status || 'Pending'}</div>
                  </div>
                </div>

                {selectedApp.skills && (
                  <div>
                    <h3 className="text-zinc-300 font-semibold mb-2 flex items-center gap-2">
                      <AlertTriangle size={14} className="text-yellow-400" /> Skills & Tech Stack
                    </h3>
                    <div className="bg-zinc-900/30 p-4 rounded-xl border border-zinc-800/30 text-zinc-300 whitespace-pre-wrap font-mono text-xs">
                      {selectedApp.skills}
                    </div>
                  </div>
                )}

                {selectedApp.motivation && (
                  <div>
                    <h3 className="text-zinc-300 font-semibold mb-2">Motivation</h3>
                    <div className="bg-zinc-900/30 p-4 rounded-xl border border-zinc-800/30 text-zinc-300 whitespace-pre-wrap">
                      {selectedApp.motivation}
                    </div>
                  </div>
                )}

                {selectedApp.contribution && (
                  <div>
                    <h3 className="text-zinc-300 font-semibold mb-2">Potential Contribution</h3>
                    <div className="bg-zinc-900/30 p-4 rounded-xl border border-zinc-800/30 text-zinc-300 whitespace-pre-wrap">
                      {selectedApp.contribution}
                    </div>
                  </div>
                )}

                {/* Render Custom Data if it exists */}
                {selectedApp.custom_data && Object.keys(selectedApp.custom_data).length > 0 && (
                  <div>
                    <h3 className="text-zinc-300 font-semibold mb-2 flex items-center gap-2">
                      <Filter size={14} className="text-purple-400" /> Custom Responses
                    </h3>
                    <div className="bg-zinc-900/30 p-4 rounded-xl border border-zinc-800/30 text-zinc-300 flex flex-col gap-3">
                      {Object.entries(selectedApp.custom_data).map(([key, val]) => (
                        <div key={key}>
                          <div className="text-xs text-zinc-500 font-mono mb-0.5">{key}</div>
                          <div className="text-sm bg-black/20 p-2 rounded border border-zinc-800">{String(val)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right side: Comments & Timeline */}
            <div className="w-full md:w-1/2 flex flex-col bg-zinc-950">
              <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/30">
                <h3 className="text-sm font-bold text-white flex items-center gap-2"><MessageSquare size={16}/> Evaluation & Comments</h3>
                <button onClick={() => setSelectedApp(null)} className="hidden md:block text-zinc-500 hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>

              {/* Comments Timeline */}
              <div className="flex-1 p-4 overflow-y-auto space-y-4">
                {comments.length === 0 ? (
                  <div className="text-center text-zinc-500 text-sm mt-10">No comments yet.</div>
                ) : (
                  comments.map(c => (
                    <div key={c.id} className="bg-zinc-900 p-3 rounded-lg border border-zinc-800">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex flex-col">
                          <span className="font-bold text-xs text-white">{c.author_name}</span>
                          <span className="text-[10px] text-zinc-500">{new Date(c.created_at).toLocaleString()} • Stage: {c.stage}</span>
                        </div>
                      </div>
                      <p className="text-sm text-zinc-300">{c.comment}</p>
                      {c.ratings && Object.keys(c.ratings).length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {Object.entries(c.ratings).map(([comp, rating]) => (
                            <div key={comp} className="flex items-center gap-1 bg-black/50 px-2 py-1 rounded text-xs border border-zinc-800">
                              <span className="text-zinc-400">{comp}:</span>
                              <div className="flex items-center">
                                {[1,2,3,4,5].map(star => (
                                  <Star key={star} size={10} className={star <= rating ? "fill-yellow-500 text-yellow-500" : "text-zinc-700"} />
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment Box */}
              <div className="p-4 border-t border-zinc-800 bg-zinc-900/50 flex flex-col gap-3">
                {settings.competencies.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    {settings.competencies.map(comp => (
                      <div key={comp} className="flex items-center justify-between text-xs bg-black/50 p-2 rounded border border-zinc-800">
                        <span className="text-zinc-400 truncate pr-2">{comp}</span>
                        <div className="flex items-center gap-0.5">
                          {[1,2,3,4,5].map(star => (
                            <button 
                              key={star} 
                              onClick={() => setNewRatings({...newRatings, [comp]: star})}
                              className={`transition-colors ${(newRatings[comp] || 0) >= star ? "text-yellow-500" : "text-zinc-600 hover:text-zinc-400"}`}
                            >
                              <Star size={12} className={(newRatings[comp] || 0) >= star ? "fill-yellow-500" : ""} />
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="flex gap-2">
                  <textarea 
                    value={newComment}
                    onChange={e => setNewComment(e.target.value)}
                    placeholder="Add a review note..."
                    className="flex-1 bg-black border border-zinc-700 rounded-lg p-2 text-sm text-white resize-none h-10 focus:outline-none focus:border-green-400"
                  />
                  <button 
                    disabled={isPostingComment || !newComment.trim()}
                    onClick={handlePostComment}
                    className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center w-10"
                  >
                    <Send size={16} />
                  </button>
                </div>
              </div>

              {/* Status Update Bar */}
              <div className="p-4 border-t border-zinc-800 bg-black flex flex-wrap gap-2 justify-end items-center">
                <span className="text-zinc-500 text-xs mr-auto hidden sm:block">Move to Stage:</span>
                {settings.stages.map(stage => {
                  if (stage === 'pending') return null; // Don't move back to pending usually
                  
                  let btnColor = "bg-yellow-500/10 text-yellow-400 border-yellow-500/30 hover:bg-yellow-500/20";
                  if (stage === 'accepted') btnColor = "bg-green-500/10 text-green-400 border-green-500/30 hover:bg-green-500/20";
                  if (stage === 'rejected') btnColor = "bg-red-500/10 text-red-400 border-red-500/30 hover:bg-red-500/20";

                  return (
                    <button 
                      key={stage}
                      disabled={isUpdating || selectedApp.status === stage}
                      onClick={() => handleStatusUpdate(selectedApp.id, stage)}
                      className={`px-3 py-1.5 border rounded text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${btnColor}`}
                    >
                      {stage}
                    </button>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
