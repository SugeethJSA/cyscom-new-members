import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Users, CheckSquare, FolderOpen, Calendar, HelpCircle, ArrowRightLeft, 
  Plus, Check, Trash2, Download, Upload, AlertTriangle, ShieldCheck, Mail, ArrowRight,
  Menu, X, Video, Edit3, Grid, Cpu, Radio, Settings, Terminal
} from "lucide-react";
import Button from "../components/Button";
import { apiRequest } from "../utils/api";
import DashboardShell from "../components/DashboardShell";
import CommandPalette from "../components/CommandPalette";
import RecruitmentsAdmin from "./RecruitmentsAdmin";
import IntakeSettings from "./IntakeSettings";
import GlobalUsersManager from "./GlobalUsersManager";
import UserGroupsManager from "./UserGroupsManager";
import GlobalStandardExpenses from "../components/GlobalStandardExpenses";
import { hasPermission } from "../utils/permissions";
import MonthlyCalendar from "../components/MonthlyCalendar";

import ProjectsMatrix from "../components/dashboard/ProjectsMatrix";
import EventsProtocol from "../components/dashboard/EventsProtocol";
import CertificatesTerminal from "../components/dashboard/CertificatesTerminal";
import LegacyHonorRoll from "../components/dashboard/LegacyHonorRoll";
import BlogsManager from "../components/dashboard/BlogsManager";
import WriteupsManager from "../components/dashboard/WriteupsManager";

