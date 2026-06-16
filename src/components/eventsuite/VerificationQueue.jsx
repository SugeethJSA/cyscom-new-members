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




export default function VerificationQueue({ slug, session }) {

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

