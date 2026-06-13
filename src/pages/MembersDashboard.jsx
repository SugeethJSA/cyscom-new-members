import { useState, useEffect } from "react";
import { 
  Users, CheckSquare, FolderOpen, Calendar, HelpCircle, ArrowRightLeft, 
  Plus, Check, Trash2, Download, Upload, AlertTriangle, ShieldCheck, Mail, ArrowRight 
} from "lucide-react";
import Button from "../components/Button";
import { apiRequest } from "../utils/api";

export function MembersDashboard({ currentUser }) {
  // Active inner view tab
  const [activeTab, setActiveTab] = useState("dept"); // dept, tasks, files, meets, transfers, inductions
  const userRoles = Array.isArray(currentUser?.role) ? currentUser.role : [currentUser?.role].filter(Boolean);
  const userDepts = Array.isArray(currentUser?.departments) ? currentUser.departments : [currentUser?.department].filter(Boolean);
  const userPermissions = currentUser?.permissions || [];

  const isSuperadmin = userRoles.includes("superadmin") || currentUser?.global;
  const isCore = userRoles.includes("core");
  const isInterviewer = userRoles.includes("interviewer");
  
  const isCoreOrSuper = isCore || isSuperadmin;
  const canViewIntake = isSuperadmin || userPermissions.includes("manage_intake") || isInterviewer;

  const [activeDept, setActiveDept] = useState(userDepts[0] || "dev");
  const deptLabels = {
    dev: "Developers & Operations",
    con: "Content & Editorial",
    tec: "Technical CTF & Security",
    des: "Creative Design & UI/UX",
    soc: "Social Media & Public Relations",
    eve: "Event Management Suite"
  };

  // 2. Task board states
  const [tasks, setTasks] = useState([
    { id: 1, title: "Consolidate Registration API", desc: "Refactor multi-event middleware to authenticate JWT and decrypt AES payloads.", dept: "dev", points: 120, status: "assigned", assignee: "Vatz" },
    { id: 2, title: "Draft Amaze 2026 CTF Writeups", desc: "Author comprehensive solutions for the crypto and web challenge nodes.", dept: "tec", points: 80, status: "completed", assignee: "Sarah" },
    { id: 3, title: "Design Cyberpunk Poster Asset", desc: "Generate vector poster sets with neon green and blue styling colors.", dept: "des", points: 60, status: "verified", assignee: "Anirudh" },
  ]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskDept, setNewTaskDept] = useState("dev");
  const [newTaskPoints, setNewTaskPoints] = useState(50);
  const [newTaskAssignee, setNewTaskAssignee] = useState("");

  // 3. Club Files state
  const [files, setFiles] = useState([
    { id: 1, name: "cyscom-branding-guide-2026.pdf", size: "4.2 MB", uploader: "Sugeeth", date: "2026-06-01" },
    { id: 2, name: "cyber-neon-palette.fig", size: "12.8 MB", uploader: "Anirudh", date: "2026-06-05" },
    { id: 3, name: "signatories-ca-setup.json", size: "14 KB", uploader: "Vatz", date: "2026-06-10" },
  ]);
  const [uploadProgress, setUploadProgress] = useState(false);

  // 4. Meetings state
  const [meetings, setMeetings] = useState([
    { id: 1, title: "General Cabinet Sync", date: "2026-06-15", time: "18:00", dept: "all", location: "Teams Node-A" },
    { id: 2, title: "Amaze 2026 Check-in Review", date: "2026-06-18", time: "15:00", dept: "eve", location: "Audi-2 Working Booth" },
    { id: 3, title: "Security Docker Uplink Audit", date: "2026-06-20", time: "17:30", dept: "dev", location: "Discord Server" }
  ]);
  const [newMeetTitle, setNewMeetTitle] = useState("");
  const [newMeetDate, setNewMeetDate] = useState("");
  const [newMeetTime, setNewMeetTime] = useState("");
  const [newMeetDept, setNewMeetDept] = useState("all");
  const [newMeetLoc, setNewMeetLoc] = useState("");

  // 5. Transfer state
  const [transferTarget, setTransferTarget] = useState("tec");
  const [transferReason, setTransferReason] = useState("");
  const [transferStatus, setTransferStatus] = useState("");

  const [candidates, setCandidates] = useState([]);

  useEffect(() => {
    if (canViewIntake) {
      apiRequest("/api/intake/candidates").then(res => {
        if (res.candidates) setCandidates(res.candidates);
      }).catch(err => console.error("Failed to load candidates:", err));
    }
  }, [canViewIntake]);

  // Tasks actions
  const handleCreateTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle || !newTaskAssignee) return;
    const task = {
      id: Date.now(),
      title: newTaskTitle,
      desc: newTaskDesc,
      dept: newTaskDept,
      points: Number(newTaskPoints),
      status: "assigned",
      assignee: newTaskAssignee
    };
    setTasks([...tasks, task]);
    setNewTaskTitle("");
    setNewTaskDesc("");
    setNewTaskAssignee("");
  };

  const handleUpdateStatus = (id, nextStatus) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, status: nextStatus } : t));
  };

  const handleDeleteTask = (id) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  // Files actions
  const handleSimulateUpload = () => {
    setUploadProgress(true);
    setTimeout(() => {
      const file = {
        id: Date.now(),
        name: "uploaded-asset-" + Math.floor(Math.random() * 1000) + ".zip",
        size: "2.4 MB",
        uploader: currentUser?.username || "Member",
        date: new Date().toISOString().split("T")[0]
      };
      setFiles([...files, file]);
      setUploadProgress(false);
    }, 1500);
  };

  const handleDeleteFile = (id) => {
    setFiles(files.filter(f => f.id !== id));
  };

  // Meetings action
  const handleCreateMeeting = (e) => {
    e.preventDefault();
    if (!newMeetTitle || !newMeetDate || !newMeetTime) return;
    const meet = {
      id: Date.now(),
      title: newMeetTitle,
      date: newMeetDate,
      time: newMeetTime,
      dept: newMeetDept,
      location: newMeetLoc || "Virtual Node"
    };
    setMeetings([...meetings, meet]);
    setNewMeetTitle("");
    setNewMeetDate("");
    setNewMeetTime("");
    setNewMeetLoc("");
  };

  // Transfer action
  const handleApplyTransfer = (e) => {
    e.preventDefault();
    if (!transferReason) return;
    setTransferStatus("pending");
  };

  // Inductions action
  const handleCandidateStatus = async (id, nextStatus) => {
    try {
      const res = await apiRequest(`/api/intake/candidates/${id}`, {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.candidate) {
        setCandidates(candidates.map(c => c.id === id ? res.candidate : c));
      }
    } catch (err) {
      alert("Failed to update status: " + err.message);
    }
  };

  return (
    <div className="relative min-h-screen bg-black text-white px-6 py-24 md:px-12 lg:px-20">
      {/* Cyber Grid Background */}
      <div className="absolute inset-0 pointer-events-none cyber-grid opacity-15" />

      {/* Hero Header */}
      <header className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center mb-12 border-b border-zinc-900 pb-8 gap-6">
        <div className="flex items-center gap-3">
          <img src="./img/logo.png" alt="CySCOM" className="w-12 h-12 object-contain" />
          <div>
            <h1 className="text-2xl font-black font-zentry tracking-wider uppercase text-glow">Members Workspace Portal</h1>
            <p className="text-[10px] uppercase text-zinc-500 font-mono tracking-widest">
              Active Member Node: <span className="text-green-400 font-bold">{currentUser?.username || "Node"}</span> | Departments: <span className="text-blue-400">{userDepts.join(", ").toUpperCase()}</span> | Roles: <span className="text-yellow-400">{userRoles.join(", ").toUpperCase()}</span>
            </p>
          </div>
        </div>

        {/* Console view tabs */}
        <div className="flex flex-wrap gap-2 bg-zinc-955 p-1 border border-zinc-900 rounded-xl">
          {[
            { id: "dept", name: "Department Info", icon: <Users size={12} /> },
            { id: "tasks", name: "Task Board", icon: <CheckSquare size={12} /> },
            { id: "files", name: "Resource Vault", icon: <FolderOpen size={12} /> },
            { id: "meets", name: "Meetings", icon: <Calendar size={12} /> },
            { id: "transfers", name: "Transfer Hub", icon: <ArrowRightLeft size={12} /> },
            ...(canViewIntake ? [{ id: "inductions", name: "Intake Panel", icon: <ShieldCheck size={12} /> }] : []),
            ...(isSuperadmin ? [{ id: "admin", name: "Superadmin Settings", icon: <AlertTriangle size={12} /> }] : [])
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-target py-1.5 px-3 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all border-none bg-transparent ${
                activeTab === tab.id ? "bg-green-500 text-black font-extrabold shadow-sm" : "text-zinc-400 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-1.5">{tab.icon} {tab.name}</span>
            </button>
          ))}
        </div>
      </header>

      {/* Main Workspace Panels */}
      <main className="relative z-10">
        
        {/* PANEL 1: DEPARTMENT INFO */}
        {activeTab === "dept" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 flex flex-col gap-8">
              {/* Department selector */}
              <div className="panel bg-zinc-955 border-zinc-900">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block mb-4">Department Selector</span>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.keys(deptLabels).map((key) => (
                    <button
                      key={key}
                      onClick={() => setActiveDept(key)}
                      className={`cursor-target py-3 px-4 rounded-xl font-mono text-[10px] font-bold uppercase tracking-wider border text-center transition-all ${
                        activeDept === key 
                          ? "bg-green-500/10 border-green-500 text-green-400 shadow-[0_0_15px_rgba(0,255,65,0.15)]"
                          : userDepts.includes(key) || isSuperadmin
                            ? "bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-800"
                            : "opacity-50 cursor-not-allowed bg-zinc-950 border-zinc-900 text-zinc-600"
                      }`}
                      disabled={!userDepts.includes(key) && !isSuperadmin}
                    >
                      {deptLabels[key].split(" ")[0]} ({key.toUpperCase()})
                    </button>
                  ))}
                </div>
              </div>

              {/* Department details */}
              <article className="panel bg-zinc-955 border-zinc-900 glow-effect flex flex-col gap-6 text-left">
                <div className="border-b border-zinc-900 pb-4 flex justify-between items-center">
                  <h3 className="text-lg font-bold font-zentry tracking-wide uppercase text-green-400">
                    {deptLabels[activeDept]}
                  </h3>
                  <span className="bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">
                    Core Lead Assigned
                  </span>
                </div>
                
                <p className="text-zinc-400 text-xs font-mono leading-relaxed uppercase">
                  This cell manages community pipelines, coordinates challenges, reviews code repositories, drafts specifications, and develops the tech tools required to run the organization.
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                  <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-xl text-center">
                    <span className="text-zinc-500 text-[10px] font-mono block mb-1">MEMBERS</span>
                    <span className="text-xl font-bold text-white">18 Nodes</span>
                  </div>
                  <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-xl text-center">
                    <span className="text-zinc-500 text-[10px] font-mono block mb-1">PENDING TASKS</span>
                    <span className="text-xl font-bold text-yellow-400">5 Active</span>
                  </div>
                  <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-xl text-center">
                    <span className="text-zinc-500 text-[10px] font-mono block mb-1">POINTS AWARDED</span>
                    <span className="text-xl font-bold text-blue-400">1,450 XP</span>
                  </div>
                  <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-xl text-center">
                    <span className="text-zinc-500 text-[10px] font-mono block mb-1">UPLINK STATUS</span>
                    <span className="text-xl font-bold text-green-400">SECURE</span>
                  </div>
                </div>
              </article>
            </div>

            {/* Side Guidelines */}
            <aside className="lg:col-span-1 flex flex-col gap-6 text-left">
              <div className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-4">
                <h3 className="text-xs font-bold tracking-widest text-zinc-400 uppercase flex items-center gap-1.5">
                  <HelpCircle size={13} className="text-blue-400" /> Member Uplink Rules
                </h3>
                <ul className="flex flex-col gap-3 font-mono text-[10px] text-zinc-500 uppercase list-disc list-inside">
                  <li>Keep credentials key confidential and encrypted.</li>
                  <li>Perform assigned task nodes before expiration checkups.</li>
                  <li>Register checkout workstations during event shifts.</li>
                  <li>Core nodes have override privileges to create/verify tasks.</li>
                </ul>
              </div>
            </aside>
          </div>
        )}

        {/* PANEL 2: TASK BOARD */}
        {activeTab === "tasks" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Create Task (Admins/Core only) */}
            <div className="lg:col-span-1 flex flex-col gap-6">
              {isCoreOrSuper ? (
                <div className="panel bg-zinc-955 border-zinc-900 text-left">
                  <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Assign New Task</h3>
                  <form onSubmit={handleCreateTask} className="flex flex-col gap-4">
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Task Title *
                      <input type="text" required placeholder="e.g. Design UI elements" value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} />
                    </label>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Task Description
                      <textarea rows={3} placeholder="Describe details..." value={newTaskDesc} onChange={e => setNewTaskDesc(e.target.value)} />
                    </label>
                    <div className="grid grid-cols-2 gap-4">
                      <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                        Department
                        <select value={newTaskDept} onChange={e => setNewTaskDept(e.target.value)}>
                          {Object.keys(deptLabels).map(key => (
                            <option key={key} value={key}>{key.toUpperCase()}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                        Points Awarded (XP)
                        <input type="number" value={newTaskPoints} onChange={e => setNewTaskPoints(e.target.value)} />
                      </label>
                    </div>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Assignee Username *
                      <input type="text" required placeholder="e.g. Vatz" value={newTaskAssignee} onChange={e => setNewTaskAssignee(e.target.value)} />
                    </label>
                    <button type="submit" className="primary mt-4 w-full">Assign task node</button>
                  </form>
                </div>
              ) : (
                <div className="panel bg-zinc-955 border-zinc-900 text-center flex flex-col items-center gap-3">
                  <AlertTriangle size={32} className="text-yellow-500" />
                  <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">Restricted privileges</h3>
                  <p className="text-zinc-500 text-[10px] font-mono uppercase leading-relaxed">
                    General member nodes cannot issue new tasks. Contact your department lead cell to assign tasks.
                  </p>
                </div>
              )}
            </div>

            {/* Tasks list */}
            <div className="lg:col-span-2 flex flex-col gap-6 text-left">
              <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                <CheckSquare size={13} /> Active Organization Tasks ({tasks.length})
              </h3>
              
              <div className="flex flex-col gap-4">
                {tasks.map(t => (
                  <article key={t.id} className="panel bg-zinc-955 border-zinc-900 hover:border-green-500/20 transition-all flex flex-col md:flex-row justify-between gap-6">
                    <div className="flex-1 flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-zinc-900 text-zinc-400 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border border-zinc-800">
                          {t.dept.toUpperCase()}
                        </span>
                        <span className="text-blue-400 text-[10px] font-mono">{t.points} XP</span>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                          t.status === "verified" ? "bg-green-500/10 text-green-400 border border-green-500/20" :
                          t.status === "completed" ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20" :
                          "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        }`}>{t.status}</span>
                      </div>
                      <h4 className="text-md font-bold text-white uppercase">{t.title}</h4>
                      <p className="text-zinc-400 text-xs font-mono leading-relaxed">{t.desc}</p>
                      <span className="text-zinc-500 text-[10px] font-mono mt-1">Assignee Node: {t.assignee}</span>
                    </div>

                    <div className="flex items-center md:items-end justify-end gap-2.5">
                      {t.status === "assigned" && (
                        <button 
                          onClick={() => handleUpdateStatus(t.id, "completed")}
                          className="primary py-1 px-3 text-[10px] min-height-auto"
                        >
                          Submit Complete
                        </button>
                      )}
                      {t.status === "completed" && isCoreOrSuper && (
                        <button 
                          onClick={() => handleUpdateStatus(t.id, "verified")}
                          className="primary py-1 px-3 text-[10px] min-height-auto bg-green-500 text-black border-transparent"
                        >
                          Verify & Sync XP
                        </button>
                      )}
                      {isCoreOrSuper && (
                        <button 
                          onClick={() => handleDeleteTask(t.id)}
                          className="danger p-2 text-zinc-500 hover:text-red-400 bg-transparent border-none"
                          title="Revoke Task"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PANEL 3: RESOURCE VAULT */}
        {activeTab === "files" && (
          <div className="flex flex-col gap-6 text-left">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                <FolderOpen size={13} /> Organization Assets Vault ({files.length})
              </h3>
              
              <button 
                onClick={handleSimulateUpload}
                disabled={uploadProgress}
                className="primary py-2 px-4 text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-target"
              >
                {uploadProgress ? "Uploading..." : <><Upload size={14} /> Upload Shared Document</>}
              </button>
            </div>

            <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">
                    <th className="p-4">Asset Name</th>
                    <th className="p-4">File Size</th>
                    <th className="p-4">Uploader Node</th>
                    <th className="p-4">Upload Date</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900">
                  {files.map(f => (
                    <tr key={f.id} className="hover:bg-zinc-900/10">
                      <td className="p-4 text-white font-bold flex items-center gap-2">
                        <FolderOpen size={14} className="text-blue-400" />
                        {f.name}
                      </td>
                      <td className="p-4 text-zinc-400">{f.size}</td>
                      <td className="p-4 text-green-400">{f.uploader}</td>
                      <td className="p-4 text-zinc-500">{f.date}</td>
                      <td className="p-4 text-right flex justify-end gap-2">
                        <button 
                          className="secondary py-1 px-2.5 text-[10px] min-height-auto flex items-center gap-1"
                          onClick={() => alert(`Initiating download for ${f.name}`)}
                        >
                          <Download size={10} /> Download
                        </button>
                        {isCoreOrSuper && (
                          <button 
                            className="danger py-1 px-2 text-[10px] min-height-auto"
                            onClick={() => handleDeleteFile(f.id)}
                          >
                            <Trash2 size={10} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PANEL 4: MEETINGS */}
        {activeTab === "meets" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Create meeting form */}
            <div className="lg:col-span-1 flex flex-col gap-6 text-left">
              <div className="panel bg-zinc-955 border-zinc-900">
                <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Schedule Session</h3>
                <form onSubmit={handleCreateMeeting} className="flex flex-col gap-4">
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Session Title *
                    <input type="text" required placeholder="e.g. CTF Prep Check-in" value={newMeetTitle} onChange={e => setNewMeetTitle(newMeetTime)} />
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Meeting Date *
                      <input type="date" required value={newMeetDate} onChange={e => setNewMeetDate(e.target.value)} />
                    </label>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Start Time *
                      <input type="time" required value={newMeetTime} onChange={e => setNewMeetTime(e.target.value)} />
                    </label>
                  </div>
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Department Scope
                    <select value={newMeetDept} onChange={e => setNewMeetDept(e.target.value)}>
                      <option value="all">All Cell Members</option>
                      {Object.keys(deptLabels).map(key => (
                        <option key={key} value={key}>{deptLabels[key].split(" ")[0]}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Platform / Location
                    <input type="text" placeholder="e.g. Teams, Discord Node" value={newMeetLoc} onChange={e => setNewMeetLoc(e.target.value)} />
                  </label>
                  <button type="submit" className="primary mt-4 w-full">Schedule Session</button>
                </form>
              </div>
            </div>

            {/* Meetings List */}
            <div className="lg:col-span-2 flex flex-col gap-6 text-left">
              <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                <Calendar size={13} /> Upcoming Scheduled Sessions ({meetings.length})
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {meetings.map(m => (
                  <article key={m.id} className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-4 text-left">
                    <div className="flex justify-between items-start">
                      <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase">
                        {m.dept === "all" ? "All departments" : m.dept.toUpperCase()}
                      </span>
                      <span className="text-zinc-500 font-mono text-[9px]">{m.date} | {m.time}</span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-white uppercase mb-1">{m.title}</h4>
                      <span className="text-[10px] font-mono text-zinc-500 uppercase block">Node: {m.location}</span>
                    </div>

                    <button 
                      className="secondary py-1.5 text-[10px] w-full text-center mt-2"
                      onClick={() => alert(`Launching session uplink: ${m.location}`)}
                    >
                      Connect Uplink
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PANEL 5: TRANSFER HUB */}
        {activeTab === "transfers" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 flex flex-col gap-6 text-left">
              <div className="panel bg-zinc-955 border-zinc-900">
                <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Apply Transfer</h3>
                
                {transferStatus === "pending" ? (
                  <div className="p-4 bg-yellow-950/20 border border-yellow-500/20 text-yellow-400 rounded-xl text-center flex flex-col gap-2 font-mono text-xs uppercase">
                    <AlertTriangle className="mx-auto text-yellow-400 animate-pulse" size={24} />
                    <span>Transfer request pending approval.</span>
                    <span className="text-[9px] text-zinc-500">Target cell: {transferTarget.toUpperCase()}</span>
                  </div>
                ) : (
                  <form onSubmit={handleApplyTransfer} className="flex flex-col gap-4">
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Target Cell Department *
                      <select value={transferTarget} onChange={e => setTransferTarget(e.target.value)}>
                        {Object.keys(deptLabels).map(key => (
                          <option key={key} value={key}>{deptLabels[key].split(" ")[0]} ({key.toUpperCase()})</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Transfer Justification / Reason *
                      <textarea required rows={4} placeholder="Describe details on why you want to transfer..." value={transferReason} onChange={e => setTransferReason(e.target.value)} />
                    </label>
                    <button type="submit" className="primary mt-4 w-full">Submit Transfer Application</button>
                  </form>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 text-left flex flex-col gap-4 font-mono text-xs text-zinc-500 uppercase leading-relaxed">
              <div className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-4">
                <h3 className="text-xs font-bold tracking-widest text-zinc-400 uppercase flex items-center gap-1.5">
                  <ArrowRightLeft size={13} className="text-green-400" /> Transfer Policies
                </h3>
                <p>Members can apply for department cell transfers once per semester cycle. Applications are routed to the Cabinet Head / Superadmin cell for review.</p>
                <p>Transfer checks evaluate:</p>
                <ul className="list-disc list-inside flex flex-col gap-1 bg-zinc-950/50 p-4 rounded-xl border border-zinc-900">
                  <li>Active XP points contribution (must have at least 150 XP).</li>
                  <li>Target cell capability checks.</li>
                  <li>Reference check with current core leads.</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* PANEL 6: INTAKE PANEL */}
        {activeTab === "inductions" && canViewIntake && (
          <div className="flex flex-col gap-6 text-left">
            <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
              <ShieldCheck size={13} /> Active Inductions Pipeline ({candidates.length} Applicants)
            </h3>

            <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">
                    <th className="p-4">Applicant Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Target Cell</th>
                    <th className="p-4">Uplink Status</th>
                    <th className="p-4">Intake Score</th>
                    <th className="p-4 text-right">Pipeline Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900">
                  {candidates.map(c => (
                    <tr key={c.id} className="hover:bg-zinc-900/10">
                      <td className="p-4 text-white font-bold">{c.name}</td>
                      <td className="p-4 text-zinc-400">{c.email}</td>
                      <td className="p-4 text-blue-400">{c.dept.toUpperCase()}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                          c.status === "Selected" ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                        }`}>{c.status}</span>
                      </td>
                      <td className="p-4 font-bold text-green-400">{c.score} / 10</td>
                      <td className="p-4 text-right flex justify-end gap-2">
                        {c.status !== "Selected" && (
                          <button 
                            className="primary py-1 px-2.5 text-[10px] min-height-auto bg-green-500 text-black border-transparent"
                            onClick={() => handleCandidateStatus(c.id, "Selected")}
                          >
                            Mark Selected
                          </button>
                        )}
                        {c.status !== "Task Review" && (
                          <button 
                            className="secondary py-1 px-2.5 text-[10px] min-height-auto"
                            onClick={() => handleCandidateStatus(c.id, "Task Review")}
                          >
                            Assign Task Review
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PANEL 7: SUPERADMIN SETTINGS */}
        {activeTab === "admin" && isSuperadmin && (
          <div className="flex flex-col gap-6 text-left">
            <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
              <AlertTriangle size={13} className="text-yellow-500" /> Superadmin Granular Capabilities
            </h3>
            <div className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-4 text-sm font-mono text-zinc-400">
              <p>Configure which departments have access to global components of the club.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                {['Projects Hub', 'Leaderboard', 'Certificates', 'Hall of Fame', 'Legacy', 'Event Management'].map(cap => (
                  <div key={cap} className="border border-zinc-900 p-4 rounded-xl flex flex-col gap-2">
                    <span className="text-white font-bold">{cap}</span>
                    <label className="text-xs">Allowed Departments:</label>
                    <input type="text" className="bg-zinc-900 border border-zinc-800 rounded p-2 text-xs w-full" placeholder="e.g. dev, con, eve" defaultValue={cap === 'Event Management' ? 'eve' : 'dev, tec'} />
                  </div>
                ))}
              </div>
              <button className="primary self-start mt-4">Save Configurations</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default MembersDashboard;
