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




export default function CustomFieldBreakdownPanel({ breakdown }) {

  // Use DonutChart for select/checkbox fields with few options, HorizontalBarChart otherwise.

  // Actually, amaze-reg-desk uses HorizontalBars compactly for all. Let's use HorizontalBarChart here.

  const max = Math.max(1, ...breakdown.values.map(item => item.count));

  return (

    <div className="panel bg-zinc-950/80 border-zinc-900 rounded-2xl flex flex-col h-full">

      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-5">{breakdown.label}</h3>

      <div className="flex flex-col gap-3 font-mono text-xs">

        {breakdown.values.length > 0 ? breakdown.values.map((item, idx) => {

          const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-yellow-500', 'bg-pink-500', 'bg-cyan-500'];

          const barColor = colors[idx % colors.length];

          return (

            <div key={item.label} className="flex flex-col gap-1">

              <div className="flex justify-between text-zinc-300">

                <span className="truncate pr-4">{item.label}</span>

                <strong className="text-white">{item.count}</strong>

              </div>

              <div className="h-1 bg-zinc-900 rounded-full w-full overflow-hidden">

                <div className={`h-full ${barColor} rounded-full`} style={{ width: `${Math.max(2, (item.count / max) * 100)}%` }} />

              </div>

            </div>

          );

        }) : <p className="text-zinc-600 italic">No data yet.</p>}

      </div>

    </div>

  );

}



// 2. ATTENDEE DATABASE

