import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, Grid, Cpu, Radio } from "lucide-react";
import { getCurrentUser, setSessionToken } from "../utils/api";

export default function DashboardShell({ 
  children, 
  title = "Workspace Portal",
  userTitle, 
  userSubtitle, 
  userContext,
  tabs = [], 
  activeTab, 
  setActiveTab,
  logoUrl = "./img/logo.png"
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const globalUser = getCurrentUser();
  const globalLinks = [];

  const handleLogout = () => {
    setSessionToken(null, null);
    navigate("/login");
  };

  if (globalUser) {
    const userPermissions = globalUser.permissions || [];
    const isCoreOrSuper = globalUser.role === "admin" || globalUser.role === "core" || globalUser.role === "superadmin" || globalUser.global;
    
    // We assume /members is the new Hub
    if (globalUser.global || userPermissions.includes("manage_projects")) {
      globalLinks.push({ name: "Open Source Admin", path: "/opensrc", icon: <Cpu size={16} /> });
    }
    if (isCoreOrSuper) {
      globalLinks.push({ name: "Events Catalog", path: "/events", icon: <Radio size={16} /> });
    }
  }

  // Fallback defaults if not provided
  const displayTitle = userTitle || (globalUser?.username || globalUser?.email || "Node");
  const displaySubtitle = userSubtitle || (globalUser ? `Role: ${globalUser.role}` : "");
  const displayContext = userContext;

  return (
    <div className="relative min-h-screen bg-black text-white px-6 py-24 pb-32 md:pl-[120px] md:pr-12 md:py-12 lg:pl-[160px] lg:pr-20">
      {/* Cyber Grid Background */}
      <div className="absolute inset-0 pointer-events-none cyber-grid opacity-15" />

      {/* Floating Glassmorphic Sidebar (Desktop) */}
      <nav className="hidden md:flex flex-col fixed left-4 top-1/2 -translate-y-1/2 bg-white/5 backdrop-blur-xl border border-white/10 p-3 rounded-2xl gap-2 z-40 shadow-2xl w-[70px] items-center transition-all duration-300 hover:w-[220px] group max-h-[90vh] overflow-y-auto overflow-x-hidden scrollbar-hide">
        <Link to="/members" className="w-full flex justify-center mb-4 mt-2 shrink-0">
          <img src={logoUrl} alt="CySCOM" className="w-10 h-10 object-contain rounded-xl" />
        </Link>
        
        {/* User Info (Hidden until hovered) */}
        <div className="hidden group-hover:flex flex-col text-left w-full mb-4 border-b border-white/10 pb-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <span className="text-green-400 font-bold text-sm truncate">{displayTitle}</span>
          {displaySubtitle && <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest truncate mt-1">{displaySubtitle}</span>}
          {displayContext && <span className="text-[9px] font-mono text-blue-500 uppercase tracking-widest truncate mt-1">{displayContext}</span>}
          
          <button 
            onClick={handleLogout}
            className="mt-4 flex items-center gap-2 text-[10px] text-red-400 hover:text-red-300 transition-colors uppercase font-bold"
          >
            <LogOut size={12} /> Sign Out
          </button>
        </div>

        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab && setActiveTab(tab.id)}
            title={tab.name}
            className={`w-full flex items-center justify-center group-hover:justify-start gap-3 cursor-pointer py-3 px-3 rounded-xl text-[10px] font-mono font-bold uppercase tracking-wider transition-all border-none ${
              activeTab === tab.id ? "bg-green-500/20 text-green-400 shadow-[0_0_15px_rgba(34,197,94,0.3)]" : "text-zinc-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <span className="shrink-0">{tab.icon}</span>
            <span className="hidden group-hover:block whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300">{tab.name}</span>
          </button>
        ))}

        {globalLinks.length > 0 && (
          <div className="w-full mt-4 pt-4 border-t border-white/10 flex flex-col gap-2">
            {globalLinks.map(link => (
              <Link
                key={link.name}
                to={link.path}
                title={link.name}
                className="w-full flex items-center justify-center group-hover:justify-start gap-3 cursor-pointer py-3 px-3 rounded-xl text-[10px] font-mono font-bold uppercase tracking-wider transition-all border-none text-blue-400 hover:bg-white/5 hover:text-blue-300"
              >
                <span className="shrink-0">{link.icon}</span>
                <span className="hidden group-hover:block whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300">{link.name}</span>
              </Link>
            ))}
          </div>
        )}
      </nav>

      {/* Sticky Bottom Nav (Mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-black/80 backdrop-blur-xl border-t border-white/10 p-2 flex justify-start items-center z-40 overflow-x-auto gap-2 scrollbar-hide">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab && setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer p-2 rounded-xl transition-all border-none flex-shrink-0 min-w-[60px] ${
              activeTab === tab.id ? "text-green-400" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {tab.icon}
            <span className="text-[8px] font-mono uppercase tracking-widest truncate w-full text-center">{tab.name.split(" ")[0]}</span>
          </button>
        ))}
      </nav>

      {/* Mobile Top Header (Hamburger + Info) */}
      <header className="md:hidden fixed top-0 left-0 right-0 bg-black/80 backdrop-blur-md border-b border-zinc-900 z-40 p-4 flex justify-between items-center">
        <Link to="/members">
          <img src={logoUrl} alt="CySCOM" className="w-8 h-8 object-contain rounded-lg" />
        </Link>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-zinc-400">
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[65px] bg-black/95 z-30 p-6 flex flex-col gap-6 backdrop-blur-xl overflow-y-auto">
          <div>
            <h1 className="text-xl font-black font-zentry tracking-wider uppercase text-glow mb-2">{title}</h1>
            <p className="text-xs uppercase text-zinc-500 font-mono tracking-widest leading-relaxed">
              <span className="text-green-400 font-bold">{displayTitle}</span><br/>
              {displaySubtitle && <span className="text-yellow-400">{displaySubtitle}</span>}<br/>
              {displayContext && <span className="text-blue-400">{displayContext}</span>}
            </p>
          </div>
          
          {globalLinks.length > 0 && (
            <div className="flex flex-col gap-3 mt-4 pt-4 border-t border-zinc-900">
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Global Navigation</span>
              {globalLinks.map(link => (
                <Link
                  key={link.name}
                  to={link.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 py-2 text-blue-400 text-xs font-bold uppercase tracking-wider"
                >
                  {link.icon} {link.name}
                </Link>
              ))}
            </div>
          )}

          <button 
            onClick={() => {
              setIsMobileMenuOpen(false);
              handleLogout();
            }}
            className="flex items-center gap-2 text-xs text-red-400 font-bold uppercase tracking-wider p-4 bg-red-500/10 rounded-xl w-fit mt-auto"
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="relative z-10 w-full max-w-7xl mx-auto pt-6 md:pt-4">
        {children}
      </main>
    </div>
  );
}
