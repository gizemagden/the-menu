import { useState, type FormEvent } from "react";
import type { MenuItemInput } from "../api";
import type { MenuItem } from "../types";
import { ErrorBanner } from "./ErrorBanner";
import { Field } from "./Field";
import { CloseIcon } from "./icons";
import { Spinner } from "./Spinner";

type Props = {
  /** The item being edited, or null when adding a new one. */
  item: MenuItem | null;
  categories: string[];
  busy: boolean;
  error: string | null;
  onSubmit: (input: MenuItemInput) => void;
  onClose: () => void;
};

export function ItemEditor({
  item,
  categories,
  busy,
  error,
  onSubmit,
  onClose,
}: Props) {
  const [form, setForm] = useState<MenuItemInput>({
    name: item?.name ?? "",
    description: item?.description ?? "",
    type: item?.type ?? "",
    price: item?.price ?? "",
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit(form);
  }

  return (
    <div
      className="fixed inset-0 z-20 flex justify-end bg-scrim"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div
        aria-labelledby="item-editor-title"
        aria-modal="true"
        className="flex h-full w-full max-w-md flex-col rounded-l-xl bg-surface shadow-lg"
        role="dialog"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
          <h2
            className="font-display text-xl font-bold"
            id="item-editor-title"
          >
            {item ? "Edit item" : "Add item"}
          </h2>
          <button
            aria-label="Close"
            className="btn-icon"
            onClick={onClose}
            type="button"
          >
            <CloseIcon />
          </button>
        </div>

        <form
          className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5"
          onSubmit={submit}
        >
          <ErrorBanner message={error} />

          <Field label="Name" required>
            <input
              autoFocus
              className="input"
              minLength={3}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              required
              value={form.name}
            />
          </Field>
          <Field
            hint="Shown under the name on your menu. At least 6 characters."
            label="Description"
            required
          >
            <textarea
              className="input min-h-28 resize-y py-3 leading-normal"
              minLength={6}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              required
              value={form.description}
            />
          </Field>
          <Field label="Category" required>
            <input
              className="input"
              list="item-categories"
              onChange={(event) =>
                setForm({ ...form, type: event.target.value })
              }
              placeholder="Starters, Mains, Desserts"
              required
              value={form.type}
            />
          </Field>
          <datalist id="item-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <Field label="Price" required>
            <input
              className="input tabular-nums"
              inputMode="decimal"
              onChange={(event) =>
                setForm({ ...form, price: event.target.value })
              }
              placeholder="12.50"
              required
              value={form.price}
            />
          </Field>

          <div className="mt-auto flex gap-2 pt-2">
            <button
              aria-busy={busy}
              className="btn"
              disabled={busy}
              type="submit"
            >
              {busy ? <Spinner /> : null}
              {busy ? "Saving…" : item ? "Save changes" : "Add item"}
            </button>
            <button className="btn-secondary" onClick={onClose} type="button">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
