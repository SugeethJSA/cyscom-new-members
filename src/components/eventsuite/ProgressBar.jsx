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




export default function ProgressBar({ label, value, detail }) {

  return (

    <div className="flex flex-col gap-1.5 text-xs">

      <div className="flex justify-between items-center">

        <strong className="text-zinc-300 font-semibold">{label}</strong>

        <span className="text-zinc-500 font-mono">{detail}</span>

      </div>

      <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">

        <div className="h-full rounded-full bg-gradient-to-r from-green-500 to-blue-600" style={{ width: `${value}%` }} />

      </div>

    </div>

  );

}



