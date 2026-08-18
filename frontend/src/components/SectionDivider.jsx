export default function SectionDivider({ color = "#557cff" }) {
  return (
    <div className="section-divider">
      <div
        className="section-divider-line"
        style={{
          background: `linear-gradient(90deg, transparent, ${color}44, ${color}88, ${color}44, transparent)`,
        }}
      />
      <div
        className="section-divider-glow"
        style={{
          background: `radial-gradient(ellipse at center, ${color}22 0%, transparent 70%)`,
        }}
      />
    </div>
  );
}
