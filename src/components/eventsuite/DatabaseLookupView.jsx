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




export default function DatabaseLookupView({ slug, session }) {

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

