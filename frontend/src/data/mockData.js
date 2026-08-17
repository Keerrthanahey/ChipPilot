export const stats = [
  { label: "RTL Candidates", value: 50, suffix: "+", description: "Functionally equivalent implementations" },
  { label: "PPA Metrics", value: 6, suffix: "+", description: "Area, WNS, TNS, Power, Timing, Cell Count" },
  { label: "EDA Stages", value: 4, suffix: "", description: "Validation, Synthesis, STA, Physical" },
  { label: "Optimization", value: 1, suffix: "", suffixLabel: "AI-Assisted", description: "Intelligent design-space exploration" },
];

export const workflowSteps = [
  { number: "01", title: "Upload RTL", description: "Upload Verilog/SystemVerilog source for DSE analysis.", color: "#557cff" },
  { number: "02", title: "Baseline Eval", description: "Synthesize and time the original design with Yosys.", color: "#6b8aff" },
  { number: "03", title: "Generate Candidates", description: "AI generates functionally equivalent RTL implementations.", color: "#7b96ff" },
  { number: "04", title: "Functional Validation", description: "Verify logical equivalence of each candidate.", color: "#8ba2ff" },
  { number: "05", title: "Yosys + OpenSTA", description: "Synthesize and analyze timing for each candidate.", color: "#9baeff" },
  { number: "06", title: "PPA Analysis", description: "Evaluate power, performance, and area trade-offs.", color: "#557cff" },
  { number: "07", title: "Select Best", description: "DSE selects minimum-area feasible design with WNS >= 0.", color: "#35d69a" },
  { number: "08", title: "OpenROAD", description: "Physical implementation of the selected RTL.", color: "#35d69a" },
  { number: "09", title: "Physical Validation", description: "Post-route STA confirms timing feasibility.", color: "#35d69a" },
];

export const domainCards = [
  {
    title: "RTL Analysis",
    description: "Parse and evaluate Verilog implementations before entering the optimization loop.",
    icon: "Code2",
    color: "#557cff",
    metadata: "Yosys Frontend \u00b7 Verilog Parsing",
  },
  {
    title: "AI Optimization",
    description: "Generate functionally equivalent RTL candidates using AI-assisted transformation.",
    icon: "Brain",
    color: "#9b7cff",
    metadata: "LLM-Guided \u00b7 Template Engine",
  },
  {
    title: "PPA Exploration",
    description: "Explore the power-performance-area design space across multiple implementations.",
    icon: "BarChart3",
    color: "#35d69a",
    metadata: "Pareto Analysis \u00b7 Multi-Objective",
  },
  {
    title: "Timing Analysis",
    description: "Static timing analysis using OpenSTA to verify timing feasibility of each candidate.",
    icon: "Clock",
    color: "#e8b45a",
    metadata: "OpenSTA \u00b7 WNS/TNS",
  },
  {
    title: "Physical Design",
    description: "Run OpenROAD on the selected best feasible candidate for physical validation.",
    icon: "Cpu",
    color: "#ff6f83",
    metadata: "Floorplan \u2192 Place \u2192 CTS \u2192 Route",
  },
  {
    title: "Design Space Exploration",
    description: "Coarse-to-fine strategy: fast RTL-level DSE followed by physical validation.",
    icon: "GitBranch",
    color: "#54d8e8",
    metadata: "Coarse-to-Fine \u00b7 Candidate Selection",
  },
];

export const paretoData = [
  { area: 9120, wns: -0.12, feasible: false, candidate: "C001" },
  { area: 8870, wns: 0.03, feasible: true, candidate: "C002" },
  { area: 8450, wns: 0.05, feasible: true, candidate: "C003" },
  { area: 9010, wns: -0.04, feasible: false, candidate: "C004" },
  { area: 8680, wns: 0.01, feasible: true, candidate: "C005" },
  { area: 8290, wns: 0.08, feasible: true, candidate: "C006" },
  { area: 9340, wns: -0.18, feasible: false, candidate: "C007" },
  { area: 8510, wns: 0.04, feasible: true, candidate: "C008" },
  { area: 8790, wns: -0.01, feasible: false, candidate: "C009" },
  { area: 8380, wns: 0.06, feasible: true, candidate: "C010" },
  { area: 8920, wns: 0.02, feasible: true, candidate: "C011" },
  { area: 8610, wns: -0.08, feasible: false, candidate: "C012" },
];

export const aiRecommendation = {
  problem: "Excessive combinational depth on critical path.",
  recommendation: "PIPELINE",
  target: "deep_datapath",
  reason: "Critical path contains multiple sequential arithmetic operations that can be broken with pipeline registers.",
  expectedEffect: [
    { metric: "Timing", effect: "Improve", direction: "up" },
    { metric: "Area", effect: "Increase", direction: "up" },
    { metric: "Power", effect: "Potential Increase", direction: "neutral" },
  ],
  confidence: 91,
};

export const beforeAfter = {
  before: {
    label: "Original",
    area: "12.4k",
    wns: "-0.42 ns",
    timing: "FAIL",
    cellCount: "2,847",
    power: "4.2 mW",
  },
  after: {
    label: "Optimized",
    area: "9.8k",
    wns: "+0.08 ns",
    timing: "PASS",
    cellCount: "2,156",
    power: "3.8 mW",
  },
};

export const physicalDesignStages = [
  { name: "Floorplan", description: "Define die area, macros, and power grid" },
  { name: "Placement", description: "Global and detailed cell placement" },
  { name: "CTS", description: "Clock tree synthesis for skew balancing" },
  { name: "Routing", description: "Global and detailed signal routing" },
  { name: "Post-route STA", description: "Timing validation after routing" },
];

export const resultsPreview = {
  metrics: [
    { label: "Area", value: "9,820", unit: "\u03bcm\u00b2", change: "-21%" },
    { label: "Cell Count", value: "2,156", unit: "cells", change: "-24%" },
    { label: "WNS", value: "+0.08", unit: "ns", change: "PASS" },
    { label: "TNS", value: "0.00", unit: "ns", change: "CLEAN" },
    { label: "Timing Status", value: "PASS", unit: "", change: "" },
    { label: "Critical Path", value: "3.42", unit: "ns", change: "" },
  ],
};

export const optimizationHistory = [
  { run: 1, area: 12400, wns: -0.42, feasible: false },
  { run: 2, area: 11200, wns: -0.28, feasible: false },
  { run: 3, area: 10800, wns: -0.15, feasible: false },
  { run: 4, area: 10200, wns: -0.08, feasible: false },
  { run: 5, area: 9800, wns: 0.03, feasible: true },
  { run: 6, area: 9500, wns: 0.05, feasible: true },
  { run: 7, area: 9100, wns: 0.06, feasible: true },
  { run: 8, area: 8900, wns: 0.08, feasible: true },
  { run: 9, area: 8700, wns: 0.04, feasible: true },
  { run: 10, area: 8450, wns: 0.05, feasible: true },
];

export const candidateTable = [
  { id: "candidate_001", area: 9120, wns: -0.12, timing: "FAIL", status: "REJECTED" },
  { id: "candidate_002", area: 8870, wns: 0.03, timing: "PASS", status: "FEASIBLE" },
  { id: "candidate_003", area: 8450, wns: 0.05, timing: "PASS", status: "BEST" },
  { id: "candidate_004", area: 9010, wns: -0.04, timing: "FAIL", status: "REJECTED" },
  { id: "candidate_005", area: 8680, wns: 0.01, timing: "PASS", status: "FEASIBLE" },
];
