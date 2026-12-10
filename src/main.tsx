import React from "react";
import ReactDOM from "react-dom/client";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import App from "./App";

// Android WebViews and some iPhone/iPad layouts can report a wide desktop-like
// viewport before CSS media queries settle. Force the off-canvas navigation shell
// explicitly so the sidebar can never be stuck open without a close affordance.
const userAgent = navigator.userAgent;
const mobileShell =
  /Android/i.test(userAgent) ||
  /iPhone|iPad|iPod/i.test(userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ||
  window.matchMedia("(pointer: coarse)").matches;
if (mobileShell) document.documentElement.classList.add("is-mobile-shell");

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
