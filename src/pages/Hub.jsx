import { Link } from "react-router-dom";
import { Cpu, Radio, ShieldCheck, ArrowRight, Grid } from "lucide-react";
import Button from "../components/Button";

export function Hub({ currentUser }) {
  return (
    <div className="relative min-h-screen bg-black text-white px-6 py-24 md:px-16 lg:px-24 flex flex-col justify-center items-center">
      {/* Cyber Grid Background */}
      <div className="absolute inset-0 pointer-events-none cyber-grid opacity-20" />

      {/* Hero Header */}
      <section className="relative z-10 text-center max-w-4xl mx-auto mb-16">
        <div className="flex items-center gap-1.5 justify-center mb-4 text-green-400 font-mono text-xs uppercase tracking-widest">
          <ShieldCheck size={16} /> secure node established
        </div>
        <h1 className="text-4xl md:text-7xl font-black font-zentry tracking-tight uppercase leading-none mb-6">
          INTEGRATED <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 via-emerald-400 to-blue-500">OPERATIONS CONTROL</span>
        </h1>
        <p className="text-zinc-400 text-xs md:text-sm max-w-2xl mx-auto font-mono uppercase tracking-wide leading-relaxed">
          Logged in as <span className="text-white font-bold">{currentUser?.username}</span> [{currentUser?.role}]. Select a subsystem console to initiate administrative session.
        </p>
      </section>

      {/* Navigation Cards */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
        {/* Card 1: Open Source Portal Admin */}
        <article className="group relative overflow-hidden bg-zinc-950/80 border border-zinc-900 rounded-2xl hover:border-green-500/30 transition-all duration-300 p-8 flex flex-col h-full glow-effect">
          <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center text-green-400 border border-green-500/20 mb-6 group-hover:scale-105 transition-transform duration-300">
            <Cpu size={24} />
          </div>
          <h3 className="text-xl font-bold uppercase tracking-wide text-white mb-2 group-hover:text-green-400 transition-colors">
            Open Source Portal
          </h3>
          <p className="text-zinc-500 text-xs font-mono leading-relaxed mb-8 flex-1">
            Manage public community assets: projects catalog, legacy committee records, event winner categories, certificates registry, dynamic template canvases, and leaderboard acts.
          </p>
          <Link 
            to="/opensrc" 
            className="cursor-target w-full bg-gradient-to-r from-green-500/10 to-emerald-500/5 hover:from-green-500 hover:to-emerald-600 text-green-400 hover:text-black py-3 rounded-xl border border-green-500/20 hover:border-transparent font-bold uppercase text-xs tracking-wider transition-all flex items-center justify-center gap-2"
          >
            Launch Portal Console <ArrowRight size={14} />
          </Link>
        </article>

        {/* Card 2: Events Hub Suite */}
        <article className="group relative overflow-hidden bg-zinc-950/80 border border-zinc-900 rounded-2xl hover:border-blue-500/30 transition-all duration-300 p-8 flex flex-col h-full glow-blue">
          <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-400 border border-blue-500/20 mb-6 group-hover:scale-105 transition-transform duration-300">
            <Radio size={24} />
          </div>
          <h3 className="text-xl font-bold uppercase tracking-wide text-white mb-2 group-hover:text-blue-400 transition-colors">
            Events Hub & Desks
          </h3>
          <p className="text-zinc-500 text-xs font-mono leading-relaxed mb-8 flex-1">
            Manage live event operations: check-in checkpoints, dynamic form structures, volunteer/scanner account privileges, ticketing dispatches, live stats, and participant database registries.
          </p>
          <Link 
            to="/events" 
            className="cursor-target w-full bg-gradient-to-r from-blue-500/10 to-indigo-500/5 hover:from-blue-500 hover:to-indigo-600 text-blue-400 hover:text-white py-3 rounded-xl border border-blue-500/20 hover:border-transparent font-bold uppercase text-xs tracking-wider transition-all flex items-center justify-center gap-2"
          >
            Launch Events Suite <ArrowRight size={14} />
          </Link>
        </article>

        {/* Card 3: Recruitments Console */}
        <article className="group relative overflow-hidden bg-zinc-950/80 border border-zinc-900 rounded-2xl hover:border-purple-500/30 transition-all duration-300 p-8 flex flex-col h-full glow-purple">
          <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center text-purple-400 border border-purple-500/20 mb-6 group-hover:scale-105 transition-transform duration-300">
            <Grid size={24} />
          </div>
          <h3 className="text-xl font-bold uppercase tracking-wide text-white mb-2 group-hover:text-purple-400 transition-colors">
            Recruitments Console
          </h3>
          <p className="text-zinc-500 text-xs font-mono leading-relaxed mb-8 flex-1">
            Manage incoming applications, review candidates, track interview processes, and monitor intake status. Data synchronized with central recruitment pipeline.
          </p>
          <Link 
            to="/recruitments-admin" 
            className="cursor-target w-full bg-gradient-to-r from-purple-500/10 to-pink-500/5 hover:from-purple-500 hover:to-pink-600 text-purple-400 hover:text-white py-3 rounded-xl border border-purple-500/20 hover:border-transparent font-bold uppercase text-xs tracking-wider transition-all flex items-center justify-center gap-2"
          >
            Launch Recruitments <ArrowRight size={14} />
          </Link>
        </article>
      </div>
    </div>
  );
}
export default Hub;
