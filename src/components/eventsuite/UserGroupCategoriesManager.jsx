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




export default function UserGroupCategoriesManager({ slug, session }) {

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

        <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Create User Group</h3>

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

          

          <button type="submit" className="primary mt-4 w-full">Deploy User Group</button>

        </form>

      </div>



      <div className="lg:col-span-2 flex flex-col gap-6">

        <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">

          <Grid size={13} /> Active User Groups ({categories.length})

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

                    <td data-label="Category Name" className="p-4 text-white font-bold">{c.name}</td>

                    <td data-label="Color Badge" className="p-4 text-center">

                      <span className="inline-block w-4 h-4 rounded-full" style={{ backgroundColor: c.color }} />

                    </td>

                    <td data-label="Allowed Checkpoints" className="p-4 text-zinc-500 uppercase">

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

