import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiError, menuApi, type MenuItemInput } from "../api";
import { Alert } from "../components/Alert";
import { Badge } from "../components/Badge";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ErrorBanner } from "../components/ErrorBanner";
import { UndoToast } from "../components/UndoToast";
import {
  AlertIcon,
  CloseIcon,
  DocIcon,
  EditIcon,
  GridIcon,
  PlusIcon,
  RowsIcon,
  SearchIcon,
  TrashIcon,
} from "../components/icons";
import { ItemEditor } from "../components/ItemEditor";
import { formatPrice, priceValue } from "../price";
import type { MenuItem } from "../types";

type Sort = "name" | "priceAsc" | "priceDesc";
type View = "grid" | "list";
type Editor = { item: MenuItem | null } | null;

const ALL = "All";
/** How long a delete can be undone before it is sent to the server. */
const UNDO_MS = 6000;

function SelectBox({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <input
      aria-label={label}
      checked={checked}
      className="size-5 flex-none cursor-pointer accent-(--accent)"
      onChange={onChange}
      type="checkbox"
    />
  );
}

function ItemActions({
  item,
  busy,
  onEdit,
  onDelete,
}: {
  item: MenuItem;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <>
      <button
        aria-label={`Edit ${item.name}`}
        className="btn-icon"
        onClick={onEdit}
        type="button"
      >
        <EditIcon />
      </button>
      <button
        aria-label={`Delete ${item.name}`}
        className="btn-icon hover:text-danger"
        disabled={busy}
        onClick={onDelete}
        type="button"
      >
        <TrashIcon />
      </button>
    </>
  );
}

