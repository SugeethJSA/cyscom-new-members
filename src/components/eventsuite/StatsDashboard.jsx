import { useState, useEffect, useMemo, useRef } from "react";
import ProgressBar from "./ProgressBar";
import CustomFieldBreakdownPanel from "./CustomFieldBreakdownPanel";

import { useParams, useNavigate, Link } from "react-router-dom";

import { apiRequest, getCurrentUser, getApiBaseUrl } from "../../utils/api";

import { decryptQrPayload, hashPayload, hasEncryptedQrShape } from "../../utils/crypto";

import { DEFAULT_FIELDS, isFieldVisible, calculateFieldValue } from "../../utils/formFields";

import { 

  Activity, Users, QrCode, LogOut, User, Menu, Plus, RefreshCw, Save, Search, 

  Send, ShieldCheck, Trash2, Upload, X, Check, Edit3, ArrowLeft, Camera, CameraOff, Download,

  Settings, Key, AlertTriangle, Play, Pause, RefreshCcw, Grid, Banknote

} from "lucide-react";

import { Html5Qrcode } from "html5-qrcode";

import * as XLSX from "xlsx";

import DashboardShell from "../../components/DashboardShell";
import FinancialsDashboard from "../../components/FinancialsDashboard";




export default function StatsDashboard({ slug, session }) {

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

        </div>

      </div>



      {/* Custom Field Breakdowns */}

      {stats?.customFieldBreakdowns && stats.customFieldBreakdowns.length > 0 && (

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

          {stats.customFieldBreakdowns.map(breakdown => (

            <CustomFieldBreakdownPanel key={breakdown.fieldKey} breakdown={breakdown} />

          ))}

        </div>

      )}

      

      <div className="text-[10px] text-zinc-500 font-mono mt-4 leading-relaxed">

        * Dashboard stats automatically refresh every 6 seconds. Scan checkpoints synchronise directly with the cloud database.

      </div>

    </div>

  );

}



