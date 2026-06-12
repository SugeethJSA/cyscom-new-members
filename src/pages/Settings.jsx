import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getApiBaseUrl, setApiBaseUrl, DEFAULT_API_URL } from "../utils/api";
import { Save, ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import Button from "../components/Button";

export function Settings() {
  const navigate = useNavigate();
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());
  const [status, setStatus] = useState("");
  const [success, setSuccess] = useState(false);

  const saveSettings = (e) => {
    e.preventDefault();
    setStatus("");
    setSuccess(false);
    try {
      setApiBaseUrl(apiUrl);
      setSuccess(true);
      setStatus("Uplink gateway config updated successfully!");
    } catch (err) {
      setSuccess(false);
      setStatus(err instanceof Error ? err.message : "Failed to update configuration.");
    }
  };

  const resetToDefault = () => {
    setApiUrl(DEFAULT_API_URL);
    setApiBaseUrl(DEFAULT_API_URL);
    setSuccess(true);
    setStatus("Reset to factory gateway defaults.");
  };

  return (
    <div className="relative min-h-screen bg-black text-white px-6 py-24 md:px-16 lg:px-24 flex items-center justify-center">
      {/* Cyber Grid Background */}
      <div className="absolute inset-0 pointer-events-none cyber-grid opacity-20" />

      <div className="relative z-10 w-full max-w-lg bg-zinc-950/90 border border-zinc-900 p-8 rounded-2xl glow-effect">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-green-500/10 rounded-lg flex items-center justify-center text-green-400 border border-green-500/20">
              <ShieldCheck size={16} />
            </div>
            <div>
              <h2 className="text-xl font-black font-zentry tracking-wide uppercase text-white">Gateway Settings</h2>
              <p className="text-[10px] text-green-400 font-mono tracking-widest uppercase">Endpoint uplink configuration</p>
            </div>
          </div>
          <button 
            onClick={() => navigate(-1)} 
            className="secondary p-2.5 hover:text-green-400 text-zinc-500 min-height-auto flex items-center justify-center border-none bg-transparent"
            title="Go Back"
          >
            <ArrowLeft size={16} />
          </button>
        </div>

        {status && (
          <div className={`p-4 mb-6 text-xs border rounded-lg text-center font-mono ${
            success ? "bg-green-950/20 border-green-500/20 text-green-400" : "bg-red-950/20 border-red-500/20 text-red-400"
          }`}>
            {status}
          </div>
        )}

        <form onSubmit={saveSettings} className="flex flex-col gap-6">
          <label className="text-zinc-500 font-semibold text-xs uppercase tracking-wider flex flex-col gap-2">
            API Gateway Server URL
            <input 
              type="url" 
              required 
              placeholder="http://localhost:5000"
              className="w-full text-white font-mono"
              value={apiUrl}
              onChange={e => setApiUrl(e.target.value)}
            />
          </label>

          <p className="text-[10px] text-zinc-500 leading-relaxed font-mono">
            * This URL defines the API gateway endpoints for user authentication, project details, certificate signature authority, and event operations.
          </p>

          <div className="flex gap-4 pt-4 border-t border-zinc-900">
            <button 
              type="submit" 
              className="primary flex items-center justify-center gap-2 flex-1"
            >
              <Save size={14} /> Save Gateway
            </button>
            <button 
              type="button" 
              onClick={resetToDefault}
              className="secondary flex items-center justify-center gap-2"
            >
              <RefreshCw size={14} /> Reset Default
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default Settings;
