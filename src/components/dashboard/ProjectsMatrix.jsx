import React, { useState, useEffect } from "react";
import { FolderOpen, Plus, ExternalLink, CheckCircle, Clock } from "lucide-react";
import Button from "../Button";
import { apiRequest } from "../../utils/api";

export default function ProjectsMatrix({ currentUser }) {
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newProject, setNewProject] = useState({ name: "", description: "" });

  const fetchProjects = async () => {
    try {
      const data = await apiRequest("GET", "/projects");
      setProjects(data.projects || []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreate = async () => {
    if (!newProject.name) return;
    try {
      await apiRequest("POST", "/projects", newProject);
      setNewProject({ name: "", description: "" });
      setIsCreating(false);
      fetchProjects();
    } catch (e) {
      console.error(e);
    }
  };

  const markCompleted = async (id) => {
    try {
      await apiRequest("PUT", `/projects/${id}`, { status: "completed" });
      fetchProjects();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-black uppercase text-white tracking-widest flex items-center gap-2">
          <FolderOpen className="text-emerald-400" /> Projects Matrix
        </h2>
        <Button onClick={() => setIsCreating(!isCreating)} className="bg-emerald-600 hover:bg-emerald-500">
          <Plus size={16} /> Init Project
        </Button>
      </div>

      {isCreating && (
        <div className="panel bg-zinc-900 border border-emerald-500/30 p-4">
          <h3 className="text-sm font-bold uppercase text-emerald-400 mb-4">New Project Override</h3>
          <input
            type="text"
            placeholder="Project Designation"
            className="w-full bg-black border border-zinc-800 rounded p-2 text-white mb-2"
            value={newProject.name}
            onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
          />
          <textarea
            placeholder="Mission Parameters"
            className="w-full bg-black border border-zinc-800 rounded p-2 text-white mb-4"
            rows={3}
            value={newProject.description}
            onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
          />
          <Button onClick={handleCreate} className="w-full bg-emerald-600">Establish Project</Button>
        </div>
      )}

      {isLoading ? (
        <div className="text-zinc-500 animate-pulse text-sm">Syncing matrix...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map(p => (
            <div key={p.id} className="panel bg-zinc-950/80 border border-zinc-800 hover:border-emerald-500/50 p-4 relative group">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg text-white font-mono uppercase truncate">{p.name}</h3>
                <span className={`text-[10px] uppercase px-2 py-0.5 rounded font-bold ${p.status === 'completed' ? 'bg-emerald-900/40 text-emerald-400' : 'bg-blue-900/40 text-blue-400'}`}>
                  {p.status}
                </span>
              </div>
              <p className="text-sm text-zinc-400 mb-4 line-clamp-2">{p.description}</p>
              
              <div className="flex justify-between items-center mt-auto">
                <span className="text-xs text-zinc-600 font-mono flex items-center gap-1">
                  <Clock size={12} /> {new Date(p.created_at).toLocaleDateString()}
                </span>
                {p.status !== 'completed' && (
                  <button onClick={() => markCompleted(p.id)} className="text-xs flex items-center gap-1 text-emerald-500 hover:text-emerald-400">
                    <CheckCircle size={14} /> Mark Complete
                  </button>
                )}
              </div>
            </div>
          ))}
          {projects.length === 0 && <div className="text-zinc-500 col-span-2 py-8 text-center border border-dashed border-zinc-800 rounded">No active projects found in database.</div>}
        </div>
      )}
    </div>
  );
}
