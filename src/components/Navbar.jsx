import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import clsx from "clsx";
import gsap from "gsap";
import { useWindowScroll } from "react-use";
import { ShieldAlert, LogOut, Radio, Grid, Cpu, Settings, LogIn } from "lucide-react";
import Button from "./Button";

const NavBar = ({ currentUser, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isIndicatorActive, setIsIndicatorActive] = useState(false);
  const [isNavVisible, setIsNavVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  const audioElementRef = useRef(null);
  const navContainerRef = useRef(null);
  const { y: currentScrollY } = useWindowScroll();

  const toggleAudioIndicator = () => {
    setIsAudioPlaying((prev) => !prev);
    setIsIndicatorActive((prev) => !prev);
  };

  useEffect(() => {
    if (audioElementRef.current) {
      if (isAudioPlaying) {
        audioElementRef.current.play().catch(err => console.log("Audio deferred until interaction"));
      } else {
        audioElementRef.current.pause();
      }
    }
  }, [isAudioPlaying]);

  useEffect(() => {
    if (currentScrollY === 0) {
      setIsNavVisible(true);
      navContainerRef.current?.classList.remove("floating-nav");
    } else if (currentScrollY > lastScrollY) {
      setIsNavVisible(false);
      navContainerRef.current?.classList.add("floating-nav");
    } else if (currentScrollY < lastScrollY) {
      setIsNavVisible(true);
      navContainerRef.current?.classList.add("floating-nav");
    }
    setLastScrollY(currentScrollY);
  }, [currentScrollY, lastScrollY]);

  useEffect(() => {
    if (!navContainerRef.current) return;
    gsap.to(navContainerRef.current, {
      y: isNavVisible ? 0 : -100,
      opacity: isNavVisible ? 1 : 0,
      duration: 0.3,
      ease: "power2.inOut",
    });
  }, [isNavVisible]);

  const getNavItems = () => {
    if (!currentUser) return [];
    const items = [];
    
    // Hub Directory (Global admin/superadmin only)
    if (currentUser.global) {
      items.push({ name: "Hub Directory", path: "/", icon: <Grid size={13} /> });
    }
    
    // Members Console (everyone)
    items.push({ name: "Members Console", path: "/members", icon: <Grid size={13} /> });
    
    // Open Source Admin
    const permissions = currentUser.permissions || [];
    const isSuper = currentUser.role === "superadmin";
    const hasGlobalRights = currentUser.global && (isSuper || permissions.includes("manage_projects") || permissions.includes("manage_certificates") || permissions.includes("manage_users"));
    if (hasGlobalRights) {
      items.push({ name: "Open Source Admin", path: "/opensrc", icon: <Cpu size={13} /> });
    }
    
    // Events Catalog (Superadmin, global admin, core)
    const isEventAdminOrCore = isSuper || currentUser.role === "admin" || currentUser.role === "core";
    if (isEventAdminOrCore) {
      items.push({ name: "Events Catalog", path: "/events", icon: <Radio size={13} /> });
    }
    
    return items;
  };

  const navItems = getNavItems();

  return (
    <div
      ref={navContainerRef}
      className="fixed inset-x-0 top-4 z-50 h-16 border-none transition-all duration-700 sm:inset-x-6"
    >
      <header className="absolute top-1/2 w-full -translate-y-1/2 bg-black/75 border border-zinc-900 rounded-full px-6 py-2 backdrop-blur-md floating-nav">
        <nav className="flex size-full items-center justify-between">
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2 cursor-target">
              <img src="./img/logo.png" alt="logo" className="w-8 h-8 object-contain" />
              <span className="font-zentry text-lg tracking-wider text-white hidden sm:inline-block">
                CYSCOM <span className="text-green-400">ADMIN</span>
              </span>
            </Link>
          </div>

          {/* Navigation Items (Visible only when logged in) */}
          {currentUser && (
            <div className="hidden md:flex items-center gap-2">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    className={clsx(
                      "cursor-target px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-all duration-300",
                      isActive
                        ? "bg-green-500/10 text-green-400 border border-green-500/20"
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    {item.icon}
                    {item.name}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Right Action Bar */}
          <div className="flex items-center gap-4">
            {/* Audio Toggle */}
            <button
              onClick={toggleAudioIndicator}
              className="flex items-center space-x-0.5 cursor-target h-6 px-2"
              title="Toggle ambient background synth loop"
            >
              <audio
                ref={audioElementRef}
                src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3"
                loop
                preload="none"
              />
              {[1, 2, 3, 4].map((bar) => (
                <div
                  key={bar}
                  className={clsx("indicator-line", {
                    active: isIndicatorActive,
                  })}
                  style={{
                    "--animation-order": bar,
                    animationDelay: `${bar * 0.1}s`,
                  }}
                />
              ))}
            </button>

            {/* API Settings */}
            <Link
              to="/settings"
              className={clsx(
                "p-2 rounded-full cursor-target text-zinc-400 hover:text-white transition-colors",
                location.pathname === "/settings" && "text-green-400"
              )}
              title="Gateway Endpoint Settings"
            >
              <Settings size={18} />
            </Link>

            {/* Auth / Account Controls */}
            {currentUser ? (
              <div className="flex items-center gap-3">
                <span className="hidden lg:flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded-full px-3.5 py-1 text-[10px] font-mono text-zinc-400">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                  {currentUser.username} ({currentUser.role})
                </span>
                <button
                  onClick={onLogout}
                  className="icon-button cursor-target p-2 hover:text-red-400 text-zinc-400 flex items-center justify-center bg-transparent border-none"
                  title="Sign Out"
                >
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <Button
                title="Sign In"
                rightIcon={<LogIn size={13} />}
                onClick={() => navigate("/login")}
                containerClass="py-1 px-4 text-[10px] md:py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-black border-none"
              />
            )}
          </div>
        </nav>
      </header>
    </div>
  );
};

export default NavBar;
