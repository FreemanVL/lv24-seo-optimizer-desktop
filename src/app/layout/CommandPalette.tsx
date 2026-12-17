import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "@/shared/i18n";
import { NAV_ITEMS, type NavItem } from "./AppNav";

function matchesItem(item: NavItem, query: string, label: string): boolean {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) {
    return true;
  }
  return `${label} ${item.to}`.toLocaleLowerCase().includes(needle);
}

export function CommandPalette() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const listId = useId();
  const optionId = (index: number) => `${listId}-option-${index}`;
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const items = useMemo(
    () =>
      NAV_ITEMS.map((item) => ({ ...item, label: t(item.key) })).filter(
        (item) => matchesItem(item, query, item.label),
      ),
    [query, t],
  );

  const open = () => {
    if (document.querySelector("dialog[open]")) {
      return;
    }
    setQuery("");
    setActiveIndex(0);
    dialog.current?.showModal();
    search.current?.focus();
  };

  const close = () => {
    dialog.current?.close();
  };

  const go = (to: string) => {
    close();
    navigate(to);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k" &&
        !event.repeat
      ) {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (activeIndex < items.length) {
      const option = document.getElementById(optionId(activeIndex));
      option?.scrollIntoView?.({ block: "nearest" });
    }
  }, [activeIndex, items, listId]);

  return (
    <>
      <button
        type="button"
        className="command-trigger"
        data-testid="command-palette-trigger"
        onClick={open}
      >
        {t("command.title")} <kbd>Ctrl+K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="command-dialog"
        aria-label={t("command.title")}
        data-testid="command-palette-dialog"
        onClose={() => {
          setQuery("");
          setActiveIndex(0);
        }}
        onClick={(event) => {
          if (event.target === dialog.current) {
            close();
          }
        }}
      >
        <div className="command-search-row">
          <span className="command-search-icon" aria-hidden="true">
            /
          </span>
          <input
            ref={search}
            className="input command-input"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) {
                return;
              }
              if (event.key === "ArrowDown") {
                event.preventDefault();
                if (items.length > 0) {
                  setActiveIndex((index) => (index + 1) % items.length);
                }
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                if (items.length > 0) {
                  setActiveIndex(
                    (index) => (index - 1 + items.length) % items.length,
                  );
                }
              } else if (event.key === "Home") {
                event.preventDefault();
                setActiveIndex(0);
              } else if (event.key === "End") {
                event.preventDefault();
                setActiveIndex(Math.max(0, items.length - 1));
              } else if (event.key === "Enter" && !event.ctrlKey && !event.metaKey) {
                event.preventDefault();
                const item = items[activeIndex] ?? items[0];
                if (item) {
                  go(item.to);
                }
              }
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
              items[activeIndex] ? optionId(activeIndex) : undefined
            }
            aria-label={t("command.search")}
            placeholder={t("command.search")}
            data-testid="command-palette-input"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="command-esc">Esc</kbd>
        </div>
        <div
          className="command-results"
          id={listId}
          role="listbox"
          aria-label={t("nav.primary")}
          data-testid="command-palette-results"
        >
          {items.map((item, index) => {
            const active = index === activeIndex;
            return (
              <button
                key={item.to}
                id={optionId(index)}
                type="button"
                role="option"
                aria-selected={active}
                tabIndex={-1}
                className={`command-option${active ? " is-active" : ""}`}
                data-testid={`command-palette-option-${item.to}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => go(item.to)}
              >
                <span className="command-option-label">{item.label}</span>
                <code>{item.to}</code>
              </button>
            );
          })}
          {!items.length ? (
            <p className="command-empty" role="status">
              {t("command.empty")}
            </p>
          ) : null}
        </div>
        <div className="command-footer">
          <span className="muted small">
            <kbd>↑</kbd> <kbd>↓</kbd> {t("command.hint.navigate")} ·{" "}
            <kbd>Enter</kbd> {t("command.hint.open")}
          </span>
          <button
            type="button"
            className="command-trigger command-close"
            data-testid="command-palette-close"
            onClick={close}
          >
            {t("common.close")}
          </button>
        </div>
      </dialog>
    </>
  );
}