export default function MenuMaker() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [editor, setEditor] = useState<Editor>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);

  // Delete flow: confirm dialog, then a short undo window before the request.
  const [toDelete, setToDelete] = useState<MenuItem[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [undo, setUndo] = useState<{
    removed: MenuItem[];
    message: string;
  } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<MenuItem[]>([]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const [sort, setSort] = useState<Sort>("name");
  const [view, setView] = useState<View>("grid");

  async function refresh() {
    setItems(await menuApi.list());
  }

  /** Send the delete requests for everything still waiting in the undo window. */
  const commitDeletes = useCallback(async () => {
    window.clearTimeout(timer.current);
    const batch = pending.current;
    pending.current = [];
    setUndo(null);
    if (batch.length === 0) return;

    const results = await Promise.allSettled(
      batch.map((item) => menuApi.remove(item._id)),
    );
    const failed = batch.filter((_, i) => results[i].status === "rejected");
    if (failed.length > 0) {
      setError(
        `Could not delete ${failed.length === 1 ? `“${failed[0].name}”` : `${failed.length} items`}. ${failed.length === 1 ? "It was" : "They were"} put back.`,
      );
      setItems((current) => [...current, ...failed]);
    }
  }, []);

  // Leaving the page makes pending deletes final instead of dropping them.
  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current);
      const batch = pending.current;
      pending.current = [];
      for (const item of batch) void menuApi.remove(item._id).catch(() => {});
    };
  }, []);

  async function deleteItems(batch: MenuItem[]) {
    // A new delete makes the previous one final.
    await commitDeletes();
    const ids = new Set(batch.map((item) => item._id));
    pending.current = batch;
    setItems((current) => current.filter((item) => !ids.has(item._id)));
    setSelected(new Set());
    setToDelete(null);
    setError(null);
    setNotice(null);
    setUndo({
      removed: batch,
      message:
        batch.length === 1
          ? `Deleted “${batch[0].name}”`
          : `Deleted ${batch.length} items`,
    });
    timer.current = window.setTimeout(() => void commitDeletes(), UNDO_MS);
  }

  function undoDelete() {
    if (!undo) return;
    window.clearTimeout(timer.current);
    pending.current = [];
    setItems((current) => [...current, ...undo.removed]);
    setUndo(null);
  }

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const list = await menuApi.list();
        if (!cancelled) setItems(list);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Could not load items.",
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

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      counts.set(item.type, (counts.get(item.type) ?? 0) + 1);
    }
    return counts;
  }, [items]);

  const activeCategory =
    category === ALL || categories.has(category) ? category : ALL;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter(
        (item) =>
          (activeCategory === ALL || item.type === activeCategory) &&
          (!q || `${item.name} ${item.description}`.toLowerCase().includes(q)),
      )
      .sort((a, b) =>
        sort === "priceAsc"
          ? priceValue(a.price) - priceValue(b.price)
          : sort === "priceDesc"
            ? priceValue(b.price) - priceValue(a.price)
            : a.name.localeCompare(b.name),
      );
  }, [items, activeCategory, query, sort]);

  function openEditor(item: MenuItem | null) {
    setEditor({ item });
    setError(null);
    setConflict(false);
    setNotice(null);
  }

  async function onSubmit(input: MenuItemInput) {
    setError(null);
    setConflict(false);
    setNotice(null);
    setBusy(true);

    try {
      if (editor?.item) {
        await menuApi.update(editor.item._id, input);
        setNotice("Item updated.");
      } else {
        await menuApi.create(input);
        setNotice("Item added.");
      }
      setEditor(null);
      await refresh();
    } catch (err) {
      setConflict(err instanceof ApiError && err.status === 409);
      setError(err instanceof Error ? err.message : "Could not save the item.");
    } finally {
      setBusy(false);
    }
  }

  const allShownSelected =
    rows.length > 0 && rows.every((item) => selected.has(item._id));
  const selectedItems = items.filter((item) => selected.has(item._id));

  function toggleAllShown() {
    setSelected(allShownSelected ? new Set() : new Set(rows.map((i) => i._id)));
  }

  const hasItems = items.length > 0;
  const showEmpty = !loading && !loadError && !hasItems;
  const showToolbar = loading || hasItems;
  const noResults = hasItems && rows.length === 0;
  const subtitle = hasItems
    ? `${items.length} ${items.length === 1 ? "item" : "items"} in ${categories.size} ${categories.size === 1 ? "category" : "categories"}`
    : loadError
      ? "Something went wrong"
      : "Nothing here yet";

  const tabs = [
    { name: ALL, count: items.length },
    ...[...categories].map(([name, count]) => ({ name, count })),
  ];

  const actionsFor = (item: MenuItem) => (
    <ItemActions
      busy={busy}
      item={item}
      onDelete={() => setToDelete([item])}
      onEdit={() => openEditor(item)}
    />
  );

  return (
    <main className="mx-auto flex w-full max-w-295 flex-col gap-5.5 px-4 py-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="font-display text-4xl leading-[1.08] font-extrabold tracking-[-0.025em] md:text-[40px]">
            Items
          </h1>
          {loading ? (
            <span
              aria-hidden="true"
              className="block h-4.5 w-50 rounded-md bg-surface-2"
            />
          ) : (
            <p className="text-muted">{subtitle}</p>
          )}
        </div>
        <button
          className="btn w-auto"
          onClick={() => openEditor(null)}
          type="button"
        >
          <PlusIcon />
          Add item
        </button>
      </div>

      {notice ? <Alert title={notice} tone="success" /> : null}
      {!editor ? <ErrorBanner message={error} /> : null}

      {showToolbar ? (
        <div className={`flex flex-col gap-3.5 ${loading ? "opacity-55" : ""}`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex h-11 min-w-65 flex-[1_1_260px] items-center gap-2.5 rounded-md border border-line-strong bg-surface px-3.5 text-subtle focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-soft)]">
              <SearchIcon />
              <span className="sr-only">Search items</span>
              <input
                className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-subtle"
                disabled={loading}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search items"
                type="search"
                value={query}
              />
            </label>
            <label className="flex h-11 items-center gap-2 rounded-md border border-line-strong bg-surface pr-1.5 pl-3.5 text-sm font-semibold text-muted">
              Sort
              <select
                className="h-10 cursor-pointer bg-transparent text-sm font-semibold text-ink outline-none"
                disabled={loading}
                onChange={(event) => setSort(event.target.value as Sort)}
                value={sort}
              >
                <option value="name">Name A–Z</option>
                <option value="priceAsc">Price, low to high</option>
                <option value="priceDesc">Price, high to low</option>
              </select>
            </label>
            <div
              aria-label="View"
              className="inline-flex rounded-xl border border-line bg-surface-2 p-0.75"
              role="group"
            >
              {(
                [
                  ["grid", "Grid", <GridIcon key="g" />],
                  ["list", "List", <RowsIcon key="l" />],
                ] as const
              ).map(([value, label, icon]) => (
                <button
                  aria-pressed={view === value}
                  className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm px-3 text-sm font-semibold ${
                    view === value
                      ? "bg-surface text-ink shadow-sm"
                      : "text-muted"
                  }`}
                  key={value}
                  onClick={() => setView(value)}
                  type="button"
                >
                  {icon}
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div
            aria-label="Categories"
            className="flex gap-1 overflow-x-auto border-b border-line"
            role="tablist"
          >
            {loading
              ? [ALL, "Category", "Category"].map((name, i) => (
                  <span
                    className={`-mb-px inline-flex h-11 items-center gap-2 border-b-2 px-3.5 text-[15px] font-semibold ${
                      i === 0
                        ? "border-accent text-ink"
                        : "border-transparent text-muted"
                    }`}
                    key={i}
                  >
                    {name}
                  </span>
                ))
              : tabs.map((tab) => {
                  const on = tab.name === activeCategory;
                  return (
                    <button
                      aria-selected={on}
                      className={`-mb-px inline-flex h-11 cursor-pointer items-center gap-2 border-b-2 px-3.5 text-[15px] font-semibold whitespace-nowrap ${
                        on
                          ? "border-accent text-ink"
                          : "border-transparent text-muted"
                      }`}
                      key={tab.name}
                      onClick={() => setCategory(tab.name)}
                      role="tab"
                      type="button"
                    >
                      {tab.name}
                      <span
                        className={`rounded-full px-1.75 py-0.75 text-xs ${
                          on
                            ? "bg-accent-soft text-accent-text"
                            : "bg-surface-2 text-muted"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
          </div>
        </div>
      ) : null}

      {loading ? (
        <div
          aria-label="Loading items"
          className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4"
          role="status"
        >
          {[62, 48, 70, 55, 66, 44].map((w, i) => (
            <div
              aria-hidden="true"
              className="flex h-49 flex-col gap-3 rounded-2xl border border-line bg-surface p-4.5 shadow-sm"
              key={i}
            >
              <div className="flex justify-between">
                <span className="animate-tm-pulse h-5.5 w-18 rounded-full bg-surface-2" />
                <span className="animate-tm-pulse h-5.5 w-16 rounded-md bg-surface-2" />
              </div>
              <span
                className="animate-tm-pulse h-5 rounded-md bg-surface-2"
                style={{ width: `${w}%` }}
              />
              <span className="animate-tm-pulse h-3 w-full rounded-md bg-surface-2" />
              <span className="animate-tm-pulse h-3 w-[84%] rounded-md bg-surface-2" />
            </div>
          ))}
        </div>
      ) : null}

      {loadError ? (
        <div
          className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-6 py-14 text-center"
          role="alert"
        >
          <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
            <AlertIcon />
          </span>
          <h2 className="font-display text-[22px] leading-tight font-bold">
            We couldn’t load your items
          </h2>
          <p className="max-w-90 text-[15px] text-muted">
            Nothing’s lost. This is usually a connection blip. Try again in a
            moment.
          </p>
          <p className="text-xs text-subtle">{loadError}</p>
          <button
            className="btn w-auto"
            onClick={() => window.location.reload()}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : null}

      {showEmpty ? (
        <div className="flex flex-col items-center gap-3.5 rounded-[20px] border-[1.5px] border-dashed border-line-strong bg-surface px-6 py-14 text-center">
          <span className="inline-flex size-16 items-center justify-center rounded-[18px] bg-accent-soft text-accent-text">
            <DocIcon />
          </span>
          <h2 className="font-display text-[26px] leading-tight font-extrabold tracking-[-0.015em]">
            Your menu is empty
          </h2>
          <p className="max-w-105 text-base text-muted">
            Add your first item. A name and a price is all you need. You can add
            details later.
          </p>
          <button
            className="btn mt-1.5 w-auto"
            onClick={() => openEditor(null)}
            type="button"
          >
            <PlusIcon />
            Add your first item
          </button>
        </div>
      ) : null}

      {noResults ? (
        <div className="flex flex-col items-center gap-2.5 rounded-2xl bg-surface-2 px-6 py-12 text-center">
          <span className="inline-flex size-13 items-center justify-center rounded-full bg-surface text-muted">
            <SearchIcon />
          </span>
          <h2 className="font-display text-xl font-bold">
            No items match “{query}”
          </h2>
          <p className="text-[15px] text-muted">
            Try a shorter word, or check another category.
          </p>
          <button
            className="btn-secondary mt-1"
            onClick={() => {
              setQuery("");
              setCategory(ALL);
            }}
            type="button"
          >
            Clear search
          </button>
        </div>
      ) : null}

      {selected.size > 0 ? (
        <div
          className="sticky top-2 z-10 flex flex-wrap items-center gap-3 rounded-lg bg-inverse px-4 py-2 text-on-inverse shadow-md"
          role="region"
          aria-label="Bulk actions"
        >
          <p className="flex-1 text-[15px] font-semibold">
            {selected.size} selected
          </p>
          <button
            className="inline-flex min-h-11 cursor-pointer items-center rounded-md px-3 text-[15px] font-semibold underline underline-offset-2"
            onClick={toggleAllShown}
            type="button"
          >
            {allShownSelected ? "Deselect all" : `Select all ${rows.length}`}
          </button>
          <button
            className="btn-danger"
            disabled={busy}
            onClick={() => setToDelete(selectedItems)}
            type="button"
          >
            <TrashIcon />
            Delete
          </button>
          <button
            aria-label="Clear selection"
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md hover:opacity-80"
            onClick={() => setSelected(new Set())}
            type="button"
          >
            <CloseIcon />
          </button>
        </div>
      ) : null}

      {rows.length > 0 && view === "grid" ? (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4 p-0">
          {rows.map((item) => (
            <li
              className={`flex min-w-0 flex-col gap-2.5 rounded-lg border bg-surface p-4.5 shadow-sm ${
                selected.has(item._id)
                  ? "border-accent bg-accent-soft"
                  : "border-line"
              }`}
              key={item._id}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-2.5">
                  <SelectBox
                    checked={selected.has(item._id)}
                    label={`Select ${item.name}`}
                    onChange={() => toggle(item._id)}
                  />
                  <Badge>{item.type}</Badge>
                </span>
                <span className="font-display text-xl leading-none font-bold whitespace-nowrap tabular-nums">
                  {formatPrice(item.price)}
                </span>
              </div>
              <h3
                className="line-clamp-2 font-display text-h3 font-bold [overflow-wrap:anywhere]"
                title={item.name}
              >
                {item.name}
              </h3>
              <p className="line-clamp-3 flex-1 text-sm text-muted">
                {item.description}
              </p>
              <div className="flex justify-end gap-0.5 border-t border-line pt-1.5">
                {actionsFor(item)}
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {rows.length > 0 && view === "list" ? (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm">
          <table className="w-full min-w-160 border-collapse text-[15px]">
            <thead>
              <tr className="bg-surface-2 text-left text-xs font-semibold text-muted">
                <th className="w-12 py-3 pl-5" scope="col">
                  <SelectBox
                    checked={allShownSelected}
                    label="Select all shown items"
                    onChange={toggleAllShown}
                  />
                </th>
                <th className="py-3 pr-4" scope="col">
                  Name
                </th>
                <th className="w-37.5 px-4 py-3" scope="col">
                  Category
                </th>
                <th className="w-30 px-4 py-3 text-right" scope="col">
                  Price
                </th>
                <th className="w-28 px-4 py-3" scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr
                  className={`border-t border-line ${selected.has(item._id) ? "bg-accent-soft" : ""}`}
                  key={item._id}
                >
                  <td className="py-3.5 pl-5 align-top">
                    <SelectBox
                      checked={selected.has(item._id)}
                      label={`Select ${item.name}`}
                      onChange={() => toggle(item._id)}
                    />
                  </td>
                  <td className="py-3.5 pr-4 align-top">
                    <div className="flex max-w-155 flex-col gap-0.5">
                      <span className="line-clamp-2 font-semibold wrap-anywhere">
                        {item.name}
                      </span>
                      <span className="line-clamp-1 text-[13.5px] text-muted">
                        {item.description}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <Badge>{item.type}</Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right align-top font-display font-bold whitespace-nowrap tabular-nums">
                    {formatPrice(item.price)}
                  </td>
                  <td className="py-1 pr-3 align-middle">
                    <div className="flex justify-end">{actionsFor(item)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {rows.length > 0 ? (
        <p className="text-[13.5px] text-subtle">
          Showing {rows.length} of {items.length}{" "}
          {items.length === 1 ? "item" : "items"}
        </p>
      ) : null}

      {editor ? (
        <ItemEditor
          busy={busy}
          categories={[...categories.keys()]}
          conflict={conflict}
          error={error}
          item={editor.item}
          key={editor.item?._id ?? "new"}
          onClose={() => {
            setEditor(null);
            setError(null);
          }}
          onSubmit={(input) => void onSubmit(input)}
        />
      ) : null}

      {toDelete ? (
        <ConfirmDialog
          confirmLabel={
            toDelete.length === 1 ? "Delete item" : `Delete ${toDelete.length} items`
          }
          onCancel={() => setToDelete(null)}
          onConfirm={() => void deleteItems(toDelete)}
          title={
            toDelete.length === 1
              ? `Delete “${toDelete[0].name}”?`
              : `Delete ${toDelete.length} items?`
          }
        >
          {toDelete.length === 1
            ? "It will be removed from your menu."
            : "They will be removed from your menu."}{" "}
          You’ll have a few seconds to undo.
        </ConfirmDialog>
      ) : null}

      {undo ? (
        <UndoToast
          message={undo.message}
          onDismiss={() => void commitDeletes()}
          onUndo={undoDelete}
        />
      ) : null}
    </main>
  );
}
