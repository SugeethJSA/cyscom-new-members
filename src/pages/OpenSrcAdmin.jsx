import { useState, useEffect, useRef } from "react";
import { 
  Wrench, Award, Database, Plus, Trash2, Check, Upload, Search, 
  Users, ArrowRight, Shield, ShieldCheck, Eye, EyeOff, ExternalLink, 
  Tv, Cpu, Sparkles, FileText, ChevronRight, Edit3 
} from "lucide-react";
import { generateSignature, sha256 } from "../utils/crypto";
import { apiRequest, getCurrentUser } from "../utils/api";
import { getTemplates, saveTemplates } from "../utils/certificateTemplates";
import { getCertificates, saveCertificates } from "../utils/certificateData";

// Canvas drawing helper function matching legacy certificates
const drawCertificateOnCanvas = (canvas, template, user, certId, signature) => {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;

  // Clear canvas
  ctx.clearRect(0, 0, w, h);

  // Theme Colors
  let bgFill = "#050508";
  let primaryStroke = "#00ff41";
  let secondaryStroke = "#0066ff";
  let titleColor = "#ffffff";
  let accentColor = "#00ff41";
  let bodyTextColor = "#dfdff2";

  if (template.theme === "gold") {
    bgFill = "#0c0d12";
    primaryStroke = "#fbbf24";
    secondaryStroke = "#d97706";
    titleColor = "#fbbf24";
    accentColor = "#f59e0b";
    bodyTextColor = "#fef08a";
  } else if (template.theme === "emerald") {
    bgFill = "#030805";
    primaryStroke = "#10b981";
    secondaryStroke = "#047857";
    titleColor = "#34d399";
    accentColor = "#059669";
    bodyTextColor = "#d1fae5";
  } else if (template.theme === "light") {
    bgFill = "#fafaf9";
    primaryStroke = "#44403c";
    secondaryStroke = "#78716c";
    titleColor = "#1c1917";
    accentColor = "#44403c";
    bodyTextColor = "#292524";
  }

  // Draw Background
  ctx.fillStyle = bgFill;
  ctx.fillRect(0, 0, w, h);

  // Draw grid lines
  if (template.theme !== "light") {
    ctx.strokeStyle = template.theme === "gold" ? "rgba(251,191,36,0.02)" : 
                      template.theme === "emerald" ? "rgba(16,185,129,0.02)" : 
                      "rgba(0, 255, 65, 0.02)";
    ctx.lineWidth = 1;
    const size = 40;
    for (let x = 0; x < w; x += size) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += size) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  // Draw outer blue frame (double lines)
  ctx.strokeStyle = primaryStroke;
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Draw inner pink border
  ctx.strokeStyle = secondaryStroke;
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  // Draw corner brackets
  ctx.fillStyle = accentColor;
  const bracketSize = 25;
  // Top-Left
  ctx.fillRect(16, 16, bracketSize, 4);
  ctx.fillRect(16, 16, 4, bracketSize);
  // Top-Right
  ctx.fillRect(w - 16 - bracketSize, 16, bracketSize, 4);
  ctx.fillRect(w - 20, 16, 4, bracketSize);
  // Bottom-Left
  ctx.fillRect(16, h - 20, bracketSize, 4);
  ctx.fillRect(16, h - 16 - bracketSize, 4, bracketSize);
  // Bottom-Right
  ctx.fillRect(w - 16 - bracketSize, h - 20, bracketSize, 4);
  ctx.fillRect(w - 20, h - 16 - bracketSize, 4, bracketSize);

  // Sub Header
  ctx.fillStyle = accentColor;
  ctx.font = "bold 10px 'Courier New', monospace";
  ctx.textAlign = "center";
  ctx.fillText("CYSCOM VIT CHENNAI // SECURE CREDENTIAL AUTHORITY", w / 2, 172);

  // Main Title
  ctx.fillStyle = titleColor;
  ctx.font = "900 30px 'Inter', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CERTIFICATE OF CONTRIBUTION", w / 2, 212);

  // Divider Line
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 100, 230);
  ctx.lineTo(w / 2 + 100, 230);
  ctx.stroke();

  // Award description
  ctx.fillStyle = bodyTextColor;
  ctx.font = "14px 'Inter', sans-serif";
  ctx.textAlign = "center";
  
  const descText = template.description
    .replace("{NAME}", user.name.toUpperCase())
    .replace("{ROLE}", user.role.toUpperCase());

  const words = descText.split(" ");
  let line = "";
  let y = 265;
  const maxWidth = w - 160;
  const lineHeight = 24;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + " ";
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;
    if (testWidth > maxWidth && n > 0) {
      ctx.fillText(line, w / 2, y);
      line = words[n] + " ";
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, w / 2, y);

  // Signatories
  const sigY = h - 145;
  const sig1 = template.signatories?.[0] || { name: "Sugeeth JSA", title: "Cabinet Head" };
  const sig2 = template.signatories?.[1] || { name: "Joyeeta Dey", title: "Cabinet Coordinator" };

  // Signatory 1
  ctx.fillStyle = titleColor;
  ctx.font = "bold 13px 'Inter', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(sig1.name, 80, sigY);
  ctx.fillStyle = accentColor;
  ctx.font = "9px 'Courier New', monospace";
  ctx.fillText(sig1.title.toUpperCase(), 80, sigY + 18);
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, sigY - 10);
  ctx.lineTo(240, sigY - 10);
  ctx.stroke();

  // Signatory 2
  ctx.fillStyle = titleColor;
  ctx.font = "bold 13px 'Inter', sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(sig2.name, w - 80, sigY);
  ctx.fillStyle = accentColor;
  ctx.font = "9px 'Courier New', monospace";
  ctx.fillText(sig2.title.toUpperCase(), w - 80, sigY + 18);
  ctx.beginPath();
  ctx.moveTo(w - 80, sigY - 10);
  ctx.lineTo(w - 240, sigY - 10);
  ctx.stroke();

  // Date
  ctx.fillStyle = bodyTextColor;
  ctx.font = "italic 11px 'Inter', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Issued on: ${template.date}`, w / 2, h - 85);

  // Cryptographic Signature info (Security Details)
  ctx.fillStyle = "rgba(120, 113, 108, 0.4)";
  ctx.font = "6px 'Courier New', monospace";
  ctx.textAlign = "left";
  ctx.fillText(`CREDENTIAL SIGNATURE BLOCK:`, 80, h - 55);
  ctx.fillText(`HASH SHA256: ${signature}`, 80, h - 45);
  ctx.fillText(`VERIFY AT: CYSCOM-NEW-SITE/VERIFY?ID=${certId}`, 80, h - 35);

  // Security Verification Box (Fidelity Indicator)
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1;
  ctx.strokeRect(w - 140, h - 140, 90, 90);
  ctx.fillStyle = accentColor;
  ctx.font = "bold 9px 'Courier New', monospace";
  ctx.textAlign = "center";
  ctx.fillText("SECURE KEY", w - 95, h - 38);
};

