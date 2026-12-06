import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { setupBackButton } from "./utils/backButton";
import { registerOfflineSupport } from "./utils/offline";

// Ask the browser not to clear our saved data when the device is low on space.
navigator.storage?.persist?.();
setupBackButton();
registerOfflineSupport(); // web version (iPhone): works without internet after the first visit

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* basename: on GitHub Pages the app lives in a folder (e.g. /TheGymApplication/). */}
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || "/"}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
