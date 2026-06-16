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




export default function BrandingSettings({ slug, session, eventSettings, onSave }) {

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

