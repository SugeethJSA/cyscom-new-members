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




export default function AttendeeLogsView({ slug, session }) {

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

                    <td data-label="Timestamp" className="p-4 text-zinc-500">{new Date(log.scannedAt || log.scanned_at || log.created_at).toLocaleString()}</td>

                    <td data-label="Attendee ID" className="p-4 text-white font-bold">{log.payloadHash || log.payload_hash || log.externalRef || "HASHED-PAYLOAD"}</td>

                    <td data-label="Checkpoint" className="p-4 text-blue-400 uppercase">{log.station}</td>

                    <td data-label="Status" className="p-4">

                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${

                        (log.status || "accepted") === "accepted" ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"

                      }`}>{log.status || "accepted"}</span>

                    </td>

                    <td data-label="Verification Remarks" className="p-4 text-zinc-500">{log.reason || "Check-in successful"}</td>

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

