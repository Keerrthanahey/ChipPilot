import { useRef, useState, useEffect } from "react";
import { useInView } from "framer-motion";

export default function AnimatedNumber({
  value,
  suffix = "",
  suffixLabel = "",
  decimals = 0,
  className = "",
  style = {},
}) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;

    // Check if it's a valid numeric value
    const numericValue = typeof value === "string" ? value.replace(/[^\d.-]/g, "") : value;
    const end = parseFloat(numericValue);

    if (isNaN(end)) {
      setCount(value);
      return;
    }

    let start = 0;
    const duration = 1500;
    const startTime = performance.now();

    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      
      const current = start + (end - start) * eased;
      setCount(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };

    requestAnimationFrame(animate);
  }, [inView, value]);

  // Format the display output
  const displayValue =
    typeof count === "number"
      ? count.toFixed(decimals)
      : count;

  return (
    <span ref={ref} className={className} style={style}>
      {displayValue}
      {suffix}
      {suffixLabel && (
        <span style={{ fontSize: 14, fontWeight: 600, color: "#7895ff", marginLeft: 6 }}>
          {suffixLabel}
        </span>
      )}
    </span>
  );
}
