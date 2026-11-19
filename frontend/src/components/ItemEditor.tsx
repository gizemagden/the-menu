import { useState, type FormEvent } from "react";
import type { MenuItemInput } from "../api";
import type { MenuItem } from "../types";
import { Alert } from "./Alert";
import { ConfirmDialog } from "./ConfirmDialog";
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
  /** The server answered 409: the item clashes with an existing one. */
  conflict?: boolean;
  onSubmit: (input: MenuItemInput) => void;
  onClose: () => void;
};

type Errors = Partial<Record<keyof MenuItemInput, string>>;

export function validate(form: MenuItemInput): Errors {
  const errors: Errors = {};
  if (form.name.trim().length < 3) {
    errors.name = "Name needs at least 3 characters.";
  }
  if (form.description.trim().length < 6) {
    errors.description = "Description needs at least 6 characters.";
  }
  if (!form.type.trim()) {
    errors.type = "Choose or type a category.";
  }
  const price = form.price.trim();
  if (!price) {
    errors.price = "Enter a price.";
  } else if (!Number.isFinite(Number(price)) || Number(price) < 0) {
    errors.price = "Price must be a number, like 12.50.";
  }
  return errors;
}

export function ItemEditor({
  item,
  categories,
  busy,
  error,
  conflict = false,
  onSubmit,
  onClose,
}: Props) {
  const initial: MenuItemInput = {
    name: item?.name ?? "",
    description: item?.description ?? "",
    type: item?.type ?? "",
    price: item?.price ?? "",
  };
  const [form, setForm] = useState<MenuItemInput>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [askDiscard, setAskDiscard] = useState(false);

  const dirty = (Object.keys(initial) as (keyof MenuItemInput)[]).some(
    (key) => form[key] !== initial[key],
  );

  function requestClose() {
    if (dirty && !busy) setAskDiscard(true);
    else onClose();
  }

  function change(key: keyof MenuItemInput, value: string) {
    setForm({ ...form, [key]: value });
    if (errors[key]) setErrors({ ...errors, [key]: undefined });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSubmit({
      name: form.name.trim(),
      description: form.description.trim(),
      type: form.type.trim(),
      price: form.price.trim(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-20 flex justify-end bg-scrim"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !askDiscard) requestClose();
      }}
    >
      <div
        aria-labelledby="item-editor-title"
        aria-modal="true"
        className="flex h-full w-full flex-col bg-surface shadow-lg sm:max-w-md sm:rounded-l-xl"
        role="dialog"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <h2
              className="truncate font-display text-xl font-bold"
              id="item-editor-title"
            >
              {item ? "Edit item" : "Add item"}
            </h2>
            {dirty ? (
              <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning">
                Unsaved
              </span>
            ) : null}
          </div>
          <button
            aria-label="Close"
            className="btn-icon"
            onClick={requestClose}
            type="button"
          >
            <CloseIcon />
          </button>
        </div>

        <form
          className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5"
          noValidate
          onSubmit={submit}
        >
          {conflict ? (
            <Alert title="This clashes with another item" tone="warning">
              {error ??
                "An item with these details already exists. Change the name or category, or edit the existing item."}
            </Alert>
          ) : (
            <ErrorBanner message={error} />
          )}

          <Field error={errors.name} label="Name" required>
            <input
              autoFocus
              className="input"
              onChange={(event) => change("name", event.target.value)}
              value={form.name}
            />
          </Field>
          <Field
            error={errors.description}
            hint="Shown under the name on your menu. At least 6 characters."
            label="Description"
            required
          >
            <textarea
              className="input min-h-28 resize-y py-3 leading-normal"
              onChange={(event) => change("description", event.target.value)}
              value={form.description}
            />
          </Field>
          <Field error={errors.type} label="Category" required>
            <input
              className="input"
              list="item-categories"
              onChange={(event) => change("type", event.target.value)}
              placeholder="Starters, Mains, Desserts"
              value={form.type}
            />
          </Field>
          <datalist id="item-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <Field error={errors.price} label="Price" required>
            <input
              className="input tabular-nums"
              inputMode="decimal"
              onChange={(event) => change("price", event.target.value)}
              placeholder="12.50"
              value={form.price}
            />
          </Field>

          <div className="sticky bottom-0 mt-auto flex gap-2 bg-surface pt-2">
            <button
              aria-busy={busy}
              className="btn"
              disabled={busy}
              type="submit"
            >
              {busy ? <Spinner /> : null}
              {busy ? "Saving…" : item ? "Save changes" : "Add item"}
            </button>
            <button
              className="btn-secondary"
              disabled={busy}
              onClick={requestClose}
              type="button"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      {askDiscard ? (
        <ConfirmDialog
          cancelLabel="Keep editing"
          confirmLabel="Discard changes"
          onCancel={() => setAskDiscard(false)}
          onConfirm={onClose}
          title="Discard your changes?"
        >
          You have unsaved changes to this item. They’ll be lost if you close
          now.
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
