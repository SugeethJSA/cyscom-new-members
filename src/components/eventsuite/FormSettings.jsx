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




export default function FormSettings({ slug, session }) {

  const [fields, setFields] = useState([]);

  const [loading, setLoading] = useState(true);



  // Field Add states

  const [label, setLabel] = useState("");

  const [fieldKey, setFieldKey] = useState("");

  const [fieldType, setFieldType] = useState("text");

  const [required, setRequired] = useState(false);



  const loadFields = async () => {

    try {

      setLoading(true);

      const res = await apiRequest(`/api/events/${slug}/form-fields`);

      setFields(res.fields || DEFAULT_FIELDS);

    } catch (e) {

      console.warn("Failed to load form settings:", e.message);

    } finally {

      setLoading(false);

    }

  };



  useEffect(() => {

    loadFields();

  }, [slug]);



  const handleAddField = async (e) => {

    e.preventDefault();

    const key = fieldKey.trim().toLowerCase().replace(/[^a-z0-9]/g, "");

    if (!label.trim() || !key) return;



    const newField = {

      id: "f-" + Date.now(),

      fieldKey: key,

      label: label.trim(),

      fieldType,

      required,

      options: [],

      sortOrder: fields.length + 1,

      active: true,

      showInList: true

    };



    const updated = [...fields, newField];

    try {

      await apiRequest(`/api/events/${slug}/form-fields`, {

        method: "POST",

        body: JSON.stringify({ fields: updated })

      });

      setLabel("");

      setFieldKey("");

      setFieldType("text");

      setRequired(false);

      loadFields();

      alert("Registration field added successfully!");

    } catch (err) {

      alert("Failed to save field: " + err.message);

    }

  };



  const handleToggleFieldScope = async (fieldId, propToToggle) => {

    const updated = fields.map(f => {

      if (f.id === fieldId) {

        return { ...f, [propToToggle]: !f[propToToggle] };

      }

      return f;

    });



    try {

      await apiRequest(`/api/events/${slug}/form-fields`, {

        method: "POST",

        body: JSON.stringify({ fields: updated })

      });

      loadFields();

    } catch (err) {

      alert("Failed to toggle property: " + err.message);

    }

  };



  return (

    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">

      <div className="lg:col-span-1 panel bg-zinc-955 border-zinc-900">

        <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Create Custom Field</h3>

        

        <form onSubmit={handleAddField} className="flex flex-col gap-4">

          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">

            Field Label Title *

            <input type="text" required placeholder="e.g. Roll Number" value={label} onChange={e => setLabel(e.target.value)} />

          </label>

          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">

            JSON Key *

            <input type="text" required placeholder="e.g. rollnumber" value={fieldKey} onChange={e => setFieldKey(e.target.value)} />

          </label>

          <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">

            Field Input Type

            <select value={fieldType} onChange={e => setFieldType(e.target.value)}>

              <option value="text">Single Line Text</option>

              <option value="email">Email Address</option>

              <option value="number">Numeric Digit</option>

              <option value="select">Dropdown Select options</option>

              <option value="textarea">Paragraph text</option>

            </select>

          </label>

          <label className="flex items-center gap-3 cursor-pointer text-xs font-mono text-zinc-400 mt-2">

            <input 

              type="checkbox" 

              checked={required} 

              onChange={e => setRequired(e.target.checked)} 

              className="w-4 h-4 accent-green-400 bg-zinc-900 border-zinc-800" 

            />

            Mark as required *

          </label>



          <button type="submit" className="primary mt-4 w-full">Insert registration field</button>

        </form>

      </div>



      <div className="lg:col-span-2 flex flex-col gap-6">

        <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">

          <Settings size={13} /> Active Form Fields Configuration ({fields.length})

        </h3>



        {loading ? (

          <div className="flex justify-center py-10">

            <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>

          </div>

        ) : (

          <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden shadow-xl">

            <div className="overflow-x-auto">

              <table className="w-full text-left border-collapse font-mono text-xs">

                <thead>

                  <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">

                    <th className="p-4">Label</th>

                    <th className="p-4">Key</th>

                    <th className="p-4">Type</th>

                    <th className="p-4 text-center">Required</th>

                    <th className="p-4 text-center">Active</th>

                    <th className="p-4 text-center">Show in list</th>

                  </tr>

                </thead>

                <tbody className="divide-y divide-zinc-900">

                  {fields.map(f => (

                    <tr key={f.id} className="hover:bg-zinc-900/10">

                      <td data-label="Label" className="p-4 text-white font-bold">{f.label}</td>

                      <td data-label="Key" className="p-4 text-green-400">{f.fieldKey}</td>

                      <td data-label="Type" className="p-4 text-zinc-500">{f.fieldType}</td>

                      <td data-label="Required" className="p-4 text-center">

                        <button 

                          onClick={() => handleToggleFieldScope(f.id, "required")}

                          className={`py-0.5 px-2 text-[10px] min-height-auto bg-transparent border ${

                            f.required ? "text-green-400 border-green-500/20" : "text-zinc-600 border-zinc-800"

                          }`}

                        >

                          {f.required ? "TRUE" : "FALSE"}

                        </button>

                      </td>

                      <td data-label="Active" className="p-4 text-center">

                        <button 

                          onClick={() => handleToggleFieldScope(f.id, "active")}

                          className={`py-0.5 px-2 text-[10px] min-height-auto bg-transparent border ${

                            f.active ? "text-green-400 border-green-500/20" : "text-zinc-600 border-zinc-800"

                          }`}

                        >

                          {f.active ? "ACTIVE" : "DISABLED"}

                        </button>

                      </td>

                      <td data-label="Show in list" className="p-4 text-center">

                        <button 

                          onClick={() => handleToggleFieldScope(f.id, "showInList")}

                          className={`py-0.5 px-2 text-[10px] min-height-auto bg-transparent border ${

                            f.showInList ? "text-green-400 border-green-500/20" : "text-zinc-600 border-zinc-800"

                          }`}

                        >

                          {f.showInList ? "SHOW" : "HIDE"}

                        </button>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </div>

        )}

      </div>

    </div>

  );

}



// 5. QR CODE DISPATCHER

