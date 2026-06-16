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




export default function AttendeeDatabase({ slug, session }) {

  const [attendees, setAttendees] = useState([]);

  const [fields, setFields] = useState([]);

  const [searchQuery, setSearchQuery] = useState("");

  const [loading, setLoading] = useState(true);



  // Edit / Add / Import modals state

  const [editingAttendee, setEditingAttendee] = useState(null);

  const [editValues, setEditValues] = useState({});

  const [showAddModal, setShowAddModal] = useState(false);

  const [addValues, setAddValues] = useState({});

  const [showImportModal, setShowImportModal] = useState(false);

  const [excelFile, setExcelFile] = useState(null);

  const [excelPreview, setExcelPreview] = useState(null);

  

  // Single attendee add status

  const [addLoading, setAddLoading] = useState(false);

  const [addError, setAddError] = useState("");



  const loadData = async () => {

    try {

      setLoading(true);

      const fieldsRes = await apiRequest(`/api/events/${slug}/form-fields`);

      setFields(fieldsRes.fields || DEFAULT_FIELDS);



      const attRes = await apiRequest(`/api/events/${slug}/attendees`);

      setAttendees(attRes.attendees || []);

    } catch (e) {

      console.warn("Failed to load registrations database:", e.message);

    } finally {

      setLoading(false);

    }

  };



  useEffect(() => {

    loadData();

  }, [slug]);



  // Excel File upload parsing helper

  const handleExcelUpload = (e) => {

    const file = e.target.files?.[0];

    if (!file) return;

    setExcelFile(file);



    const reader = new FileReader();

    reader.onload = (evt) => {

      try {

        const data = new Uint8Array(evt.target.result);

        const workbook = XLSX.read(data, { type: "array" });

        const sheetName = workbook.SheetNames[0];

        const sheet = workbook.Sheets[sheetName];

        const json = XLSX.utils.sheet_to_json(sheet);

        

        // Structure preview log

        setExcelPreview({

          totalRows: json.length,

          rows: json.slice(0, 10), // Show top 10 preview

          raw: json

        });

      } catch (err) {

        alert("Failed to parse spreadsheet file: " + err.message);

      }

    };

    reader.readAsArrayBuffer(file);

  };



  const handleCommitExcelImport = async () => {

    if (!excelPreview || !excelPreview.raw) return;



    try {

      setAddLoading(true);

      const attendeesToImport = excelPreview.raw.map(row => {

        // Map excel rows dynamically

        const att = {

          name: row.name || row.Name || "",

          email: row.email || row.Email || "",

          phone: row.phone || row.Phone || "",

          college: row.college || row.College || "",

          department: row.department || row.Department || row.booking_id || "",

          customFields: {}

        };

        // Put other columns into custom fields

        Object.keys(row).forEach(key => {

          if (!["name", "Name", "email", "Email", "phone", "Phone", "college", "College", "department", "Department"].includes(key)) {

            att.customFields[key] = row[key];

          }

        });

        return att;

      });



      // API gateway request for batch import
      const res = await apiRequest(`/api/events/${slug}/attendees/import`, {
        method: "POST",
        body: JSON.stringify({ attendees: attendeesToImport })
      });

      setShowImportModal(false);
      setExcelFile(null);
      setExcelPreview(null);
      loadData();

      alert(`Imported ${attendeesToImport.length} registrations successfully!`);
      
      // If backend generated default passwords, export them as CSV
      if (res.credentials && res.credentials.length > 0) {
        const csvRows = ["Name,Email,Default Password"];
        res.credentials.forEach(c => {
          csvRows.push(`"${c.name}","${c.email}","${c.password}"`);
        });
        const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${slug}-generated-passwords.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {

      alert("Spreadsheet import failed: " + err.message);

    } finally {

      setAddLoading(false);

    }

  };



  // Add individual attendee manually

  const handleManualAddSubmit = async (e) => {

    e.preventDefault();

    setAddError("");

    setAddLoading(true);



    try {

      const payload = {

        name: addValues.name || "",

        email: addValues.email || "",

        phone: addValues.phone || "",

        college: addValues.college || "",

        department: addValues.department || "",

        customFields: { ...addValues }

      };

      

      // Clean customFields from base variables

      ["name", "email", "phone", "college", "department"].forEach(key => delete payload.customFields[key]);



      await apiRequest(`/api/events/${slug}/attendees`, {

        method: "POST",

        body: JSON.stringify(payload)

      });



      setShowAddModal(false);

      setAddValues({});

      loadData();

    } catch (err) {

      setAddError(err.message);

    } finally {

      setAddLoading(false);

    }

  };



  // Save attendee edits

  const handleEditSaveSubmit = async (e) => {

    e.preventDefault();

    if (!editingAttendee) return;



    try {

      const payload = {

        name: editValues.name || "",

        email: editValues.email || "",

        phone: editValues.phone || "",

        college: editValues.college || "",

        department: editValues.department || "",

        customFields: { ...editValues }

      };



      ["name", "email", "phone", "college", "department"].forEach(key => delete payload.customFields[key]);



      await apiRequest(`/api/events/${slug}/attendees/${editingAttendee.id}`, {

        method: "PUT",

        body: JSON.stringify(payload)

      });



      setEditingAttendee(null);

      loadData();

    } catch (err) {

      alert("Failed to save attendee changes: " + err.message);

    }

  };



  const handleDeleteAttendee = async (attId) => {

    if (!confirm("Are you sure you want to delete this registration? This cannot be undone.")) return;

    try {

      await apiRequest(`/api/events/${slug}/attendees/${attId}`, {

        method: "DELETE"

      });

      setEditingAttendee(null);

      loadData();

    } catch (err) {

      alert("Failed to delete record: " + err.message);

    }

  };



  const filteredAttendees = attendees.filter(att => 

    att.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||

    att.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||

    att.college?.toLowerCase().includes(searchQuery.toLowerCase())

  );



  const activeFields = fields.filter(f => f.active);



  return (

    <div className="flex flex-col gap-6 text-left">

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

        <div>

          <h2 className="text-lg font-black font-zentry uppercase tracking-wider text-green-400">Registrations Database</h2>

          <p className="text-[10px] text-zinc-500 font-mono">List and manage participant registrations</p>

        </div>



        <div className="flex flex-wrap gap-2.5 w-full sm:w-auto">

          <div className="relative flex-1 sm:flex-initial">

            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"><Search size={14} /></span>

            <input 

              type="text" 

              placeholder="Search registry..." 

              className="pl-9 py-2 text-xs rounded-xl w-full"

              value={searchQuery}

              onChange={e => setSearchQuery(e.target.value)}

            />

          </div>

          {session.user.role === "admin" && (

            <>

              <button 

                onClick={() => { setAddValues({}); setAddError(""); setShowAddModal(true); }}

                className="secondary py-2 px-3 text-xs flex items-center gap-1 min-height-auto"

              >

                <Plus size={14} /> Add

              </button>

              <button 

                onClick={() => { setExcelFile(null); setExcelPreview(null); setShowImportModal(true); }}

                className="secondary py-2 px-3 text-xs flex items-center gap-1 min-height-auto"

              >

                <Upload size={14} /> Import

              </button>

            </>

          )}

          <a 

            href={`${apiRequest("/api/events") ? getApiBaseUrl() : ""}/api/events/${slug}/attendees/export?token=${session.token}`} 

            download 

            className="secondary py-2 px-3 text-xs flex items-center gap-1 min-height-auto cursor-target"

          >

            <Download size={14} /> Export Excel

          </a>

        </div>

      </div>



      {loading ? (

        <div className="flex justify-center py-20">

          <div className="w-8 h-8 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>

        </div>

      ) : (

        <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden shadow-xl">

          <div className="overflow-x-auto">

            <table className="w-full text-left border-collapse font-mono text-xs">

              <thead>

                <tr className="border-b border-zinc-900 text-zinc-500 bg-zinc-900/20">

                  <th className="p-4">Name</th>

                  <th className="p-4">Email</th>

                  <th className="p-4">College / Organization</th>

                  <th className="p-4">Booking ID / Code</th>

                  <th className="p-4">Status</th>

                  {session.user.role === "admin" && <th className="p-4 text-right">Action</th>}

                </tr>

              </thead>

              <tbody className="divide-y divide-zinc-900">

                {filteredAttendees.map(att => (

                  <tr key={att.id} className="hover:bg-zinc-900/10">

                    <td data-label="Name" className="p-4 font-bold text-white flex items-center gap-2">

                      <div className="w-6 h-6 rounded-full bg-green-500/10 text-green-400 flex items-center justify-center font-bold text-[10px]">

                        {att.name?.charAt(0).toUpperCase()}

                      </div>

                      <span className="truncate max-w-[120px]">{att.name}</span>

                    </td>

                    <td data-label="Email" className="p-4 text-zinc-400">{att.email}</td>

                    <td data-label="College / Organization" className="p-4 text-zinc-500 truncate max-w-[180px]">{att.college || "N/A"}</td>

                    <td data-label="Booking ID / Code" className="p-4 text-zinc-500 font-bold text-green-500">{att.department || "N/A"}</td>

                    <td data-label="Status" className="p-4">

                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${

                        (att.metadata?.verificationStatus || "verified") === "verified"

                          ? "bg-green-500/10 text-green-400 border border-green-500/20"

                          : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"

                      }`}>

                        {att.metadata?.verificationStatus || "verified"}

                      </span>

                    </td>

                    {session.user.role === "admin" && (

                      <td data-label="Action" className="p-4 text-right">

                        <button 

                          onClick={() => {

                            setEditingAttendee(att);

                            setEditValues({

                              name: att.name,

                              email: att.email,

                              phone: att.phone,

                              college: att.college,

                              department: att.department,

                              ...att.metadata?.customFields

                            });

                          }}

                          className="secondary py-1 px-2.5 text-[10px] min-height-auto"

                        >

                          <Edit3 size={11} /> Edit

                        </button>

                      </td>

                    )}

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        </div>

      )}



      {/* Manual Add Attendee Modal */}

      {showAddModal && (

        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 select-none">

          <div className="w-full max-w-lg bg-zinc-955 border border-zinc-900 p-8 rounded-2xl flex flex-col gap-6 glow-effect">

            <div className="flex justify-between items-center border-b border-zinc-900 pb-3">

              <h3 className="text-md font-bold uppercase tracking-wide text-green-400">Add Attendee</h3>

              <button className="text-zinc-500 hover:text-white bg-transparent p-0 border-none" onClick={() => setShowAddModal(false)}>✕</button>

            </div>

            {addError && <p className="text-xs text-red-400 p-2.5 bg-red-950/20 border border-red-500/20 rounded font-mono">{addError}</p>}

            <form onSubmit={handleManualAddSubmit} className="flex flex-col gap-4 max-h-[60vh] overflow-y-auto pr-2">

              {activeFields.map(f => (

                <label key={f.id} className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">

                  {f.label} {f.required && "*"}

                  <input 

                    type={f.fieldType === "email" ? "email" : f.fieldType === "number" ? "number" : "text"} 

                    required={f.required}

                    value={addValues[f.fieldKey] || ""}

                    onChange={e => setAddValues({...addValues, [f.fieldKey]: e.target.value})}

                  />

                </label>

              ))}

              <button type="submit" disabled={addLoading} className="primary mt-4 w-full">Save registration node</button>

            </form>

          </div>

        </div>

      )}



      {/* Edit Attendee Modal */}

      {editingAttendee && (

        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 select-none">

          <div className="w-full max-w-lg bg-zinc-955 border border-zinc-900 p-8 rounded-2xl flex flex-col gap-6 glow-effect">

            <div className="flex justify-between items-center border-b border-zinc-900 pb-3">

              <h3 className="text-md font-bold uppercase tracking-wide text-green-400">Modify Registration</h3>

              <button className="text-zinc-500 hover:text-white bg-transparent p-0 border-none" onClick={() => setEditingAttendee(null)}>✕</button>

            </div>

            <form onSubmit={handleEditSaveSubmit} className="flex flex-col gap-4 max-h-[60vh] overflow-y-auto pr-2">

              {activeFields.map(f => (

                <label key={f.id} className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">

                  {f.label}

                  <input 

                    type={f.fieldType === "email" ? "email" : f.fieldType === "number" ? "number" : "text"} 

                    value={editValues[f.fieldKey] || ""}

                    onChange={e => setEditValues({...editValues, [f.fieldKey]: e.target.value})}

                  />

                </label>

              ))}

              <div className="flex gap-3 mt-4">

                <button type="submit" className="primary flex-1">Save changes</button>

                <button 

                  type="button" 

                  onClick={() => handleDeleteAttendee(editingAttendee.id)}

                  className="danger flex-1"

                >

                  Delete Record

                </button>

              </div>

            </form>

          </div>

        </div>

      )}



      {/* Excel Import Modal */}

      {showImportModal && (

        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 select-none">

          <div className="w-full max-w-lg bg-zinc-955 border border-zinc-900 p-8 rounded-2xl flex flex-col gap-6 glow-effect">

            <div className="flex justify-between items-center border-b border-zinc-900 pb-3">

              <h3 className="text-md font-bold uppercase tracking-wide text-green-400">Spreadsheet Importer</h3>

              <button className="text-zinc-500 hover:text-white bg-transparent p-0 border-none" onClick={() => setShowImportModal(false)}>✕</button>

            </div>



            <div className="flex flex-col gap-4">

              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5 cursor-pointer border-2 border-dashed border-zinc-800 hover:border-green-500/40 rounded-xl p-8 text-center bg-zinc-900/10">

                Choose Excel file (.xlsx)

                <input 

                  type="file" 

                  accept=".xlsx" 

                  className="hidden"

                  onChange={handleExcelUpload}

                />

                <span className="text-[10px] text-zinc-500 font-mono mt-2 block select-none truncate">

                  {excelFile ? excelFile.name : "No file loaded"}

                </span>

              </label>



              {excelPreview && (

                <div className="flex flex-col gap-2 font-mono text-[10px] text-zinc-400">

                  <p className="font-bold text-white uppercase text-xs">Spreadsheet loaded: {excelPreview.totalRows} rows</p>

                  <div className="max-h-28 overflow-y-auto border border-zinc-900 rounded p-2 bg-zinc-950">

                    {excelPreview.rows.map((r, idx) => (

                      <div key={idx} className="truncate border-b border-zinc-900/50 py-1">

                        Row #{idx + 1}: {r.name || r.Name} ({r.email || r.Email})

                      </div>

                    ))}

                  </div>

                </div>

              )}



              <button 

                type="button" 

                onClick={handleCommitExcelImport}

                disabled={!excelPreview || addLoading}

                className="primary mt-4 w-full disabled:opacity-50"

              >

                {addLoading ? "Importing rows..." : "Commit batch import"}

              </button>

            </div>

          </div>

        </div>

      )}

    </div>

  );

}



// 4. SCANNER WORKSTATION (QR scanner & logs)

