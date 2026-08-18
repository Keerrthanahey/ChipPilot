import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App.jsx";

import "./index.css";
import "./design-system.css";
import "./enhancements.css";
import "./app-pages-glass.css";
import "./layout-fixes.css";
import "./upload-page-scroll.css";

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
