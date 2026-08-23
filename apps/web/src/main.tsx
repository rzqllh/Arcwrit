import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";
import { AuthProvider } from "./auth/auth-context";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <a className="skip-link" href="#main-content">Lewati ke konten utama</a>
      <App />
    </AuthProvider>
  </StrictMode>,
);
