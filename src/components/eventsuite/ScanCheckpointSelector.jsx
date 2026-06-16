import { useState, useEffect, useMemo, useRef } from "react";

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




export default function ScanCheckpointSelector({ slug, session }) {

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
