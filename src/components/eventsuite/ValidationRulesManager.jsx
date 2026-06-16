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




export default function ValidationRulesManager({ slug, session }) {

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

                    <td data-label="Rule Name" className="p-4 text-white font-bold">{r.rule_name}</td>

                    <td data-label="Checkpoint" className="p-4 text-green-400 uppercase">{r.station}</td>

                    <td data-label="Validation Constraints" className="p-4 text-zinc-500">{r.validation_logic}</td>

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



// 7. User Groups MANAGER

