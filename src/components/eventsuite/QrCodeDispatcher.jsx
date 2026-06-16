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




export default function QrCodeDispatcher({ slug, session }) {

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



  const handleDispatchUserGroup = async (e) => {

    e.preventDefault();

    if (!sendingEmail.trim()) return;

    try {

      setLoading(true);

      setStatusMsg(`Dispatching user group to ${sendingEmail}...`);

      await apiRequest(`/api/events/${slug}/qr/send`, {

        method: "POST",

        body: JSON.stringify({ email: sendingEmail.trim() })

      });

      setStatusMsg(`user group dispatched successfully to ${sendingEmail}!`);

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

          Generate encrypted QR credentials for all attendees in the registry who do not yet have user groups, and cue them for email dispatch.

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

        <form onSubmit={handleDispatchUserGroup} className="flex flex-col gap-4">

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

            {loading ? "Sending..." : "Dispatch Individual user group"}

          </button>

        </form>

      </div>

    </div>

  );

}



// 6. VALIDATION RULES MANAGER

