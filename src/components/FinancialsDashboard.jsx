import React, { useState, useEffect } from "react";
import { apiRequest } from "../utils/api";
import { Banknote, AlertTriangle, Check, Grid, Settings, Copy, ArrowRightLeft } from "lucide-react";

export default function FinancialsDashboard({ slug, session }) {
  const [budgets, setBudgets] = useState([]);
  const [bills, setBills] = useState([]);
  const [sponsorships, setSponsorships] = useState([]);
  const [estimates, setEstimates] = useState([]);
  const [standardExpenses, setStandardExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Draft Budget Form
  const [budgetName, setBudgetName] = useState("");
  const [regCount, setRegCount] = useState(0);
  const [regAmount, setRegAmount] = useState(0);
  const [profitMargin, setProfitMargin] = useState(25.00);
  const [projectedSponsorships, setProjectedSponsorships] = useState(0);

  // Sponsorship Form
  const [sponsorName, setSponsorName] = useState("");
  const [sponsorshipAmount, setSponsorshipAmount] = useState(0);

  // Bulk transfer
  const [selectedBillIds, setSelectedBillIds] = useState([]);
  const [transferTargetBudget, setTransferTargetBudget] = useState("");

  // Estimate Form
  const [estCategory, setEstCategory] = useState("miscellaneous");
  const [estItemName, setEstItemName] = useState("");
  const [estAmount, setEstAmount] = useState(0);

  // Bill Form
  const [selectedBudget, setSelectedBudget] = useState("");
  const [billCategory, setBillCategory] = useState("miscellaneous");
  const [billName, setBillName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [gstin, setGstin] = useState("");
  const [billAmount, setBillAmount] = useState(0);
  const [billError, setBillError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const resBudgets = await apiRequest(`/api/finances/budgets/${slug}`);
      const resBills = await apiRequest(`/api/finances/bills/${slug}`);
      const resSponsorships = await apiRequest(`/api/finances/sponsorships/${slug}`);
      const resSe = await apiRequest(`/api/finances/standard_expenses`);
      setBudgets(resBudgets.budgets || []);
      setBills(resBills.bills || []);
      setSponsorships(resSponsorships.sponsorships || []);
      setStandardExpenses(resSe.standard_expenses || []);
      if (resBudgets.budgets?.length > 0 && !selectedBudget) {
        setSelectedBudget(resBudgets.budgets[0].id);
      }
    } catch (err) {
      console.warn("Failed to load financials:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadEstimates = async () => {
    if (!selectedBudget) return;
    try {
      const res = await apiRequest(`/api/finances/budgets/${selectedBudget}/estimates`);
      setEstimates(res.estimates || []);
    } catch (err) {
      console.warn("Failed to load estimates:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, [slug]);

  useEffect(() => {
    loadEstimates();
  }, [selectedBudget]);

  const handleCreateBudget = async (e) => {
    e.preventDefault();
    try {
      await apiRequest("/api/finances/budgets", {
        method: "POST",
        body: JSON.stringify({
          event_slug: slug,
          name: budgetName,
          projected_registrations_count: Number(regCount),
          projected_amount_per_registration: Number(regAmount),
          projected_profit_margin: Number(profitMargin),
          projected_sponsorship_amount: Number(projectedSponsorships)
        })
      });
      setBudgetName("");
      setRegCount(0);
      setRegAmount(0);
      setProjectedSponsorships(0);
      setProfitMargin(25.00);
      loadData();
    } catch (err) {
      alert("Failed to create budget: " + err.message);
    }
  };

  const handleAddEstimate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/finances/budgets/${selectedBudget}/estimates`, {
        method: "POST",
        body: JSON.stringify({
          category: estCategory,
          item_name: estItemName,
          estimated_amount: Number(estAmount)
        })
      });
      setEstItemName("");
      setEstAmount(0);
      loadEstimates();
    } catch (err) {
      alert("Failed to add estimate: " + err.message);
    }
  };

  const handleAddBill = async (e) => {
    e.preventDefault();
    setBillError("");
    try {
      await apiRequest("/api/finances/bills", {
        method: "POST",
        body: JSON.stringify({
          event_slug: slug,
          budget_id: selectedBudget,
          category: billCategory,
          bill_name: billName,
          company_name: companyName,
          gstin: billCategory.toLowerCase() !== "miscellaneous" ? gstin : undefined,
          amount: Number(billAmount)
        })
      });
      setBillName("");
      setCompanyName("");
      setGstin("");
      setBillAmount(0);
      loadData();
    } catch (err) {
      setBillError(err.message);
    }
  };

  const handleStandardExpenseSelect = (e) => {
    const seId = e.target.value;
    if (!seId) return;
    const se = standardExpenses.find(s => s.id === seId);
    if (se) {
      setBillCategory(se.category);
      setBillName(se.name);
      setCompanyName(se.company_name || "");
      setGstin(se.gstin || "");
      setBillAmount(se.amount);
    }
  };

  const handleDuplicateBudget = async (id) => {
    try {
      const res = await apiRequest(`/api/finances/budgets/${id}/duplicate`, { method: "POST" });
      setSelectedBudget(res.budget.id);
      loadData();
    } catch (err) {
      alert("Failed to duplicate: " + err.message);
    }
  };

  const handleAddSponsorship = async (e) => {
    e.preventDefault();
    try {
      await apiRequest("/api/finances/sponsorships", {
        method: "POST",
        body: JSON.stringify({
          event_slug: slug,
          budget_id: selectedBudget,
          sponsor_name: sponsorName,
          amount: Number(sponsorshipAmount)
        })
      });
      setSponsorName("");
      setSponsorshipAmount(0);
      loadData();
    } catch (err) {
      alert("Failed to log sponsorship: " + err.message);
    }
  };

  const handleTransferBills = async () => {
    if (selectedBillIds.length === 0 || !transferTargetBudget) return;
    try {
      await apiRequest("/api/finances/bills/transfer", {
        method: "POST",
        body: JSON.stringify({
          bill_ids: selectedBillIds,
          target_budget_id: transferTargetBudget
        })
      });
      setSelectedBillIds([]);
      setTransferTargetBudget("");
      loadData();
    } catch (err) {
      alert("Transfer failed: " + err.message);
    }
  };

  const toggleBillSelection = (id) => {
    setSelectedBillIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const activeBudget = budgets.find(b => b.id === selectedBudget);
  const totalRegRevenue = activeBudget ? (Number(activeBudget.projected_registrations_count) * Number(activeBudget.projected_amount_per_registration)) : 0;
  const projSponsorships = activeBudget ? Number(activeBudget.projected_sponsorship_amount) : 0;
  const totalRevenue = totalRegRevenue + projSponsorships;
  
  const platformFee = totalRevenue * 0.18;
  const profitMarginVal = activeBudget ? Number(activeBudget.projected_profit_margin) : 25;
  const vitProfit = totalRevenue * (profitMarginVal / 100);
  const operationalBudget = totalRevenue - platformFee - vitProfit;
  
  const totalEstimatedExpenditure = estimates.reduce((sum, e) => sum + Number(e.estimated_amount), 0);
  
  const activeBills = bills.filter(b => b.budget_id === selectedBudget);
  const activeSponsorships = sponsorships.filter(s => s.budget_id === selectedBudget);
  
  const totalExpenditure = activeBills.reduce((sum, b) => sum + Number(b.amount), 0);
  const totalActualSponsorships = activeSponsorships.reduce((sum, s) => sum + Number(s.amount), 0);
  
  const netProfitLoss = operationalBudget - totalExpenditure + totalActualSponsorships;

  const ledgerItems = [
    ...activeBills.map(b => ({ ...b, type: 'bill' })),
    ...activeSponsorships.map(s => ({ ...s, type: 'sponsorship' }))
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  return (
    <div className="flex flex-col gap-8 text-left font-mono">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-zinc-955 border border-zinc-900 p-6 rounded-2xl flex flex-col gap-2 relative overflow-hidden">
          <span className="text-zinc-500 font-bold tracking-widest text-[10px] uppercase">Projected Revenue</span>
          <span className="text-2xl font-black text-white">₹ {totalRevenue.toFixed(2)}</span>
          <div className="absolute -bottom-4 -right-4 text-zinc-800 opacity-50"><Banknote size={64} /></div>
        </div>
        <div className="bg-zinc-955 border border-zinc-900 p-6 rounded-2xl flex flex-col gap-2">
          <span className="text-red-500/80 font-bold tracking-widest text-[10px] uppercase">Deductions ({(18 + profitMarginVal).toFixed(0)}%)</span>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-red-400">₹ {platformFee.toFixed(2)} <span className="text-zinc-500 text-[10px]">PLATFORM (18%)</span></span>
            <span className="text-sm font-bold text-red-400">₹ {vitProfit.toFixed(2)} <span className="text-zinc-500 text-[10px]">VIT ({profitMarginVal}%)</span></span>
          </div>
        </div>
        <div className="bg-zinc-955 border border-zinc-900 p-6 rounded-2xl flex flex-col gap-2">
          <span className="text-blue-400 font-bold tracking-widest text-[10px] uppercase">Max Allowable Exp.</span>
          <span className="text-2xl font-black text-blue-400">₹ {operationalBudget.toFixed(2)}</span>
          <span className="text-[10px] text-zinc-500 font-bold">Estimated: ₹ {totalEstimatedExpenditure.toFixed(2)}</span>
        </div>
        <div className="bg-zinc-955 border border-zinc-900 p-6 rounded-2xl flex flex-col gap-2 relative overflow-hidden">
          <span className="text-zinc-500 font-bold tracking-widest text-[10px] uppercase">Actual Remaining</span>
          <span className={`text-2xl font-black ${netProfitLoss >= 0 ? "text-green-400" : "text-red-500"}`}>
            {netProfitLoss >= 0 ? "₹ " : "- ₹ "}{Math.abs(netProfitLoss).toFixed(2)}
          </span>
          <div className="absolute -bottom-4 -right-4 text-zinc-800 opacity-50">
            {netProfitLoss >= 0 ? <Check size={64} /> : <AlertTriangle size={64} />}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Create Budget & Bills */}
        <div className="lg:col-span-1 flex flex-col gap-8">
          <div className="panel bg-zinc-955 border-zinc-900">
            <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6">Create Budget Proposal</h3>
            <form onSubmit={handleCreateBudget} className="flex flex-col gap-4">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                Proposal Name *
                <input type="text" required value={budgetName} onChange={e => setBudgetName(e.target.value)} className="input-field" placeholder="e.g. Winter Edition Alpha" />
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Est. Reg. Count
                  <input type="number" min="0" required value={regCount} onChange={e => setRegCount(e.target.value)} className="input-field" />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Cost per Reg. (₹)
                  <input type="number" min="0" step="0.01" required value={regAmount} onChange={e => setRegAmount(e.target.value)} className="input-field" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Target Profit Margin (%)
                  <input type="number" min="0" max="100" step="0.01" required value={profitMargin} onChange={e => setProfitMargin(e.target.value)} className="input-field" />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Est. Sponsorships (₹)
                  <input type="number" min="0" step="0.01" required value={projectedSponsorships} onChange={e => setProjectedSponsorships(e.target.value)} className="input-field" />
                </label>
              </div>
              <button type="submit" className="primary mt-4 w-full">Initialize Draft</button>
            </form>
          </div>

          <div className="panel bg-zinc-955 border-zinc-900 relative">
            <h3 className="text-md font-bold uppercase tracking-wider text-blue-400 mb-6">Log Actual Bill</h3>
            {billError && <div className="bg-red-500/10 border border-red-500 text-red-500 text-xs p-3 rounded-xl mb-4">{billError}</div>}
            <form onSubmit={handleAddBill} className="flex flex-col gap-4">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                Target Budget
                <select value={selectedBudget} onChange={e => setSelectedBudget(e.target.value)} className="input-field bg-zinc-900 border-zinc-800">
                  <option value="" disabled>Select active budget</option>
                  {budgets.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({new Date(b.created_at).toLocaleDateString()})</option>
                  ))}
                </select>
              </label>
              
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                Pre-fill from Standard Expenses
                <select onChange={handleStandardExpenseSelect} defaultValue="" className="input-field bg-zinc-900 border-zinc-800 text-yellow-400">
                  <option value="">-- Custom Bill --</option>
                  {standardExpenses.map(se => (
                    <option key={se.id} value={se.id}>{se.name} (₹{se.amount})</option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Category
                  <select value={billCategory} onChange={e => setBillCategory(e.target.value)} className="input-field bg-zinc-900 border-zinc-800">
                    <option value="miscellaneous">Miscellaneous</option>
                    <option value="logistics">Logistics</option>
                    <option value="food">Food & Beverage</option>
                    <option value="marketing">Marketing</option>
                    <option value="prizes">Prizes & Swag</option>
                  </select>
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Amount (₹)
                  <input type="number" min="0" step="0.01" required value={billAmount} onChange={e => setBillAmount(e.target.value)} className="input-field text-white" />
                </label>
              </div>

              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                Bill Description/Name
                <input type="text" required value={billName} onChange={e => setBillName(e.target.value)} className="input-field" />
              </label>
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                Company/Vendor Name
                <input type="text" required value={companyName} onChange={e => setCompanyName(e.target.value)} className="input-field" />
              </label>
              {billCategory !== "miscellaneous" && (
                <label className="text-xs uppercase text-blue-400 font-bold tracking-wider flex flex-col gap-1.5">
                  GSTIN (Required)
                  <input type="text" required value={gstin} onChange={e => setGstin(e.target.value)} className="input-field border-blue-500/50 focus:border-blue-500" placeholder="e.g. 22AAAAA0000A1Z5" />
                </label>
              )}
              <button type="submit" disabled={!selectedBudget} className="primary mt-4 w-full bg-blue-600 hover:bg-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.25)]">Commit Expense</button>
            </form>
          </div>

          <div className="panel bg-zinc-955 border-zinc-900 relative">
            <h3 className="text-md font-bold uppercase tracking-wider text-yellow-400 mb-6">Log Actual Sponsorship</h3>
            <form onSubmit={handleAddSponsorship} className="flex flex-col gap-4">
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                Target Budget
                <select value={selectedBudget} onChange={e => setSelectedBudget(e.target.value)} className="input-field bg-zinc-900 border-zinc-800">
                  <option value="" disabled>Select active budget</option>
                  {budgets.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({new Date(b.created_at).toLocaleDateString()})</option>
                  ))}
                </select>
              </label>
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                Sponsor Name
                <input type="text" required value={sponsorName} onChange={e => setSponsorName(e.target.value)} className="input-field" />
              </label>
              <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                Amount Received (₹)
                <input type="number" min="0" step="0.01" required value={sponsorshipAmount} onChange={e => setSponsorshipAmount(e.target.value)} className="input-field text-white" />
              </label>
              <button type="submit" disabled={!selectedBudget} className="primary mt-4 w-full bg-yellow-600 text-black hover:bg-yellow-500 shadow-[0_0_15px_rgba(202,138,4,0.25)]">Log Revenue</button>
            </form>
          </div>
        </div>

        {/* Right Column: Ledger and Estimates */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="flex items-center gap-4 mb-2 overflow-x-auto pb-2">
            {budgets.map(b => (
              <div key={b.id} className="flex items-center gap-1">
                <button
                  onClick={() => setSelectedBudget(b.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold tracking-wider uppercase whitespace-nowrap transition-all ${
                    selectedBudget === b.id 
                      ? "bg-green-500 text-black shadow-[0_0_10px_rgba(0,255,65,0.3)]" 
                      : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
                  }`}
                >
                  {b.name}
                </button>
                {selectedBudget === b.id && (
                  <button onClick={() => handleDuplicateBudget(b.id)} title="Duplicate Budget" className="p-2 bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 rounded-lg transition-colors">
                    <Copy size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {!selectedBudget && (
            <div className="panel bg-zinc-955 border-zinc-900 text-center py-20 text-zinc-500">
              Select or create a budget to view the ledger.
            </div>
          )}

          {selectedBudget && (
            <>
              {/* Estimates Table */}
              <div className="panel bg-zinc-955 border-zinc-900">
                <h3 className="text-md font-bold uppercase tracking-wider text-yellow-500 mb-6 flex justify-between items-center">
                  Budget Estimates
                  <span className="text-xs text-zinc-500">Est. Total: ₹{totalEstimatedExpenditure.toFixed(2)}</span>
                </h3>
                
                <form onSubmit={handleAddEstimate} className="flex gap-4 mb-6 items-end bg-zinc-900 p-4 rounded-xl border border-zinc-800">
                  <label className="text-[10px] uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5 flex-1">
                    Category
                    <select value={estCategory} onChange={e => setEstCategory(e.target.value)} className="input-field bg-zinc-955">
                      <option value="miscellaneous">Misc</option>
                      <option value="logistics">Logistics</option>
                      <option value="food">Food</option>
                      <option value="marketing">Marketing</option>
                      <option value="prizes">Prizes</option>
                    </select>
                  </label>
                  <label className="text-[10px] uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5 flex-[2]">
                    Item Name
                    <input type="text" required value={estItemName} onChange={e => setEstItemName(e.target.value)} className="input-field bg-zinc-955" />
                  </label>
                  <label className="text-[10px] uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5 flex-1">
                    Est. Amount
                    <input type="number" required min="0" step="0.01" value={estAmount} onChange={e => setEstAmount(e.target.value)} className="input-field bg-zinc-955" />
                  </label>
                  <button type="submit" className="primary px-6 bg-yellow-500 text-black hover:bg-yellow-400">Add</button>
                </form>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="text-zinc-500 uppercase text-[10px] tracking-wider border-b border-zinc-900">
                        <th className="pb-3 font-medium">Category</th>
                        <th className="pb-3 font-medium">Item Name</th>
                        <th className="pb-3 font-medium text-right">Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900/50">
                      {estimates.map(e => (
                        <tr key={e.id} className="text-zinc-300">
                          <td className="py-4 text-xs text-yellow-500/80 uppercase">{e.category}</td>
                          <td className="py-4 font-bold">{e.item_name}</td>
                          <td className="py-4 text-right font-bold text-white">₹ {Number(e.estimated_amount).toFixed(2)}</td>
                        </tr>
                      ))}
                      {estimates.length === 0 && (
                        <tr><td colSpan="3" className="text-center py-8 text-zinc-600">No estimates added.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Actual Ledger */}
              <div className="panel bg-zinc-955 border-zinc-900">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-md font-bold uppercase tracking-wider text-green-400">Actual Ledger</h3>
                  {selectedBillIds.length > 0 && (
                    <div className="flex items-center gap-2 bg-blue-900/20 border border-blue-900/50 p-1.5 rounded-lg">
                      <select value={transferTargetBudget} onChange={e => setTransferTargetBudget(e.target.value)} className="bg-transparent text-xs font-bold text-blue-400 outline-none w-32">
                        <option value="">Transfer to...</option>
                        {budgets.filter(b => b.id !== selectedBudget).map(b => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                      <button onClick={handleTransferBills} className="p-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded transition-colors" title="Transfer Selected Bills">
                        <ArrowRightLeft size={14} />
                      </button>
                    </div>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="text-zinc-500 uppercase text-[10px] tracking-wider border-b border-zinc-900">
                        <th className="pb-3 font-medium w-8"></th>
                        <th className="pb-3 font-medium">Date</th>
                        <th className="pb-3 font-medium">Category / Entry</th>
                        <th className="pb-3 font-medium">Vendor/Sponsor</th>
                        <th className="pb-3 font-medium text-right">Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900/50">
                      {ledgerItems.map(item => (
                        <tr key={item.id} className="text-zinc-300 hover:bg-zinc-900/30 transition-colors">
                          <td className="py-4">
                            {item.type === 'bill' && (
                              <input 
                                type="checkbox" 
                                checked={selectedBillIds.includes(item.id)}
                                onChange={() => toggleBillSelection(item.id)}
                                className="w-3.5 h-3.5 rounded bg-zinc-900 border-zinc-700 text-blue-500 focus:ring-0 cursor-pointer"
                              />
                            )}
                          </td>
                          <td className="py-4 text-xs text-zinc-500">{new Date(item.created_at).toLocaleDateString()}</td>
                          <td className="py-4">
                            {item.type === 'bill' ? (
                              <>
                                <span className="text-[10px] text-blue-400 uppercase tracking-widest block mb-1">{item.category}</span>
                                <span className="font-bold text-white">{item.bill_name}</span>
                              </>
                            ) : (
                              <>
                                <span className="text-[10px] text-yellow-400 uppercase tracking-widest block mb-1">INBOUND SPONSORSHIP</span>
                                <span className="font-bold text-green-400">Funds Received</span>
                              </>
                            )}
                          </td>
                          <td className="py-4">
                            {item.type === 'bill' ? (
                              <>
                                <span className="block text-zinc-300">{item.company_name}</span>
                                {item.gstin && <span className="text-[10px] text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded uppercase mt-1 inline-block border border-zinc-800">{item.gstin}</span>}
                              </>
                            ) : (
                              <span className="block text-yellow-500/80 font-bold">{item.sponsor_name}</span>
                            )}
                          </td>
                          <td className={`py-4 text-right font-bold ${item.type === 'bill' ? 'text-red-400' : 'text-green-400'}`}>
                            {item.type === 'bill' ? '- ' : '+ '}₹ {Number(item.amount).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                      {ledgerItems.length === 0 && (
                        <tr>
                          <td colSpan="5" className="text-center py-8 text-zinc-600">No entries recorded against this budget.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
}
