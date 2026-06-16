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




export default function ScannerWorkstation({ slug, session }) {

  const [station, setStation] = useState("entry");

  const [payload, setPayload] = useState("");

  const [result, setResult] = useState("");

  const [cameraActive, setCameraActive] = useState(false);

  const [cameraError, setCameraError] = useState("");

  const [cameras, setCameras] = useState([]);

  const [selectedCameraId, setSelectedCameraId] = useState("");

  const scannerRef = useRef(null);



  const [scanHistory, setScanHistory] = useState([]);



  useEffect(() => {

    // Get list of cameras

    Html5Qrcode.getCameras()

      .then(devices => {

        if (devices && devices.length > 0) {

          setCameras(devices);

          setSelectedCameraId(devices[0].id);

        }

      })

      .catch(err => console.warn("Could not get cameras list", err));

  }, []);



  const startCamera = async (overrideId) => {

    setCameraError("");

    try {

      if (!scannerRef.current) {

        scannerRef.current = new Html5Qrcode("qr-reader-widget");

      }

      const config = { fps: 10, qrbox: 250 };

      const onScan = (text) => {

        setPayload(text);

        setResult("Payload captured. Dispatching verification uplink...");

      };

      

      const targetId = overrideId || selectedCameraId;

      if (targetId) {

        await scannerRef.current.start(targetId, config, onScan, () => undefined);

      } else {

        await scannerRef.current.start({ facingMode: "environment" }, config, onScan, () => undefined);

      }

      setCameraActive(true);

    } catch (e) {

      setCameraError("Camera initiation failed. Check access permissions.");

      setCameraActive(false);

    }

  };



  const stopCamera = async () => {

    if (!scannerRef.current) return;

    try {

      await scannerRef.current.stop();

    } catch (e) {

      console.log("Camera already stopped");

    }

    scannerRef.current = null;

    setCameraActive(false);

  };



  useEffect(() => {

    return () => {

      stopCamera().catch(() => undefined);

    };

  }, []);



  const handleCameraSelectChange = async (e) => {

    const newId = e.target.value;

    setSelectedCameraId(newId);

    if (cameraActive) {

      await stopCamera();

      await startCamera(newId);

    }

  };



  // Dispatch barcode payload for verification

  const handleVerifyPayload = async () => {

    if (!payload.trim()) return;



    let attendeeData = null;

    let decrypted = null;



    if (hasEncryptedQrShape(payload)) {

      try {

        // Attempt decryption with AES Key

        decrypted = await decryptQrPayload(payload, session.qrDecryptKey);

      } catch (err) {

        setResult("Decryption failure. Invalid cryptographic signature.");

        return;

      }

    }



    const payloadHashStr = await hashPayload(payload);

    

    // Scan structure

    const scanPayload = {

      encryptedPayload: payload,

      payloadHash: payloadHashStr,

      station,

      scannedAt: new Date().toISOString(),

      offlineCreated: false,

      deviceId: "gateway-ops-console"

    };



    try {

      const response = await apiRequest(`/api/events/${slug}/scans/sync`, {

        method: "POST",

        body: JSON.stringify({ scans: [scanPayload] })

      });



      const resStatus = response.results[0]?.status || "denied";

      const resReason = response.results[0]?.reason || "Validation rejected";

      

      setResult(`${resStatus.toUpperCase()}: ${resReason}`);

      setScanHistory(prev => [{

        time: new Date().toLocaleTimeString(),

        payload: decrypted ? `${decrypted.name || "N/A"} (${decrypted.email})` : payloadHashStr.slice(0, 16),

        status: resStatus,

        reason: resReason

      }, ...prev]);



      setPayload("");

    } catch (err) {

      setResult("Uplink failed: " + err.message);

    }

  };



  return (

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">

      <div className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-4">

        <div className="flex justify-between items-center border-b border-zinc-900 pb-3">

          <div>

            <h3 className="text-md font-bold uppercase tracking-wider text-green-400">Scanner Checkpoint</h3>

            <span className="text-[10px] text-zinc-500 font-mono">Uplink scanning node</span>

          </div>

          <div className="flex gap-2">

            {cameras.length > 0 && (

              <select value={selectedCameraId} onChange={handleCameraSelectChange} className="bg-zinc-900 border-zinc-800 text-[10px] py-1 px-2.5 w-auto">

                {cameras.map(c => <option key={c.id} value={c.id}>{c.label || "Camera"}</option>)}

              </select>

            )}

            <button className="secondary py-1 px-2.5 text-[10px] min-height-auto" onClick={() => cameraActive ? stopCamera() : startCamera()}>

              {cameraActive ? <CameraOff size={11} /> : <Camera size={11} />} {cameraActive ? "Stop" : "Scan"}

            </button>

          </div>

        </div>



        {/* Video stream container */}

        <div className="relative w-full aspect-video bg-zinc-900 rounded-xl overflow-hidden flex items-center justify-center border border-zinc-800">

          <div id="qr-reader-widget" className="absolute inset-0 w-full h-full" />

          {!cameraActive && (

            <div className="text-zinc-700 flex flex-col items-center gap-2 font-mono text-xs uppercase tracking-wider">

              <QrCode size={40} />

              <span>Camera Stream Off</span>

            </div>

          )}

        </div>

        {cameraError && <p className="text-xs text-red-400 font-mono">{cameraError}</p>}

      </div>



      {/* Control Actions & history */}

      <div className="panel bg-zinc-955 border-zinc-900 flex flex-col gap-5 justify-between">

        <div className="flex flex-col gap-4">

          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-900 pb-2">Checkpoint parameters</h3>

          

          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">

            Active Checkpoint Station

            <select value={station} onChange={e => setStation(e.target.value)}>

              <option value="entry">Entry Checkpoint</option>

              <option value="food">Food Claiming Counter</option>

              <option value="kit">Kit Dispatching Desk</option>

              <option value="custom">Custom Station</option>

            </select>

          </label>



          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">

            Manual Barcode Payload

            <textarea 

              rows={2} 

              placeholder="Paste raw QR payload code..."

              value={payload}

              onChange={e => setPayload(e.target.value)}

              className="text-xs font-mono"

            />

          </label>



          <button onClick={handleVerifyPayload} className="primary w-full">Verify user group credentials</button>

        </div>



        {/* Status display */}

        {result && (

          <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl text-center font-mono text-xs">

            <span className="text-zinc-500 block mb-1">Checkpoint response:</span>

            <strong className={`text-sm ${result.startsWith("ACCEPTED") ? "text-green-400" : "text-red-400"}`}>{result}</strong>

          </div>

        )}



        {/* Scan Log History */}

        <div className="border-t border-zinc-900 pt-4 mt-2">

          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block mb-2">Scan log history:</span>

          <div className="max-h-32 overflow-y-auto flex flex-col gap-2 font-mono text-[10px]">

            {scanHistory.map((sh, idx) => (

              <div key={idx} className="flex justify-between items-center p-2 bg-zinc-900/30 rounded border border-zinc-900">

                <span className="text-zinc-400 truncate max-w-[150px]">{sh.payload}</span>

                <div className="flex gap-2">

                  <span className={sh.status === "accepted" ? "text-green-400" : "text-red-400"}>{sh.status.toUpperCase()}</span>

                  <span className="text-zinc-500">{sh.time}</span>

                </div>

              </div>

            ))}

            {scanHistory.length === 0 && <span className="text-zinc-600 block text-center py-4">No scans processed in this session.</span>}

          </div>

        </div>

      </div>

    </div>

  );

}



// 5. VERIFICATION QUEUE

