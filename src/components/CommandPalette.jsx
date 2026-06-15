import { useState, useEffect, useRef } from "react";
import { Terminal, ArrowRight, X } from "lucide-react";

export default function CommandPalette({ isOpen, setIsOpen, actions = [] }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, setIsOpen]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    } else {
      setQuery("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredActions = actions.filter(action => 
    action.label.toLowerCase().includes(query.toLowerCase()) || 
    action.keywords?.some(k => k.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] bg-black/60 backdrop-blur-sm">
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800 bg-zinc-900/50">
          <Terminal size={18} className="text-green-400" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none outline-none text-white font-mono placeholder:text-zinc-600"
            placeholder="Type a command or search... (ESC to close)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button onClick={() => setIsOpen(false)} className="text-zinc-500 hover:text-white cursor-pointer">
            <X size={16} />
          </button>
        </div>
        
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {filteredActions.length === 0 ? (
            <div className="px-4 py-8 text-center text-zinc-500 font-mono text-sm">
              No matching commands found.
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {filteredActions.map((action, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    action.onExecute();
                    setIsOpen(false);
                  }}
                  className="flex items-center justify-between w-full text-left px-3 py-2.5 rounded-lg hover:bg-zinc-800/80 transition-colors group cursor-target"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-zinc-400 group-hover:text-green-400 transition-colors">{action.icon || <ArrowRight size={14} />}</span>
                    <span className="text-sm font-mono text-zinc-300 group-hover:text-white">{action.label}</span>
                  </div>
                  {action.shortcut && (
                    <span className="text-[10px] font-mono bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-500">
                      {action.shortcut}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="px-4 py-2 border-t border-zinc-800 bg-zinc-900/30 flex justify-between items-center text-[10px] text-zinc-500 font-mono uppercase">
          <span>Command Module Active</span>
          <span>Click outside or ESC to close</span>
        </div>
      </div>
    </div>
  );
}
