import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./enhancements.css";

import ErrorBoundary from "./components/ErrorBoundary";
import CustomCursor from "./components/CustomCursor";

import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Upload";
import Configuration from "./pages/Configuration";
import Optimization from "./pages/Optimization";
import RTLResults from "./pages/RTLResults";
import PhysicalDesign from "./pages/PhysicalDesign";

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <CustomCursor />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/configuration" element={<Configuration />} />
          <Route path="/optimization" element={<Optimization />} />
          <Route path="/rtl-results" element={<RTLResults />} />
          <Route path="/physical-design" element={<PhysicalDesign />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
