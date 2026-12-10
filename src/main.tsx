
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";
import Admin from "./Admin";

import "./styles.css";

const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";

const Application = currentPath === "/admin" ? Admin : App;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Application />
  </StrictMode>
);
