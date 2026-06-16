import React, { useState, useEffect } from "react";
import { apiRequest } from "../utils/api";
import { Plus, Trash2, Banknote, ShieldCheck } from "lucide-react";

export default function GlobalStandardExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState("miscellaneous");
  const [companyName, setCompanyName] = useState("");
  const [gstin, setGstin] = useState("");

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const res = await apiRequest("/api/finances/standard_expenses");
      setExpenses(res.standard_expenses || []);
    } catch (err) {
      console.warn("Failed to load global standard expenses", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await apiRequest("/api/finances/standard_expenses", {
        method: "POST",
        body: JSON.stringify({
          name,
          amount: Number(amount),
          category,
          company_name: companyName,
          gstin: category.toLowerCase() !== "miscellaneous" ? gstin : undefined
        })
      });
      setName("");
      setAmount(0);
      setCompanyName("");
      setGstin("");
      loadExpenses();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="bg-zinc-955 border border-zinc-900 rounded-xl p-6 mt-8 shadow-2xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-400">
          <Banknote size={20} />
        </div>
        <div>
          <h2 className="text-xl font-black font-zentry tracking-wide uppercase text-white">Global Standard Expenses</h2>
          <p className="text-[10px] text-zinc-500 font-mono tracking-widest uppercase">Manage pre-approved vendors & budgets for all events</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <form onSubmit={handleCreate} className="flex flex-col gap-4 bg-zinc-950 p-5 rounded-lg border border-zinc-900">
            <h3 className="text-xs uppercase text-zinc-400 font-bold mb-2">Add Authorized Expense</h3>
            {error && <div className="text-red-500 text-xs p-2 bg-red-500/10 rounded">{error}</div>}
            
            <label className="text-[10px] uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Category
              <select value={category} onChange={e => setCategory(e.target.value)} className="input-field bg-zinc-900">
                <option value="miscellaneous">Miscellaneous</option>
                <option value="logistics">Logistics</option>
                <option value="food">Food & Beverage</option>
                <option value="marketing">Marketing</option>
                <option value="prizes">Prizes & Swag</option>
              </select>
            </label>

            <label className="text-[10px] uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Item/Service Name
              <input type="text" required value={name} onChange={e => setName(e.target.value)} className="input-field bg-zinc-900" />
            </label>

            <label className="text-[10px] uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Approved Amount (₹)
              <input type="number" required min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className="input-field bg-zinc-900 text-green-400" />
            </label>

            <label className="text-[10px] uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
              Vendor/Company Name
              <input type="text" required value={companyName} onChange={e => setCompanyName(e.target.value)} className="input-field bg-zinc-900" />
            </label>

            {category !== "miscellaneous" && (
              <label className="text-[10px] uppercase text-blue-400 font-bold tracking-wider flex flex-col gap-1.5">
                GSTIN (Required)
                <input type="text" required value={gstin} onChange={e => setGstin(e.target.value)} className="input-field bg-zinc-900 border-blue-500/30" />
              </label>
            )}

            <button type="submit" className="primary mt-2 flex items-center justify-center gap-2"><Plus size={14} /> Add to Vault</button>
          </form>
        </div>

        <div className="lg:col-span-2">
          {loading ? (
            <div className="text-zinc-500 text-sm animate-pulse">Loading vault data...</div>
          ) : expenses.length === 0 ? (
            <div className="text-zinc-500 text-sm bg-zinc-900 p-6 rounded-xl border border-zinc-800 text-center">
              No global standard expenses authorized yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {expenses.map(e => (
                <div key={e.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-lg relative overflow-hidden group">
                  <div className="absolute top-0 right-0 bg-zinc-950 px-3 py-1 text-[9px] uppercase tracking-widest text-zinc-500 border-l border-b border-zinc-800 rounded-bl-lg">
                    {e.category}
                  </div>
                  <h4 className="font-bold text-white text-sm pr-16 mb-1 truncate">{e.name}</h4>
                  <div className="text-2xl font-black text-green-400 mb-3">₹ {Number(e.amount).toFixed(2)}</div>
                  <div className="text-xs text-zinc-400"><span className="text-zinc-600">Vendor:</span> {e.company_name}</div>
                  {e.gstin && <div className="text-[10px] text-blue-400 mt-1 font-mono">{e.gstin}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