export function OpenSrcAdmin() {
  const [activeTab, setActiveTab] = useState("projects");
  const [currentUser, setCurrentUser] = useState(getCurrentUser());
  
  // Database containers
  const [adminUsers, setAdminUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [events, setEvents] = useState([]);
  const [legacyMembersList, setLegacyMembersList] = useState([]);

  // Success / Error messages
  const [projSuccessMsg, setProjSuccessMsg] = useState("");
  const [hofSuccessMsg, setHofSuccessMsg] = useState("");
  const [legacySuccessMsg, setLegacySuccessMsg] = useState("");
  const [usersSuccessMsg, setUsersSuccessMsg] = useState("");
  const [usersErrorMsg, setUsersErrorMsg] = useState("");

  // Projects CRUD state
  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projTech, setProjTech] = useState("");
  const [projGithub, setProjGithub] = useState("");
  const [projStars, setProjStars] = useState("0");
  const [projForks, setProjForks] = useState("0");

  // HOF CRUD state
  const [eventName, setEventName] = useState("");
  const [eventCategory, setEventCategory] = useState("Hackathons");
  const [eventAltHeading, setEventAltHeading] = useState("");
  const [eventWinnersRaw, setEventWinnersRaw] = useState("");
  const [eventJedis, setEventJedis] = useState("");

  // Legacy members CRUD state
  const [legacyName, setLegacyName] = useState("");
  const [legacyPost, setLegacyPost] = useState("");
  const [legacyGithub, setLegacyGithub] = useState("");
  const [legacyLinkedin, setLegacyLinkedin] = useState("");
  const [legacyPic, setLegacyPic] = useState("");

  // Admin users CRUD state
  const [newUserUsername, setNewUserUsername] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState("admin");
  const [permProjects, setPermProjects] = useState(false);
  const [permCertificates, setPermCertificates] = useState(false);
  const [permLeaderboard, setPermLeaderboard] = useState(false);
  const [permHallOfFame, setPermHallOfFame] = useState(false);
  const [permLegacy, setPermLegacy] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  // Certificate templates states
  const [selectedTemplateId, setSelectedTemplateId] = useState("VALO");
  const [templates, setTemplates] = useState(() => getTemplates());
  const [adminEventTitle, setAdminEventTitle] = useState(() => getTemplates()["VALO"]?.eventTitle || "");
  const [adminDescription, setAdminDescription] = useState(() => getTemplates()["VALO"]?.description || "");
  const [adminDate, setAdminDate] = useState(() => getTemplates()["VALO"]?.date || "");
  const [adminTheme, setAdminTheme] = useState(() => getTemplates()["VALO"]?.theme || "cyberpunk");
  const [sig1Name, setSig1Name] = useState(() => getTemplates()["VALO"]?.signatories?.[0]?.name || "");
  const [sig1Title, setSig1Title] = useState(() => getTemplates()["VALO"]?.signatories?.[0]?.title || "");
  const [sig2Name, setSig2Name] = useState(() => getTemplates()["VALO"]?.signatories?.[1]?.name || "");
  const [sig2Title, setSig2Title] = useState(() => getTemplates()["VALO"]?.signatories?.[1]?.title || "");
  const [templateSuccessMsg, setTemplateSuccessMsg] = useState("");
  const previewCanvasRef = useRef(null);

  // Certificate registries states
  const [certificatesDb, setCertificatesDb] = useState(() => getCertificates());
  const [registrySearch, setRegistrySearch] = useState("");
  const [registrySuccessMsg, setRegistrySuccessMsg] = useState("");
  const [registryErrorMsg, setRegistryErrorMsg] = useState("");
  
  // Single reg form
  const [regUserId, setRegUserId] = useState("");
  const [regName, setRegName] = useState("");
  const [regCertId, setRegCertId] = useState("");
  const [regRole, setRegRole] = useState("");
  const [regYear, setRegYear] = useState("2026");
  const [csvContent, setCsvContent] = useState("");

  // Leaderboard states
  const [leaderboardData, setLeaderboardData] = useState(null);
  const [activeActNum, setActiveActNum] = useState("8");
  const [pointsSuccessMsg, setPointsSuccessMsg] = useState("");
  const [pointsErrorMsg, setPointsErrorMsg] = useState("");
  
  const [contribName, setContribName] = useState("");
  const [contribRating, setContribRating] = useState("100");
  const [contribConCount, setContribConCount] = useState("3");
  const [contribRole, setContribRole] = useState("member");
  
  const [awardMemberName, setAwardMemberName] = useState("");
  const [awardCategory, setAwardCategory] = useState("Easy PR");

  const POINT_CATEGORIES = [
    { name: "Complete Project", points: 200 },
    { name: "Mini Project", points: 100 },
    { name: "CTF Winner", points: 75 },
    { name: "Hard PR", points: 60 },
    { name: "OC Heavy", points: 70 },
    { name: "UIUX Design", points: 45 },
    { name: "Medium PR", points: 40 },
    { name: "CTF Host", points: 30 },
    { name: "Easy PR", points: 20 },
    { name: "Attendance", points: 5 }
  ];

  // Fetch all databases from API Gateway
  const loadDatabases = async () => {
    try {
      const usersRes = await apiRequest("/api/users");
      setAdminUsers(usersRes || []);
    } catch (e) {
      console.warn("Failed to load admin users from gateway:", e.message);
    }

    try {
      const projRes = await apiRequest("/api/projects");
      setProjects(projRes || []);
    } catch (e) {
      console.warn("Failed to load projects from gateway:", e.message);
    }

    try {
      const hofRes = await apiRequest("/api/hall-of-fame");
      setEvents(hofRes || []);
    } catch (e) {
      console.warn("Failed to load hall of fame from gateway:", e.message);
    }

    try {
      const legacyRes = await apiRequest("/api/legacy");
      setLegacyMembersList(legacyRes || []);
    } catch (e) {
      console.warn("Failed to load legacy members from gateway:", e.message);
    }

    try {
      const templatesRes = await apiRequest("/api/templates");
      if (templatesRes && typeof templatesRes === "object") {
        setTemplates(templatesRes);
        localStorage.setItem("cyscom_cert_templates", JSON.stringify(templatesRes));
      }
    } catch (e) {
      console.warn("Failed to load templates from gateway:", e.message);
    }

    try {
      const certsRes = await apiRequest("/api/certificates");
      if (certsRes && typeof certsRes === "object") {
        setCertificatesDb(certsRes);
        localStorage.setItem("cyscom_certificates", JSON.stringify(certsRes));
      }
    } catch (e) {
      console.warn("Failed to load certificates registry from gateway:", e.message);
    }

    try {
      const boardRes = await apiRequest("/api/leaderboard");
      if (boardRes && typeof boardRes === "object") {
        setLeaderboardData(boardRes);
        localStorage.setItem("cyscom_leaderboard_data", JSON.stringify(boardRes));
        const acts = Object.keys(boardRes);
        if (acts.length > 0) {
          setActiveActNum(acts[acts.length - 1].replace("leaderboard-act", ""));
        }
      }
    } catch (e) {
      console.warn("Failed to load leaderboard database from gateway:", e.message);
    }
  };

  useEffect(() => {
    loadDatabases();
  }, []);

  // Sync canvas preview on changes
  useEffect(() => {
    if (activeTab !== "templates" || !previewCanvasRef.current) return;
    const template = {
      eventTitle: adminEventTitle,
      description: adminDescription,
      date: adminDate,
      theme: adminTheme,
      signatories: [
        { name: sig1Name, title: sig1Title },
        { name: sig2Name, title: sig2Title }
      ]
    };
    const signature = generateSignature("DEMO-ID", "John Doe", adminEventTitle, "Winner", adminDate);
    drawCertificateOnCanvas(previewCanvasRef.current, template, { name: "John Doe", role: "Winner" }, "DEMO-ID", signature);

    // Draw Cyscom Logo
    const logoImage = new Image();
    logoImage.src = "./img/logo.png";
    logoImage.onload = () => {
      const ctx = previewCanvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.drawImage(logoImage, previewCanvasRef.current.width / 2 - 40, 16, 80, 80);
      }
    };
  }, [adminEventTitle, adminDescription, adminDate, adminTheme, sig1Name, sig1Title, sig2Name, sig2Title, selectedTemplateId, activeTab]);

  // Projects CRUD Actions
  const handleAddProject = async (e) => {
    e.preventDefault();
    if (!projName.trim()) return;
    const newProj = {
      name: projName.trim(),
      desc: projDesc.trim(),
      tech: projTech.split(",").map(t => t.trim()).filter(Boolean),
      github: projGithub.trim() || "https://github.com/cyscomvit",
      stars: parseInt(projStars) || 0,
      forks: parseInt(projForks) || 0
    };

    try {
      await apiRequest("/api/projects", {
        method: "POST",
        body: JSON.stringify(newProj)
      });
      const updated = projects.filter(p => p.name !== newProj.name);
      updated.push(newProj);
      setProjects(updated);

      setProjName("");
      setProjDesc("");
      setProjTech("");
      setProjGithub("");
      setProjStars("0");
      setProjForks("0");
      setProjSuccessMsg("Project registered successfully!");
      setTimeout(() => setProjSuccessMsg(""), 3000);
    } catch (err) {
      alert("Failed to save project card: " + err.message);
    }
  };

  const handleDeleteProject = async (nameToDelete) => {
    try {
      await apiRequest(`/api/projects/${encodeURIComponent(nameToDelete)}`, {
        method: "DELETE"
      });
      setProjects(projects.filter(p => p.name !== nameToDelete));
    } catch (err) {
      alert("Failed to delete project: " + err.message);
    }
  };

  // Hall of Fame CRUD Actions
  const handleAddEvent = async (e) => {
    e.preventDefault();
    if (!eventName.trim()) return;

    const winners = eventWinnersRaw.split("\n").map(line => {
      const parts = line.split("|");
      if (parts.length >= 2) {
        const rank = parts[0].trim();
        const team = parts[1].trim();
        const members = (parts[2] || "").split(",").map(m => m.trim()).filter(Boolean);
        return { rank, team, members };
      }
      return null;
    }).filter(Boolean);

    const newEvent = {
      eventName: eventName.trim(),
      category: eventCategory,
      altHeading: eventAltHeading.trim(),
      winners: winners,
      jediUrl: eventJedis ? "#jedis" : undefined,
      jediList: eventJedis ? eventJedis.split(",").map(j => j.trim()).filter(Boolean) : undefined
    };

    try {
      await apiRequest("/api/hall-of-fame", {
        method: "POST",
        body: JSON.stringify(newEvent)
      });
      const updated = events.filter(e => e.eventName !== newEvent.eventName);
      updated.push(newEvent);
      setEvents(updated);

      setEventName("");
      setEventCategory("Hackathons");
      setEventAltHeading("");
      setEventWinnersRaw("");
      setEventJedis("");
      setHofSuccessMsg("Event winners registered successfully!");
      setTimeout(() => setHofSuccessMsg(""), 3000);
    } catch (err) {
      alert("Failed to register winners: " + err.message);
    }
  };

  const handleDeleteEvent = async (nameToDelete) => {
    try {
      await apiRequest(`/api/hall-of-fame/${encodeURIComponent(nameToDelete)}`, {
        method: "DELETE"
      });
      setEvents(events.filter(e => e.eventName !== nameToDelete));
    } catch (err) {
      alert("Failed to delete record: " + err.message);
    }
  };

  // Legacy CRUD Actions
  const handleAddLegacyMember = async (e) => {
    e.preventDefault();
    if (!legacyName.trim()) return;

    const newMember = {
      name: legacyName.trim(),
      post: legacyPost.trim() || "Coordinator",
      github: legacyGithub.trim() || "https://github.com/",
      linkedin: legacyLinkedin.trim() || "https://www.linkedin.com/",
      pic: legacyPic.trim() || "./img/logo.png"
    };

    try {
      await apiRequest("/api/legacy", {
        method: "POST",
        body: JSON.stringify(newMember)
      });
      const updated = legacyMembersList.filter(m => m.name !== newMember.name);
      updated.push(newMember);
      setLegacyMembersList(updated);

      setLegacyName("");
      setLegacyPost("");
      setLegacyGithub("");
      setLegacyLinkedin("");
      setLegacyPic("");
      setLegacySuccessMsg("Legacy member cataloged!");
      setTimeout(() => setLegacySuccessMsg(""), 3000);
    } catch (err) {
      alert("Failed to catalog member: " + err.message);
    }
  };

  const handleDeleteLegacyMember = async (nameToDelete) => {
    try {
      await apiRequest(`/api/legacy/${encodeURIComponent(nameToDelete)}`, {
        method: "DELETE"
      });
      setLegacyMembersList(legacyMembersList.filter(m => m.name !== nameToDelete));
    } catch (err) {
      alert("Failed to delete member: " + err.message);
    }
  };

  // User Privileges CRUD (Granular Admin Management)
  const handleStartEditUser = (user) => {
    setEditingUser(user);
    setNewUserUsername(user.username);
    setNewUserPassword("");
    setNewUserRole(user.role);
    setPermProjects(user.permissions?.includes("manage_projects"));
    setPermCertificates(user.permissions?.includes("manage_certificates"));
    setPermLeaderboard(user.permissions?.includes("manage_leaderboard"));
    setPermHallOfFame(user.permissions?.includes("manage_hall_of_fame"));
    setPermLegacy(user.permissions?.includes("manage_legacy"));
  };

  const handleCancelEditUser = () => {
    setEditingUser(null);
    setNewUserUsername("");
    setNewUserPassword("");
    setNewUserRole("admin");
    setPermProjects(false);
    setPermCertificates(false);
    setPermLeaderboard(false);
    setPermHallOfFame(false);
    setPermLegacy(false);
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    const cleanName = newUserUsername.trim().toLowerCase();
    if (!cleanName) return;

    const perms = [];
    if (permProjects || newUserRole === "superadmin") perms.push("manage_projects");
    if (permCertificates || newUserRole === "superadmin") perms.push("manage_certificates");
    if (permLeaderboard || newUserRole === "superadmin") perms.push("manage_leaderboard");
    if (permHallOfFame || newUserRole === "superadmin") perms.push("manage_hall_of_fame");
    if (permLegacy || newUserRole === "superadmin") perms.push("manage_legacy");
    if (newUserRole === "superadmin") perms.push("manage_users");

    let updatedUser;
    if (editingUser) {
      // Edit mode: fetch existing password hash if new is omitted
      const existing = adminUsers.find(u => u.username.toLowerCase() === editingUser.username.toLowerCase());
      updatedUser = {
        username: newUserUsername.trim(),
        role: newUserRole,
        permissions: perms,
        passwordHash: newUserPassword.trim() ? sha256(newUserPassword.trim()) : existing.passwordHash
      };
    } else {
      // Add mode: password is required
      if (!newUserPassword.trim()) {
        setUsersErrorMsg("Credentials key is required for new users.");
        return;
      }
      if (adminUsers.some(u => u.username.toLowerCase() === cleanName)) {
        setUsersErrorMsg("Admin node credentials already exist!");
        setTimeout(() => setUsersErrorMsg(""), 3000);
        return;
      }
      updatedUser = {
        username: newUserUsername.trim(),
        role: newUserRole,
        permissions: perms,
        passwordHash: sha256(newUserPassword.trim())
      };
    }

    try {
      await apiRequest("/api/users", {
        method: "POST",
        body: JSON.stringify(updatedUser)
      });

      const updatedList = adminUsers.filter(u => u.username.toLowerCase() !== updatedUser.username.toLowerCase());
      updatedList.push(updatedUser);
      setAdminUsers(updatedList);

      setUsersSuccessMsg(editingUser ? "Admin privileges updated!" : "Admin node provisioned!");
      setTimeout(() => setUsersSuccessMsg(""), 3000);
      handleCancelEditUser();
    } catch (err) {
      setUsersErrorMsg("Failed to provision admin: " + err.message);
      setTimeout(() => setUsersErrorMsg(""), 4000);
    }
  };

  const handleDeleteUser = async (nameToDelete) => {
    if (nameToDelete.toLowerCase() === currentUser?.username.toLowerCase()) {
      setUsersErrorMsg("Cannot revoke privileges of active console session.");
      setTimeout(() => setUsersErrorMsg(""), 3000);
      return;
    }

    try {
      await apiRequest(`/api/users/${encodeURIComponent(nameToDelete)}`, {
        method: "DELETE"
      });
      setAdminUsers(adminUsers.filter(u => u.username.toLowerCase() !== nameToDelete.toLowerCase()));
    } catch (err) {
      alert("Failed to revoke user privileges: " + err.message);
    }
  };

  // Templates CRUD Actions
  const handleTemplateSelectChange = (newId) => {
    setSelectedTemplateId(newId);
    const t = templates[newId];
    if (t) {
      setAdminEventTitle(t.eventTitle || "");
      setAdminDescription(t.description || "");
      setAdminDate(t.date || "");
      setAdminTheme(t.theme || "cyberpunk");
      setSig1Name(t.signatories?.[0]?.name || "");
      setSig1Title(t.signatories?.[0]?.title || "");
      setSig2Name(t.signatories?.[1]?.name || "");
      setSig2Title(t.signatories?.[1]?.title || "");
    }
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    const updated = {
      ...templates,
      [selectedTemplateId]: {
        templateId: selectedTemplateId,
        eventTitle: adminEventTitle,
        description: adminDescription,
        date: adminDate,
        theme: adminTheme,
        signatories: [
          { name: sig1Name, title: sig1Title },
          { name: sig2Name, title: sig2Title }
        ]
      }
    };

    try {
      await apiRequest("/api/templates", {
        method: "PUT",
        body: JSON.stringify(updated)
      });
      saveTemplates(updated);
      setTemplates(updated);
      setTemplateSuccessMsg("Template configurations updated!");
      setTimeout(() => setTemplateSuccessMsg(""), 3000);
    } catch (err) {
      alert("Failed to update template: " + err.message);
    }
  };

  // Certificate Registry CRUD
  const handleAddCertificate = async (e) => {
    e.preventDefault();
    const userId = regUserId.trim().toUpperCase();
    const name = regName.trim();
    const certId = regCertId.trim().toUpperCase();
    const role = regRole.trim();
    const year = regYear.trim();

    if (!userId || !name || !certId || !role || !year) {
      setRegistryErrorMsg("Please fill in all certificate mapping fields.");
      return;
    }

    const db = { ...certificatesDb };
    if (!db[userId]) {
      db[userId] = { name, details: [] };
    }

    // Duplicate Check
    let duplicate = false;
    Object.values(db).forEach(user => {
      if (user.details?.some(d => d.id === certId)) duplicate = true;
    });

    if (duplicate) {
      setRegistryErrorMsg(`Certificate ID "${certId}" already registered.`);
      return;
    }

    db[userId].details.push({ id: certId, type: role, year });

    try {
      await apiRequest("/api/certificates", {
        method: "PUT",
        body: JSON.stringify(db)
      });
      saveCertificates(db);
      setCertificatesDb(db);
      
      setRegUserId("");
      setRegName("");
      setRegCertId("");
      setRegRole("");
      setRegistryErrorMsg("");
      setRegistrySuccessMsg("Recipient certificate registered!");
      setTimeout(() => setRegistrySuccessMsg(""), 3000);
    } catch (err) {
      setRegistryErrorMsg("Failed to push to gateway: " + err.message);
    }
  };

  const handleCsvImport = async (e) => {
    e.preventDefault();
    if (!csvContent.trim()) {
      setRegistryErrorMsg("CSV spreadsheet textbox is empty.");
      return;
    }

    const lines = csvContent.split("\n");
    const db = { ...certificatesDb };
    let successCount = 0;

    lines.forEach(line => {
      const parts = line.split(",");
      if (parts.length >= 5) {
        const userId = parts[0].trim().toUpperCase();
        const name = parts[1].trim();
        const certId = parts[2].trim().toUpperCase();
        const role = parts[3].trim();
        const year = parts[4].trim();

        if (userId && name && certId && role && year) {
          if (!db[userId]) {
            db[userId] = { name, details: [] };
          }
          if (!db[userId].details.some(d => d.id === certId)) {
            db[userId].details.push({ id: certId, type: role, year });
            successCount++;
          }
        }
      }
    });

    try {
      await apiRequest("/api/certificates", {
        method: "PUT",
        body: JSON.stringify(db)
      });
      saveCertificates(db);
      setCertificatesDb(db);
      setCsvContent("");
      setRegistrySuccessMsg(`Imported ${successCount} certificate mapping paths!`);
      setTimeout(() => setRegistrySuccessMsg(""), 4000);
    } catch (err) {
      setRegistryErrorMsg("CSV synchronization failed: " + err.message);
    }
  };

  // Leaderboard Points Actions
  const handleAddPointsContributor = async (e) => {
    e.preventDefault();
    const name = contribName.trim();
    const rating = parseInt(contribRating) || 0;
    const conCount = contribConCount.trim();
    if (!name) return;

    const newContrib = {
      name,
      rating,
      contributions: conCount,
      image: "unranked"
    };

    const targetKey = `leaderboard-act${activeActNum}`;
    const rawMembers = {};
    let idx = 0;

    const actData = leaderboardData?.[targetKey] || [];
    let list = Array.isArray(actData) ? actData : Object.values(actData);
    list = list.filter(m => m.name !== name);
    list.push(newContrib);

    list.forEach(m => {
      rawMembers[idx++] = {
        Name: m.Name || m.name,
        Rating: Number(m.Rating || m.rating),
        Contributions: String(m.Contributions || m.contributions || "0"),
        Image: m.Image || m.image || "unranked"
      };
    });

    try {
      await apiRequest(`/api/leaderboard-act/${activeActNum}`, {
        method: "PUT",
        body: JSON.stringify(rawMembers)
      });
      
      const updatedDb = { ...leaderboardData };
      updatedDb[targetKey] = list;
      setLeaderboardData(updatedDb);
      localStorage.setItem("cyscom_leaderboard_data", JSON.stringify(updatedDb));

      setContribName("");
      setContribConCount("3");
      setPointsSuccessMsg("Contributor ranking details synced!");
      setTimeout(() => setPointsSuccessMsg(""), 3000);
    } catch (err) {
      setPointsErrorMsg("Sync failed: " + err.message);
      setTimeout(() => setPointsErrorMsg(""), 3000);
    }
  };

  const handleRemovePointsContributor = async (nameToDelete) => {
    const targetKey = `leaderboard-act${activeActNum}`;
    const actData = leaderboardData?.[targetKey] || [];
    let list = Array.isArray(actData) ? actData : Object.values(actData);
    list = list.filter(m => (m.Name || m.name) !== nameToDelete);

    const rawMembers = {};
    let idx = 0;
    list.forEach(m => {
      rawMembers[idx++] = {
        Name: m.Name || m.name,
        Rating: Number(m.Rating || m.rating),
        Contributions: String(m.Contributions || m.contributions || "0"),
        Image: m.Image || m.image || "unranked"
      };
    });

    try {
      await apiRequest(`/api/leaderboard-act/${activeActNum}`, {
        method: "PUT",
        body: JSON.stringify(rawMembers)
      });
      
      const updatedDb = { ...leaderboardData };
      updatedDb[targetKey] = list;
      setLeaderboardData(updatedDb);
      localStorage.setItem("cyscom_leaderboard_data", JSON.stringify(updatedDb));
    } catch (err) {
      alert("Failed to delete contributor: " + err.message);
    }
  };

  const handleApplyAwardPreset = async (e) => {
    e.preventDefault();
    if (!awardMemberName.trim()) return;

    const preset = POINT_CATEGORIES.find(p => p.name === awardCategory);
    if (!preset) return;

    const targetKey = `leaderboard-act${activeActNum}`;
    const actData = leaderboardData?.[targetKey] || [];
    let list = Array.isArray(actData) ? actData : Object.values(actData);
    
    const matched = list.find(m => (m.Name || m.name).toLowerCase() === awardMemberName.trim().toLowerCase());
    if (!matched) {
      setPointsErrorMsg(`Recipient name "${awardMemberName}" not found in current Act list.`);
      setTimeout(() => setPointsErrorMsg(""), 3000);
      return;
    }

    const originalRating = Number(matched.Rating || matched.rating || 0);
    const updatedRating = originalRating + preset.points;
    const conCount = Number(matched.Contributions || matched.contributions || 0) + 1;

    const updatedMember = {
      name: matched.Name || matched.name,
      rating: updatedRating,
      contributions: String(conCount),
      image: matched.Image || matched.image || "unranked"
    };

    const rawMembers = {};
    let idx = 0;
    list = list.filter(m => (m.Name || m.name).toLowerCase() !== awardMemberName.trim().toLowerCase());
    list.push(updatedMember);

    list.forEach(m => {
      rawMembers[idx++] = {
        Name: m.Name || m.name,
        Rating: Number(m.Rating || m.rating),
        Contributions: String(m.Contributions || m.contributions || "0"),
        Image: m.Image || m.image || "unranked"
      };
    });

    try {
      await apiRequest(`/api/leaderboard-act/${activeActNum}`, {
        method: "PUT",
        body: JSON.stringify(rawMembers)
      });
      
      const updatedDb = { ...leaderboardData };
      updatedDb[targetKey] = list;
      setLeaderboardData(updatedDb);
      localStorage.setItem("cyscom_leaderboard_data", JSON.stringify(updatedDb));

      setAwardMemberName("");
      setPointsSuccessMsg(`Credited +${preset.points} points for "${preset.name}" preset!`);
      setTimeout(() => setPointsSuccessMsg(""), 3500);
    } catch (err) {
      setPointsErrorMsg("Award synchronization failed: " + err.message);
      setTimeout(() => setPointsErrorMsg(""), 3000);
    }
  };

  const activeActKey = `leaderboard-act${activeActNum}`;
  const rawBoardMembers = leaderboardData?.[activeActKey] || [];
  const currentActList = Array.isArray(rawBoardMembers) ? rawBoardMembers : Object.values(rawBoardMembers);

  return (
    <div className="relative min-h-screen bg-black text-white px-6 py-24 md:px-12 lg:px-20">
      {/* Cyber Grid Background */}
      <div className="absolute inset-0 pointer-events-none cyber-grid opacity-15" />

      {/* Header */}
      <header className="relative z-10 flex flex-col md:flex-row justify-between items-center mb-12 border-b border-zinc-900 pb-8 gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center font-bold text-lg text-green-400 border border-green-500/20 shadow-[0_0_15px_rgba(0,255,65,0.15)]">
            Ω
          </div>
          <div>
            <h1 className="text-xl font-black font-zentry tracking-wider uppercase text-glow">Open Source Portal</h1>
            <p className="text-[9px] uppercase text-zinc-500 font-mono tracking-widest">Global Community Achievements</p>
          </div>
        </div>

        {/* Console Mode Tabs */}
        <div className="flex flex-wrap gap-2 bg-zinc-950 p-1.5 border border-zinc-900 rounded-xl">
          {["projects", "hall-of-fame", "legacy", "templates", "leaderboard", "privileges"].map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`cursor-target py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-200 border-none bg-transparent ${
                activeTab === t ? "bg-green-500 text-black shadow-sm" : "text-zinc-400 hover:text-white"
              }`}
            >
              {t.replace("-", " ")}
            </button>
          ))}
        </div>
      </header>

      {/* Main Console Tab Contents */}
      <main className="relative z-10">
        
        {/* PROJECTS TAB */}
        {activeTab === "projects" && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 panel bg-zinc-950/90 border-zinc-900">
              <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6 flex items-center gap-2">
                <Plus size={16} /> Deploy Project Card
              </h3>
              {projSuccessMsg && <p className="p-3 text-xs bg-green-950/20 border border-green-500/20 text-green-400 rounded-lg text-center mb-4">{projSuccessMsg}</p>}
              <form onSubmit={handleAddProject} className="flex flex-col gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Project Name *
                  <input type="text" required placeholder="e.g. cyscom-new-site" value={projName} onChange={e => setProjName(e.target.value)} />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Description
                  <textarea placeholder="Sleek portfolio details..." value={projDesc} onChange={e => setProjDesc(e.target.value)} />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Tech Stack (comma separated)
                  <input type="text" placeholder="React, Tailwind, GSAP" value={projTech} onChange={e => setProjTech(e.target.value)} />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  GitHub URL
                  <input type="url" placeholder="https://github.com/SugeethJSA/..." value={projGithub} onChange={e => setProjGithub(e.target.value)} />
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Stars count
                    <input type="number" value={projStars} onChange={e => setProjStars(e.target.value)} />
                  </label>
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Forks count
                    <input type="number" value={projForks} onChange={e => setProjForks(e.target.value)} />
                  </label>
                </div>
                <button type="submit" className="primary mt-4 w-full">Boot project node</button>
              </form>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-6">
              <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                <Database size={13} /> Active Repositories ({projects.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {projects.map((proj) => (
                  <article key={proj.name} className="panel bg-zinc-950 border-zinc-900 flex flex-col justify-between h-full hover:border-green-500/20 transition-all duration-300">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="text-lg font-bold text-white tracking-tight">{proj.name}</h4>
                        <button onClick={() => handleDeleteProject(proj.name)} className="danger p-2 rounded-lg min-height-auto border-none bg-transparent" title="Revoke repo card"><Trash2 size={13} /></button>
                      </div>
                      <p className="text-zinc-500 text-xs font-mono leading-relaxed mb-4">{proj.desc}</p>
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {proj.tech?.map(t => <span key={t} className="bg-zinc-900 border border-zinc-800 rounded px-2.5 py-0.5 text-[10px] font-mono text-green-400">{t}</span>)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 pt-4 border-t border-zinc-900 mt-2">
                      <span>GitHub: <a href={proj.github} target="_blank" rel="noreferrer" className="text-green-500 hover:underline">{proj.github.split("/").pop()}</a></span>
                      <span>★ {proj.stars || 0} / ⑂ {proj.forks || 0}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* HALL OF FAME TAB */}
        {activeTab === "hall-of-fame" && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 panel bg-zinc-950/90 border-zinc-900">
              <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6 flex items-center gap-2">
                <Plus size={16} /> Add HOF Winner Record
              </h3>
              {hofSuccessMsg && <p className="p-3 text-xs bg-green-950/20 border border-green-500/20 text-green-400 rounded-lg text-center mb-4">{hofSuccessMsg}</p>}
              <form onSubmit={handleAddEvent} className="flex flex-col gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Event Name *
                  <input type="text" required placeholder="e.g. Star Wars Hackathon 2024" value={eventName} onChange={e => setEventName(e.target.value)} />
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Category
                    <select value={eventCategory} onChange={e => setEventCategory(e.target.value)}>
                      <option value="Hackathons">Hackathons</option>
                      <option value="Ideathons">Ideathons</option>
                      <option value="Security/CTF">Security/CTF</option>
                      <option value="Quizzes">Quizzes</option>
                    </select>
                  </label>
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Alt Title
                    <input type="text" placeholder="Jedi Quest Coding" value={eventAltHeading} onChange={e => setEventAltHeading(e.target.value)} />
                  </label>
                </div>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Jedi Mentors (comma separated)
                  <input type="text" placeholder="Vatz, Saikiran S" value={eventJedis} onChange={e => setEventJedis(e.target.value)} />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Winners Data (Format: Rank | Team | Member1, Member2)
                  <textarea rows={4} placeholder="1st Place 🥇 | Dark Side Devs | Anirudh CV, Aditya V" value={eventWinnersRaw} onChange={e => setEventWinnersRaw(e.target.value)} />
                </label>
                <button type="submit" className="primary mt-4 w-full">Record winners</button>
              </form>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-6">
              <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                <Database size={13} /> Saved Winner Logs ({events.length})
              </h3>
              <div className="flex flex-col gap-4">
                {events.map((ev) => (
                  <article key={ev.eventName} className="panel bg-zinc-950 border-zinc-900 hover:border-green-500/10 transition-all duration-300">
                    <div className="flex justify-between items-start mb-4 border-b border-zinc-900 pb-3">
                      <div>
                        <span className="text-[10px] font-mono text-green-400 uppercase tracking-widest">{ev.category}</span>
                        <h4 className="text-lg font-bold text-white tracking-tight">{ev.eventName}</h4>
                        {ev.altHeading && <span className="text-xs text-zinc-500 font-mono">"{ev.altHeading}"</span>}
                      </div>
                      <button onClick={() => handleDeleteEvent(ev.eventName)} className="danger p-2 rounded-lg min-height-auto border-none bg-transparent"><Trash2 size={13} /></button>
                    </div>

                    <div className="flex flex-col gap-3">
                      {ev.winners?.map((w, idx) => (
                        <div key={idx} className="flex justify-between items-center text-xs font-mono bg-zinc-900/30 p-2.5 rounded-lg border border-zinc-900">
                          <div>
                            <strong className="text-green-400 mr-2">{w.rank}</strong>
                            <span className="text-white font-semibold">{w.team}</span>
                          </div>
                          <span className="text-zinc-500">{w.members?.join(", ")}</span>
                        </div>
                      ))}
                    </div>

                    {ev.jediList && ev.jediList.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-zinc-900 text-xs font-mono text-zinc-500">
                        <span>Jedi Mentors: <strong className="text-green-400">{ev.jediList.join(", ")}</strong></span>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* LEGACY TAB */}
        {activeTab === "legacy" && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 panel bg-zinc-950/90 border-zinc-900">
              <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6 flex items-center gap-2">
                <Plus size={16} /> Archive Committee Member
              </h3>
              {legacySuccessMsg && <p className="p-3 text-xs bg-green-950/20 border border-green-500/20 text-green-400 rounded-lg text-center mb-4">{legacySuccessMsg}</p>}
              <form onSubmit={handleAddLegacyMember} className="flex flex-col gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Member Name *
                  <input type="text" required placeholder="e.g. Sugeeth JSA" value={legacyName} onChange={e => setLegacyName(e.target.value)} />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Designation / Post *
                  <input type="text" required placeholder="e.g. Cabinet Head & Lead Developer" value={legacyPost} onChange={e => setLegacyPost(e.target.value)} />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  GitHub Profile Link
                  <input type="url" placeholder="https://github.com/SugeethJSA" value={legacyGithub} onChange={e => setLegacyGithub(e.target.value)} />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  LinkedIn Profile Link
                  <input type="url" placeholder="https://linkedin.com/in/..." value={legacyLinkedin} onChange={e => setLegacyLinkedin(e.target.value)} />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Profile Picture URL
                  <input type="text" placeholder="./img/logo.png" value={legacyPic} onChange={e => setLegacyPic(e.target.value)} />
                </label>
                <button type="submit" className="primary mt-4 w-full">Archive member details</button>
              </form>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-6">
              <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                <Database size={13} /> Archived Cabinet Archives ({legacyMembersList.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {legacyMembersList.map((m) => (
                  <article key={m.name} className="panel bg-zinc-950 border-zinc-900 flex gap-4 hover:border-green-500/20 transition-all duration-300">
                    <img src={m.pic || "./img/logo.png"} alt={m.name} className="w-16 h-16 rounded-full object-cover border border-zinc-800" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <h4 className="text-sm font-bold text-white truncate">{m.name}</h4>
                        <button onClick={() => handleDeleteLegacyMember(m.name)} className="danger p-1.5 rounded-lg min-height-auto border-none bg-transparent"><Trash2 size={12} /></button>
                      </div>
                      <p className="text-zinc-500 text-[10px] font-mono mb-3 uppercase tracking-wider">{m.post}</p>
                      <div className="flex gap-3 text-[11px] font-mono">
                        <a href={m.github} target="_blank" rel="noreferrer" className="text-green-500 hover:underline">GitHub</a>
                        <a href={m.linkedin} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">LinkedIn</a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CERTIFICATE DESIGNER & CA */}
        {activeTab === "templates" && (
          <section className="flex flex-col gap-10">
            {/* Template Designer and Live Preview Canvas */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 panel bg-zinc-950/90 border-zinc-900">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-md font-bold uppercase tracking-wider text-green-400 flex items-center gap-2">
                    <Wrench size={16} /> Certificate CA Templates
                  </h3>
                  <select 
                    value={selectedTemplateId} 
                    onChange={e => handleTemplateSelectChange(e.target.value)}
                    className="w-auto py-1.5 px-3 bg-zinc-900 text-xs font-mono uppercase tracking-wider"
                  >
                    {Object.keys(templates).map(id => <option key={id} value={id}>{id}</option>)}
                  </select>
                </div>

                {templateSuccessMsg && <p className="p-3 text-xs bg-green-950/20 border border-green-500/20 text-green-400 rounded-lg text-center mb-4">{templateSuccessMsg}</p>}
                
                <form onSubmit={handleSaveTemplate} className="flex flex-col gap-4">
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Event Title Text
                    <input type="text" value={adminEventTitle} onChange={e => setAdminEventTitle(e.target.value)} />
                  </label>
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Certificate Template text (use &#123;NAME&#125; and &#123;ROLE&#125;)
                    <textarea rows={3} value={adminDescription} onChange={e => setAdminDescription(e.target.value)} />
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Issue Date
                      <input type="text" value={adminDate} onChange={e => setAdminDate(e.target.value)} />
                    </label>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Color Theme
                      <select value={adminTheme} onChange={e => setAdminTheme(e.target.value)}>
                        <option value="cyberpunk">Cyberpunk Neon</option>
                        <option value="gold">Presidential Gold</option>
                        <option value="emerald">Emerald Green</option>
                        <option value="light">Stony Light</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-zinc-900 pt-4 mt-2">
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Signatory 1 Name
                      <input type="text" value={sig1Name} onChange={e => setSig1Name(e.target.value)} />
                    </label>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Signatory 1 Title
                      <input type="text" value={sig1Title} onChange={e => setSig1Title(e.target.value)} />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Signatory 2 Name
                      <input type="text" value={sig2Name} onChange={e => setSig2Name(e.target.value)} />
                    </label>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Signatory 2 Title
                      <input type="text" value={sig2Title} onChange={e => setSig2Title(e.target.value)} />
                    </label>
                  </div>

                  <button type="submit" className="primary mt-4 w-full">Save configuration changes</button>
                </form>
              </div>

              {/* Live canvas drawing preview */}
              <div className="lg:col-span-7 flex flex-col gap-4">
                <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                  <Tv size={13} /> Active Canvas Render Preview
                </h3>
                <div className="panel bg-zinc-950 border-zinc-900 p-4 flex items-center justify-center rounded-2xl overflow-x-auto">
                  <canvas 
                    ref={previewCanvasRef} 
                    width={800} 
                    height={500} 
                    className="max-w-full rounded border border-zinc-900 bg-[#050508]"
                  />
                </div>
              </div>
            </div>

            {/* Recipient mapping & batch paste */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 border-t border-zinc-900 pt-10">
              {/* Single manual certificate upload */}
              <div className="panel bg-zinc-950/90 border-zinc-900">
                <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6 flex items-center gap-2">
                  <Plus size={16} /> Map Recipient Certificate
                </h3>
                {registrySuccessMsg && <p className="p-3 text-xs bg-green-950/20 border border-green-500/20 text-green-400 rounded-lg text-center mb-4">{registrySuccessMsg}</p>}
                {registryErrorMsg && <p className="p-3 text-xs bg-red-950/20 border border-red-500/20 text-red-400 rounded-lg text-center mb-4">{registryErrorMsg}</p>}
                <form onSubmit={handleAddCertificate} className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Recipient Student ID *
                      <input type="text" required placeholder="VIT-OWASP-004" value={regUserId} onChange={e => setRegUserId(e.target.value)} />
                    </label>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Recipient Full Name *
                      <input type="text" required placeholder="John Doe" value={regName} onChange={e => setRegName(e.target.value)} />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Unique Cert ID *
                      <input type="text" required placeholder="CYS-806" value={regCertId} onChange={e => setRegCertId(e.target.value)} />
                    </label>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Award Title / Role *
                      <input type="text" required placeholder="Core Committee Member" value={regRole} onChange={e => setRegRole(e.target.value)} />
                    </label>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Issue Year *
                      <input type="text" required value={regYear} onChange={e => setRegYear(e.target.value)} />
                    </label>
                  </div>
                  <button type="submit" className="primary mt-4 w-full">Commit mapping path</button>
                </form>
              </div>

              {/* Past csv import box */}
              <div className="panel bg-zinc-950/90 border-zinc-900">
                <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6 flex items-center gap-2">
                  <Upload size={16} /> Batch paste CSV Upload
                </h3>
                <form onSubmit={handleCsvImport} className="flex flex-col gap-4">
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Paste CSV Data (Format: StudentID, Name, CertID, AwardRole, IssueYear)
                    <textarea 
                      rows={5} 
                      placeholder="VIT-OWASP-004, John Doe, CYS-806, Core Developer, 2026&#10;VIT-OWASP-005, Alice Smith, CYS-807, Winner, 2026" 
                      value={csvContent} 
                      onChange={e => setCsvContent(e.target.value)} 
                    />
                  </label>
                  <button type="submit" className="secondary mt-4 w-full">Parse & Batch upload credentials</button>
                </form>
              </div>
            </div>

            {/* List registry recipients */}
            <div className="flex flex-col gap-6 border-t border-zinc-900 pt-10">
              <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                  <Database size={13} /> Saved Credentials Registry ({Object.keys(certificatesDb).length} students)
                </h3>
                <div className="relative w-full md:w-72">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"><Search size={14} /></span>
                  <input 
                    type="text" 
                    placeholder="Search by student ID or Name..." 
                    className="pl-10 py-2 w-full text-xs"
                    value={registrySearch}
                    onChange={e => setRegistrySearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-900 text-[10px] font-mono text-zinc-500 uppercase bg-zinc-900/20">
                        <th className="p-4">Student ID</th>
                        <th className="p-4">Recipient Name</th>
                        <th className="p-4">Certificates details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900 text-xs font-mono">
                      {Object.entries(certificatesDb)
                        .filter(([userId, userRecord]) => 
                          userId.toLowerCase().includes(registrySearch.toLowerCase()) || 
                          userRecord.name?.toLowerCase().includes(registrySearch.toLowerCase())
                        )
                        .map(([userId, userRecord]) => (
                          <tr key={userId} className="hover:bg-zinc-900/10">
                            <td className="p-4 font-bold text-green-400">{userId}</td>
                            <td className="p-4 text-white font-semibold">{userRecord.name}</td>
                            <td className="p-4">
                              <div className="flex flex-col gap-1.5">
                                {userRecord.details?.map(d => (
                                  <div key={d.id} className="flex items-center gap-2 text-[10px] bg-zinc-900/50 px-2.5 py-1 rounded border border-zinc-800/80 w-fit">
                                    <span className="text-blue-400 font-bold">{d.id}</span>
                                    <span className="text-zinc-400">{d.type} ({d.year})</span>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* LEADERBOARD TAB */}
        {activeTab === "leaderboard" && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 flex flex-col gap-8">
              {/* Contributor add form */}
              <div className="panel bg-zinc-950/90 border-zinc-900">
                <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6 flex items-center gap-2">
                  <Plus size={16} /> Add Rank Contributor
                </h3>
                {pointsSuccessMsg && <p className="p-3 text-xs bg-green-950/20 border border-green-500/20 text-green-400 rounded-lg text-center mb-4">{pointsSuccessMsg}</p>}
                {pointsErrorMsg && <p className="p-3 text-xs bg-red-950/20 border border-red-500/20 text-red-400 rounded-lg text-center mb-4">{pointsErrorMsg}</p>}
                
                <form onSubmit={handleAddPointsContributor} className="flex flex-col gap-4">
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Member Name *
                    <input type="text" required placeholder="e.g. Vatz" value={contribName} onChange={e => setContribName(e.target.value)} />
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Rating Points
                      <input type="number" value={contribRating} onChange={e => setContribRating(e.target.value)} />
                    </label>
                    <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                      Contributions count
                      <input type="number" value={contribConCount} onChange={e => setContribConCount(e.target.value)} />
                    </label>
                  </div>
                  <button type="submit" className="primary mt-4 w-full">Commit rating node</button>
                </form>
              </div>

              {/* Preset Points adjustment */}
              <div className="panel bg-zinc-950/90 border-zinc-900">
                <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6 flex items-center gap-2">
                  <Sparkles size={16} /> Fast Award Preset
                </h3>
                <form onSubmit={handleApplyAwardPreset} className="flex flex-col gap-4">
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Recipient Member Name *
                    <input 
                      type="text" 
                      required 
                      placeholder="Enter exact name..." 
                      value={awardMemberName} 
                      onChange={e => setAwardMemberName(e.target.value)} 
                      list="board-member-names"
                    />
                    <datalist id="board-member-names">
                      {currentActList.map((m, i) => <option key={i} value={m.Name || m.name} />)}
                    </datalist>
                  </label>
                  <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                    Select Contribution Category Preset
                    <select value={awardCategory} onChange={e => setAwardCategory(e.target.value)}>
                      {POINT_CATEGORIES.map(p => (
                        <option key={p.name} value={p.name}>{p.name} (+{p.points} pts)</option>
                      ))}
                    </select>
                  </label>
                  <button type="submit" className="secondary mt-4 w-full">Award preset points</button>
                </form>
              </div>
            </div>

            {/* List act and details */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                  <Database size={13} /> Leaderboard List - Act {activeActNum} ({currentActList.length} members)
                </h3>
                <div className="flex gap-2">
                  {["8", "7", "6"].map((num) => (
                    <button
                      key={num}
                      onClick={() => setActiveActNum(num)}
                      className={`cursor-target py-1 px-3 rounded text-[10px] uppercase font-bold tracking-wider border border-zinc-800 ${
                        activeActNum === num ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-transparent text-zinc-500"
                      }`}
                    >
                      Act {num}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-900 text-[10px] font-mono text-zinc-500 uppercase bg-zinc-900/20">
                        <th className="p-4">Rank</th>
                        <th className="p-4">Name</th>
                        <th className="p-4">Rating</th>
                        <th className="p-4">Contributions</th>
                        <th className="p-4 text-right">Revoke</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900 text-xs font-mono">
                      {currentActList
                        .sort((a, b) => Number(b.Rating || b.rating || 0) - Number(a.Rating || a.rating || 0))
                        .map((m, idx) => {
                          const name = m.Name || m.name;
                          const rating = m.Rating || m.rating;
                          const conCount = m.Contributions || m.contributions || "0";
                          return (
                            <tr key={idx} className="hover:bg-zinc-900/10">
                              <td className="p-4 text-green-400 font-bold"># {idx + 1}</td>
                              <td className="p-4 text-white font-semibold">{name}</td>
                              <td className="p-4 text-blue-400 font-semibold">{rating}</td>
                              <td className="p-4 text-zinc-400">{conCount}</td>
                              <td className="p-4 text-right">
                                <button onClick={() => handleRemovePointsContributor(name)} className="danger p-1.5 rounded-lg min-height-auto border-none bg-transparent" title="Revoke ranking card"><Trash2 size={12} /></button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ACCESS CONTROL (ADMINS PRIVILEGES) TAB */}
        {activeTab === "privileges" && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 panel bg-zinc-950/90 border-zinc-900">
              <h3 className="text-md font-bold uppercase tracking-wider text-green-400 mb-6 flex items-center gap-2">
                <Shield size={16} /> {editingUser ? "Modify Node Access" : "Provision Admin Node"}
              </h3>
              
              {usersSuccessMsg && <p className="p-3 text-xs bg-green-950/20 border border-green-500/20 text-green-400 rounded-lg text-center mb-4">{usersSuccessMsg}</p>}
              {usersErrorMsg && <p className="p-3 text-xs bg-red-950/20 border border-red-500/20 text-red-400 rounded-lg text-center mb-4">{usersErrorMsg}</p>}
              
              <form onSubmit={handleAddUser} className="flex flex-col gap-4">
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Admin Node Username *
                  <input 
                    type="text" 
                    required 
                    placeholder="e.g. vatz_admin" 
                    disabled={!!editingUser}
                    value={newUserUsername} 
                    onChange={e => setNewUserUsername(e.target.value)} 
                  />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Node Credentials Key {editingUser && "(Leave blank to keep current)"} *
                  <input type="password" placeholder="••••••••" value={newUserPassword} onChange={e => setNewUserPassword(e.target.value)} />
                </label>
                <label className="text-xs uppercase text-zinc-500 font-bold tracking-wider flex flex-col gap-1.5">
                  Privileges Scope
                  <select value={newUserRole} onChange={e => setNewUserRole(e.target.value)}>
                    <option value="admin">Admin (Scoped capabilities)</option>
                    <option value="superadmin">Superadmin (All scopes)</option>
                  </select>
                </label>

                {/* Granular Permissions Section */}
                <div className="border-t border-zinc-900 pt-4 mt-2">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block mb-3">Granular Capabilities:</span>
                  <div className="flex flex-col gap-3">
                    <label className="flex items-center gap-3 cursor-pointer text-xs font-mono text-zinc-400">
                      <input 
                        type="checkbox" 
                        checked={permProjects || newUserRole === "superadmin"} 
                        disabled={newUserRole === "superadmin"}
                        onChange={e => setPermProjects(e.target.checked)} 
                        className="w-4 h-4 accent-green-400 bg-zinc-900 border-zinc-800" 
                      />
                      Manage projects catalog
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer text-xs font-mono text-zinc-400">
                      <input 
                        type="checkbox" 
                        checked={permCertificates || newUserRole === "superadmin"} 
                        disabled={newUserRole === "superadmin"}
                        onChange={e => setPermCertificates(e.target.checked)} 
                        className="w-4 h-4 accent-green-400 bg-zinc-900 border-zinc-800" 
                      />
                      Manage certificate authority
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer text-xs font-mono text-zinc-400">
                      <input 
                        type="checkbox" 
                        checked={permLeaderboard || newUserRole === "superadmin"} 
                        disabled={newUserRole === "superadmin"}
                        onChange={e => setPermLeaderboard(e.target.checked)} 
                        className="w-4 h-4 accent-green-400 bg-zinc-900 border-zinc-800" 
                      />
                      Manage leaderboard acts
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer text-xs font-mono text-zinc-400">
                      <input 
                        type="checkbox" 
                        checked={permHallOfFame || newUserRole === "superadmin"} 
                        disabled={newUserRole === "superadmin"}
                        onChange={e => setPermHallOfFame(e.target.checked)} 
                        className="w-4 h-4 accent-green-400 bg-zinc-900 border-zinc-800" 
                      />
                      Manage hall of fame
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer text-xs font-mono text-zinc-400">
                      <input 
                        type="checkbox" 
                        checked={permLegacy || newUserRole === "superadmin"} 
                        disabled={newUserRole === "superadmin"}
                        onChange={e => setPermLegacy(e.target.checked)} 
                        className="w-4 h-4 accent-green-400 bg-zinc-900 border-zinc-800" 
                      />
                      Manage legacy archives
                    </label>
                  </div>
                </div>

                <div className="flex gap-3 mt-4">
                  <button type="submit" className="primary flex-1">{editingUser ? "Update node" : "Provision node"}</button>
                  {editingUser && (
                    <button type="button" onClick={handleCancelEditUser} className="secondary">Cancel</button>
                  )}
                </div>
              </form>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-6">
              <h3 className="text-xs font-bold tracking-widest text-zinc-500 uppercase flex items-center gap-1.5">
                <Users size={13} /> Authorized Administrators ({adminUsers.length})
              </h3>
              <div className="bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-900 text-[10px] font-mono text-zinc-500 uppercase bg-zinc-900/20">
                        <th className="p-4">Username</th>
                        <th className="p-4">Scope</th>
                        <th className="p-4">Permitted capabilities</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900 text-xs font-mono">
                      {adminUsers.map((user) => (
                        <tr key={user.username} className="hover:bg-zinc-900/10">
                          <td className="p-4 font-bold text-green-400 flex items-center gap-1.5">
                            <ShieldCheck size={14} className={user.role === "superadmin" ? "text-green-400" : "text-blue-400"} />
                            {user.username}
                          </td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              user.role === "superadmin" ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                            }`}>{user.role}</span>
                          </td>
                          <td className="p-4 text-zinc-400 leading-relaxed max-w-xs truncate">
                            {user.permissions?.join(", ") || "None"}
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => handleStartEditUser(user)} 
                                className="secondary p-1.5 rounded-lg min-height-auto border-none bg-transparent"
                                title="Edit privileges"
                              >
                                <Edit3 size={12} />
                              </button>
                              <button 
                                onClick={() => handleDeleteUser(user.username)} 
                                className="danger p-1.5 rounded-lg min-height-auto border-none bg-transparent"
                                title="Revoke node key"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
export default OpenSrcAdmin;
