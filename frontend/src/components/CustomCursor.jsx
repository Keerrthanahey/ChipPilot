import { useEffect, useRef, useState } from "react";

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const glowRef = useRef(null);
  const pos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const rafId = useRef(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    if (hasTouch) {
      setIsTouch(true);
      return;
    }

    const onMove = (e) => {
      pos.current.x = e.clientX;
      pos.current.y = e.clientY;
    };

    const animate = () => {
      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${pos.current.x - 4}px, ${pos.current.y - 4}px)`;
      }
      
      // Ring follows with smoothing
      ringPos.current.x += (pos.current.x - ringPos.current.x) * 0.12;
      ringPos.current.y += (pos.current.y - ringPos.current.y) * 0.12;
      
      if (ringRef.current) {
        const size = isHovering ? 48 : 34;
        ringRef.current.style.transform = `translate(${ringPos.current.x - size / 2}px, ${ringPos.current.y - size / 2}px)`;
        ringRef.current.style.width = `${size}px`;
        ringRef.current.style.height = `${size}px`;
      }
      
      // Ambient glow field
      if (glowRef.current) {
        const gradient = `radial-gradient(circle at ${pos.current.x}px ${pos.current.y}px, rgba(85, 124, 255, 0.08) 0%, rgba(85, 124, 255, 0.02) 300px, transparent 600px)`;
        glowRef.current.style.background = gradient;
      }
      
      rafId.current = requestAnimationFrame(animate);
    };

    const onOver = (e) => {
      const t = e.target;
      if (
        t.closest("button") ||
        t.closest("a") ||
        t.closest("[role='button']") ||
        t.closest(".domain-card") ||
        t.closest(".upload-dropzone") ||
        t.closest(".nav-link") ||
        t.closest(".cta-magnetic") ||
        t.closest(".tilt-card")
      ) {
        setIsHovering(true);
      }
    };

    const onOut = () => setIsHovering(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseover", onOver);
    document.addEventListener("mouseout", onOut);
    rafId.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseover", onOver);
      document.removeEventListener("mouseout", onOut);
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, [isHovering]);

  if (isTouch) return null;

  return (
    <>
      <div ref={glowRef} className="cursor-glow-field" />
      <div ref={dotRef} className="cursor-dot" />
      <div ref={ringRef} className="cursor-ring" />
    </>
  );
}
