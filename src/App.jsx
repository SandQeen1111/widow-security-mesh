import { useState, useEffect, useRef, useMemo } from "react";

// ═══════════════════════════════════════════════════════════════════
//  W I D O W  —  Enterprise Security Mesh v1.0
//  4-Layer Lock | 200 Nodes | Phantom Protocol™
//  "Das beste Sicherheitsnetz Deutschlands"
// ═══════════════════════════════════════════════════════════════════

// ── CONFIG ──
const TOTAL_NODES = 200;
const OWNER_CODE = "WIDOW-2026-SANDQUEEN-ALPHA";
const LAYER_NAMES = [
  { id: 1, name: "PERIMETER", desc: "Netzwerk-Grenze", icon: "🔒", color: "#00ff88" },
  { id: 2, name: "SEGMENT", desc: "Interne Segmentierung", icon: "🔐", color: "#00cc66" },
  { id: 3, name: "NODE", desc: "Geräte-Authentifizierung", icon: "🔑", color: "#009944" },
  { id: 4, name: "CORE", desc: "Verschlüsselter Kern", icon: "🛡️", color: "#00ff44" },
];

// ── NODE GENERATION ──
const generateNodes = () => {
  const nodes = [];
  for (let i = 0; i < TOTAL_NODES; i++) {
    const phi = Math.acos(1 - 2 * (i + 0.5) / TOTAL_NODES);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const layer = i < 40 ? 1 : i < 100 ? 2 : i < 160 ? 3 : 4;
    const radius = 0.55 + layer * 0.11;
    nodes.push({
      id: i,
      name: `NODE-${String(i + 1).padStart(3, "0")}`,
      x: radius * Math.sin(phi) * Math.cos(theta),
      y: radius * Math.sin(phi) * Math.sin(theta),
      z: radius * Math.cos(phi),
      layer,
      status: "secure",
      ip: `10.${layer}.${Math.floor(i / 10)}.${(i % 254) + 1}`,
      dept: ["IT", "Finance", "HR", "Dev", "Sales", "Security", "Legal", "Marketing"][i % 8],
    });
  }
  return nodes;
};

// ── EDGE GENERATION (nearest neighbor mesh) ──
const generateEdges = (nodes) => {
  const edges = [];
  const maxDist = 0.28;
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const dz = nodes[i].z - nodes[j].z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < maxDist && Math.abs(nodes[i].layer - nodes[j].layer) <= 1) {
        edges.push([i, j, dist]);
      }
    }
  }
  return edges;
};

// ── 3D PROJECTION ──
const project = (x, y, z, rotY, rotX, w, h, zoom) => {
  let x1 = x * Math.cos(rotY) - z * Math.sin(rotY);
  let z1 = x * Math.sin(rotY) + z * Math.cos(rotY);
  let y1 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
  let z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);
  const scale = zoom / (z2 + 2.5);
  return {
    sx: w / 2 + x1 * scale,
    sy: h / 2 + y1 * scale,
    depth: z2,
    scale,
  };
};

