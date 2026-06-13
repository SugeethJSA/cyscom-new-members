import { useState, useEffect } from "react";
import { Users, Search, Filter, AlertTriangle, ArrowRight } from "lucide-react";
import Button from "../components/Button";
import { apiRequest } from "../utils/api";

export default function RecruitmentsAdmin({ currentUser }) {
  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");

  const userRoles = Array.isArray(currentUser?.role) ? currentUser.role : [currentUser?.role].filter(Boolean);
  const userPermissions = currentUser?.permissions || [];
  
  const isSuperadmin = userRoles.includes("superadmin") || currentUser?.global;
  const canManageIntake = isSuperadmin || userPermissions.includes("manage_intake");

  useEffect(() => {
    if (canManageIntake) {
      loadApplications();
    } else {
      setError("Permission denied. You do not have access to view applications.");
      setIsLoading(false);
    }
  }, [canManageIntake]);

  const loadApplications = async () => {
    setIsLoading(true);
    try {
      const res = await apiRequest("/api/recruitments");
      if (res.recruitments) {
        setApplications(res.recruitments);
      }
    } catch (err) {
      console.error("Failed to load applications:", err);
      setError(err.message || "Failed to load applications. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredApplications = applications.filter((app) => {
    const matchesSearch = 
      app.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      app.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.reg_number && app.reg_number.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === "all" || app.status === statusFilter;
    const matchesDept = deptFilter === "all" || app.department_primary === deptFilter;

    return matchesSearch && matchesStatus && matchesDept;
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8 text-blue-50">
      <div className="mb-8 border-b border-green-400/20 pb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-4xl font-zentry uppercase tracking-wider text-green-400">Recruitments Console</h1>
          <p className="mt-2 text-sm text-gray-400 max-w-2xl">
            Manage incoming applications, review candidates, and monitor intake status. Data is synchronized with the main PostgreSQL database.
          </p>
        </div>
        <div className="flex gap-2">
          <Button title="Refresh Data" leftIcon={<Users size={16} />} onClick={loadApplications} containerClass="bg-blue-600/20 text-blue-400 hover:bg-blue-600/40" />
        </div>
      </div>

      {error ? (
        <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-6 flex flex-col items-center justify-center text-center">
          <AlertTriangle size={48} className="text-red-400 mb-4" />
          <h2 className="text-xl font-bold text-red-400 mb-2">Access Denied or Error</h2>
          <p className="text-red-300/70">{error}</p>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* Controls Bar */}
          <div className="flex flex-col md:flex-row gap-4 bg-gray-900/50 p-4 rounded-lg border border-gray-800">
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search by name, email, or reg no..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-black border border-gray-700 rounded-md py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-green-400 transition-colors"
              />
            </div>
            <div className="flex gap-4">
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="bg-black border border-gray-700 rounded-md py-2 px-4 text-sm focus:outline-none focus:border-green-400"
              >
                <option value="all">All Departments</option>
                <option value="dev">Developers & Ops</option>
                <option value="des">Design</option>
                <option value="tec">Technical</option>
                <option value="soc">Social Media</option>
                <option value="eve">Events</option>
                <option value="con">Content</option>
              </select>
              
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-black border border-gray-700 rounded-md py-2 px-4 text-sm focus:outline-none focus:border-green-400"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="review">In Review</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Data Table */}
          <div className="bg-gray-900/50 rounded-lg border border-gray-800 overflow-x-auto">
            {isLoading ? (
              <div className="p-12 text-center text-gray-500">Loading applications...</div>
            ) : filteredApplications.length === 0 ? (
              <div className="p-12 text-center text-gray-500">No applications found matching your criteria.</div>
            ) : (
              <table className="w-full text-left text-sm border-collapse min-w-[800px]">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-400 bg-black/40">
                    <th className="p-4 font-medium uppercase tracking-wider text-xs">Candidate</th>
                    <th className="p-4 font-medium uppercase tracking-wider text-xs">Contact</th>
                    <th className="p-4 font-medium uppercase tracking-wider text-xs">Dept</th>
                    <th className="p-4 font-medium uppercase tracking-wider text-xs">Status</th>
                    <th className="p-4 font-medium uppercase tracking-wider text-xs">Date</th>
                    <th className="p-4 font-medium uppercase tracking-wider text-xs text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/50">
                  {filteredApplications.map((app) => (
                    <tr key={app.id} className="hover:bg-gray-800/30 transition-colors">
                      <td className="p-4">
                        <div className="font-semibold text-gray-200">{app.name}</div>
                        <div className="text-xs text-gray-500">{app.reg_number || 'N/A'}</div>
                      </td>
                      <td className="p-4">
                        <div className="text-gray-300">{app.email}</div>
                        <div className="text-xs text-gray-500">{app.phone || 'N/A'}</div>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          {app.department_primary || 'Unspecified'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border
                          ${app.status === 'accepted' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 
                            app.status === 'rejected' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                            app.status === 'review' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' : 
                            'bg-gray-500/10 text-gray-400 border-gray-500/20'}`}
                        >
                          {app.status || 'pending'}
                        </span>
                      </td>
                      <td className="p-4 text-gray-400 whitespace-nowrap">
                        {new Date(app.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-right">
                        <button className="text-green-400 hover:text-green-300 text-xs uppercase tracking-wider font-semibold transition-colors flex items-center justify-end w-full gap-1">
                          Review <ArrowRight size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
