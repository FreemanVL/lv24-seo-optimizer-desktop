import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./app/App";
import { applyTheme, readStoredTheme } from "./app/layout/theme";
import { detectLocale, loadLocale } from "./shared/i18n";
import "./app/styles/global.css";

applyTheme(readStoredTheme());

async function start(): Promise<void> {
  // Load the persisted non-English dictionary before the first paint so the
  // shell never flashes English copy or a mismatched document language.
  await loadLocale(detectLocale());
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

void start();
