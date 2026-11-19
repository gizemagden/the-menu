import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SearchIcon } from "./icons";

export type Command = { label: string; to: string };

/** ⌘K / Ctrl+K quick navigation. Arrow keys move, Enter opens, Escape closes. */
export function CommandPalette({
  commands,
  open,
  onClose,
}: {
  commands: Command[];
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return commands.filter((c) => c.label.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (!open) return null;

  function close() {
    setQuery("");
    setActive(0);
    onClose();
  }

  function go(command: Command | undefined) {
    if (!command) return;
    close();
    navigate(command.to);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-scrim px-4 pt-[15vh]"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        aria-label="Command palette"
        aria-modal="true"
        className="w-full max-w-130 overflow-hidden rounded-xl bg-surface shadow-lg"
        role="dialog"
      >
        <label className="flex items-center gap-3 border-b border-line px-4 text-subtle">
          <SearchIcon />
          <span className="sr-only">Go to</span>
          <input
            aria-activedescendant={
              results[active] ? `${listId}-${active}` : undefined
            }
            aria-controls={listId}
            className="h-13 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-subtle"
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") close();
              else if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (event.key === "Enter") go(results[active]);
            }}
            placeholder="Go to…"
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            value={query}
          />
        </label>
        <ul
          className="m-0 max-h-80 list-none overflow-y-auto p-2"
          id={listId}
          role="listbox"
        >
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted">
              Nothing matches “{query}”.
            </li>
          ) : (
            results.map((command, i) => (
              <li
                aria-selected={i === active}
                className={`flex min-h-11 cursor-pointer items-center rounded-md px-3 text-[15px] font-semibold ${
                  i === active ? "bg-accent-soft text-accent-text" : ""
                }`}
                id={`${listId}-${i}`}
                key={command.to}
                onClick={() => go(command)}
                onMouseEnter={() => setActive(i)}
                role="option"
              >
                {command.label}
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
