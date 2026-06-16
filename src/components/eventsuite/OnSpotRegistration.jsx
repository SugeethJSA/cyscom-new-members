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




export default function OnSpotRegistration({ slug, session }) {

  const [formFields, setFormFields] = useState([]);

  const [formValues, setFormValues] = useState({});

  const [loading, setLoading] = useState(true);



  useEffect(() => {

    const loadFields = async () => {

      try {

        const res = await apiRequest(`/api/events/${slug}/form-fields`);

        const activeFields = (res.fields || res || []).filter(f => f.active);

        setFormFields(activeFields);

        

        // init empty values

        const initial = {};

        activeFields.forEach(f => {

          initial[f.fieldKey] = "";

        });

        setFormValues(initial);

      } catch (e) {

        console.warn("Failed to load form fields:", e);

      } finally {

        setLoading(false);

      }

    };

    loadFields();

  }, [slug]);



  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      await apiRequest(`/api/events/${slug}/attendees`, {

        method: "POST",

        body: JSON.stringify({

          externalRef: "SPOT-" + Date.now().toString().slice(-6),

          formValues

        })

      });

      alert("On-Spot attendee registered successfully!");

      // clear

      const cleared = {};

      formFields.forEach(f => cleared[f.fieldKey] = "");

      setFormValues(cleared);

    } catch (err) {

      alert("On-Spot registration failed: " + err.message);

    }

  };



  return (

    <div className="panel bg-zinc-955 border-zinc-900 text-left max-w-xl mx-auto font-mono">

      <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">On-Spot Registration desk</h3>

      

      {loading ? (

        <div className="flex justify-center py-10">

          <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>

        </div>

      ) : (

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">

          {formFields.map(f => (

            <label key={f.id} className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">

              {f.label} {f.required && "*"}

              {f.fieldType === "textarea" ? (

                <textarea 

                  required={f.required} 

                  value={formValues[f.fieldKey] || ""} 

                  onChange={e => setFormValues({ ...formValues, [f.fieldKey]: e.target.value })} 

                />

              ) : f.fieldType === "select" ? (

                <select 

                  required={f.required} 

                  value={formValues[f.fieldKey] || ""} 

                  onChange={e => setFormValues({ ...formValues, [f.fieldKey]: e.target.value })}

                >

                  <option value="">Select Option</option>

                  {f.options?.map(opt => (

                    <option key={opt} value={opt}>{opt}</option>

                  ))}

                </select>

              ) : (

                <input 

                  type={f.fieldType === "email" ? "email" : "text"} 

                  required={f.required} 

                  value={formValues[f.fieldKey] || ""} 

                  onChange={e => setFormValues({ ...formValues, [f.fieldKey]: e.target.value })} 

                />

              )}

            </label>

          ))}

          <button type="submit" className="primary mt-4 py-3 text-xs tracking-wider">

            Register Attendee On-Spot

          </button>

        </form>

      )}

    </div>

  );

}



// 12. SCAN CHECKPOINT SELECTOR

