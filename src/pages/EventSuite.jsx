import { useState, useEffect, useMemo, useRef } from "react";

import { useParams, useNavigate, Link } from "react-router-dom";

import { apiRequest, getCurrentUser, getApiBaseUrl } from "../utils/api";

import { decryptQrPayload, hashPayload, hasEncryptedQrShape } from "../utils/crypto";

import { DEFAULT_FIELDS, isFieldVisible, calculateFieldValue } from "../utils/formFields";

import { 

  Activity, Users, QrCode, LogOut, User, Menu, Plus, RefreshCw, Save, Search, 

  Send, ShieldCheck, Trash2, Upload, X, Check, Edit3, ArrowLeft, Camera, CameraOff, Download,

  Settings, Key, AlertTriangle, Play, Pause, RefreshCcw, Grid, Banknote

} from "lucide-react";

import { Html5Qrcode } from "html5-qrcode";

import * as XLSX from "xlsx";

import DashboardShell from "../components/DashboardShell";
import StatsDashboard from "../components/eventsuite/StatsDashboard";
import ProgressBar from "../components/eventsuite/ProgressBar";
import CustomFieldBreakdownPanel from "../components/eventsuite/CustomFieldBreakdownPanel";
import AttendeeDatabase from "../components/eventsuite/AttendeeDatabase";
import ScannerWorkstation from "../components/eventsuite/ScannerWorkstation";
import VerificationQueue from "../components/eventsuite/VerificationQueue";
import FormSettings from "../components/eventsuite/FormSettings";
import QrCodeDispatcher from "../components/eventsuite/QrCodeDispatcher";
import ValidationRulesManager from "../components/eventsuite/ValidationRulesManager";
import UserGroupCategoriesManager from "../components/eventsuite/UserGroupCategoriesManager";
import BrandingSettings from "../components/eventsuite/BrandingSettings";
import AttendeeLogsView from "../components/eventsuite/AttendeeLogsView";
import DatabaseLookupView from "../components/eventsuite/DatabaseLookupView";
import OnSpotRegistration from "../components/eventsuite/OnSpotRegistration";
import ScanCheckpointSelector from "../components/eventsuite/ScanCheckpointSelector";
import FinancialsDashboard from "../components/FinancialsDashboard";



export default function EventSuite() {

  const { slug = "" } = useParams();

  const navigate = useNavigate();

  const [eventSession, setEventSession] = useState(null);

  const [activeSubTab, setActiveSubTab] = useState("dashboard"); // dashboard, database, form, qr, users, verification, branding, workstation

  const [eventSettings, setEventSettings] = useState({});

  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);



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

        const mergedPerms = globalUser.merged_permissions || { hubs: {}, events: {} };

        

        const isSuper = userRoles.includes("superadmin") || globalUser.global;

        const canManageEvents = isSuper || (mergedPerms.hubs?.members || []).includes("events") || (mergedPerms.hubs?.members || []).includes("*");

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

    { id: "financials", name: "Financials", icon: <Banknote size={14} />, adminOnly: true },

    { id: "form", name: "Form Settings", icon: <Settings size={14} />, adminOnly: true },

    { id: "qr", name: "QR Dispatcher", icon: <Send size={14} />, adminOnly: true },

    { id: "rules", name: "Validation Rules", icon: <ShieldCheck size={14} />, adminOnly: true },

    { id: "categories", name: "User Groups", icon: <Grid size={14} />, adminOnly: true },

    { id: "branding", name: "Branding Theme", icon: <Settings size={14} />, adminOnly: true },

    { id: "logs", name: "Attendee Logs", icon: <Activity size={14} />, adminOnly: false },

    { id: "scan", name: "Scan QR", icon: <QrCode size={14} />, adminOnly: false },

    { id: "search", name: "Database Lookup", icon: <Search size={14} />, adminOnly: false },

    { id: "verify", name: "Verify Proof", icon: <ShieldCheck size={14} />, adminOnly: true },

    { id: "onspot", name: "On-Spot", icon: <Plus size={14} />, adminOnly: false },

    { id: "checkpoint", name: "Scan Checkpoint", icon: <Activity size={14} />, adminOnly: false },

  ];



  const globalUser = getCurrentUser();







  return (

    <DashboardShell

      title={eventSettings.name || slug.toUpperCase()}

      userTitle={eventSession.user.name}

      userSubtitle={`Role: ${eventSession.user.role}`}

      userContext={eventSession.user.email}

      logoUrl={eventSettings.logo_url || "./img/logo.png"}

      tabs={tabs.filter(t => !t.adminOnly || isEventAdmin)}

      activeTab={activeSubTab}

      setActiveTab={setActiveSubTab}

      onLogout={handleEventLogout}

    >

      {/* operations workspace content */}

      <main className="relative z-10 w-full max-w-7xl mx-auto pt-6 md:pt-4">

        {activeSubTab === "dashboard" && isEventAdmin && <StatsDashboard slug={slug} session={eventSession} />}

        {activeSubTab === "registrations" && isEventAdmin && <AttendeeDatabase slug={slug} session={eventSession} />}

        {activeSubTab === "financials" && isEventAdmin && <FinancialsDashboard slug={slug} session={eventSession} />}

        {activeSubTab === "form" && isEventAdmin && <FormSettings slug={slug} session={eventSession} />}

        {activeSubTab === "verify" && isEventAdmin && <VerificationQueue slug={slug} session={eventSession} />}

        

        {/* Dynamic subcomponents */}

        {activeSubTab === "qr" && isEventAdmin && <QrCodeDispatcher slug={slug} session={eventSession} />}

        {activeSubTab === "rules" && isEventAdmin && <ValidationRulesManager slug={slug} session={eventSession} />}

        {activeSubTab === "categories" && isEventAdmin && <UserGroupCategoriesManager slug={slug} session={eventSession} />}

        {activeSubTab === "branding" && isEventAdmin && <BrandingSettings slug={slug} session={eventSession} eventSettings={eventSettings} onSave={loadSettings} />}

        {activeSubTab === "logs" && <AttendeeLogsView slug={slug} session={eventSession} />}

        {activeSubTab === "scan" && <ScannerWorkstation slug={slug} session={eventSession} />}

        {activeSubTab === "search" && <DatabaseLookupView slug={slug} session={eventSession} />}

        {activeSubTab === "onspot" && <OnSpotRegistration slug={slug} session={eventSession} />}

        {activeSubTab === "checkpoint" && <ScanCheckpointSelector slug={slug} session={eventSession} />}

      </main>

    </DashboardShell>

  );

}



// ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

// OPERATIONS TABS SUB-COMPONENTS

// ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------



// 1. LIVE STATS DASHBOARD

