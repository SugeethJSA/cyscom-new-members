import React, { useState, useEffect } from "react";
import { ShieldCheck, Plus, ExternalLink, Award } from "lucide-react";
import Button from "../Button";
import { apiRequest } from "../../utils/api";

export default function CertificatesTerminal({ currentUser }) {
  const [certs, setCerts] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isIssuing, setIsIssuing] = useState(false);
  const [newCert, setNewCert] = useState({ user_id: "", type: "appreciation", metadata: { reason: "" } });

  const fetchData = async () => {
    try {
      const [certRes, userRes] = await Promise.all([
        apiRequest("GET", "/certificates"),
        apiRequest("GET", "/users/manage")
      ]);
      setCerts(certRes.certificates || []);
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

  const handleIssue = async () => {
    if (!newCert.user_id) return;
    try {
      await apiRequest("POST", "/certificates", newCert);
      setNewCert({ user_id: "", type: "appreciation", metadata: { reason: "" } });
      setIsIssuing(false);
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-black uppercase text-white tracking-widest flex items-center gap-2">
          <Award className="text-purple-400" /> Certificates Terminal
        </h2>
        <Button onClick={() => setIsIssuing(!isIssuing)} className="bg-purple-600 hover:bg-purple-500">
          <Plus size={16} /> Issue Certificate
        </Button>
      </div>

      {isIssuing && (
        <div className="panel bg-zinc-900 border border-purple-500/30 p-4">
          <h3 className="text-sm font-bold uppercase text-purple-400 mb-4">Issue Certificate Override</h3>
          <select 
            className="w-full bg-black border border-zinc-800 rounded p-2 text-white mb-2"
            value={newCert.user_id}
            onChange={(e) => setNewCert({ ...newCert, user_id: e.target.value })}
          >
            <option value="">Select User...</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
          </select>
          <select 
            className="w-full bg-black border border-zinc-800 rounded p-2 text-white mb-2"
            value={newCert.type}
            onChange={(e) => setNewCert({ ...newCert, type: e.target.value })}
          >
            <option value="appreciation">Certificate of Appreciation</option>
            <option value="term_end">End of Term</option>
          </select>
          <textarea
            placeholder="Reason for issuance (Metadata)"
            className="w-full bg-black border border-zinc-800 rounded p-2 text-white mb-4"
            rows={3}
            value={newCert.metadata.reason}
            onChange={(e) => setNewCert({ ...newCert, metadata: { reason: e.target.value } })}
          />
          <Button onClick={handleIssue} className="w-full bg-purple-600">Issue Document</Button>
        </div>
      )}

      {isLoading ? (
        <div className="text-zinc-500 animate-pulse text-sm">Syncing ledger...</div>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {certs.map(c => (
            <div key={c.id} className="panel bg-zinc-950/80 border border-zinc-800 p-4 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-white uppercase">{c.user_name}</h3>
                <span className="text-[10px] uppercase text-zinc-500 font-mono">
                  {c.type} • {new Date(c.issued_at).toLocaleDateString()}
                  {c.team_name ? ` • TEAM: ${c.team_name}` : ""}
                </span>
                <p className="text-sm text-zinc-400 mt-1">{c.metadata?.reason}</p>
              </div>
              <div className="text-purple-400 opacity-50">
                <ShieldCheck size={24} />
              </div>
            </div>
          ))}
          {certs.length === 0 && <div className="text-zinc-500 py-8 text-center border border-dashed border-zinc-800 rounded">No certificates issued yet.</div>}
        </div>
      )}
    </div>
  );
}
