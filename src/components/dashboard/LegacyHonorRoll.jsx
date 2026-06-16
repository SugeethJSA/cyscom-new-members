import React, { useState, useEffect } from "react";
import { Star, ShieldAlert, Check, X, Shield, History } from "lucide-react";
import Button from "../Button";
import { apiRequest } from "../../utils/api";

export default function LegacyHonorRoll({ currentUser }) {
  const [submissions, setSubmissions] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [hofRes, userRes] = await Promise.all([
        apiRequest("GET", "/hall-of-fame"),
        apiRequest("GET", "/users/manage")
      ]);
      setSubmissions(hofRes.hall_of_fame || []);
      setUsers(userRes.users || []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApproval = async (id, status) => {
    try {
      await apiRequest("PUT", `/hall-of-fame/${id}`, { status });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const toggleLegacy = async (userId, currentState) => {
    try {
      await apiRequest("PUT", `/users/manage/${userId}`, { is_legacy: !currentState });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex flex-col gap-8 w-full max-w-6xl mx-auto">
      {/* HALL OF FAME */}
      <div>
        <h2 className="text-xl font-black uppercase text-white tracking-widest flex items-center gap-2 mb-4">
          <Star className="text-yellow-400" /> Hall of Fame Queue
        </h2>
        {isLoading ? (
          <div className="text-zinc-500 animate-pulse text-sm">Syncing queue...</div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {submissions.map(s => (
              <div key={s.id} className="panel bg-zinc-950/80 border border-zinc-800 p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="font-bold text-white uppercase">{s.user_name}</h3>
                  <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded ${
                    s.status === 'approved' ? 'bg-green-900/40 text-green-400' :
                    s.status === 'pending' ? 'bg-yellow-900/40 text-yellow-400' :
                    'bg-red-900/40 text-red-400'
                  }`}>
                    {s.status}
                  </span>
                  <p className="text-xs text-zinc-400 mt-2">Category: {s.category}</p>
                  <p className="text-sm text-zinc-300 mt-1">{s.reason}</p>
                  {s.proof_url && (
                    <a href={s.proof_url} target="_blank" rel="noreferrer" className="text-blue-400 text-xs hover:underline mt-2 inline-block">
                      View Proof Document
                    </a>
                  )}
                </div>
                {s.status === 'pending' && (
                  <div className="flex items-center gap-2">
                    <Button onClick={() => handleApproval(s.id, 'approved')} className="bg-green-600 hover:bg-green-500 p-2 min-h-0 text-xs">
                      <Check size={14} /> Approve
                    </Button>
                    <Button onClick={() => handleApproval(s.id, 'rejected')} className="bg-red-600 hover:bg-red-500 p-2 min-h-0 text-xs">
                      <X size={14} /> Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
            {submissions.length === 0 && <div className="text-zinc-500 py-8 text-center border border-dashed border-zinc-800 rounded">No submissions in queue.</div>}
          </div>
        )}
      </div>

      {/* LEGACY PROTOCOL */}
      <div>
        <h2 className="text-xl font-black uppercase text-white tracking-widest flex items-center gap-2 mb-4 mt-8 pt-8 border-t border-zinc-900">
          <History className="text-blue-400" /> Legacy Protocol Override
        </h2>
        <p className="text-xs text-zinc-500 font-mono mb-4">
          WARNING: Converting a member to Legacy status will immediately revoke their login access and permanently enshrine them in the Open Source Hub.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {users.filter(u => !u.global).map(u => (
            <div key={u.id} className={`panel border p-4 flex justify-between items-center ${u.is_legacy ? 'bg-blue-900/10 border-blue-500/30' : 'bg-zinc-950 border-zinc-800'}`}>
              <div>
                <h3 className="font-bold text-white">{u.name}</h3>
                <p className="text-xs text-zinc-500">{u.email}</p>
                {u.is_legacy && (
                  <span className="text-[10px] uppercase text-blue-400 font-mono mt-1 block">
                    LEGACY EST. {new Date(u.legacy_date).getFullYear()}
                  </span>
                )}
              </div>
              <button 
                onClick={() => toggleLegacy(u.id, u.is_legacy)}
                className={`text-xs font-bold uppercase px-3 py-1.5 rounded border transition-colors ${
                  u.is_legacy 
                    ? 'border-red-500/50 text-red-400 hover:bg-red-500/10' 
                    : 'border-blue-500/50 text-blue-400 hover:bg-blue-500/10'
                }`}
              >
                {u.is_legacy ? 'Revoke Legacy' : 'Make Legacy'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
