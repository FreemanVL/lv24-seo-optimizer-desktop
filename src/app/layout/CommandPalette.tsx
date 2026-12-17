import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { NAV_ITEMS } from "./AppNav";
import { useI18n } from "@/shared/i18n";

export function CommandPalette() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const open = () => {
    if (document.querySelector("dialog[open]")) return;
    setQuery("");
    dialog.current?.showModal();
    search.current?.focus();
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !event.repeat) {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const items = NAV_ITEMS.filter(item =>
    (t(item.key) + " " + item.to).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return <>
    <button type="button" className="command-trigger" onClick={open}>{t("command.title")} <kbd>Ctrl+K</kbd></button>
    <dialog ref={dialog} className="command-dialog" aria-label={t("command.title")}>
      <input ref={search} className="input" value={query} onChange={event => setQuery(event.target.value)}
        aria-label={t("command.search")} placeholder={t("command.search")}
        onKeyDown={event => {
          if (event.key === "Enter" && items[0] && !event.nativeEvent.isComposing) {
            event.preventDefault(); dialog.current?.close(); navigate(items[0].to);
          } else if (event.key === "ArrowDown") {
            event.preventDefault(); dialog.current?.querySelector<HTMLAnchorElement>(".command-results a")?.focus();
          }
        }} />
      <nav className="command-results" aria-label={t("nav.primary")}>
        {items.map(item => <Link key={item.to} to={item.to} className="sidebar-link" onClick={() => dialog.current?.close()}>{t(item.key)}</Link>)}
        {!items.length && <p>{t("command.empty")}</p>}
      </nav>
      <button type="button" className="command-trigger" onClick={() => dialog.current?.close()}>{t("common.close")}</button>
    </dialog>
  </>;
}