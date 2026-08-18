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
      className="landing-navbar"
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
          ? "rgba(8, 13, 24, 0.88)"
          : "rgba(8, 13, 24, 0.25)",
        backdropFilter: scrolled ? "blur(24px) saturate(1.2)" : "blur(8px)",
        borderBottom: scrolled
          ? "1px solid rgba(85, 124, 255, 0.15)"
          : "1px solid transparent",
        boxShadow: scrolled
          ? "0 4px 30px rgba(0, 0, 0, 0.3)"
          : "none",
        transition: "all 0.35s cubic-bezier(0.4, 0, 0.2, 1)",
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
            className="nav-hover-link"
            style={{
              color: "#a1aec3",
              fontSize: 13,
              fontWeight: 500,
              textDecoration: "none",
              transition: "color 0.2s",
              position: "relative",
            }}
          >
            {link.label}
          </a>
        ))}
        <Link
          to="/upload"
          className="cta-magnetic"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            padding: "9px 18px",
            borderRadius: 8,
            background: "linear-gradient(135deg, #557cff, #3f63e5)",
            color: "white",
            fontSize: 13,
            fontWeight: 650,
            textDecoration: "none",
            transition: "transform 0.2s, box-shadow 0.2s",
            boxShadow: "0 2px 12px rgba(85, 124, 255, 0.3)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.boxShadow = "0 4px 20px rgba(85, 124, 255, 0.5)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = "0 2px 12px rgba(85, 124, 255, 0.3)";
          }}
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
        aria-label="Toggle navigation menu"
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
              backdropFilter: "blur(24px)",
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
