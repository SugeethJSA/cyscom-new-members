import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { apiRequest, getCurrentUser } from "../utils/api";
import { decryptQrPayload, hashPayload, hasEncryptedQrShape } from "../utils/crypto";
import { DEFAULT_FIELDS, isFieldVisible, calculateFieldValue } from "../utils/formFields";
import { 
  Activity, Users, QrCode, LogOut, User, Menu, Plus, RefreshCw, Save, Search, 
  Send, ShieldCheck, Trash2, Upload, X, Check, Edit3, ArrowLeft, Camera, CameraOff, Download,
  Settings, Key, AlertTriangle, Play, Pause, RefreshCcw, Grid
} from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import * as XLSX from "xlsx";

export default function EventSuite() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const [eventSession, setEventSession] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState("dashboard"); // dashboard, database, form, qr, users, verification, branding, workstation
  const [eventSettings, setEventSettings] = useState({});
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Scoped Event Auth details
  const [eventEmail, setEventEmail] = useState("");
  const [eventPassword, setEventPassword] = useState("");
  const [eventAuthError, setEventAuthError] = useState("");
  const [eventAuthLoading, setEventAuthLoading] = useState(false);

  // Load event session on startup
  useEffect(() => {
    try {
      const globalUser = getCurrentUser();
      if (globalUser) {
        const userRoles = Array.isArray(globalUser.role) ? globalUser.role : [globalUser.role].filter(Boolean);
        const userDepts = Array.isArray(globalUser.departments) ? globalUser.departments : [globalUser.department].filter(Boolean);
        const userPerms = globalUser.permissions || [];
        
        const isSuper = userRoles.includes("superadmin") || globalUser.global;
        const canManageEvents = isSuper || userPerms.includes("manage_events") || userDepts.includes("eve");
        const isScoped = globalUser.event_slug === slug;
        
        if (canManageEvents || isScoped) {
          const token = sessionStorage.getItem("cyscom_admin_token") || localStorage.getItem("cyscom_admin_token");
          const qrDecryptKey = "Q1lTQ09NX09XQVNQX1NFQ1JFVF9LRVlfMjAyNg==";
          
          setEventSession({
            token,
            user: { 
              id: globalUser.id || "global", 
              email: globalUser.email || globalUser.username + "@cyscomvit.com", 
              name: globalUser.name || globalUser.username, 
              role: canManageEvents ? "admin" : (userRoles[0] || "user")
            },
            qrDecryptKey
          });
          return;
        }
      }

      const cached = localStorage.getItem(`reg-desk-session-${slug}`);
      if (cached) {
        setEventSession(JSON.parse(cached));
      }
    } catch (e) {
      console.warn("Failed to load event session:", e);
    }
  }, [slug]);

  // Load public settings to apply event theme and titles
  useEffect(() => {
    const loadSettings = async () => {
      try {
        setSettingsLoaded(false);
        const res = await apiRequest(`/api/events/${slug}`);
        setEventSettings(res.event || {});
        
        // Apply branding theme if configured
        if (res.event?.logo_url) {
          document.title = `${res.event.name} | Desk Operations`;
        }
      } catch (err) {
        console.warn("Could not load event settings:", err.message);
      } finally {
        setSettingsLoaded(true);
      }
    };
    loadSettings();
  }, [slug]);

  // Authenticate scoped user for this event desk
  const handleEventLogin = async (e) => {
    e.preventDefault();
    setEventAuthError("");
    setEventAuthLoading(true);

    try {
      const res = await apiRequest(`/api/events/${slug}/auth/login`, {
        method: "POST",
        body: JSON.stringify({ email: eventEmail, password: eventPassword })
      });

      if (!res.token) {
        throw new Error("Authentication failed. No token returned.");
      }

      const sessionData = {
        token: res.token,
        qrDecryptKey: res.qrDecryptKey,
        user: res.user,
        capabilities: res.capabilities,
        categoryName: res.categoryName
      };

      localStorage.setItem(`reg-desk-session-${slug}`, JSON.stringify(sessionData));
      setEventSession(sessionData);
      setEventEmail("");
      setEventPassword("");
    } catch (err) {
      setEventAuthError(err instanceof Error ? err.message : "Operator credentials validation failed.");
    } finally {
      setEventAuthLoading(false);
    }
  };

  const handleEventLogout = () => {
    localStorage.removeItem(`reg-desk-session-${slug}`);
    setEventSession(null);
  };

  if (!settingsLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="w-10 h-10 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  // 1. EVENT LOGIN SCREEN (Shown if no session exists)
  if (!eventSession) {
    return (
      <main className="relative min-h-screen flex items-center justify-center bg-black px-6">
        <div className="absolute inset-0 pointer-events-none cyber-grid opacity-20" />
        
        <form onSubmit={handleEventLogin} className="relative z-10 w-full max-w-md bg-zinc-950/90 border border-zinc-900 p-8 rounded-2xl glow-effect">
          <div className="text-center mb-8">
            {eventSettings.logo_url ? (
              <img src={eventSettings.logo_url} alt="Logo" className="w-14 h-14 rounded-xl object-contain mx-auto mb-4 border border-zinc-800" />
            ) : (
              <div className="w-14 h-14 bg-green-500/10 rounded-xl flex items-center justify-center font-bold text-2xl text-green-400 border border-green-500/20 mx-auto mb-4">
                E
              </div>
            )}
            <p className="text-[10px] text-green-400 font-mono tracking-widest uppercase">Event: {slug.toUpperCase()}</p>
            <h2 className="text-2xl font-black font-zentry uppercase tracking-wide mt-1 text-white">
              Operations Login
            </h2>
          </div>

          {eventAuthError && (
            <div className="p-3.5 mb-6 text-xs bg-red-950/20 border border-red-500/20 text-red-400 rounded-xl text-center font-mono">
              {eventAuthError}
            </div>
          )}

          <div className="flex flex-col gap-5">
            <label className="text-zinc-500 font-semibold text-xs uppercase tracking-wider flex flex-col gap-2">
              Operator Email Address
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"><User size={16} /></span>
                <input 
                  type="email" 
                  required 
                  placeholder="operator@cyscomvit.com"
                  className="pl-11 pr-4 py-3 bg-zinc-900/50 border-zinc-800 w-full text-white"
                  value={eventEmail}
                  onChange={e => setEventEmail(e.target.value)}
                />
              </div>
            </label>

            <label className="text-zinc-500 font-semibold text-xs uppercase tracking-wider flex flex-col gap-2">
              Operator Access Key
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"><Key size={16} /></span>
                <input 
                  type="password" 
                  required 
                  placeholder="••••••••"
                  className="pl-11 pr-4 py-3 bg-zinc-900/50 border-zinc-800 w-full text-white"
                  value={eventPassword}
                  onChange={e => setEventPassword(e.target.value)}
                />
              </div>
            </label>

            <button 
              type="submit" 
              disabled={eventAuthLoading}
              className="w-full bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-400 hover:to-blue-500 text-black py-3.5 rounded-xl font-bold uppercase text-xs tracking-wider mt-4 shadow-[0_0_15px_rgba(0,255,65,0.25)] cursor-target disabled:opacity-50"
            >
              {eventAuthLoading ? "Verifying Keys..." : "Access Desk Suite"}
            </button>
            
            <Link to="/events" className="text-center text-[10px] text-zinc-500 hover:text-green-400 font-mono mt-2 flex items-center justify-center gap-1">
              <ArrowLeft size={12} /> Back to Events Catalog
            </Link>
          </div>
        </form>
      </main>
    );
  }

  const isEventAdmin = eventSession.user.role === "admin";
  const tabs = [
    { id: "dashboard", name: "Stats Dashboard", icon: <Activity size={14} />, adminOnly: true },
    { id: "registrations", name: "Registrations", icon: <Users size={14} />, adminOnly: true },
    { id: "form", name: "Form Settings", icon: <Settings size={14} />, adminOnly: true },
    { id: "qr", name: "QR Dispatcher", icon: <Send size={14} />, adminOnly: true },
    { id: "rules", name: "Validation Rules", icon: <ShieldCheck size={14} />, adminOnly: true },
    { id: "users", name: "Staff Users", icon: <User size={14} />, adminOnly: true },
    { id: "categories", name: "Ticket Categories", icon: <Grid size={14} />, adminOnly: true },
    { id: "branding", name: "Branding Theme", icon: <Settings size={14} />, adminOnly: true },
    { id: "logs", name: "Attendee Logs", icon: <Activity size={14} />, adminOnly: false },
    { id: "scan", name: "Scan QR", icon: <QrCode size={14} />, adminOnly: false },
    { id: "search", name: "Database Lookup", icon: <Search size={14} />, adminOnly: false },
    { id: "verify", name: "Verify Proof", icon: <ShieldCheck size={14} />, adminOnly: true },
    { id: "onspot", name: "On-Spot", icon: <Plus size={14} />, adminOnly: false },
    { id: "checkpoint", name: "Scan Checkpoint", icon: <Activity size={14} />, adminOnly: false },
  ];

  // Load public settings to apply event theme and titles
  const loadSettings = async () => {
    try {
      setSettingsLoaded(false);
      const res = await apiRequest(`/api/events/${slug}`);
      setEventSettings(res.event || {});
      
      // Apply branding theme if configured
      if (res.event?.logo_url) {
        document.title = `${res.event.name} | Desk Operations`;
      }
    } catch (err) {
      console.warn("Failed to load event settings:", err.message);
    } finally {
      setSettingsLoaded(true);
    }
  };

  useEffect(() => {
    loadSettings();
  }, [slug]);

  useEffect(() => {
    if (eventSession?.user) {
      const isAdmin = eventSession.user.role === "admin";
      if (!isAdmin) {
        setActiveSubTab("checkpoint");
      } else {
        setActiveSubTab("dashboard");
      }
    }
  }, [eventSession]);

  return (
    <div className="relative min-h-screen bg-black text-white px-6 py-24 md:px-12 lg:px-20">
      {/* Cyber Grid Background */}
      <div className="absolute inset-0 pointer-events-none cyber-grid opacity-15" />

      {/* Header */}
      <header className="relative z-10 flex flex-col md:flex-row justify-between items-center mb-12 border-b border-zinc-900 pb-8 gap-6">
        <div className="flex items-center gap-3">
          {eventSettings.logo_url ? (
            <img src={eventSettings.logo_url} alt="logo" className="w-10 h-10 rounded-xl object-contain border border-zinc-800" />
          ) : (
            <img src="./img/logo.png" alt="CySCOM" className="w-10 h-10 object-contain" />
          )}
          <div>
            <h1 className="text-xl font-black font-zentry tracking-wider uppercase text-glow">{eventSettings.name || slug}</h1>
            <p className="text-[9px] uppercase text-zinc-500 font-mono tracking-widest">Operator: {eventSession.user.email} ({eventSession.user.role})</p>
          </div>
        </div>

        {/* Tab triggers */}
        <div className="flex flex-wrap gap-2 bg-zinc-955 p-1.5 border border-zinc-900 rounded-xl">
          {tabs.filter(t => !t.adminOnly || isEventAdmin).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveSubTab(t.id)}
              className={`cursor-target py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-200 border-none bg-transparent ${
                activeSubTab === t.id ? "bg-green-500 text-black shadow-sm font-extrabold" : "text-zinc-400 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-1.5">{t.icon} {t.name}</span>
            </button>
          ))}
          <button 
            onClick={handleEventLogout}
            className="cursor-target py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider text-red-400 hover:bg-red-500/10 border-none bg-transparent"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* operations workspace content */}
      <main className="relative z-10">
        {activeSubTab === "dashboard" && isEventAdmin && <StatsDashboard slug={slug} session={eventSession} />}
        {activeSubTab === "registrations" && isEventAdmin && <AttendeeDatabase slug={slug} session={eventSession} />}
        {activeSubTab === "form" && isEventAdmin && <FormSettings slug={slug} session={eventSession} />}
        {activeSubTab === "users" && isEventAdmin && <StaffUsersManager slug={slug} session={eventSession} />}
        {activeSubTab === "verify" && isEventAdmin && <VerificationQueue slug={slug} session={eventSession} />}
        
        {/* Dynamic subcomponents */}
        {activeSubTab === "qr" && isEventAdmin && <QrCodeDispatcher slug={slug} session={eventSession} />}
        {activeSubTab === "rules" && isEventAdmin && <ValidationRulesManager slug={slug} session={eventSession} />}
        {activeSubTab === "categories" && isEventAdmin && <TicketCategoriesManager slug={slug} session={eventSession} />}
        {activeSubTab === "branding" && isEventAdmin && <BrandingSettings slug={slug} session={eventSession} eventSettings={eventSettings} onSave={loadSettings} />}
        {activeSubTab === "logs" && <AttendeeLogsView slug={slug} session={eventSession} />}
        {activeSubTab === "scan" && <ScannerWorkstation slug={slug} session={eventSession} />}
        {activeSubTab === "search" && <DatabaseLookupView slug={slug} session={eventSession} />}
        {activeSubTab === "onspot" && <OnSpotRegistration slug={slug} session={eventSession} />}
        {activeSubTab === "checkpoint" && <ScanCheckpointSelector slug={slug} session={eventSession} />}
      </main>
    </div>
  );
}

// ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// OPERATIONS TABS SUB-COMPONENTS
// ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

// 1. LIVE STATS DASHBOARD
function StatsDashboard({ slug, session }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadStats = async () => {
    try {
      const res = await apiRequest(`/api/events/${slug}/stats/dashboard`);
      setStats(res);
      setError("");
    } catch (err) {
      setError("Uplink failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, 6000);
    return () => clearInterval(interval);
  }, [slug]);

  if (loading && !stats) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  const attendeeTotal = Number(stats?.attendees?.total ?? 0);
  const qrTotal = Number(stats?.qr?.total ?? 0);
  const qrSent = Number(stats?.qr?.sent ?? 0);
  const acceptedScans = Number(stats?.scans?.accepted ?? 0);
  const duplicateScans = Number(stats?.scans?.duplicate ?? 0);
  const deniedScans = Number(stats?.scans?.denied ?? 0);
  const foodClaimed = Number(stats?.scans?.food ?? 0);
  const kitClaimed = Number(stats?.scans?.kit ?? 0);

  const cards = [
    { label: "Registrations", value: attendeeTotal },
    { label: "QR Sent / Gen", value: `${qrSent} / ${qrTotal}` },
    { label: "Checked In Scans", value: acceptedScans },
    { label: "Denied / Duplicate", value: `${deniedScans} / ${duplicateScans}` },
    { label: "Fulfillment Food", value: foodClaimed },
    { label: "Fulfillment Kits", value: kitClaimed },
  ];

  return (
    <div className="flex flex-col gap-8 text-left">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-black font-zentry uppercase tracking-wider text-green-400">Live Statistics</h2>
        <button onClick={loadStats} className="secondary flex items-center gap-1.5 py-1.5 px-3 text-[10px] min-height-auto"><RefreshCw size={12} /> Sync Logs</button>
      </div>

      {error && <p className="text-red-400 text-xs font-mono">{error}</p>}

      {/* Grid count cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map((c, i) => (
          <article className="panel bg-zinc-950/80 border-zinc-900 p-5 rounded-2xl flex flex-col justify-between" key={i}>
            <span className="text-[9px] text-zinc-500 uppercase font-mono tracking-widest block mb-2">{c.label}</span>
            <strong className="text-2xl font-bold text-white tracking-tight">{c.value}</strong>
          </article>
        ))}
      </div>

      {/* Details progress bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="panel bg-zinc-950/80 border-zinc-900 rounded-2xl">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-5">Fulfillment Funnel</h3>
          <div className="flex flex-col gap-4">
            <ProgressBar label="Check-in Ratio" value={attendeeTotal ? Math.round((acceptedScans / attendeeTotal) * 100) : 0} detail={`${acceptedScans}/${attendeeTotal} attendees`} />
            <ProgressBar label="QR Code Dispatched" value={qrTotal ? Math.round((qrSent / qrTotal) * 100) : 0} detail={`${qrSent}/${qrTotal} emails`} />
            <ProgressBar label="Food claim ratio" value={acceptedScans ? Math.round((foodClaimed / acceptedScans) * 100) : 0} detail={`${foodClaimed}/${acceptedScans} food packages`} />
            <ProgressBar label="Kit claim ratio" value={acceptedScans ? Math.round((kitClaimed / acceptedScans) * 100) : 0} detail={`${kitClaimed}/${acceptedScans} event kits`} />
          </div>
        </div>

        <div className="panel bg-zinc-950/80 border-zinc-900 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-5">Checkpoint Station Activity</h3>
            <div className="flex flex-col gap-4 text-xs font-mono">
              <div className="flex justify-between p-2.5 bg-zinc-900/30 rounded border border-zinc-900">
                <span className="text-zinc-500">Entry Gates Checkins</span>
                <span className="text-green-400 font-bold">{acceptedScans}</span>
              </div>
              <div className="flex justify-between p-2.5 bg-zinc-900/30 rounded border border-zinc-900">
                <span className="text-zinc-500">Food Station Claims</span>
                <span className="text-green-400 font-bold">{foodClaimed}</span>
              </div>
              <div className="flex justify-between p-2.5 bg-zinc-900/30 rounded border border-zinc-900">
                <span className="text-zinc-500">Kit Station Claims</span>
                <span className="text-green-400 font-bold">{kitClaimed}</span>
              </div>
            </div>
          </div>
          
          <div className="text-[10px] text-zinc-500 font-mono mt-4 leading-relaxed">
            * Dashboard stats automatically refresh every 6 seconds. Scan checkpoints synchronise directly with the cloud database.
          </div>
        </div>
      </div>
    </div>
  );
}

function ProgressBar({ label, value, detail }) {
  return (
    <div className="flex flex-col gap-1.5 text-xs">
      <div className="flex justify-between items-center">
        <strong className="text-zinc-300 font-semibold">{label}</strong>
        <span className="text-zinc-500 font-mono">{detail}</span>
      </div>
      <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-green-500 to-blue-600" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

// 2. ATTENDEE DATABASE
function AttendeeDatabase({ slug, session }) {
  const [attendees, setAttendees] = useState([]);
  const [fields, setFields] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Edit / Add / Import modals state
  const [editingAttendee, setEditingAttendee] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [addValues, setAddValues] = useState({});
  const [showImportModal, setShowImportModal] = useState(false);
  const [excelFile, setExcelFile] = useState(null);
  const [excelPreview, setExcelPreview] = useState(null);
  
  // Single attendee add status
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const fieldsRes = await apiRequest(`/api/events/${slug}/form-fields`);
      setFields(fieldsRes.fields || DEFAULT_FIELDS);

      const attRes = await apiRequest(`/api/events/${slug}/attendees`);
      setAttendees(attRes.attendees || []);
    } catch (e) {
      console.warn("Failed to load registrations database:", e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [slug]);

  // Excel File upload parsing helper
  const handleExcelUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelFile(file);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(sheet);
        
        // Structure preview log
        setExcelPreview({
          totalRows: json.length,
          rows: json.slice(0, 10), // Show top 10 preview
          raw: json
        });
      } catch (err) {
        alert("Failed to parse spreadsheet file: " + err.message);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleCommitExcelImport = async () => {
    if (!excelPreview || !excelPreview.raw) return;

    try {
      setAddLoading(true);
      const attendeesToImport = excelPreview.raw.map(row => {
        // Map excel rows dynamically
        const att = {
          name: row.name || row.Name || "",
          email: row.email || row.Email || "",
          phone: row.phone || row.Phone || "",
          college: row.college || row.College || "",
          department: row.department || row.Department || row.booking_id || "",
          customFields: {}
        };
        // Put other columns into custom fields
        Object.keys(row).forEach(key => {
          if (!["name", "Name", "email", "Email", "phone", "Phone", "college", "College", "department", "Department"].includes(key)) {
            att.customFields[key] = row[key];
          }
        });
        return att;
      });

      // API gateway request for batch import
      await apiRequest(`/api/events/${slug}/attendees/import`, {
        method: "POST",
        body: JSON.stringify({ attendees: attendeesToImport })
      });

      setShowImportModal(false);
      setExcelFile(null);
      setExcelPreview(null);
      loadData();
      alert(`Imported ${attendeesToImport.length} registrations successfully!`);
    } catch (err) {
      alert("Spreadsheet import failed: " + err.message);
    } finally {
      setAddLoading(false);
    }
  };

  // Add individual attendee manually
  const handleManualAddSubmit = async (e) => {
    e.preventDefault();
    setAddError("");
    setAddLoading(true);

    try {
      const payload = {
        name: addValues.name || "",
        email: addValues.email || "",
        phone: addValues.phone || "",
        college: addValues.college || "",
        department: addValues.department || "",
        customFields: { ...addValues }
      };
      
      // Clean customFields from base variables
      ["name", "email", "phone", "college", "department"].forEach(key => delete payload.customFields[key]);

      await apiRequest(`/api/events/${slug}/attendees`, {
        method: "POST",
        body: JSON.stringify(payload)
      });

      setShowAddModal(false);
      setAddValues({});
      loadData();
    } catch (err) {
      setAddError(err.message);
    } finally {
      setAddLoading(false);
    }
  };

  // Save attendee edits
  const handleEditSaveSubmit = async (e) => {
    e.preventDefault();
    if (!editingAttendee) return;

    try {
      const payload = {
        name: editValues.name || "",
        email: editValues.email || "",
        phone: editValues.phone || "",
        college: editValues.college || "",
        department: editValues.department || "",
        customFields: { ...editValues }
      };

      ["name", "email", "phone", "college", "department"].forEach(key => delete payload.customFields[key]);

      await apiRequest(`/api/events/${slug}/attendees/${editingAttendee.id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });

      setEditingAttendee(null);
      loadData();
    } catch (err) {
      alert("Failed to save attendee changes: " + err.message);
    }
  };

  const handleDeleteAttendee = async (attId) => {
    if (!confirm("Are you sure you want to delete this registration? This cannot be undone.")) return;
    try {
      await apiRequest(`/api/events/${slug}/attendees/${attId}`, {
        method: "DELETE"
      });
      setEditingAttendee(null);
      loadData();
    } catch (err) {
      alert("Failed to delete record: " + err.message);
    }
  };

  const filteredAttendees = attendees.filter(att => 
    att.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    att.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    att.college?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeFields = fields.filter(f => f.active);

  return (
    <div className="flex flex-col gap-6 text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-lg font-black font-zentry uppercase tracking-wider text-green-400">Registrations Database</h2>
          <p className="text-[10px] text-zinc-500 font-mono">List and manage participant registrations</p>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"><Search size={14} /></span>
            <input 
              type="text" 
              placeholder="Search registry..." 
              className="pl-9 py-2 text-xs rounded-xl w-full"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          {session.user.role === "admin" && (
            <>
              <button 
                onClick={() => { setAddValues({}); setAddError(""); setShowAddModal(true); }}
                className="secondary py-2 px-3 text-xs flex items-center gap-1 min-height-auto"
              >
                <Plus size={14} /> Add
              </button>
              <button 
                onClick={() => { setExcelFile(null); setExcelPreview(null); setShowImportModal(true); }}
                className="secondary py-2 px-3 text-xs flex items-center gap-1 min-height-auto"
              >
                <Upload size={14} /> Import
              </button>
            </>
          )}
          <a 
            href={`${apiRequest("/api/events") ? getApiBaseUrl() : ""}/api/events/${slug}/attendees/export?token=${session.token}`} 
            download 
            className="secondary py-2 px-3 text-xs flex items-center gap-1 min-height-auto cursor-target"
          >
            <Download size={14} /> Export Excel
          </a>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">
                  <th className="p-4">Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">College / Organization</th>
                  <th className="p-4">Booking ID / Code</th>
                  <th className="p-4">Status</th>
                  {session.user.role === "admin" && <th className="p-4 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {filteredAttendees.map(att => (
                  <tr key={att.id} className="hover:bg-zinc-900/10">
                    <td className="p-4 font-bold text-white flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-green-500/10 text-green-400 flex items-center justify-center font-bold text-[10px]">
                        {att.name?.charAt(0).toUpperCase()}
                      </div>
                      <span className="truncate max-w-[120px]">{att.name}</span>
                    </td>
                    <td className="p-4 text-zinc-400">{att.email}</td>
                    <td className="p-4 text-zinc-500 truncate max-w-[180px]">{att.college || "N/A"}</td>
                    <td className="p-4 text-zinc-500 font-bold text-green-500">{att.department || "N/A"}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        (att.metadata?.verificationStatus || "verified") === "verified"
                          ? "bg-green-500/10 text-green-400 border border-green-500/20"
                          : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                      }`}>
                        {att.metadata?.verificationStatus || "verified"}
                      </span>
                    </td>
                    {session.user.role === "admin" && (
                      <td className="p-4 text-right">
                        <button 
                          onClick={() => {
                            setEditingAttendee(att);
                            setEditValues({
                              name: att.name,
                              email: att.email,
                              phone: att.phone,
                              college: att.college,
                              department: att.department,
                              ...att.metadata?.customFields
                            });
                          }}
                          className="secondary py-1 px-2.5 text-[10px] min-height-auto"
                        >
                          <Edit3 size={11} /> Edit
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual Add Attendee Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 select-none">
          <div className="w-full max-w-lg bg-zinc-955 border border-zinc-900 p-8 rounded-2xl flex flex-col gap-6 glow-effect">
            <div className="flex justify-between items-center border-b border-zinc-900 pb-3">
              <h3 className="text-md font-bold uppercase tracking-wide text-green-400">Add Attendee</h3>
              <button className="text-zinc-500 hover:text-white bg-transparent p-0 border-none" onClick={() => setShowAddModal(false)}>✕</button>
            </div>
            {addError && <p className="text-xs text-red-400 p-2.5 bg-red-950/20 border border-red-500/20 rounded font-mono">{addError}</p>}
            <form onSubmit={handleManualAddSubmit} className="flex flex-col gap-4 max-h-[60vh] overflow-y-auto pr-2">
              {activeFields.map(f => (
                <label key={f.id} className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  {f.label} {f.required && "*"}
                  <input 
                    type={f.fieldType === "email" ? "email" : f.fieldType === "number" ? "number" : "text"} 
                    required={f.required}
                    value={addValues[f.fieldKey] || ""}
                    onChange={e => setAddValues({...addValues, [f.fieldKey]: e.target.value})}
                  />
                </label>
              ))}
              <button type="submit" disabled={addLoading} className="primary mt-4 w-full">Save registration node</button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Attendee Modal */}
      {editingAttendee && (
        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 select-none">
          <div className="w-full max-w-lg bg-zinc-955 border border-zinc-900 p-8 rounded-2xl flex flex-col gap-6 glow-effect">
            <div className="flex justify-between items-center border-b border-zinc-900 pb-3">
              <h3 className="text-md font-bold uppercase tracking-wide text-green-400">Modify Registration</h3>
              <button className="text-zinc-500 hover:text-white bg-transparent p-0 border-none" onClick={() => setEditingAttendee(null)}>✕</button>
            </div>
            <form onSubmit={handleEditSaveSubmit} className="flex flex-col gap-4 max-h-[60vh] overflow-y-auto pr-2">
              {activeFields.map(f => (
                <label key={f.id} className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  {f.label}
                  <input 
                    type={f.fieldType === "email" ? "email" : f.fieldType === "number" ? "number" : "text"} 
                    value={editValues[f.fieldKey] || ""}
                    onChange={e => setEditValues({...editValues, [f.fieldKey]: e.target.value})}
                  />
                </label>
              ))}
              <div className="flex gap-3 mt-4">
                <button type="submit" className="primary flex-1">Save changes</button>
                <button 
                  type="button" 
                  onClick={() => handleDeleteAttendee(editingAttendee.id)}
                  className="danger flex-1"
                >
                  Delete Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Excel Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 select-none">
          <div className="w-full max-w-lg bg-zinc-955 border border-zinc-900 p-8 rounded-2xl flex flex-col gap-6 glow-effect">
            <div className="flex justify-between items-center border-b border-zinc-900 pb-3">
              <h3 className="text-md font-bold uppercase tracking-wide text-green-400">Spreadsheet Importer</h3>
              <button className="text-zinc-500 hover:text-white bg-transparent p-0 border-none" onClick={() => setShowImportModal(false)}>✕</button>
            </div>

            <div className="flex flex-col gap-4">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5 cursor-pointer border-2 border-dashed border-zinc-800 hover:border-green-500/40 rounded-xl p-8 text-center bg-zinc-900/10">
                Choose Excel file (.xlsx)
                <input 
                  type="file" 
                  accept=".xlsx" 
                  className="hidden"
                  onChange={handleExcelUpload}
                />
                <span className="text-[10px] text-zinc-500 font-mono mt-2 block select-none truncate">
                  {excelFile ? excelFile.name : "No file loaded"}
                </span>
              </label>

              {excelPreview && (
                <div className="flex flex-col gap-2 font-mono text-[10px] text-zinc-400">
                  <p className="font-bold text-white uppercase text-xs">Spreadsheet loaded: {excelPreview.totalRows} rows</p>
                  <div className="max-h-28 overflow-y-auto border border-zinc-900 rounded p-2 bg-zinc-950">
                    {excelPreview.rows.map((r, idx) => (
                      <div key={idx} className="truncate border-b border-zinc-900/50 py-1">
                        Row #{idx + 1}: {r.name || r.Name} ({r.email || r.Email})
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button 
                type="button" 
                onClick={handleCommitExcelImport}
                disabled={!excelPreview || addLoading}
                className="primary mt-4 w-full disabled:opacity-50"
              >
                {addLoading ? "Importing rows..." : "Commit batch import"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 3. STAFF USERS MANAGER (Admins and Volunteers scoped to event)
function StaffUsersManager({ slug, session }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form details
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("volunteer");
  const [stations, setStations] = useState(["entry"]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/api/events/${slug}/auth/users`);
      setUsers(res.users || []);
    } catch (e) {
      console.warn("Failed to load staff users list:", e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) return;

    try {
      await apiRequest(`/api/events/${slug}/auth/users`, {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          stations,
          active: true
        })
      });

      setName("");
      setEmail("");
      setPassword("");
      setRole("volunteer");
      setStations(["entry"]);
      loadUsers();
      alert("Staff user provisioned successfully for this event desk!");
    } catch (err) {
      alert("Failed to provision staff: " + err.message);
    }
  };

  const handleRevokeUser = async (userId) => {
    if (!confirm("Are you sure you want to revoke this user's operator access?")) return;
    try {
      await apiRequest(`/api/events/${slug}/auth/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify({
          active: false,
          name: "Revoked",
          email: "revoked@cyscomvit.com",
          role: "volunteer",
          stations: []
        })
      });
      loadUsers();
    } catch (err) {
      alert("Failed to revoke operator access: " + err.message);
    }
  };

  const toggleStation = (st) => {
    if (stations.includes(st)) {
      setStations(stations.filter(s => s !== st));
    } else {
      setStations([...stations, st]);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
      <div className="lg:col-span-1 panel bg-zinc-955 border-zinc-900">
        <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Provision Operator Node</h3>
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Full Name *
            <input type="text" required placeholder="Volunteer Name" value={name} onChange={e => setName(e.target.value)} />
          </label>
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Operator Email *
            <input type="email" required placeholder="vol@cyscomvit.com" value={email} onChange={e => setEmail(e.target.value)} />
          </label>
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Operator Password (min 8 chars) *
            <input type="password" required placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} />
          </label>
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Operations Privilege
            <select value={role} onChange={e => setRole(e.target.value)}>
              <option value="volunteer">Volunteer (Scanner Workstation only)</option>
              <option value="admin">Event Desk Admin (Full check-in controls)</option>
            </select>
          </label>

          {role === "volunteer" && (
            <div className="border-t border-zinc-900 pt-4 mt-2">
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block mb-3">Allowed scan checkpoints:</span>
              <div className="flex flex-col gap-2.5">
                {["entry", "food", "kit", "custom"].map((st) => (
                  <label key={st} className="flex items-center gap-3 cursor-pointer text-xs font-mono text-zinc-400">
                    <input 
                      type="checkbox" 
                      checked={stations.includes(st)} 
                      onChange={() => toggleStation(st)} 
                      className="w-4 h-4 accent-green-400 bg-zinc-900 border-zinc-800" 
                    />
                    Checkpoint: {st.toUpperCase()}
                  </label>
                ))}
              </div>
            </div>
          )}

          <button type="submit" className="primary mt-4 w-full">Provision operator credentials</button>
        </form>
      </div>

      <div className="lg:col-span-2 flex flex-col gap-6">
        <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
          <Users size={13} /> Active Operators list ({users.length})
        </h3>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">
                    <th className="p-4">Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Allowed stations</th>
                    <th className="p-4 text-right">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-zinc-900/10">
                      <td className="p-4 text-white font-bold">{u.name}</td>
                      <td className="p-4 text-zinc-400">{u.email}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          u.role === "admin" ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        }`}>{u.role}</span>
                      </td>
                      <td className="p-4 text-zinc-500">
                        {u.role === "admin" ? "All checkpoints" : u.stations?.join(", ") || "None"}
                      </td>
                      <td className="p-4 text-right">
                        {u.active ? (
                          <button 
                            onClick={() => handleRevokeUser(u.id)}
                            className="danger py-1 px-2.5 text-[10px] min-height-auto"
                          >
                            Revoke
                          </button>
                        ) : (
                          <span className="text-[10px] text-zinc-600 uppercase font-bold tracking-wider">Revoked</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// 4. SCANNER WORKSTATION (QR scanner & logs)
function ScannerWorkstation({ slug, session }) {
  const [station, setStation] = useState("entry");
  const [payload, setPayload] = useState("");
  const [result, setResult] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState("");
  const scannerRef = useRef(null);

  const [scanHistory, setScanHistory] = useState([]);

  useEffect(() => {
    // Get list of cameras
    Html5Qrcode.getCameras()
      .then(devices => {
        if (devices && devices.length > 0) {
          setCameras(devices);
          setSelectedCameraId(devices[0].id);
        }
      })
      .catch(err => console.warn("Could not get cameras list", err));
  }, []);

  const startCamera = async (overrideId) => {
    setCameraError("");
    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode("qr-reader-widget");
      }
      const config = { fps: 10, qrbox: 250 };
      const onScan = (text) => {
        setPayload(text);
        setResult("Payload captured. Dispatching verification uplink...");
      };
      
      const targetId = overrideId || selectedCameraId;
      if (targetId) {
        await scannerRef.current.start(targetId, config, onScan, () => undefined);
      } else {
        await scannerRef.current.start({ facingMode: "environment" }, config, onScan, () => undefined);
      }
      setCameraActive(true);
    } catch (e) {
      setCameraError("Camera initiation failed. Check access permissions.");
      setCameraActive(false);
    }
  };

  const stopCamera = async () => {
    if (!scannerRef.current) return;
    try {
      await scannerRef.current.stop();
    } catch (e) {
      console.log("Camera already stopped");
    }
    scannerRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera().catch(() => undefined);
    };
  }, []);

  const handleCameraSelectChange = async (e) => {
    const newId = e.target.value;
    setSelectedCameraId(newId);
    if (cameraActive) {
      await stopCamera();
      await startCamera(newId);
    }
  };

  // Dispatch barcode payload for verification
  const handleVerifyPayload = async () => {
    if (!payload.trim()) return;

    let attendeeData = null;
    let decrypted = null;

    if (hasEncryptedQrShape(payload)) {
      try {
        // Attempt decryption with AES Key
        decrypted = await decryptQrPayload(payload, session.qrDecryptKey);
      } catch (err) {
        setResult("Decryption failure. Invalid cryptographic signature.");
        return;
      }
    }

    const payloadHashStr = await hashPayload(payload);
    
    // Scan structure
    const scanPayload = {
      encryptedPayload: payload,
      payloadHash: payloadHashStr,
      station,
      scannedAt: new Date().toISOString(),
      offlineCreated: false,
      deviceId: "gateway-ops-console"
    };

    try {
      const response = await apiRequest(`/api/events/${slug}/scans/sync`, {
        method: "POST",
        body: JSON.stringify({ scans: [scanPayload] })
      });

      const resStatus = response.results[0]?.status || "denied";
      const resReason = response.results[0]?.reason || "Validation rejected";
      
      setResult(`${resStatus.toUpperCase()}: ${resReason}`);
      setScanHistory(prev => [{
        time: new Date().toLocaleTimeString(),
        payload: decrypted ? `${decrypted.name || "N/A"} (${decrypted.email})` : payloadHashStr.slice(0, 16),
        status: resStatus,
        reason: resReason
      }, ...prev]);

      setPayload("");
    } catch (err) {
      setResult("Uplink failed: " + err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
      <div className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-4">
        <div className="flex justify-between items-center border-b border-zinc-900 pb-3">
          <div>
            <h3 className="text-md font-bold uppercase tracking-wider text-green-400">Scanner Checkpoint</h3>
            <span className="text-[10px] text-zinc-500 font-mono">Uplink scanning node</span>
          </div>
          <div className="flex gap-2">
            {cameras.length > 0 && (
              <select value={selectedCameraId} onChange={handleCameraSelectChange} className="bg-zinc-900 border-zinc-800 text-[10px] py-1 px-2.5 w-auto">
                {cameras.map(c => <option key={c.id} value={c.id}>{c.label || "Camera"}</option>)}
              </select>
            )}
            <button className="secondary py-1 px-2.5 text-[10px] min-height-auto" onClick={() => cameraActive ? stopCamera() : startCamera()}>
              {cameraActive ? <CameraOff size={11} /> : <Camera size={11} />} {cameraActive ? "Stop" : "Scan"}
            </button>
          </div>
        </div>

        {/* Video stream container */}
        <div className="relative w-full aspect-video bg-zinc-900 rounded-xl overflow-hidden flex items-center justify-center border border-zinc-800">
          <div id="qr-reader-widget" className="absolute inset-0 w-full h-full" />
          {!cameraActive && (
            <div className="text-zinc-700 flex flex-col items-center gap-2 font-mono text-xs uppercase tracking-wider">
              <QrCode size={40} />
              <span>Camera Stream Off</span>
            </div>
          )}
        </div>
        {cameraError && <p className="text-xs text-red-400 font-mono">{cameraError}</p>}
      </div>

      {/* Control Actions & history */}
      <div className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-5 justify-between">
        <div className="flex flex-col gap-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-900 pb-2">Checkpoint parameters</h3>
          
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Active Checkpoint Station
            <select value={station} onChange={e => setStation(e.target.value)}>
              <option value="entry">Entry Checkpoint</option>
              <option value="food">Food Claiming Counter</option>
              <option value="kit">Kit Dispatching Desk</option>
              <option value="custom">Custom Station</option>
            </select>
          </label>

          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Manual Barcode Payload
            <textarea 
              rows={2} 
              placeholder="Paste raw QR payload code..."
              value={payload}
              onChange={e => setPayload(e.target.value)}
              className="text-xs font-mono"
            />
          </label>

          <button onClick={handleVerifyPayload} className="primary w-full">Verify ticket credentials</button>
        </div>

        {/* Status display */}
        {result && (
          <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl text-center font-mono text-xs">
            <span className="text-zinc-500 block mb-1">Checkpoint response:</span>
            <strong className={`text-sm ${result.startsWith("ACCEPTED") ? "text-green-400" : "text-red-400"}`}>{result}</strong>
          </div>
        )}

        {/* Scan Log History */}
        <div className="border-t border-zinc-900 pt-4 mt-2">
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block mb-2">Scan log history:</span>
          <div className="max-h-32 overflow-y-auto flex flex-col gap-2 font-mono text-[10px]">
            {scanHistory.map((sh, idx) => (
              <div key={idx} className="flex justify-between items-center p-2 bg-zinc-900/30 rounded border border-zinc-900">
                <span className="text-zinc-400 truncate max-w-[150px]">{sh.payload}</span>
                <div className="flex gap-2">
                  <span className={sh.status === "accepted" ? "text-green-400" : "text-red-400"}>{sh.status.toUpperCase()}</span>
                  <span className="text-zinc-500">{sh.time}</span>
                </div>
              </div>
            ))}
            {scanHistory.length === 0 && <span className="text-zinc-600 block text-center py-4">No scans processed in this session.</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

// 5. VERIFICATION QUEUE
function VerificationQueue({ slug, session }) {
  const [attendees, setAttendees] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadPending = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/api/events/${slug}/attendees`);
      const list = res.attendees || [];
      setAttendees(list.filter(a => a.metadata?.verificationStatus === "pending"));
    } catch (e) {
      console.warn(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPending();
  }, [slug]);

  const handleVerify = async (attId, action) => {
    try {
      await apiRequest(`/api/events/${slug}/attendees/${attId}/verify`, {
        method: "POST",
        body: JSON.stringify({ action })
      });
      loadPending();
      alert(`Registration ${action === "approve" ? "approved" : "rejected"}!`);
    } catch (err) {
      alert("Failed: " + err.message);
    }
  };

  return (
    <div className="panel bg-zinc-950 border-zinc-900 p-6 rounded-2xl text-left">
      <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Verification Queue</h3>
      
      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
        </div>
      ) : attendees.length === 0 ? (
        <p className="text-zinc-500 text-xs font-mono text-center py-10">Verification queue is clean. No registrations pending audit.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {attendees.map(a => (
            <div key={a.id} className="p-4 bg-zinc-900/30 border border-zinc-900 rounded-xl flex flex-col sm:flex-row justify-between sm:items-center gap-4 font-mono text-xs">
              <div>
                <strong className="text-white text-sm block">{a.name}</strong>
                <span className="text-zinc-500 block mt-1">{a.email}</span>
                <span className="text-[10px] text-zinc-500 block mt-0.5">Payment ID: {a.externalRef || "None"}</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleVerify(a.id, "reject")} className="danger py-1.5 px-3.5 text-[10px] min-height-auto">Reject</button>
                <button onClick={() => handleVerify(a.id, "approve")} className="primary py-1.5 px-3.5 text-[10px] min-height-auto">Approve</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 6. FORM FIELDS CONFIGURATOR
function FormSettings({ slug, session }) {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);

  // Field Add states
  const [label, setLabel] = useState("");
  const [fieldKey, setFieldKey] = useState("");
  const [fieldType, setFieldType] = useState("text");
  const [required, setRequired] = useState(false);

  const loadFields = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/api/events/${slug}/form-fields`);
      setFields(res.fields || DEFAULT_FIELDS);
    } catch (e) {
      console.warn("Failed to load form settings:", e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFields();
  }, [slug]);

  const handleAddField = async (e) => {
    e.preventDefault();
    const key = fieldKey.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!label.trim() || !key) return;

    const newField = {
      id: "f-" + Date.now(),
      fieldKey: key,
      label: label.trim(),
      fieldType,
      required,
      options: [],
      sortOrder: fields.length + 1,
      active: true,
      showInList: true
    };

    const updated = [...fields, newField];
    try {
      await apiRequest(`/api/events/${slug}/form-fields`, {
        method: "POST",
        body: JSON.stringify({ fields: updated })
      });
      setLabel("");
      setFieldKey("");
      setFieldType("text");
      setRequired(false);
      loadFields();
      alert("Registration field added successfully!");
    } catch (err) {
      alert("Failed to save field: " + err.message);
    }
  };

  const handleToggleFieldScope = async (fieldId, propToToggle) => {
    const updated = fields.map(f => {
      if (f.id === fieldId) {
        return { ...f, [propToToggle]: !f[propToToggle] };
      }
      return f;
    });

    try {
      await apiRequest(`/api/events/${slug}/form-fields`, {
        method: "POST",
        body: JSON.stringify({ fields: updated })
      });
      loadFields();
    } catch (err) {
      alert("Failed to toggle property: " + err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
      <div className="lg:col-span-1 panel bg-zinc-955 border-zinc-900">
        <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Create Custom Field</h3>
        
        <form onSubmit={handleAddField} className="flex flex-col gap-4">
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Field Label Title *
            <input type="text" required placeholder="e.g. Roll Number" value={label} onChange={e => setLabel(e.target.value)} />
          </label>
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            JSON Key *
            <input type="text" required placeholder="e.g. rollnumber" value={fieldKey} onChange={e => setFieldKey(e.target.value)} />
          </label>
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Field Input Type
            <select value={fieldType} onChange={e => setFieldType(e.target.value)}>
              <option value="text">Single Line Text</option>
              <option value="email">Email Address</option>
              <option value="number">Numeric Digit</option>
              <option value="select">Dropdown Select options</option>
              <option value="textarea">Paragraph text</option>
            </select>
          </label>
          <label className="flex items-center gap-3 cursor-pointer text-xs font-mono text-zinc-400 mt-2">
            <input 
              type="checkbox" 
              checked={required} 
              onChange={e => setRequired(e.target.checked)} 
              className="w-4 h-4 accent-green-400 bg-zinc-900 border-zinc-800" 
            />
            Mark as required *
          </label>

          <button type="submit" className="primary mt-4 w-full">Insert registration field</button>
        </form>
      </div>

      <div className="lg:col-span-2 flex flex-col gap-6">
        <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
          <Settings size={13} /> Active Form Fields Configuration ({fields.length})
        </h3>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">
                    <th className="p-4">Label</th>
                    <th className="p-4">Key</th>
                    <th className="p-4">Type</th>
                    <th className="p-4 text-center">Required</th>
                    <th className="p-4 text-center">Active</th>
                    <th className="p-4 text-center">Show in list</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900">
                  {fields.map(f => (
                    <tr key={f.id} className="hover:bg-zinc-900/10">
                      <td className="p-4 text-white font-bold">{f.label}</td>
                      <td className="p-4 text-green-400">{f.fieldKey}</td>
                      <td className="p-4 text-zinc-500">{f.fieldType}</td>
                      <td className="p-4 text-center">
                        <button 
                          onClick={() => handleToggleFieldScope(f.id, "required")}
                          className={`py-0.5 px-2 text-[10px] min-height-auto bg-transparent border ${
                            f.required ? "text-green-400 border-green-500/20" : "text-zinc-600 border-zinc-800"
                          }`}
                        >
                          {f.required ? "TRUE" : "FALSE"}
                        </button>
                      </td>
                      <td className="p-4 text-center">
                        <button 
                          onClick={() => handleToggleFieldScope(f.id, "active")}
                          className={`py-0.5 px-2 text-[10px] min-height-auto bg-transparent border ${
                            f.active ? "text-green-400 border-green-500/20" : "text-zinc-600 border-zinc-800"
                          }`}
                        >
                          {f.active ? "ACTIVE" : "DISABLED"}
                        </button>
                      </td>
                      <td className="p-4 text-center">
                        <button 
                          onClick={() => handleToggleFieldScope(f.id, "showInList")}
                          className={`py-0.5 px-2 text-[10px] min-height-auto bg-transparent border ${
                            f.showInList ? "text-green-400 border-green-500/20" : "text-zinc-600 border-zinc-800"
                          }`}
                        >
                          {f.showInList ? "SHOW" : "HIDE"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// 5. QR CODE DISPATCHER
function QrCodeDispatcher({ slug, session }) {
  const [loading, setLoading] = useState(false);
  const [sendingEmail, setSendingEmail] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const handleGenerateBatch = async () => {
    if (!confirm("Are you sure you want to generate QR credentials for all unsent registrations?")) return;
    try {
      setLoading(true);
      setStatusMsg("Generating batch QR nodes...");
      await apiRequest(`/api/events/${slug}/qr/batches`, { method: "POST" });
      setStatusMsg("Batch QR codes successfully generated!");
      setTimeout(() => setStatusMsg(""), 3000);
    } catch (e) {
      alert("Failed to generate batch: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDispatchTicket = async (e) => {
    e.preventDefault();
    if (!sendingEmail.trim()) return;
    try {
      setLoading(true);
      setStatusMsg(`Dispatching ticket to ${sendingEmail}...`);
      await apiRequest(`/api/events/${slug}/qr/send`, {
        method: "POST",
        body: JSON.stringify({ email: sendingEmail.trim() })
      });
      setStatusMsg(`Ticket dispatched successfully to ${sendingEmail}!`);
      setSendingEmail("");
      setTimeout(() => setStatusMsg(""), 3000);
    } catch (e) {
      alert("Dispatch failed: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-left font-mono">
      <div className="panel bg-zinc-955 border-zinc-900">
        <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Batch Dispatch Console</h3>
        <p className="text-zinc-500 font-mono text-xs uppercase mb-6 leading-relaxed">
          Generate encrypted QR credentials for all attendees in the registry who do not yet have tickets, and cue them for email dispatch.
        </p>
        
        {statusMsg && (
          <div className="p-3 mb-4 text-xs bg-green-950/20 border border-green-500/20 text-green-400 rounded-lg text-center font-mono">
            {statusMsg}
          </div>
        )}

        <button 
          onClick={handleGenerateBatch}
          disabled={loading}
          className="primary w-full py-3 text-xs tracking-wider"
        >
          {loading ? "Processing..." : "Generate and Send Batch QR"}
        </button>
      </div>

      <div className="panel bg-zinc-955 border-zinc-900">
        <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Individual Dispatch Node</h3>
        <form onSubmit={handleDispatchTicket} className="flex flex-col gap-4">
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Recipient Email Address *
            <input 
              type="email" 
              required 
              placeholder="attendee@example.com" 
              value={sendingEmail} 
              onChange={e => setSendingEmail(e.target.value)} 
            />
          </label>
          <button type="submit" disabled={loading} className="secondary mt-2 w-full py-3 text-xs tracking-wider">
            {loading ? "Sending..." : "Dispatch Individual Ticket"}
          </button>
        </form>
      </div>
    </div>
  );
}

// 6. VALIDATION RULES MANAGER
function ValidationRulesManager({ slug, session }) {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ruleName, setRuleName] = useState("");
  const [station, setStation] = useState("entry");
  const [limit, setLimit] = useState(1);

  const loadRules = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/api/events/${slug}/rules`);
      setRules(res.rules || []);
    } catch (e) {
      console.warn("Failed to load rules:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRules();
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!ruleName) return;

    try {
      await apiRequest(`/api/events/${slug}/rules`, {
        method: "POST",
        body: JSON.stringify({
          rule_name: ruleName,
          station,
          validation_logic: JSON.stringify({ limit: Number(limit) })
        })
      });
      setRuleName("");
      setLimit(1);
      loadRules();
      alert("Validation rule added successfully!");
    } catch (err) {
      alert("Failed to add rule: " + err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left font-mono">
      <div className="lg:col-span-1 panel bg-zinc-955 border-zinc-900">
        <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Create Check-in Rule</h3>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Rule Name / Description *
            <input type="text" required placeholder="e.g. Single Entry Limit" value={ruleName} onChange={e => setRuleName(e.target.value)} />
          </label>
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Target Checkpoint Station
            <select value={station} onChange={e => setStation(e.target.value)}>
              <option value="entry">Entry Checkpoint</option>
              <option value="food">Food Stall Checkpoint</option>
              <option value="kit">Kit Dispatch Checkpoint</option>
              <option value="custom">Custom Checkpoint</option>
            </select>
          </label>
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Allowed Scan Limit Threshold *
            <input type="number" required value={limit} onChange={e => setLimit(e.target.value)} />
          </label>
          <button type="submit" className="primary mt-4 w-full">Deploy validation rule</button>
        </form>
      </div>

      <div className="lg:col-span-2 flex flex-col gap-6">
        <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
          <ShieldCheck size={13} /> Active Validation Rules ({rules.length})
        </h3>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">
                  <th className="p-4">Rule Name</th>
                  <th className="p-4">Checkpoint</th>
                  <th className="p-4">Validation Constraints</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {rules.map(r => (
                  <tr key={r.id}>
                    <td className="p-4 text-white font-bold">{r.rule_name}</td>
                    <td className="p-4 text-green-400 uppercase">{r.station}</td>
                    <td className="p-4 text-zinc-500">{r.validation_logic}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// 7. TICKET CATEGORIES MANAGER
function TicketCategoriesManager({ slug, session }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#00ff41");
  const [stations, setStations] = useState(["entry"]);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/api/events/${slug}/categories`);
      setCategories(res.categories || res || []);
    } catch (e) {
      console.warn("Failed to load categories:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name) return;

    try {
      await apiRequest(`/api/events/${slug}/categories`, {
        method: "POST",
        body: JSON.stringify({ name, color, station_permissions: stations })
      });
      setName("");
      setStations(["entry"]);
      loadCategories();
      alert("Category added successfully!");
    } catch (err) {
      alert("Failed to add category: " + err.message);
    }
  };

  const handleToggleStation = (st) => {
    if (stations.includes(st)) {
      setStations(stations.filter(s => s !== st));
    } else {
      setStations([...stations, st]);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left font-mono">
      <div className="lg:col-span-1 panel bg-zinc-955 border-zinc-900">
        <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Create Ticket Category</h3>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Category Name *
            <input type="text" required placeholder="e.g. VIP Pass" value={name} onChange={e => setName(e.target.value)} />
          </label>
          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
            Branding Accent Color (HEX)
            <input type="color" value={color} onChange={e => setColor(e.target.value)} className="h-10 w-full bg-transparent border-zinc-800" />
          </label>
          
          <div className="border-t border-zinc-900 pt-4 mt-2">
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block mb-3">Permitted scan stations:</span>
            <div className="flex flex-col gap-2.5">
              {["entry", "food", "kit", "custom"].map((st) => (
                <label key={st} className="flex items-center gap-3 cursor-pointer text-xs font-mono text-zinc-400">
                  <input 
                    type="checkbox" 
                    checked={stations.includes(st)} 
                    onChange={() => handleToggleStation(st)} 
                    className="w-4 h-4 accent-green-400 bg-zinc-900 border-zinc-800" 
                  />
                  Checkpoint: {st.toUpperCase()}
                </label>
              ))}
            </div>
          </div>
          
          <button type="submit" className="primary mt-4 w-full">Deploy Ticket Category</button>
        </form>
      </div>

      <div className="lg:col-span-2 flex flex-col gap-6">
        <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
          <Grid size={13} /> Active Ticket Categories ({categories.length})
        </h3>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">
                  <th className="p-4">Category Name</th>
                  <th className="p-4 text-center">Color Badge</th>
                  <th className="p-4">Allowed Checkpoints</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {categories.map(c => (
                  <tr key={c.id}>
                    <td className="p-4 text-white font-bold">{c.name}</td>
                    <td className="p-4 text-center">
                      <span className="inline-block w-4 h-4 rounded-full" style={{ backgroundColor: c.color }} />
                    </td>
                    <td className="p-4 text-zinc-500 uppercase">
                      {c.station_permissions?.join(", ") || c.stationPermissions?.join(", ") || "None"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// 8. BRANDING SETTINGS
function BrandingSettings({ slug, session, eventSettings, onSave }) {
  const [name, setName] = useState(eventSettings.name || "");
  const [desc, setDesc] = useState(eventSettings.description || "");
  const [logoUrl, setLogoUrl] = useState(eventSettings.logo_url || "");
  const [bannerUrl, setBannerUrl] = useState(eventSettings.banner_url || "");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await apiRequest(`/api/events/${slug}`, {
        method: "PUT",
        body: JSON.stringify({
          name,
          description: desc,
          logo_url: logoUrl,
          banner_url: bannerUrl
        })
      });
      alert("Event branding settings updated successfully!");
      onSave();
    } catch (err) {
      alert("Failed to save settings: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="panel bg-zinc-955 border-zinc-900 text-left max-w-2xl mx-auto font-mono">
      <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Modify Operations Desk Branding</h3>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
          Event Display Title *
          <input type="text" required placeholder="Amaze 2026" value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
          Event Description / Catchphrase
          <textarea rows={3} placeholder="Describe the event..." value={desc} onChange={e => setDesc(e.target.value)} />
        </label>
        <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
          Logo Asset URL
          <input type="text" placeholder="https://example.com/logo.png" value={logoUrl} onChange={e => setLogoUrl(e.target.value)} />
        </label>
        <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
          Cover Banner Asset URL
          <input type="text" placeholder="https://example.com/banner.png" value={bannerUrl} onChange={e => setBannerUrl(e.target.value)} />
        </label>
        <button type="submit" disabled={loading} className="primary mt-4 py-3 text-xs tracking-wider">
          {loading ? "Saving..." : "Apply Branding Configurations"}
        </button>
      </form>
    </div>
  );
}

// 9. ATTENDEE LOGS VIEW
function AttendeeLogsView({ slug, session }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadLogs = async () => {
    try {
      const res = await apiRequest(`/api/events/${slug}/scans`);
      setLogs(res.scans || []);
    } catch (e) {
      console.warn("Failed to load logs:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
    const interval = setInterval(loadLogs, 4000);
    return () => clearInterval(interval);
  }, [slug]);

  return (
    <div className="flex flex-col gap-6 text-left font-mono">
      <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
        <Activity size={13} /> Active Audit Trail / Attendee Logs ({logs.length})
      </h3>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="bg-zinc-955 border border-zinc-900 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Attendee ID</th>
                  <th className="p-4">Checkpoint</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Verification Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {logs.map((log, idx) => (
                  <tr key={idx} className="hover:bg-zinc-900/10">
                    <td className="p-4 text-zinc-500">{new Date(log.scannedAt || log.scanned_at || log.created_at).toLocaleString()}</td>
                    <td className="p-4 text-white font-bold">{log.payloadHash || log.payload_hash || log.externalRef || "HASHED-PAYLOAD"}</td>
                    <td className="p-4 text-blue-400 uppercase">{log.station}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        (log.status || "accepted") === "accepted" ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"
                      }`}>{log.status || "accepted"}</span>
                    </td>
                    <td className="p-4 text-zinc-500">{log.reason || "Check-in successful"}</td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-zinc-600 uppercase">No check-in logs captured yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// 10. DATABASE LOOKUP VIEW
function DatabaseLookupView({ slug, session }) {
  const [queryVal, setQueryVal] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!queryVal.trim()) return;
    try {
      setLoading(true);
      const res = await apiRequest(`/api/events/${slug}/attendees?q=${encodeURIComponent(queryVal.trim())}`);
      setResults(res.attendees || []);
    } catch (e) {
      alert("Search failed: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 text-left max-w-4xl mx-auto font-mono">
      <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
        <Search size={13} /> Attendee Registry Database Search
      </h3>

      <form onSubmit={handleSearch} className="flex gap-4">
        <input 
          type="text" 
          required 
          placeholder="Search by Name, Email, or Booking ID..." 
          className="flex-1 bg-zinc-950 border-zinc-900 text-white font-mono text-sm py-3 px-4 rounded-xl"
          value={queryVal}
          onChange={e => setQueryVal(e.target.value)}
        />
        <button type="submit" className="primary px-6">Search Registry</button>
      </form>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map(r => (
            <article key={r.id} className="panel bg-zinc-955 border-zinc-900 hover:border-green-500/20 transition-all flex flex-col gap-4 text-left font-mono text-xs">
              <div className="flex justify-between items-start">
                <span className="text-white font-bold text-sm uppercase">{r.name}</span>
                <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${
                  r.checkinStatus === "checked_in" ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                }`}>{r.checkinStatus || "pending"}</span>
              </div>

              <div className="flex flex-col gap-1.5 text-zinc-400 uppercase text-[10px]">
                <span>Email: <span className="text-zinc-500">{r.email}</span></span>
                <span>Booking ID: <span className="text-zinc-500">{r.externalRef || "REF-UNASSIGNED"}</span></span>
                <span>Institution: <span className="text-zinc-500">{r.college || "N/A"}</span></span>
              </div>
            </article>
          ))}
          {!loading && queryVal && results.length === 0 && (
            <div className="col-span-2 text-center py-10 text-zinc-600 uppercase font-mono">No matching records found.</div>
          )}
        </div>
      )}
    </div>
  );
}

// 11. ON-SPOT REGISTRATION FORM
function OnSpotRegistration({ slug, session }) {
  const [formFields, setFormFields] = useState([]);
  const [formValues, setFormValues] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFields = async () => {
      try {
        const res = await apiRequest(`/api/events/${slug}/form-fields`);
        const activeFields = (res.fields || res || []).filter(f => f.active);
        setFormFields(activeFields);
        
        // init empty values
        const initial = {};
        activeFields.forEach(f => {
          initial[f.fieldKey] = "";
        });
        setFormValues(initial);
      } catch (e) {
        console.warn("Failed to load form fields:", e);
      } finally {
        setLoading(false);
      }
    };
    loadFields();
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/events/${slug}/attendees`, {
        method: "POST",
        body: JSON.stringify({
          externalRef: "SPOT-" + Date.now().toString().slice(-6),
          formValues
        })
      });
      alert("On-Spot attendee registered successfully!");
      // clear
      const cleared = {};
      formFields.forEach(f => cleared[f.fieldKey] = "");
      setFormValues(cleared);
    } catch (err) {
      alert("On-Spot registration failed: " + err.message);
    }
  };

  return (
    <div className="panel bg-zinc-955 border-zinc-900 text-left max-w-xl mx-auto font-mono">
      <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">On-Spot Registration desk</h3>
      
      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {formFields.map(f => (
            <label key={f.id} className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              {f.label} {f.required && "*"}
              {f.fieldType === "textarea" ? (
                <textarea 
                  required={f.required} 
                  value={formValues[f.fieldKey] || ""} 
                  onChange={e => setFormValues({ ...formValues, [f.fieldKey]: e.target.value })} 
                />
              ) : f.fieldType === "select" ? (
                <select 
                  required={f.required} 
                  value={formValues[f.fieldKey] || ""} 
                  onChange={e => setFormValues({ ...formValues, [f.fieldKey]: e.target.value })}
                >
                  <option value="">Select Option</option>
                  {f.options?.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <input 
                  type={f.fieldType === "email" ? "email" : "text"} 
                  required={f.required} 
                  value={formValues[f.fieldKey] || ""} 
                  onChange={e => setFormValues({ ...formValues, [f.fieldKey]: e.target.value })} 
                />
              )}
            </label>
          ))}
          <button type="submit" className="primary mt-4 py-3 text-xs tracking-wider">
            Register Attendee On-Spot
          </button>
        </form>
      )}
    </div>
  );
}

// 12. SCAN CHECKPOINT SELECTOR
function ScanCheckpointSelector({ slug, session }) {
  const [activeCheckpoint, setActiveCheckpoint] = useState("entry");

  useEffect(() => {
    // Save checkpoint choice locally
    localStorage.setItem(`cyscom-scan-checkpoint-${slug}`, activeCheckpoint);
  }, [activeCheckpoint, slug]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left font-mono">
      <div className="lg:col-span-1 panel bg-zinc-955 border-zinc-900 flex flex-col gap-6">
        <h3 className="text-md font-bold uppercase tracking-wider text-green-400">Select Checkpoint Station</h3>
        
        <div className="flex flex-col gap-3 font-mono">
          {["entry", "food", "kit", "custom"].map(chk => (
            <button
              key={chk}
              onClick={() => setActiveCheckpoint(chk)}
              className={`cursor-target py-3 px-4 rounded-xl text-left border uppercase text-xs font-bold tracking-wider transition-all ${
                activeCheckpoint === chk 
                  ? "bg-green-500/10 border-green-500 text-green-400 shadow-[0_0_15px_rgba(0,255,65,0.15)]"
                  : "bg-zinc-955 border-zinc-900 text-zinc-400 hover:border-zinc-800"
              }`}
            >
              Checkpoint: {chk.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-2 panel bg-zinc-955 border-zinc-900 flex flex-col gap-6">
        <h3 className="text-md font-bold uppercase tracking-wider text-green-400">Station Telemetry Logs</h3>
        <p className="text-zinc-500 font-mono text-xs uppercase leading-relaxed">
          Active Scan Checkpoint: <span className="text-white font-bold">{activeCheckpoint.toUpperCase()}</span>.
          Volunteers operating this node will scan barcode tokens. Scans will be filtered and validated under this checkpoint context.
        </p>

        <div className="grid grid-cols-2 gap-4 mt-2">
          <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-xl text-center">
            <span className="text-zinc-500 text-[10px] font-mono block mb-1">STATION TELEMETRY</span>
            <span className="text-xl font-bold text-white uppercase">{activeCheckpoint} Checkpoint</span>
          </div>
          <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-xl text-center">
            <span className="text-zinc-500 text-[10px] font-mono block mb-1">DEVICES PING</span>
            <span className="text-xl font-bold text-green-400 animate-pulse font-mono">ONLINE</span>
          </div>
        </div>
      </div>
    </div>
  );
}
