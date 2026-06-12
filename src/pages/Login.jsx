import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { sha256 } from "../utils/crypto";
import { apiRequest, setSessionToken, getApiBaseUrl } from "../utils/api";
import { KeyRound, User, ShieldCheck, Mail, AlertTriangle, Settings } from "lucide-react";
import Button from "../components/Button";

export function Login({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [gatewayStatus, setGatewayStatus] = useState("checking"); // checking, online, offline
  const [gatewayUrl, setGatewayUrl] = useState(getApiBaseUrl());

  useEffect(() => {
    // Check if the API Gateway is online
    const pingGateway = async () => {
      try {
        const res = await fetch(`${gatewayUrl}/health`);
        if (res.ok) {
          setGatewayStatus("online");
        } else {
          setGatewayStatus("offline");
        }
      } catch (e) {
        setGatewayStatus("offline");
      }
    };
    pingGateway();
  }, [gatewayUrl]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Call unified backend login
      const response = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim()
        })
      });

      const matchedUser = response.user;
      const token = response.token;

      if (!matchedUser || !token) {
        setError("Handshake error: Invalid response from gateway.");
        setLoading(false);
        return;
      }

      // If user has an event-scoped key, store it in local storage session
      if (response.qrDecryptKey) {
        localStorage.setItem(`reg-desk-session-${matchedUser.event_slug}`, JSON.stringify({
          token: token,
          user: { id: matchedUser.id, email: matchedUser.email, name: matchedUser.name, role: matchedUser.role },
          qrDecryptKey: response.qrDecryptKey
        }));
      }

      setSessionToken(token, matchedUser);
      onLoginSuccess(matchedUser);

      // Redirect depending on credentials level
      if (matchedUser.global) {
        navigate("/");
      } else if (matchedUser.event_slug) {
        navigate(`/events/${matchedUser.event_slug}`);
      } else {
        navigate("/members");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication handshake failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen flex items-center justify-center bg-black px-6">
      {/* Cyber Grid Background */}
      <div className="absolute inset-0 pointer-events-none cyber-grid opacity-25" />

      {/* Login Card Container */}
      <form onSubmit={handleSubmit} className="relative z-10 w-full max-w-md bg-zinc-950/90 border border-zinc-900 p-8 rounded-2xl glow-effect">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl flex items-center justify-center font-bold text-2xl text-black shadow-[0_0_20px_rgba(0,255,65,0.4)] mx-auto mb-4">
            C
          </div>
          <p className="text-[10px] text-green-400 font-mono tracking-[0.25em] uppercase">CySCOM Community Portal</p>
          <h2 className="text-2xl font-black font-zentry uppercase tracking-wide mt-1 text-white">
            Operations Login
          </h2>
        </div>

        {/* Errors */}
        {error && (
          <div className="p-3.5 mb-6 text-xs bg-red-950/20 border border-red-500/20 text-red-400 rounded-xl text-center font-mono">
            {error}
          </div>
        )}

        {/* Input Fields */}
        <div className="flex flex-col gap-5">
          <label className="text-zinc-500 font-semibold text-xs uppercase tracking-wider flex flex-col gap-2">
            Administrator Username
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"><User size={16} /></span>
              <input 
                type="text" 
                required 
                placeholder="e.g. admin"
                className="pl-11 pr-4 py-3 bg-zinc-900/50 border-zinc-800 w-full text-white"
                value={username}
                onChange={e => setUsername(e.target.value)}
              />
            </div>
          </label>

          <label className="text-zinc-500 font-semibold text-xs uppercase tracking-wider flex flex-col gap-2">
            Operations Credentials Key
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"><KeyRound size={16} /></span>
              <input 
                type="password" 
                required 
                placeholder="••••••••"
                className="pl-11 pr-4 py-3 bg-zinc-900/50 border-zinc-800 w-full text-white"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
          </label>

          {/* Gateway Status Badge */}
          <div className="flex items-center justify-between bg-zinc-950 border border-zinc-900 rounded-xl px-4 py-3 text-xs">
            <span className="text-zinc-500 font-mono">Gateway: <span className="text-zinc-400 truncate max-w-[150px] inline-block vertical-middle">{gatewayUrl}</span></span>
            <div className="flex items-center gap-1.5 font-mono">
              <span className={`w-2 h-2 rounded-full ${
                gatewayStatus === "online" ? "bg-green-500 animate-pulse" :
                gatewayStatus === "checking" ? "bg-yellow-500 animate-spin" : "bg-red-500"
              }`}></span>
              <span className={
                gatewayStatus === "online" ? "text-green-400" :
                gatewayStatus === "checking" ? "text-yellow-400" : "text-red-400"
              }>
                {gatewayStatus.toUpperCase()}
              </span>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-400 hover:to-blue-500 text-black py-3.5 rounded-xl font-bold uppercase text-xs tracking-wider mt-4 shadow-[0_0_15px_rgba(0,255,65,0.25)] cursor-target disabled:opacity-50"
          >
            {loading ? "Authenticating..." : "Establish Uplink"}
          </button>
        </div>

        {/* Footer Settings Link */}
        <div className="text-center mt-6">
          <button 
            type="button"
            onClick={() => navigate("/settings")}
            className="text-[10px] text-zinc-500 hover:text-green-400 font-mono tracking-wider flex items-center gap-1 mx-auto bg-transparent border-none"
          >
            <Settings size={12} /> Configure Gateway Server URL
          </button>
        </div>
      </form>
    </main>
  );
}
export default Login;
