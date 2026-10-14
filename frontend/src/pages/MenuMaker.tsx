import { useEffect, useState, type FormEvent } from "react";
import { menuApi, type MenuItemInput } from "../api";
import { ErrorBanner } from "../components/ErrorBanner";
import type { MenuItem } from "../types";

const emptyForm: MenuItemInput = {
  name: "",
  description: "",
  type: "",
  price: "",
};

export default function MenuMaker() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [form, setForm] = useState<MenuItemInput>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const list = await menuApi.list();
    setItems(list);
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const list = await menuApi.list();
        if (!cancelled) setItems(list);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load menu items.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  function startEdit(item: MenuItem) {
    setEditingId(item._id);
    setForm({
      name: item.name,
      description: item.description,
      type: item.type,
      price: item.price,
    });
    setNotice(null);
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      if (editingId) {
        await menuApi.update(editingId, form);
        setNotice("item updated.");
      } else {
        await menuApi.create(form);
        setNotice("Item added to the menu.");
      }
      resetForm();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the Item.");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(id: string) {
    const confirmed = window.confirm("Remove this item from the menu?");
    if (!confirmed) return;

    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await menuApi.remove(id);
      if (editingId === id) resetForm();
      setNotice("item removed.");
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete the item.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-6 py-10 lg:grid-cols-[360px_1fr]">
      <section className="h-fit rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-stone-900">
          {editingId ? "Edit item" : "Add a item"}
        </h1>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <ErrorBanner message={error} />
          {notice ? (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {notice}
            </p>
          ) : null}

          <label className="block text-sm font-medium text-stone-700">
            Name
            <input
              className="input mt-1"
              minLength={3}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              required
              value={form.name}
            />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            Description
            <textarea
              className="input mt-1 min-h-24"
              minLength={6}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              required
              value={form.description}
            />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            Type
            <input
              className="input mt-1"
              onChange={(event) =>
                setForm({ ...form, type: event.target.value })
              }
              placeholder="starter, main, dessert"
              required
              value={form.type}
            />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            Price
            <input
              className="input mt-1"
              onChange={(event) =>
                setForm({ ...form, price: event.target.value })
              }
              placeholder="12.50"
              required
              value={form.price}
            />
          </label>
          <div className="flex gap-2">
            <button className="btn" disabled={busy} type="submit">
              {busy
                ? "Saving…"
                : editingId
                  ? "Save changes"
                  : "Add to menu"}
            </button>
            {editingId ? (
              <button
                className="btn-secondary"
                onClick={resetForm}
                type="button"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-stone-900">Live menu</h2>
          <p className="text-sm text-stone-500">
            {loading ? "Loading…" : `${items.length} itemes`}
          </p>
        </div>

        <ul className="mt-6 divide-y divide-stone-100 rounded-xl border border-stone-200">
          {loading ? (
            <li className="px-4 py-8 text-sm text-stone-500">Loading items…</li>
          ) : items.length === 0 ? (
            <li className="px-4 py-8 text-sm text-stone-500">
              Nothing on the menu yet. Add a item to see it here.
            </li>
          ) : (
            items.map((item) => (
              <li
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between"
                key={item._id}
              >
                <div>
                  <p className="font-medium capitalize">{item.name}</p>
                  <p className="text-sm text-stone-600">{item.description}</p>
                  <p className="mt-1 text-xs uppercase tracking-wide text-stone-500">
                    {item.type} · {item.price}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    className="btn-secondary"
                    onClick={() => startEdit(item)}
                    type="button"
                  >
                    Edit
                  </button>
                  <button
                    className="btn-danger"
                    disabled={busy}
                    onClick={() => void onDelete(item._id)}
                    type="button"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      </section>
    </main>
  );
}
