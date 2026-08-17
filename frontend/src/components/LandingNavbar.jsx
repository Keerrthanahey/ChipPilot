import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Menu, X, Cpu } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { label: "Features", href: "#features" },
    { label: "Workflow", href: "#workflow" },
    { label: "PPA", href: "#ppa" },
  ];

  return (
    <header
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        height: 68,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 40px",
        background: scrolled
          ? "rgba(8, 13, 24, 0.85)"
          : "rgba(8, 13, 24, 0.3)",
        backdropFilter: scrolled ? "blur(20px)" : "blur(8px)",
        borderBottom: scrolled
          ? "1px solid rgba(85, 124, 255, 0.15)"
          : "1px solid transparent",
        transition: "all 0.3s ease",
      }}
    >
      <Link to="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 9,
            background: "linear-gradient(135deg, #557cff, #9b7cff)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Cpu size={18} color="white" />
        </div>
        <span style={{ color: "#f5f7fb", fontSize: 18, fontWeight: 700, letterSpacing: "-0.5px" }}>
          ChipPilot
        </span>
      </Link>

      <nav style={{ display: "flex", alignItems: "center", gap: 32 }} className="landing-nav-desktop">
        {navLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            style={{
              color: "#a1aec3",
              fontSize: 13,
              fontWeight: 500,
              textDecoration: "none",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.target.style.color = "#fff")}
            onMouseLeave={(e) => (e.target.style.color = "#a1aec3")}
          >
            {link.label}
          </a>
        ))}
        <Link
          to="/upload"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            padding: "9px 18px",
            borderRadius: 8,
            background: "#557cff",
            color: "white",
            fontSize: 13,
            fontWeight: 650,
            textDecoration: "none",
            transition: "background 0.2s",
          }}
          onMouseEnter={(e) => (e.target.style.background = "#3f63e5")}
          onMouseLeave={(e) => (e.target.style.background = "#557cff")}
        >
          Launch Workspace
        </Link>
      </nav>

      <button
        className="landing-nav-mobile-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
        style={{
          display: "none",
          background: "none",
          border: "none",
          color: "#f5f7fb",
          cursor: "pointer",
        }}
      >
        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="landing-nav-mobile-menu"
            style={{
              position: "absolute",
              top: 68,
              left: 0,
              right: 0,
              background: "rgba(8, 13, 24, 0.96)",
              backdropFilter: "blur(20px)",
              borderBottom: "1px solid rgba(85, 124, 255, 0.15)",
              padding: "20px 40px",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                style={{ color: "#a1aec3", fontSize: 15, textDecoration: "none" }}
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/upload"
              onClick={() => setMobileOpen(false)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "11px 18px",
                borderRadius: 8,
                background: "#557cff",
                color: "white",
                fontSize: 14,
                fontWeight: 650,
                textDecoration: "none",
              }}
            >
              Launch Workspace
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