export function MembersDashboard({ currentUser }) {
  // Active inner view tab
  const [activeTab, setActiveTab] = useState("overview"); // overview, dept, tasks, files, meets, transfers, inductions
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  
  const userRoles = Array.isArray(currentUser?.role) ? currentUser.role : [currentUser?.role].filter(Boolean);

  const canManageTasks = hasPermission(currentUser, "manage_tasks");
  const canManageMeetings = hasPermission(currentUser, "manage_meetings");
  const canManageTransfers = hasPermission(currentUser, "manage_transfers");
  const canViewIntake = hasPermission(currentUser, "view_intake");
  const canManageResources = hasPermission(currentUser, "manage_resources");
  const isSuperadmin = hasPermission(currentUser, "access_superadmin");

  const [activeDept, setActiveDept] = useState("dev");
  const deptLabels = {
    dev: "Developers & Operations",
    con: "Content & Editorial",
    tec: "Technical CTF & Security",
    des: "Creative Design & UI/UX",
    soc: "Social Media & Public Relations",
    eve: "Event Management Suite"
  };

  // 2. Task board states
  const [tasks, setTasks] = useState([]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskDept, setNewTaskDept] = useState("dev");
  const [newTaskPoints, setNewTaskPoints] = useState(50);
  
  const [deptUsers, setDeptUsers] = useState([]);
  const [selectedAssignees, setSelectedAssignees] = useState([]);
  const [isTasksLoading, setIsTasksLoading] = useState(false);

  // 3. Resource Vault state
  const [resources, setResources] = useState([]);
  const [isResourcesLoading, setIsResourcesLoading] = useState(false);
  const [newResName, setNewResName] = useState("");
  const [newResUrl, setNewResUrl] = useState("");

  // 4. Meetings state
  const [meetings, setMeetings] = useState([]);
  const [isMeetingsLoading, setIsMeetingsLoading] = useState(false);
  const [newMeetTitle, setNewMeetTitle] = useState("");
  const [newMeetDate, setNewMeetDate] = useState("");
  const [newMeetTime, setNewMeetTime] = useState("");
  const [newMeetDept, setNewMeetDept] = useState("all");
  const [newMeetLoc, setNewMeetLoc] = useState("");
  const [isVirtualMeet, setIsVirtualMeet] = useState(true);
  const [editingMeeting, setEditingMeeting] = useState(null);

  // Kanban & Task Modal State
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskComments, setTaskComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [isCommentsLoading, setIsCommentsLoading] = useState(false);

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

  const loadTasks = async () => {
    setIsTasksLoading(true);
    try {
      const res = await apiRequest("/api/tasks");
      setTasks(res.tasks || []);
    } catch (err) {
      console.error("Failed to load tasks", err);
    } finally {
      setIsTasksLoading(false);
    }
  };

  const [projects, setProjects] = useState([]);
  const [newTaskProject, setNewTaskProject] = useState("");

  const loadProjects = async () => {
    try {
      const res = await apiRequest("/api/projects");
      setProjects(res.projects || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadMeetings = async () => {
    setIsMeetingsLoading(true);
    try {
      const res = await apiRequest("/api/meetings");
      setMeetings(res.meetings || []);
    } catch (err) {
      console.error("Failed to load meetings", err);
    } finally {
      setIsMeetingsLoading(false);
    }
  };

  const loadResources = async () => {
    setIsResourcesLoading(true);
    try {
      const res = await apiRequest("/api/resources");
      setResources(res.resources || []);
    } catch (err) {
      console.error("Failed to load resources", err);
    } finally {
      setIsResourcesLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "tasks") {
      loadTasks();
      if (canManageTasks) loadProjects();
    }
    if (activeTab === "meets") loadMeetings();
    if (activeTab === "files") loadResources();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === "tasks" && canManageTasks) {
      apiRequest(`/api/tasks/users/${newTaskDept}`).then(res => {
        setDeptUsers(res.users || []);
        setSelectedAssignees([]);
      }).catch(console.error);
    }
  }, [newTaskDept, activeTab, canManageTasks]);

  // Tasks actions
  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle || selectedAssignees.length === 0) {
      alert("Please enter a title and select at least one assignee.");
      return;
    }
    try {
      const res = await apiRequest("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          title: newTaskTitle,
          description: newTaskDesc,
          department: newTaskDept,
          points_reward: Number(newTaskPoints),
          assigned_user_ids: selectedAssignees,
          project_id: newTaskProject || null
        })
      });
      if (res.task) {
        setTasks([res.task, ...tasks]);
        setNewTaskTitle("");
        setNewTaskDesc("");
        setNewTaskProject("");
        setSelectedAssignees([]);
      }
    } catch (err) {
      alert("Failed to create task: " + err.message);
    }
  };

  const handleUpdateStatus = async (id, nextStatus) => {
    try {
      const res = await apiRequest(`/api/tasks/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.task) {
        setTasks(tasks.map(t => t.id === id ? res.task : t));
      }
    } catch (err) {
      alert("Failed to update task: " + err.message);
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      await apiRequest(`/api/tasks/${id}`, { method: "DELETE" }); // Assuming delete route exists or can be bypassed
      setTasks(tasks.filter(t => t.id !== id));
      if (selectedTask?.id === id) setSelectedTask(null);
    } catch (err) {
      alert("Task deletion via UI is disabled to preserve ledger history, or " + err.message);
    }
  };

  // Drag and Drop Handlers
  const handleDragStart = (e, taskId) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e, nextStatus) => {
    e.preventDefault();
    if (!draggedTaskId) return;
    const task = tasks.find(t => t.id === draggedTaskId);
    if (task && task.status !== nextStatus) {
      await handleUpdateStatus(draggedTaskId, nextStatus);
    }
    setDraggedTaskId(null);
  };

  // Task Modal Handlers
  const handleOpenTaskModal = async (task) => {
    setSelectedTask(task);
    setIsCommentsLoading(true);
    try {
      const res = await apiRequest(`/api/tasks/${task.id}/comments`);
      setTaskComments(res.comments || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsCommentsLoading(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment && !newLinkUrl) return;
    try {
      const res = await apiRequest(`/api/tasks/${selectedTask.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ comment: newComment, link_url: newLinkUrl })
      });
      setTaskComments([...taskComments, res.comment]);
      setNewComment("");
      setNewLinkUrl("");
    } catch (err) {
      alert("Failed to post update: " + err.message);
    }
  };

  // Files actions
  const handleCreateResource = async (e) => {
    e.preventDefault();
    if (!newResName || !newResUrl) return;
    try {
      const res = await apiRequest("/api/resources", {
        method: "POST",
        body: JSON.stringify({ name: newResName, url: newResUrl })
      });
      if (res.resource) {
        setResources([res.resource, ...resources]);
        setNewResName("");
        setNewResUrl("");
      }
    } catch (err) {
      alert("Failed to share resource link: " + err.message);
    }
  };

  const handleDeleteResource = async (id) => {
    try {
      await apiRequest(`/api/resources/${id}`, { method: "DELETE" });
      setResources(resources.filter(r => r.id !== id));
    } catch (err) {
      alert("Failed to remove resource: " + err.message);
    }
  };

  // Meetings action
  const handleCreateOrUpdateMeeting = async (e) => {
    e.preventDefault();
    if (!newMeetTitle || !newMeetDate || !newMeetTime) return;
    try {
      const payload = {
        title: newMeetTitle,
        date: newMeetDate,
        time: newMeetTime,
        department: newMeetDept,
        location: newMeetLoc || (isVirtualMeet ? "Virtual Node" : "Offline Venue")
      };

      if (editingMeeting) {
        const res = await apiRequest(`/api/meetings/${editingMeeting.id}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        if (res.meeting) {
          setMeetings(meetings.map(m => m.id === editingMeeting.id ? res.meeting : m));
          setEditingMeeting(null);
        }
      } else {
        const res = await apiRequest("/api/meetings", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        if (res.meeting) {
          setMeetings([...meetings, res.meeting].sort((a,b) => new Date(a.date) - new Date(b.date)));
        }
      }

      setNewMeetTitle("");
      setNewMeetDate("");
      setNewMeetTime("");
      setNewMeetLoc("");
      setNewMeetDept("all");
    } catch (err) {
      alert("Failed to save meeting: " + err.message);
    }
  };

  const startEditMeeting = (m) => {
    setEditingMeeting(m);
    setNewMeetTitle(m.title);
    setNewMeetDate(m.date.split("T")[0]); // Format YYYY-MM-DD
    setNewMeetTime(m.time);
    setNewMeetDept(m.department || m.dept || "all");
    setNewMeetLoc(m.location);
    setIsVirtualMeet(m.location.toLowerCase().includes("virtual") || m.location.toLowerCase().includes("discord") || m.location.toLowerCase().includes("teams") || m.location.toLowerCase().includes("meet"));
  };

  const handleDeleteMeeting = async (id) => {
    try {
      await apiRequest(`/api/meetings/${id}`, { method: "DELETE" });
      setMeetings(meetings.filter(m => m.id !== id));
    } catch (err) {
      alert("Failed to delete meeting: " + err.message);
    }
  };

  const handleRSVP = async (id, status) => {
    try {
      await apiRequest(`/api/meetings/${id}/rsvp`, {
        method: "POST",
        body: JSON.stringify({ status })
      });
      loadMeetings(); // Reload to get updated counts and user status
    } catch (err) {
      alert("Failed to RSVP: " + err.message);
    }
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

  const navTabs = [
    { id: "overview", name: "System Overview", icon: <Grid size={16} /> },
    { id: "dept", name: "Cell Details", icon: <Users size={16} /> },
    { id: "tasks", name: "Task Operations", icon: <CheckSquare size={16} /> },
    { id: "files", name: "Asset Matrix", icon: <FolderOpen size={16} /> },
    { id: "meets", name: "Sync Uplinks", icon: <Calendar size={16} /> },
    ...(canManageTransfers ? [{ id: "transfers", name: "Transfer Hub", icon: <ArrowRightLeft size={16} /> }] : []),
    ...(canViewIntake ? [{ id: "inductions", name: "Intake Panel", icon: <HelpCircle size={16} /> }] : []),
    ...(isSuperadmin ? [
      { id: "projects", name: "Projects Matrix", icon: <Cpu size={16} /> },
      { id: "events", name: "Events Protocol", icon: <Radio size={16} /> },
      { id: "certificates", name: "Certificates Terminal", icon: <ShieldCheck size={16} /> },
      { id: "legacy", name: "Legacy & Honor", icon: <Check size={16} /> },
      { id: "admin", name: "Security & Access", icon: <ShieldCheck size={16} /> }
    ] : []),
    { id: "blogs", name: "Blogs Content", icon: <Edit3 size={16} /> },
    { id: "writeups", name: "CTF Writeups", icon: <Edit3 size={16} /> },
    { id: "account", name: "Account Settings", icon: <Settings size={16} /> }
  ];

  const commandActions = [
    { label: "Go to System Overview", icon: <Grid size={14} />, onExecute: () => setActiveTab("overview") },
    { label: "Go to Task Operations", icon: <CheckSquare size={14} />, onExecute: () => setActiveTab("tasks") },
    { label: "Go to Asset Matrix", icon: <FolderOpen size={14} />, onExecute: () => setActiveTab("files") },
    { label: "Go to Sync Uplinks", icon: <Calendar size={14} />, onExecute: () => setActiveTab("meets") },
    { label: "Open Account Settings", icon: <Settings size={14} />, onExecute: () => setActiveTab("account") },
  ];

  return (
    <DashboardShell 
      title="Members Dashboard"
      tabs={navTabs} 
      activeTab={activeTab} 
      setActiveTab={setActiveTab}
      userContext={`Groups: ${Array.isArray(currentUser?.user_groups) ? currentUser.user_groups.length : 0}`}
    >
      <CommandPalette isOpen={isCommandPaletteOpen} setIsOpen={setIsCommandPaletteOpen} actions={commandActions} />
      
      {/* PANEL 0: OVERVIEW / STATS (Replaces Hub) */}
      {activeTab === "overview" && (
        <section className="flex flex-col items-center justify-center min-h-[60vh] text-center w-full max-w-4xl mx-auto">
          <div className="flex items-center gap-1.5 justify-center mb-4 text-green-400 font-mono text-xs uppercase tracking-widest">
            <ShieldCheck size={16} /> secure node established
            <span className="ml-2 text-zinc-500 flex items-center gap-1"><kbd className="bg-zinc-800 px-1 rounded">Ctrl</kbd> + <kbd className="bg-zinc-800 px-1 rounded">K</kbd> to execute commands</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black font-zentry tracking-tight uppercase leading-none mb-6">
            INTEGRATED <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 via-emerald-400 to-blue-500">OPERATIONS CONTROL</span>
          </h1>
          <p className="text-zinc-400 text-xs md:text-sm max-w-2xl mx-auto font-mono uppercase tracking-wide leading-relaxed mb-8">
            Welcome back, <span className="text-white font-bold">{currentUser?.username || currentUser?.name}</span>. You have <span className="text-yellow-400">{userRoles.join(", ").toUpperCase()}</span> role.
          </p>
          
          {/* NEXT MEETING COUNTDOWN */}
          {(() => {
            const futureMeetings = meetings
              .filter(m => new Date(m.date + 'T' + m.time) > new Date() && m.user_rsvp_status === 'attending')
              .sort((a,b) => new Date(a.date + 'T' + a.time) - new Date(b.date + 'T' + b.time));
            const nextMeeting = futureMeetings[0];

            if (!nextMeeting) return null;

            return (
              <div className="mb-12 panel bg-blue-900/10 border-blue-500/30 flex flex-col items-center justify-center p-4 w-full max-w-md mx-auto glow-effect">
                <span className="text-blue-400 text-[10px] font-mono uppercase tracking-widest mb-2 flex items-center gap-2"><Radio size={14} className="animate-pulse" /> Next Confirmed Sync Uplink</span>
                <span className="text-2xl font-black text-white">{nextMeeting.title}</span>
                <span className="text-xs text-zinc-400 font-mono mt-1">{new Date(nextMeeting.date).toDateString()} @ {nextMeeting.time}</span>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
              <div className="panel bg-zinc-950/80 border-zinc-900 flex flex-col items-center justify-center p-6 glow-effect">
                <CheckSquare size={24} className="text-green-400 mb-3" />
                <span className="text-3xl font-black text-white">{tasks.length}</span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Active Tasks</span>
              </div>
              <div className="panel bg-zinc-950/80 border-zinc-900 flex flex-col items-center justify-center p-6 glow-effect">
                <Calendar size={24} className="text-blue-400 mb-3" />
                <span className="text-3xl font-black text-white">{meetings.length}</span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Scheduled Meets</span>
              </div>
              <div className="panel bg-zinc-950/80 border-zinc-900 flex flex-col items-center justify-center p-6 glow-effect">
                <FolderOpen size={24} className="text-yellow-400 mb-3" />
                <span className="text-3xl font-black text-white">{resources.length}</span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Vault Assets</span>
              </div>
              <div className="panel bg-zinc-950/80 border-zinc-900 flex flex-col items-center justify-center p-6 glow-effect">
                <ShieldCheck size={24} className="text-purple-400 mb-3" />
                <span className="text-3xl font-black text-white">{userRoles.length}</span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Active Roles</span>
              </div>
            </div>
          </section>
        )}
        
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
                          : "bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-800"
                      }`}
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
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Create Task (Admins/Core only) */}
            <div className="lg:col-span-1 flex flex-col gap-6">
              {canManageTasks ? (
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

                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5 mt-2">
                      Link to Project (Optional)
                      <select value={newTaskProject} onChange={e => setNewTaskProject(e.target.value)}>
                        <option value="">-- No Project --</option>
                        {projects.filter(p => p.status !== 'completed').map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </label>
                    
                    <div className="flex flex-col gap-2 mt-2">
                      <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider">
                        Select Assignees *
                      </label>
                      <div className="max-h-48 overflow-y-auto bg-black/40 border border-zinc-800 rounded-md p-2 flex flex-col gap-2">
                        {deptUsers.length === 0 ? (
                          <div className="text-zinc-600 text-xs text-center py-2">No users found in this department.</div>
                        ) : (
                          deptUsers.map(u => (
                            <label key={u.id} className="flex items-center justify-between text-sm cursor-pointer p-1.5 hover:bg-zinc-800/50 rounded transition-colors">
                              <div className="flex items-center gap-2">
                                <input 
                                  type="checkbox" 
                                  className="accent-green-500"
                                  checked={selectedAssignees.includes(u.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) setSelectedAssignees([...selectedAssignees, u.id]);
                                    else setSelectedAssignees(selectedAssignees.filter(id => id !== u.id));
                                  }}
                                />
                                <span className="text-zinc-300 font-semibold">{u.name}</span>
                              </div>
                              <span className="text-blue-400 text-xs font-mono font-bold bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">{u.points || 0} XP</span>
                            </label>
                          ))
                        )}
                      </div>
                    </div>
                    
                    <button type="submit" disabled={isTasksLoading} className="primary mt-4 w-full disabled:opacity-50">Assign task node</button>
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

            {/* Tasks Kanban Board */}
            <div className="lg:col-span-3 flex flex-col gap-6 text-left">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                  <CheckSquare size={13} /> Task Matrix Kanban ({tasks.length})
                </h3>
              </div>
              
              {isTasksLoading ? (
                <div className="text-zinc-500 text-sm py-4">Syncing tasks from server...</div>
              ) : tasks.length === 0 ? (
                <div className="text-zinc-600 text-sm py-4 border border-dashed border-zinc-800 rounded-lg text-center p-8">No active tasks in the ledger.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Pending Column */}
                  <div 
                    className="flex flex-col gap-3 min-h-[200px] p-2 bg-zinc-950/50 rounded-xl border border-zinc-900 transition-colors"
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, 'pending')}
                  >
                    <h4 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-2 flex items-center gap-2 px-2 pt-2">
                      <span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></span> Pending Actions
                    </h4>
                    {tasks.filter(t => t.status === 'pending').map(t => (
                      <TaskCard 
                        key={t.id} t={t} onUpdate={handleUpdateStatus} onDelete={handleDeleteTask} canManageTasks={canManageTasks} 
                        onDragStart={handleDragStart} onClick={() => handleOpenTaskModal(t)}
                      />
                    ))}
                  </div>
                  {/* In Progress Column */}
                  <div 
                    className="flex flex-col gap-3 min-h-[200px] p-2 bg-zinc-950/50 rounded-xl border border-zinc-900 transition-colors"
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, 'in_progress')}
                  >
                    <h4 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-2 flex items-center gap-2 px-2 pt-2">
                      <span className="w-2 h-2 rounded-full bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.5)]"></span> In Progress
                    </h4>
                    {tasks.filter(t => t.status === 'in_progress').map(t => (
                      <TaskCard 
                        key={t.id} t={t} onUpdate={handleUpdateStatus} onDelete={handleDeleteTask} canManageTasks={canManageTasks} 
                        onDragStart={handleDragStart} onClick={() => handleOpenTaskModal(t)}
                      />
                    ))}
                  </div>
                  {/* Completed / Verify Column */}
                  <div 
                    className="flex flex-col gap-3 min-h-[200px] p-2 bg-zinc-950/50 rounded-xl border border-zinc-900 transition-colors"
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, 'completed')}
                  >
                    <h4 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-2 flex items-center gap-2 px-2 pt-2">
                      <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></span> Completed / Verify
                    </h4>
                    {tasks.filter(t => t.status === 'completed').map(t => (
                      <TaskCard 
                        key={t.id} t={t} onUpdate={handleUpdateStatus} onDelete={handleDeleteTask} canManageTasks={canManageTasks} 
                        onDragStart={handleDragStart} onClick={() => handleOpenTaskModal(t)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PANEL 3: RESOURCE VAULT */}
        {activeTab === "files" && (
          <div className="flex flex-col gap-6 text-left">
            <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
              <FolderOpen size={13} /> Organization Assets Vault ({resources.length})
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-1">
                <form onSubmit={handleCreateResource} className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-4">
                  <h4 className="text-md font-bold uppercase tracking-wider text-green-400">Share Resource Link</h4>
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Asset Name *
                    <input type="text" required placeholder="e.g. Branding Kit 2026" value={newResName} onChange={e => setNewResName(e.target.value)} />
                  </label>
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Public Link (URL) *
                    <input type="url" required placeholder="https://drive.google.com/..." value={newResUrl} onChange={e => setNewResUrl(e.target.value)} />
                  </label>
                  <button type="submit" disabled={isResourcesLoading} className="primary mt-2">Publish Link</button>
                </form>
              </div>

              <div className="md:col-span-2 bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden shadow-xl">
                {isResourcesLoading ? (
                  <div className="p-8 text-center text-zinc-500 text-sm">Syncing resources...</div>
                ) : resources.length === 0 ? (
                  <div className="p-8 text-center text-zinc-600 text-sm">No resources published yet.</div>
                ) : (
                  <table className="w-full text-left border-collapse font-mono text-xs">
                    <thead>
                      <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">
                        <th className="p-4">Asset Name</th>
                        <th className="p-4">Provider</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900">
                      {resources.map(r => (
                        <tr key={r.id} className="hover:bg-zinc-900/10 transition-colors">
                          <td className="p-4 text-white font-bold flex items-center gap-2">
                            <FolderOpen size={14} className="text-blue-400" />
                            {r.name}
                          </td>
                          <td className="p-4 text-green-400">{r.uploader_name || "Unknown"}</td>
                          <td className="p-4 text-right flex justify-end gap-2">
                            <a 
                              href={r.url} 
                              target="_blank" 
                              rel="noreferrer"
                              className="secondary py-1 px-2.5 text-[10px] min-height-auto flex items-center gap-1 no-underline"
                            >
                              Open Link
                            </a>
                            {canManageResources && (
                              <button 
                                className="danger py-1 px-2 text-[10px] min-height-auto"
                                onClick={() => handleDeleteResource(r.id)}
                              >
                                <Trash2 size={10} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PANEL 4: MEETINGS (Calendar Grid) */}
        {activeTab === "meets" && (
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
            {/* Create meeting form (Only for cabinet/core) */}
            <div className="xl:col-span-1 flex flex-col gap-6 text-left order-2 xl:order-1">
              {canManageMeetings ? (
                <div className="panel bg-zinc-955 border-zinc-900 sticky top-4">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-md font-bold uppercase tracking-wider text-green-400">
                      {editingMeeting ? "Edit Session" : "Schedule Session"}
                    </h3>
                    {editingMeeting && (
                      <button onClick={() => {
                        setEditingMeeting(null);
                        setNewMeetTitle(""); setNewMeetDate(""); setNewMeetTime(""); setNewMeetLoc("");
                      }} className="text-zinc-500 hover:text-white"><X size={14} /></button>
                    )}
                  </div>
                  
                  <form onSubmit={handleCreateOrUpdateMeeting} className="flex flex-col gap-4">
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Session Title *
                      <input type="text" required placeholder="e.g. CTF Prep Check-in" value={newMeetTitle} onChange={e => setNewMeetTitle(e.target.value)} />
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
                        <option value="leads">Leads Only</option>
                        <option value="cabinet">Cabinet Only</option>
                        {Object.keys(deptLabels).map(key => (
                          <option key={key} value={key}>{deptLabels[key].split(" ")[0]}</option>
                        ))}
                      </select>
                    </label>
                    
                    <div className="flex flex-col gap-2 mt-2">
                      <span className="text-xs uppercase text-zinc-500 font-bold tracking-wider">Venue Mode</span>
                      <div className="flex gap-2 bg-zinc-900/50 p-1 border border-zinc-800 rounded-lg">
                        <button type="button" onClick={() => setIsVirtualMeet(true)} className={`flex-1 py-1.5 text-[10px] font-bold rounded uppercase ${isVirtualMeet ? 'bg-green-500 text-black' : 'text-zinc-400'}`}>Virtual</button>
                        <button type="button" onClick={() => setIsVirtualMeet(false)} className={`flex-1 py-1.5 text-[10px] font-bold rounded uppercase ${!isVirtualMeet ? 'bg-green-500 text-black' : 'text-zinc-400'}`}>Offline</button>
                      </div>
                    </div>

                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      {isVirtualMeet ? "Platform / Link" : "Venue Location"}
                      <input type="text" placeholder={isVirtualMeet ? "e.g. Teams Link, Discord" : "e.g. Anna Audi, TT-Gallery 1"} value={newMeetLoc} onChange={e => setNewMeetLoc(e.target.value)} />
                    </label>
                    
                    <button type="submit" className="primary mt-4 w-full">{editingMeeting ? "Save Changes" : "Schedule Session"}</button>
                  </form>
                </div>
              ) : (
                <div className="panel bg-zinc-955 border-zinc-900 text-center flex flex-col items-center gap-3">
                  <AlertTriangle size={32} className="text-yellow-500" />
                  <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">View Only Access</h3>
                  <p className="text-zinc-500 text-[10px] font-mono uppercase leading-relaxed">
                    General member nodes cannot schedule sessions. Only Cabinet Nodes can issue new meetings.
                  </p>
                </div>
              )}
            </div>

            {/* Meetings Calendar Grid View */}
            <div className="xl:col-span-3 flex flex-col gap-6 text-left order-1 xl:order-2">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                  <Calendar size={13} /> Interactive Calendar Matrix
                </h3>
              </div>

              {isMeetingsLoading ? (
                <div className="text-zinc-500 text-sm py-4 col-span-2">Syncing communications uplink...</div>
              ) : (
                <div className="flex flex-col gap-8">
                  {/* Calendar View */}
                  <MonthlyCalendar 
                    meetings={meetings} 
                    handleRSVP={handleRSVP} 
                    canManageMeetings={canManageMeetings} 
                    startEditMeeting={startEditMeeting} 
                    handleDeleteMeeting={handleDeleteMeeting} 
                  />

                  {/* List View for detailed RSVPs */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {meetings.length === 0 ? (
                      <div className="text-zinc-600 text-sm py-4 border border-dashed border-zinc-800 rounded-lg text-center p-8 col-span-2">No active meetings scheduled.</div>
                    ) : (
                      meetings.map(m => {
                        const isVirt = m.location?.toLowerCase().includes("virtual") || m.location?.toLowerCase().includes("discord") || m.location?.toLowerCase().includes("teams") || m.location?.toLowerCase().includes("meet");
                        const rsvpCount = m.rsvp_count || 0;
                        const userStatus = m.user_rsvp_status;

                        return (
                          <article key={m.id} className={`panel bg-zinc-955 border-zinc-900 flex flex-col gap-4 text-left group hover:border-${isVirt ? 'blue' : 'green'}-500/30 transition-all relative`}>
                            <div className="flex justify-between items-start">
                              <span className={`bg-${isVirt ? 'blue' : 'green'}-500/10 text-${isVirt ? 'blue' : 'green'}-400 border border-${isVirt ? 'blue' : 'green'}-500/20 px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase`}>
                                {(m.department || m.dept || "all").toUpperCase()}
                              </span>
                              <span className="text-zinc-500 font-mono text-[9px]">{m.date.split("T")[0]} | {m.time}</span>
                            </div>

                            <div>
                              <h4 className="text-sm font-bold text-white uppercase mb-1">{m.title}</h4>
                              <span className="text-[10px] font-mono text-zinc-500 uppercase block">
                                {isVirt ? `Link: ${m.location}` : `Venue: ${m.location}`}
                              </span>
                              <div className="flex items-center justify-between mt-2">
                                <span className="text-[9px] font-mono text-zinc-600 uppercase block mt-1">Host: {m.created_by_name}</span>
                                <span className="text-[10px] font-mono text-green-500/80 bg-green-500/10 px-1.5 rounded">{rsvpCount} Attending</span>
                              </div>
                            </div>

                            <div className="flex gap-2 mt-2">
                              {userStatus === 'attending' ? (
                                <button 
                                  className="secondary flex-1 py-1.5 text-[10px] bg-green-500/20 border-green-500/50 text-green-400"
                                  onClick={() => handleRSVP(m.id, 'declined')}
                                >
                                  <Check size={12} className="inline mr-1" /> RSVP Confirmed
                                </button>
                              ) : (
                                <button 
                                  className="primary flex-1 py-1.5 text-[10px] shadow-[0_0_10px_rgba(34,197,94,0.15)]"
                                  onClick={() => handleRSVP(m.id, 'attending')}
                                >
                                  RSVP Attend
                                </button>
                              )}

                              {isVirt && (
                                <button 
                                  className="primary flex-1 py-1.5 text-[10px] text-center flex justify-center items-center gap-2"
                                  onClick={() => alert(`Launching session uplink: ${m.location}`)}
                                >
                                  <Video size={12} /> Connect
                                </button>
                              )}
                              
                              {canManageMeetings && (
                                <>
                                  <button 
                                    onClick={() => startEditMeeting(m)}
                                    className="secondary px-2 text-[10px] flex items-center justify-center bg-zinc-900/50 hover:bg-zinc-800"
                                    title="Edit Meeting"
                                  >
                                    <Edit3 size={12} />
                                  </button>
                                  <button 
                                    onClick={() => handleDeleteMeeting(m.id)}
                                    className="danger px-2 text-[10px] flex items-center justify-center bg-transparent border-zinc-800 hover:border-red-500/50 hover:bg-red-500/10"
                                    title="Cancel Meeting"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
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
          <RecruitmentsAdmin currentUser={currentUser} />
        )}

        {/* PANEL PROJECTS MATRIX */}
        {activeTab === "projects" && isSuperadmin && (
          <ProjectsMatrix currentUser={currentUser} />
        )}

        {/* PANEL EVENTS PROTOCOL */}
        {activeTab === "events" && isSuperadmin && (
          <EventsProtocol currentUser={currentUser} />
        )}

        {/* PANEL CERTIFICATES TERMINAL */}
        {activeTab === "certificates" && isSuperadmin && (
          <CertificatesTerminal currentUser={currentUser} />
        )}

        {/* PANEL LEGACY HONOR ROLL */}
        {activeTab === "legacy" && isSuperadmin && (
          <LegacyHonorRoll currentUser={currentUser} />
        )}

        {activeTab === "blogs" && (
          <BlogsManager currentUser={currentUser} />
        )}

        {activeTab === "writeups" && (
          <WriteupsManager currentUser={currentUser} />
        )}

        {/* PANEL 7: SUPERADMIN SETTINGS (Unified Security & Access Terminal) */}
        {activeTab === "admin" && isSuperadmin && (
          <div className="flex flex-col gap-10 text-left">
            <div>
              <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5 mb-4">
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

            <div className="border-t border-zinc-900 pt-10">
              <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5 mb-4">
                <ShieldCheck size={13} className="text-green-500" /> Users Directory Matrix
              </h3>
              <GlobalUsersManager />
            </div>

            <div className="border-t border-zinc-900 pt-10">
              <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5 mb-4">
                <Cpu size={13} className="text-blue-500" /> User Groups Registry
              </h3>
              <UserGroupsManager />
            </div>

            <div className="border-t border-zinc-900 pt-10">
              <GlobalStandardExpenses />
            </div>

            <div className="border-t border-zinc-900 pt-10">
              <IntakeSettings />
            </div>
          </div>
        )}

        {/* PANEL 8: ACCOUNT SETTINGS */}
        {activeTab === "account" && (
          <AccountSettings currentUser={currentUser} />
        )}

      </DashboardShell>
    );
}

function AccountSettings({ currentUser }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [statusMsg, setStatusMsg] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setStatusMsg({ text: "Passwords do not match.", type: "error" });
      return;
    }
    if (newPassword.length < 8) {
      setStatusMsg({ text: "Password must be at least 8 characters.", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest("/api/auth/me/password", {
        method: "PUT",
        body: JSON.stringify({ newPassword })
      });
      if (res.success) {
        setStatusMsg({ text: "Password updated successfully. Next time you login, please use the new password.", type: "success" });
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setStatusMsg({ text: res.message || "Failed to update password.", type: "error" });
      }
    } catch (err) {
      setStatusMsg({ text: err.message || "Network error.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 text-left max-w-lg">
      <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
        <Settings size={13} /> Account Preferences
      </h3>
      
      <div className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-4">
        <h4 className="text-sm font-bold text-white mb-2">Update Credentials</h4>
        {statusMsg.text && (
          <div className={`p-3 rounded text-xs font-mono border ${statusMsg.type === 'error' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-green-500/10 text-green-400 border-green-500/20'}`}>
            {statusMsg.text}
          </div>
        )}
        <form onSubmit={handlePasswordUpdate} className="flex flex-col gap-4">
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            New Password
            <input 
              type="password" 
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded p-2 text-sm w-full font-mono text-white"
            />
          </label>
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Confirm Password
            <input 
              type="password" 
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded p-2 text-sm w-full font-mono text-white"
            />
          </label>
          <button type="submit" disabled={loading} className="primary w-full mt-2">
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}

function TaskCard({ t, onUpdate, onDelete, canManageTasks, onDragStart, onClick }) {
  return (
    <article 
      draggable
      onDragStart={(e) => onDragStart(e, t.id)}
      onClick={onClick}
      className="panel bg-zinc-950 border-zinc-900 hover:border-green-500/50 transition-all flex flex-col gap-4 text-left group cursor-grab active:cursor-grabbing shadow-lg"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="bg-zinc-900 text-zinc-400 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border border-zinc-800">
            {(t.department || t.dept || "all").toUpperCase()}
          </span>
          <span className="text-blue-400 text-[10px] font-mono">{t.points_reward || t.points || 0} XP</span>
        </div>
        <h4 className="text-sm font-bold text-white uppercase group-hover:text-green-400 transition-colors">{t.title}</h4>
        <p className="text-zinc-400 text-[10px] font-mono leading-relaxed line-clamp-2">{t.description || t.desc}</p>
        
        <div className="mt-1 flex flex-col gap-1">
          <span className="text-zinc-600 text-[9px] font-mono uppercase tracking-widest">Assigned Nodes:</span>
          <div className="flex flex-wrap gap-1">
            {t.assigned_to && t.assigned_to.length > 0 ? t.assigned_to.map(a => (
              <span key={a.user_id} className="text-[10px] bg-black/50 border border-zinc-800 px-1.5 py-0.5 rounded text-zinc-400 flex items-center gap-1 shadow-sm">
                {a.name} <span className="text-[9px] text-blue-500/80 font-mono">[{a.points} XP]</span>
              </span>
            )) : (
              <span className="text-zinc-700 text-[10px]">Unassigned</span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-zinc-900 pt-3 mt-auto">
        <div className="flex gap-2">
          {/* Action buttons (only show if not just clicking the card) */}
          <span className="text-[9px] font-mono text-zinc-500 uppercase">Drag to move</span>
        </div>
        
        {canManageTasks && (
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(t.id); }}
            className="danger p-1 text-zinc-600 hover:text-red-400 bg-transparent border-none opacity-0 group-hover:opacity-100 transition-opacity"
            title="Revoke Task"
          >
            <Trash2 size={12} />
          </button>
        )}
      </div>
    </article>
  );
}

export default MembersDashboard;