// ═══════════════════════════════════════════════════════════
// 3D MESH CANVAS
// ═══════════════════════════════════════════════════════════
const MeshCanvas = ({ nodes, edges, netActive, phantomNodes, selectedNode, onSelectNode, lockStates }) => {
  const canvasRef = useRef(null);
  const rotRef = useRef({ y: 0, x: 0.3 });
  const zoomRef = useRef(1.0);
  const dragRef = useRef({ dragging: false, lastX: 0, lastY: 0 });
  const frameRef = useRef(null);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let running = true;

    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      canvas.style.width = rect.width + "px";
      canvas.style.height = rect.height + "px";
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();

    const w = () => canvas.width / window.devicePixelRatio;
    const h = () => canvas.height / window.devicePixelRatio;

    const draw = () => {
      if (!running) return;
      timeRef.current += 0.016;
      const t = timeRef.current;

      if (!dragRef.current.dragging) {
        rotRef.current.y += 0.003;
      }

      const W = w();
      const H = h();
      const zoom = Math.min(W, H) * 0.7 * zoomRef.current;
      const rY = rotRef.current.y;
      const rX = rotRef.current.x;

      ctx.clearRect(0, 0, W, H);

      // ── Background glow ──
      const bgGrad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.6);
      bgGrad.addColorStop(0, netActive ? "rgba(0,255,100,0.04)" : "rgba(255,0,0,0.03)");
      bgGrad.addColorStop(1, "transparent");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // ── Project all nodes ──
      const projected = nodes.map((n) => {
        const pulse = n.status === "phantom" ? Math.sin(t * 4 + n.id) * 0.02 : 0;
        return {
          ...n,
          ...project(n.x + pulse, n.y + pulse, n.z, rY, rX, W, H, zoom),
        };
      });

      // ── Draw security layer rings ──
      if (netActive) {
        LAYER_NAMES.forEach((layer, li) => {
          const radius = (0.55 + (li + 1) * 0.11) * zoom / 2.5;
          const locked = lockStates[li];
          ctx.beginPath();
          ctx.arc(W / 2, H / 2, radius, 0, Math.PI * 2);
          ctx.strokeStyle = locked
            ? `rgba(0,${150 + li * 25},${50 + li * 15},${0.08 + li * 0.02})`
            : "rgba(255,50,50,0.12)";
          ctx.lineWidth = locked ? 1 : 2;
          if (!locked) ctx.setLineDash([8, 8]);
          else ctx.setLineDash([]);
          ctx.stroke();
          ctx.setLineDash([]);
        });
      }

      // ── Draw edges ──
      edges.forEach(([i, j]) => {
        const a = projected[i];
        const b = projected[j];
        if (!a || !b) return;
        const avgDepth = (a.depth + b.depth) / 2;
        const alpha = Math.max(0.03, Math.min(0.25, (1 - avgDepth) * 0.15));

        let edgeColor;
        if (!netActive) {
          edgeColor = `rgba(255,50,50,${alpha * 0.5})`;
        } else if (a.status === "phantom" || b.status === "phantom") {
          edgeColor = `rgba(255,170,0,${alpha * 1.5})`;
        } else if (a.status === "breach" || b.status === "breach") {
          edgeColor = `rgba(255,0,50,${alpha * 2})`;
        } else {
          edgeColor = `rgba(0,255,${80 + Math.floor(avgDepth * 40)},${alpha})`;
        }

        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      });

      // ── Sort by depth (back to front) ──
      const sorted = [...projected].sort((a, b) => b.depth - a.depth);

      // ── Draw nodes ──
      sorted.forEach((n) => {
        const size = Math.max(1.5, (1 - n.depth * 0.3) * 3.5);
        const alpha = Math.max(0.3, Math.min(1, (1 - n.depth) * 0.7 + 0.3));

        let fillColor;
        if (!netActive) {
          fillColor = `rgba(80,30,30,${alpha})`;
        } else if (n.status === "phantom") {
          const pulse = 0.5 + Math.sin(t * 3 + n.id) * 0.5;
          fillColor = `rgba(255,${Math.floor(140 + pulse * 60)},0,${alpha * pulse})`;
        } else if (n.status === "breach") {
          const blink = Math.sin(t * 8) > 0 ? 1 : 0.3;
          fillColor = `rgba(255,0,50,${alpha * blink})`;
        } else if (n.id === selectedNode) {
          fillColor = `rgba(255,255,255,${alpha})`;
        } else {
          const layerGreen = [136, 204, 153, 68][n.layer - 1] || 136;
          fillColor = `rgba(0,${layerGreen},${Math.floor(layerGreen * 0.4)},${alpha})`;
        }

        // Glow for special states
        if (n.status === "phantom" || n.status === "breach" || n.id === selectedNode) {
          ctx.beginPath();
          ctx.arc(n.sx, n.sy, size * 3, 0, Math.PI * 2);
          const glow = ctx.createRadialGradient(n.sx, n.sy, 0, n.sx, n.sy, size * 3);
          glow.addColorStop(0, fillColor.replace(/[\d.]+\)$/, "0.3)"));
          glow.addColorStop(1, "transparent");
          ctx.fillStyle = glow;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(n.sx, n.sy, size, 0, Math.PI * 2);
        ctx.fillStyle = fillColor;
        ctx.fill();
      });

      // ── PHANTOM PROTOCOL: draw trap zone ──
      if (phantomNodes.size > 0 && netActive) {
        const phantomCenter = { x: 0, y: 0, count: 0 };
        projected.forEach((n) => {
          if (phantomNodes.has(n.id)) {
            phantomCenter.x += n.sx;
            phantomCenter.y += n.sy;
            phantomCenter.count++;
          }
        });
        if (phantomCenter.count > 0) {
          const cx = phantomCenter.x / phantomCenter.count;
          const cy = phantomCenter.y / phantomCenter.count;
          const pulseR = 30 + Math.sin(t * 2) * 10;

          ctx.beginPath();
          ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,170,0,${0.3 + Math.sin(t * 3) * 0.15})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.font = "bold 10px monospace";
          ctx.fillStyle = `rgba(255,170,0,${0.6 + Math.sin(t * 2) * 0.3})`;
          ctx.textAlign = "center";
          ctx.fillText("⚠ PHANTOM ZONE", cx, cy - pulseR - 8);
        }
      }

      // ── Center label ──
      ctx.font = `bold ${Math.max(10, Math.floor(W * 0.013))}px monospace`;
      ctx.textAlign = "center";
      ctx.fillStyle = netActive ? "rgba(0,255,100,0.15)" : "rgba(255,50,50,0.15)";
      ctx.fillText("W I D O W", W / 2, H / 2 + 4);

      frameRef.current = requestAnimationFrame(draw);
    };

    frameRef.current = requestAnimationFrame(draw);

    const onResize = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      resize();
    };
    const onWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      zoomRef.current = Math.max(0.3, Math.min(3.0, zoomRef.current + delta));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });

    window.addEventListener("resize", onResize);

    return () => {
      running = false;
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
    };
  }, [nodes, edges, netActive, phantomNodes, selectedNode, lockStates]);

  // ── Mouse interaction ──
  const handlePointerDown = (e) => {
    dragRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY };
  };
  const handlePointerMove = (e) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    rotRef.current.y += dx * 0.005;
    rotRef.current.x += dy * 0.005;
    rotRef.current.x = Math.max(-1.2, Math.min(1.2, rotRef.current.x));
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };
  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  // Click on node
  const handleClick = (e) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const W = rect.width;
    const H = rect.height;
    const zoom = Math.min(W, H) * 0.7 * zoomRef.current;

    let closest = null;
    let closestDist = 20;
    nodes.forEach((n) => {
      const p = project(n.x, n.y, n.z, rotRef.current.y, rotRef.current.x, W, H, zoom);
      const d = Math.sqrt((p.sx - mx) ** 2 + (p.sy - my) ** 2);
      if (d < closestDist) {
        closest = n.id;
        closestDist = d;
      }
    });
    onSelectNode(closest);
  };

  return (
    <canvas
      ref={canvasRef}
      style={{ width: "100%", height: "100%", cursor: "grab", display: "block" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClick={handleClick}
    />
  );
};

// ═══════════════════════════════════════════════════════════
// MAIN WIDOW DASHBOARD
// ═══════════════════════════════════════════════════════════
export default function WidowNet() {
  const [nodes, setNodes] = useState(generateNodes);
  const [edges] = useState(() => generateEdges(generateNodes()));
  const [netActive, setNetActive] = useState(true);
  const [lockStates, setLockStates] = useState([true, true, true, true]);
  const lockStatesRef = useRef(lockStates);
  useEffect(() => { lockStatesRef.current = lockStates; }, [lockStates]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [ownerInput, setOwnerInput] = useState("");
  const [ownerAuth, setOwnerAuth] = useState(false);
  const [showOwnerPanel, setShowOwnerPanel] = useState(false);
  const [phantomActive, setPhantomActive] = useState(false);
  const [phantomNodes, setPhantomNodes] = useState(new Set());
  const [toast, setToast] = useState(null);
  const [activeView, setActiveView] = useState("mesh");
  const [simRunning, setSimRunning] = useState(false);
  const [attackLog, setAttackLog] = useState([]);

  const showToast = (msg, type = "success") => setToast({ msg, type, key: Date.now() });

  // Toast auto-dismiss
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // ── Stats ──
  const stats = useMemo(() => {
    const s = { secure: 0, breach: 0, phantom: 0, total: TOTAL_NODES };
    nodes.forEach((n) => s[n.status]++);
    s.locksActive = lockStates.filter(Boolean).length;
    return s;
  }, [nodes, lockStates]);

  // ── Owner Killswitch ──
  const handleOwnerAuth = () => {
    if (ownerInput.trim().toUpperCase() === OWNER_CODE) {
      setOwnerAuth(true);
      showToast("🔓 Owner authentifiziert — Killswitch freigeschaltet", "success");
    } else {
      showToast("❌ Falscher Code — Zugang verweigert", "error");
      setAttackLog((prev) => [
        { time: new Date().toLocaleTimeString("de-DE"), msg: "OWNER AUTH FAILED — möglicher Angriffsversuch", type: "critical" },
        ...prev,
      ].slice(0, 50));
    }
    setOwnerInput("");
  };

  const handleKillswitch = () => {
    setNetActive(false);
    setLockStates([false, false, false, false]);
    setPhantomActive(false);
    setPhantomNodes(new Set());
    setNodes((prev) => prev.map((n) => ({ ...n, status: "offline" })));
    showToast("⚡ WIDOW NETZ DEAKTIVIERT — Alle 200 Nodes offline", "error");
    setAttackLog((prev) => [
      { time: new Date().toLocaleTimeString("de-DE"), msg: "KILLSWITCH AKTIVIERT — Netz heruntergefahren", type: "critical" },
      ...prev,
    ].slice(0, 50));
  };

  const handleReactivate = () => {
    setNetActive(true);
    setLockStates([true, true, true, true]);
    setNodes((prev) => prev.map((n) => ({ ...n, status: "secure" })));
    showToast("🟢 WIDOW NETZ REAKTIVIERT — Alle Locks aktiv", "success");
    setAttackLog((prev) => [
      { time: new Date().toLocaleTimeString("de-DE"), msg: "NETZ REAKTIVIERT — Alle 4 Locks geschlossen", type: "info" },
      ...prev,
    ].slice(0, 50));
  };

  // ── PHANTOM PROTOCOL (WELTNEUHEIT) ──
  const activatePhantom = (breachNodeId) => {
    if (!netActive) return;
    setPhantomActive(true);

    // Find neighbors of breach node to create phantom zone
    const phantomSet = new Set();
    phantomSet.add(breachNodeId);
    edges.forEach(([a, b]) => {
      if (a === breachNodeId || b === breachNodeId) {
        phantomSet.add(a);
        phantomSet.add(b);
      }
    });

    setPhantomNodes(phantomSet);
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id === breachNodeId) return { ...n, status: "breach" };
        if (phantomSet.has(n.id) && n.id !== breachNodeId) return { ...n, status: "phantom" };
        return n;
      })
    );

    showToast(`👻 PHANTOM PROTOCOL — ${phantomSet.size} Nodes gespiegelt, Angreifer im Geisternetz`, "warning");
    setAttackLog((prev) => [
      { time: new Date().toLocaleTimeString("de-DE"), msg: `PHANTOM PROTOCOL AKTIV — Node ${breachNodeId} kompromittiert, ${phantomSet.size} Geister-Nodes erzeugt`, type: "warning" },
      { time: new Date().toLocaleTimeString("de-DE"), msg: `Real-Traffic umgeroutet — Angreifer sieht Fake-Netzwerk`, type: "info" },
      ...prev,
    ].slice(0, 50));
  };

  const deactivatePhantom = () => {
    setPhantomActive(false);
    setPhantomNodes(new Set());
    setNodes((prev) => prev.map((n) => ({ ...n, status: netActive ? "secure" : "offline" })));
    showToast("✅ Phantom Protocol beendet — Alle Nodes zurückgesetzt", "success");
  };

  // ── Attack Simulation ──
  const runSimulation = () => {
    if (simRunning || !netActive) return;
    setSimRunning(true);
    const targetNode = Math.floor(Math.random() * TOTAL_NODES);
    const targetLayer = nodes[targetNode].layer;

    setAttackLog((prev) => [
      { time: new Date().toLocaleTimeString("de-DE"), msg: `ANGRIFF ERKANNT — Ziel: Node ${targetNode} (Layer ${targetLayer})`, type: "critical" },
      ...prev,
    ].slice(0, 50));

    showToast(`🚨 Angriff auf Node ${targetNode} erkannt...`, "error");

    // Simulate lock checks
    let breached = false;
    let delay = 800;

    for (let i = 0; i < 4; i++) {
      const layerIdx = i;
      setTimeout(() => {
        if (lockStatesRef.current[layerIdx]) {
          setAttackLog((prev) => [
            { time: new Date().toLocaleTimeString("de-DE"), msg: `Lock ${layerIdx + 1} (${LAYER_NAMES[layerIdx].name}) — HÄLT ✓`, type: "info" },
            ...prev,
          ].slice(0, 50));
        } else {
          breached = true;
          setAttackLog((prev) => [
            { time: new Date().toLocaleTimeString("de-DE"), msg: `Lock ${layerIdx + 1} (${LAYER_NAMES[layerIdx].name}) — DURCHBROCHEN ✗`, type: "critical" },
            ...prev,
          ].slice(0, 50));
        }
      }, delay * (i + 1));
    }

    setTimeout(() => {
      const allLocked = lockStatesRef.current.every(Boolean);
      if (allLocked) {
        activatePhantom(targetNode);
        setAttackLog((prev) => [
          { time: new Date().toLocaleTimeString("de-DE"), msg: "ANGRIFF ABGEWEHRT — Phantom Protocol aktiviert", type: "warning" },
          ...prev,
        ].slice(0, 50));
      } else {
        setNodes((p) => p.map((n) => (n.id === targetNode ? { ...n, status: "breach" } : n)));
        showToast("🔴 Lock offen! Node kompromittiert!", "error");
      }
      setSimRunning(false);
    }, delay * 5);
  };

  // ── Toggle Lock ──
  const toggleLock = (idx) => {
    if (!ownerAuth) {
      showToast("🔒 Nur der Owner kann Locks ändern", "error");
      return;
    }
    setLockStates((prev) => {
      const next = [...prev];
      next[idx] = !next[idx];
      return next;
    });
  };

  // ── Styles ──
  const mono = "'JetBrains Mono',monospace";
  const card = {
    background: "rgba(0,12,4,0.8)",
    border: "1px solid rgba(0,255,100,0.12)",
    borderRadius: 14,
    padding: 16,
    backdropFilter: "blur(16px)",
  };

  const selectedNodeData = selectedNode != null ? nodes[selectedNode] : null;

  return (
    <div style={{
      minHeight: "100vh", background: "#010804", color: "#b0d8b8",
      fontFamily: "'Outfit','Segoe UI',sans-serif", position: "relative", overflow: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Outfit:wght@300;400;500;600;700;800&family=Orbitron:wght@400;500;600;700;800;900&display=swap');
        @keyframes wPulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.2)} }
        @keyframes wSlide { from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes wGlow { 0%,100%{text-shadow:0 0 10px rgba(0,255,80,0.3)} 50%{text-shadow:0 0 30px rgba(0,255,80,0.6)} }

        * { box-sizing:border-box; scrollbar-width:thin; scrollbar-color:#0a2a10 transparent; }
        *::-webkit-scrollbar { width:5px; }
        *::-webkit-scrollbar-thumb { background:#0a2a10; border-radius:3px; }
      `}</style>

      {/* Toast */}
      {toast && (
        <div key={toast.key} style={{
          position: "fixed", top: 72, right: 16, zIndex: 999, maxWidth: 360,
          background: "rgba(0,12,4,0.95)",
          border: `1px solid ${toast.type === "success" ? "#00ff6644" : toast.type === "error" ? "#ff004444" : "#ffaa0044"}`,
          borderLeft: `3px solid ${toast.type === "success" ? "#00ff66" : toast.type === "error" ? "#ff0044" : "#ffaa00"}`,
          borderRadius: 10, padding: "11px 18px", animation: "wSlide 0.3s ease",
          boxShadow: "0 4px 24px rgba(0,0,0,0.6)",
        }}>
          <div style={{ fontSize: 12, color: "#d0e8d4", fontWeight: 500 }}>{toast.msg}</div>
        </div>
      )}

      {/* ── HEADER ── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(1,8,4,0.94)", backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(0,255,80,0.08)", padding: "10px 18px",
      }}>
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          maxWidth: 1600, margin: "0 auto", flexWrap: "wrap", gap: 8,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 10,
              background: netActive ? "rgba(0,255,80,0.08)" : "rgba(255,0,50,0.08)",
              border: `1px solid ${netActive ? "#00ff5033" : "#ff003333"}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, flexShrink: 0,
            }}>🕸️</div>
            <div>
              <div style={{
                fontSize: 20, fontWeight: 800, letterSpacing: "4px",
                fontFamily: "'Orbitron',sans-serif",
                color: netActive ? "#00ff66" : "#ff3344",
                animation: "wGlow 3s ease-in-out infinite",
              }}>
                WIDOW
              </div>
              <div style={{ fontSize: 8, color: "#3a6a40", fontFamily: mono, letterSpacing: "2.5px" }}>
                ENTERPRISE SECURITY MESH • {TOTAL_NODES} NODES
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {/* Net Status */}
            <div style={{
              display: "flex", alignItems: "center", gap: 6, padding: "5px 12px",
              background: netActive ? "rgba(0,255,80,0.06)" : "rgba(255,0,50,0.06)",
              border: `1px solid ${netActive ? "#00ff5022" : "#ff003322"}`,
              borderRadius: 8, fontFamily: mono, fontSize: 10, fontWeight: 600,
              color: netActive ? "#00ff66" : "#ff3344",
            }}>
              <span style={{
                width: 7, height: 7, borderRadius: "50%",
                background: netActive ? "#00ff66" : "#ff0044",
                animation: "wPulse 1.5s ease-in-out infinite",
              }} />
              {netActive ? "NETZ AKTIV" : "NETZ OFFLINE"}
            </div>

            {/* Locks indicator */}
            <div style={{
              display: "flex", gap: 3, padding: "5px 10px",
              background: "rgba(0,12,4,0.6)", borderRadius: 8,
              border: "1px solid rgba(0,255,80,0.08)",
            }}>
              {lockStates.map((locked, i) => (
                <span key={i} style={{
                  fontSize: 13,
                  filter: locked ? "none" : "grayscale(1) opacity(0.3)",
                }}>{locked ? "🔒" : "🔓"}</span>
              ))}
            </div>

            {/* Owner Panel Toggle */}
            <button
              onClick={() => setShowOwnerPanel(!showOwnerPanel)}
              style={{
                background: ownerAuth ? "rgba(0,255,80,0.1)" : "rgba(255,200,0,0.08)",
                border: `1px solid ${ownerAuth ? "#00ff5033" : "#ffcc0033"}`,
                borderRadius: 8, padding: "5px 12px", cursor: "pointer",
                color: ownerAuth ? "#00ff66" : "#ffcc00",
                fontSize: 10, fontFamily: mono, fontWeight: 600, whiteSpace: "nowrap",
              }}
            >
              {ownerAuth ? "👑 OWNER" : "🔑 LOGIN"}
            </button>
          </div>
        </div>
      </header>

      {/* ── OWNER AUTH PANEL ── */}
      {showOwnerPanel && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.8)", zIndex: 100,
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: 20,
        }} onClick={(e) => { if (e.target === e.currentTarget) setShowOwnerPanel(false); }}>
          <div style={{
            ...card, padding: 28, maxWidth: 420, width: "100%",
            border: "1px solid rgba(0,255,80,0.2)",
          }}>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>🕸️</div>
              <div style={{
                fontSize: 22, fontWeight: 800, fontFamily: "'Orbitron',sans-serif",
                color: "#00ff66", letterSpacing: "3px", marginBottom: 4,
              }}>WIDOW OWNER</div>
              <div style={{ fontSize: 11, color: "#3a6a40", fontFamily: mono }}>
                4-Schloss Authentifizierung
              </div>
            </div>

            {!ownerAuth ? (
              <>
                <div style={{ fontSize: 12, color: "#5a8a60", marginBottom: 12, fontFamily: mono }}>
                  Nur der Firmeninhaber besitzt diesen Code.
                  Er deaktiviert das gesamte WIDOW-Netz sofort.
                </div>
                <input
                  type="password"
                  value={ownerInput}
                  onChange={(e) => setOwnerInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleOwnerAuth(); }}
                  placeholder="Owner-Code eingeben..."
                  style={{
                    width: "100%", padding: "10px 14px", background: "#010a04",
                    border: "1px solid #0a3a15", borderRadius: 8, color: "#00ff66",
                    fontFamily: mono, fontSize: 13, outline: "none", marginBottom: 12,
                  }}
                />
                <button onClick={handleOwnerAuth} style={{
                  width: "100%", padding: 11, borderRadius: 8,
                  background: "rgba(0,255,80,0.1)", border: "1px solid #00ff5033",
                  color: "#00ff66", cursor: "pointer", fontSize: 12,
                  fontFamily: mono, fontWeight: 700,
                }}>AUTHENTIFIZIEREN</button>
              </>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{
                  textAlign: "center", padding: 12, background: "rgba(0,255,80,0.05)",
                  borderRadius: 8, border: "1px solid #00ff5022",
                }}>
                  <span style={{ fontSize: 11, color: "#00ff66", fontFamily: mono, fontWeight: 600 }}>
                    ✅ AUTHENTIFIZIERT — Voller Zugriff
                  </span>
                </div>

                {netActive ? (
                  <button onClick={handleKillswitch} style={{
                    width: "100%", padding: 14, borderRadius: 10,
                    background: "rgba(255,0,50,0.15)", border: "2px solid #ff004466",
                    color: "#ff3344", cursor: "pointer", fontSize: 14,
                    fontFamily: "'Orbitron',sans-serif", fontWeight: 700, letterSpacing: "2px",
                  }}>⚡ KILLSWITCH — NETZ ABSCHALTEN</button>
                ) : (
                  <button onClick={handleReactivate} style={{
                    width: "100%", padding: 14, borderRadius: 10,
                    background: "rgba(0,255,80,0.15)", border: "2px solid #00ff6644",
                    color: "#00ff66", cursor: "pointer", fontSize: 14,
                    fontFamily: "'Orbitron',sans-serif", fontWeight: 700, letterSpacing: "2px",
                  }}>🟢 NETZ REAKTIVIEREN</button>
                )}

                <button onClick={() => { setOwnerAuth(false); showToast("🔒 Owner abgemeldet", "info"); }}
                  style={{
                    width: "100%", padding: 10, borderRadius: 8,
                    background: "transparent", border: "1px solid #1a3a20",
                    color: "#5a8a60", cursor: "pointer", fontSize: 11, fontFamily: mono,
                  }}>Abmelden</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT ── */}
      <div style={{ maxWidth: 1600, margin: "0 auto", padding: "14px 18px", position: "relative", zIndex: 1 }}>

        {/* ── TOP STATS ── */}
        <div style={{
          display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))",
          gap: 10, marginBottom: 16,
        }}>
          {[
            { label: "Nodes", value: TOTAL_NODES, color: "#00ff66", icon: "🖥️" },
            { label: "Secure", value: stats.secure, color: "#00cc55", icon: "✅" },
            { label: "Locks", value: `${stats.locksActive}/4`, color: stats.locksActive === 4 ? "#00ff44" : "#ff9900", icon: "🔒" },
            { label: "Breach", value: stats.breach, color: stats.breach > 0 ? "#ff0044" : "#0a3a10", icon: "🚨" },
            { label: "Phantom", value: stats.phantom, color: stats.phantom > 0 ? "#ffaa00" : "#0a3a10", icon: "👻" },
          ].map((s) => (
            <div key={s.label} style={{
              ...card, padding: "14px 16px",
              borderLeft: `3px solid ${s.color}33`,
            }}>
              <div style={{ fontSize: 10, color: "#4a7a50", fontFamily: mono, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 6 }}>
                {s.icon} {s.label}
              </div>
              <div style={{ fontSize: 26, fontWeight: 700, color: s.color, fontFamily: "'Outfit',sans-serif" }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* ── VIEW TABS ── */}
        <div style={{ display: "flex", gap: 4, marginBottom: 14, overflowX: "auto", paddingBottom: 4 }}>
          {[
            { id: "mesh", label: "3D Mesh", icon: "🕸️" },
            { id: "locks", label: "4 Locks", icon: "🔒" },
            { id: "phantom", label: "Phantom Protocol", icon: "👻" },
            { id: "log", label: "Attack Log", icon: "📜" },
          ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveView(tab.id)} style={{
              background: activeView === tab.id ? "rgba(0,255,80,0.08)" : "transparent",
              border: activeView === tab.id ? "1px solid #00ff5022" : "1px solid transparent",
              borderBottom: activeView === tab.id ? "2px solid #00ff66" : "2px solid transparent",
              borderRadius: "8px 8px 0 0", padding: "8px 14px", cursor: "pointer",
              color: activeView === tab.id ? "#00ff66" : "#3a6a40",
              fontSize: 11, fontFamily: mono, fontWeight: 500, whiteSpace: "nowrap", flexShrink: 0,
            }}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* ═══ 3D MESH VIEW ═══ */}
        {activeView === "mesh" && (
          <div style={{ display: "grid", gridTemplateColumns: selectedNodeData ? "1fr 300px" : "1fr", gap: 14 }}>
            <div style={{
              ...card, padding: 0, overflow: "hidden", height: 480,
              border: `1px solid ${netActive ? "rgba(0,255,80,0.12)" : "rgba(255,0,50,0.12)"}`,
            }}>
              <MeshCanvas
                nodes={nodes} edges={edges} netActive={netActive}
                phantomNodes={phantomNodes} selectedNode={selectedNode}
                onSelectNode={setSelectedNode} lockStates={lockStates}
              />
              <div style={{
                position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)",
                fontSize: 9, color: "#2a5a30", fontFamily: mono, pointerEvents: "none",
              }}>
                Ziehen zum Rotieren • Scrollen zum Zoomen • Klick auf Node für Details
              </div>
            </div>

            {/* Node Detail */}
            {selectedNodeData && (
              <div style={{ ...card, height: "fit-content", position: "sticky", top: 70 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#b0e8b8" }}>
                    {selectedNodeData.name}
                  </div>
                  <button onClick={() => setSelectedNode(null)} aria-label="Schließen"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid #0a3a15", borderRadius: 6, color: "#4a7a50", cursor: "pointer", width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>✕</button>
                </div>
                {[
                  ["IP", selectedNodeData.ip],
                  ["Layer", `${selectedNodeData.layer} — ${LAYER_NAMES[selectedNodeData.layer - 1].name}`],
                  ["Status", selectedNodeData.status.toUpperCase()],
                  ["Abteilung", selectedNodeData.dept],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #061a08", gap: 8 }}>
                    <span style={{ fontSize: 10, color: "#3a6a40", fontFamily: mono, textTransform: "uppercase" }}>{k}</span>
                    <span style={{ fontSize: 11, color: "#a0d8a8", fontFamily: mono, fontWeight: 500, textAlign: "right" }}>{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═══ 4 LOCKS VIEW ═══ */}
        {activeView === "locks" && (
          <div>
            <div style={{ fontSize: 12, color: "#5a8a60", marginBottom: 14 }}>
              4-Schloss-System: Jede Schicht muss durchbrochen werden. Alle 4 Locks aktiv = maximale Sicherheit.
              {!ownerAuth && <span style={{ color: "#ffaa00" }}> (Owner-Login nötig zum Ändern)</span>}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 12 }}>
              {LAYER_NAMES.map((layer, i) => (
                <div key={layer.id} style={{
                  ...card, padding: 20,
                  borderLeft: `4px solid ${lockStates[i] ? layer.color + "66" : "#ff004444"}`,
                  animation: `wSlide 0.3s ease ${i * 0.08}s both`,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#c0e8c8", fontFamily: mono }}>
                        {layer.icon} LOCK {layer.id}: {layer.name}
                      </div>
                      <div style={{ fontSize: 10, color: "#3a6a40", fontFamily: mono, marginTop: 2 }}>
                        {layer.desc}
                      </div>
                    </div>
                    <button
                      onClick={() => toggleLock(i)}
                      style={{
                        width: 50, height: 28, borderRadius: 14,
                        background: lockStates[i] ? "rgba(0,255,80,0.2)" : "rgba(255,0,50,0.2)",
                        border: `1px solid ${lockStates[i] ? "#00ff5044" : "#ff004444"}`,
                        cursor: ownerAuth ? "pointer" : "not-allowed",
                        position: "relative", transition: "all 0.3s",
                      }}
                    >
                      <div style={{
                        width: 22, height: 22, borderRadius: "50%",
                        background: lockStates[i] ? "#00ff66" : "#ff0044",
                        position: "absolute", top: 2,
                        left: lockStates[i] ? 26 : 2,
                        transition: "all 0.3s",
                        boxShadow: `0 0 10px ${lockStates[i] ? "#00ff6644" : "#ff004444"}`,
                      }} />
                    </button>
                  </div>

                  <div style={{ fontSize: 10, fontFamily: mono, color: "#3a6a40", lineHeight: 1.6 }}>
                    {i === 0 && "Perimeter-Firewall mit GEO-Block, Rate Limiting, IPS-Signaturen. Erste Verteidigungslinie gegen externen Zugriff."}
                    {i === 1 && "Interne Netzwerk-Segmentierung mit VLANs und Mikro-Segmentierung. Laterale Bewegung wird verhindert."}
                    {i === 2 && "802.1X Geräte-Authentifizierung + Zertifikats-Pinning. Nur autorisierte Geräte können sich verbinden."}
                    {i === 3 && "AES-256 verschlüsselter Kern mit Zero-Trust Architecture. Jeder Request wird verifiziert."}
                  </div>

                  <div style={{
                    marginTop: 12, padding: "6px 10px", borderRadius: 6,
                    background: lockStates[i] ? "rgba(0,255,80,0.05)" : "rgba(255,0,50,0.05)",
                    border: `1px solid ${lockStates[i] ? "#00ff5015" : "#ff004415"}`,
                    fontSize: 10, fontFamily: mono, fontWeight: 600,
                    color: lockStates[i] ? "#00cc55" : "#ff3344",
                  }}>
                    {lockStates[i] ? "🔒 GESPERRT — Kein Durchkommen" : "🔓 OFFEN — Schutz deaktiviert"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══ PHANTOM PROTOCOL VIEW (WELTNEUHEIT) ═══ */}
        {activeView === "phantom" && (
          <div>
            <div style={{
              ...card, padding: 22, marginBottom: 14,
              borderLeft: "4px solid #ffaa0044",
            }}>
              <div style={{
                fontSize: 16, fontWeight: 800, fontFamily: "'Orbitron',sans-serif",
                color: "#ffaa00", letterSpacing: "2px", marginBottom: 6,
              }}>
                👻 PHANTOM PROTOCOL™
              </div>
              <div style={{
                fontSize: 10, color: "#ffcc44", fontFamily: mono,
                background: "rgba(255,170,0,0.06)", padding: "4px 10px",
                borderRadius: 4, display: "inline-block", marginBottom: 10,
              }}>WELTNEUHEIT — Nur in WIDOW</div>

              <div style={{ fontSize: 12, color: "#8aaa80", lineHeight: 1.7, marginBottom: 16 }}>
                Wenn ein Angreifer einen Node kompromittiert, aktiviert WIDOW das <strong style={{ color: "#ffaa00" }}>Phantom Protocol</strong>:
                Statt den Angreifer zu blockieren, wird ein komplettes <strong style={{ color: "#ffaa00" }}>Geister-Spiegelnetz</strong> erzeugt.
                Der Angreifer wird unsichtbar in dieses Fake-Netzwerk umgeleitet — er denkt, er ist drin. In Wahrheit
                sieht er nur Phantom-Daten, während der echte Traffic um den kompromittierten Node herumgeroutet wird.
                Security-Teams beobachten jede Aktion des Angreifers in Echtzeit.
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 10, marginBottom: 16 }}>
                {[
                  { step: "1", title: "Erkennung", desc: "Anomalie im Netzwerk-Traffic wird erkannt", icon: "🔍" },
                  { step: "2", title: "Spiegelung", desc: "Nachbar-Nodes werden zu Phantom-Nodes geklont", icon: "👻" },
                  { step: "3", title: "Umleitung", desc: "Angreifer wird in Geisternetz umgeleitet", icon: "🔄" },
                  { step: "4", title: "Analyse", desc: "Alle Aktionen werden protokolliert und analysiert", icon: "📊" },
                ].map((s) => (
                  <div key={s.step} style={{
                    background: "rgba(255,170,0,0.03)", border: "1px solid rgba(255,170,0,0.08)",
                    borderRadius: 10, padding: 14,
                  }}>
                    <div style={{ fontSize: 20, marginBottom: 6 }}>{s.icon}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#ffaa00", fontFamily: mono, marginBottom: 4 }}>
                      Schritt {s.step}: {s.title}
                    </div>
                    <div style={{ fontSize: 10, color: "#6a8a60", fontFamily: mono }}>{s.desc}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  onClick={runSimulation}
                  disabled={simRunning || !netActive}
                  style={{
                    padding: "10px 20px", borderRadius: 8,
                    background: simRunning ? "rgba(80,80,80,0.2)" : "rgba(255,0,50,0.12)",
                    border: `1px solid ${simRunning ? "#33333344" : "#ff004444"}`,
                    color: simRunning ? "#555" : "#ff3344",
                    cursor: simRunning || !netActive ? "not-allowed" : "pointer",
                    fontSize: 11, fontFamily: mono, fontWeight: 700,
                  }}
                >
                  {simRunning ? "⏳ Simulation läuft..." : "🚨 Angriff simulieren"}
                </button>

                {phantomActive && (
                  <button onClick={deactivatePhantom} style={{
                    padding: "10px 20px", borderRadius: 8,
                    background: "rgba(0,255,80,0.1)", border: "1px solid #00ff5033",
                    color: "#00ff66", cursor: "pointer",
                    fontSize: 11, fontFamily: mono, fontWeight: 700,
                  }}>
                    ✅ Phantom beenden & Reset
                  </button>
                )}
              </div>
            </div>

            {/* Phantom Status */}
            {phantomActive && (
              <div style={{
                ...card, borderLeft: "4px solid #ffaa0044",
                animation: "wSlide 0.3s ease",
              }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#ffaa00", fontFamily: mono, marginBottom: 10 }}>
                  ⚠ PHANTOM PROTOCOL AKTIV
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 8 }}>
                  <div style={{ background: "rgba(255,0,50,0.05)", borderRadius: 8, padding: 12 }}>
                    <div style={{ fontSize: 9, color: "#5a3a3a", fontFamily: mono, textTransform: "uppercase" }}>Kompromittiert</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: "#ff0044" }}>{stats.breach}</div>
                  </div>
                  <div style={{ background: "rgba(255,170,0,0.05)", borderRadius: 8, padding: 12 }}>
                    <div style={{ fontSize: 9, color: "#5a5a3a", fontFamily: mono, textTransform: "uppercase" }}>Phantom Nodes</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: "#ffaa00" }}>{stats.phantom}</div>
                  </div>
                  <div style={{ background: "rgba(0,255,80,0.05)", borderRadius: 8, padding: 12 }}>
                    <div style={{ fontSize: 9, color: "#3a5a3a", fontFamily: mono, textTransform: "uppercase" }}>Real-Traffic sicher</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: "#00ff66" }}>✓</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══ ATTACK LOG ═══ */}
        {activeView === "log" && (
          <div style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#b0e8b8" }}>📜 Attack & Security Log</div>
              {attackLog.length > 0 && (
                <button onClick={() => setAttackLog([])} style={{
                  background: "transparent", border: "1px solid #0a3a15", borderRadius: 6,
                  color: "#3a6a40", cursor: "pointer", padding: "4px 10px",
                  fontSize: 9, fontFamily: mono,
                }}>Leeren</button>
              )}
            </div>
            {attackLog.length === 0 ? (
              <div style={{ textAlign: "center", padding: "36px 16px" }}>
                <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.3 }}>📜</div>
                <div style={{ fontSize: 12, color: "#3a6a40", fontFamily: mono }}>
                  Noch keine Events — Starte eine Angriffssimulation
                </div>
              </div>
            ) : (
              <div style={{ maxHeight: 420, overflowY: "auto" }}>
                {attackLog.map((entry, i) => (
                  <div key={i} style={{
                    padding: "8px 0", borderBottom: "1px solid #061a08",
                    animation: i === 0 ? "wSlide 0.3s ease" : "none",
                    display: "flex", gap: 10, alignItems: "flex-start",
                  }}>
                    <span style={{
                      fontSize: 9, color: "#2a4a30", fontFamily: mono,
                      whiteSpace: "nowrap", flexShrink: 0, marginTop: 2,
                    }}>{entry.time}</span>
                    <span style={{
                      fontSize: 10, fontFamily: mono, fontWeight: 500,
                      color: entry.type === "critical" ? "#ff3344" : entry.type === "warning" ? "#ffaa00" : "#5aaa60",
                    }}>{entry.msg}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── FOOTER ── */}
        <footer style={{
          marginTop: 30, padding: "14px 0", borderTop: "1px solid #061a08",
          display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6,
        }}>
          <div style={{ fontSize: 9, color: "#1a3a20", fontFamily: mono }}>
            WIDOW v1.0 — Enterprise Security Mesh • SANDQUEEN
          </div>
          <div style={{ fontSize: 9, color: "#1a3a20", fontFamily: mono }}>
            {TOTAL_NODES} Nodes • 4 Locks • Phantom Protocol™
          </div>
        </footer>
      </div>
    </div>
  );
}
