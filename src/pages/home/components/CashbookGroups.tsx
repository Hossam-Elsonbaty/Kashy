import { useEffect, useState, type FormEvent } from "react";
import { useDispatch } from "react-redux";
import axios from "axios";
import instance from "../../../instance";
import type { AppDispatch } from "../../../store/Store";
import { cashbooksAction } from "../../../store/slices/cashbooksSlice";
import type { Item } from "../Home";
import Book from "./cashbook/Book";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../../components/ui/dialog";

interface Group { id: string; name: string }
const field = "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm";
const button = "rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50";

function errorMessage(error: unknown) {
  if (axios.isAxiosError(error) && Array.isArray(error.response?.data))
    return error.response.data.join(" ");
  return "Could not complete the request. Refresh to see the latest changes before trying again.";
}

export default function CashbookGroups({ books, searching }: { books: Item[]; searching: boolean }) {
  const dispatch = useDispatch<AppDispatch>();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [reload, setReload] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [manage, setManage] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [deleting, setDeleting] = useState<Group | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    instance.get<Group[]>("/api/CashbookGroup", { signal: controller.signal, skipGlobalLoader: true })
      .then(({ data }) => { setGroups(data); setLoaded(true); setLoadError(""); })
      .catch(() => { if (!controller.signal.aborted) setLoadError("Could not load your groups."); });
    return () => controller.abort();
  }, [reload]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true); setError("");
    try {
      const { data } = editing
        ? await instance.put<Group>(`/api/CashbookGroup/${editing}`, { name: name.trim() }, { skipGlobalLoader: true })
        : await instance.post<Group>("/api/CashbookGroup", { name: name.trim() }, { skipGlobalLoader: true });
      setGroups(current => [...current.filter(g => g.id !== data.id), data].sort((a, b) => a.name.localeCompare(b.name)));
      setName(""); setEditing(null);
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  async function assign(book: Item, groupId: string) {
    setBusy(true); setError("");
    try {
      await instance.put(`/api/CashbookGroup/cashbooks/${book.id}`, { groupId: groupId || null }, { skipGlobalLoader: true });
      await dispatch(cashbooksAction({ skipGlobalLoader: true })).unwrap();
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!deleting || busy) return;
    setBusy(true); setError("");
    try {
      await instance.delete(`/api/CashbookGroup/${deleting.id}`, { skipGlobalLoader: true });
      setGroups(current => current.filter(g => g.id !== deleting.id));
      if (editing === deleting.id) { setEditing(null); setName(""); }
      setDeleting(null);
      await dispatch(cashbooksAction({ skipGlobalLoader: true })).unwrap();
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  function renderBook(book: Item) {
    return <div key={book.id}>
      <Book item={book} />
      {loaded && groups.length > 0 && <label className="mx-6 mb-3 flex items-center gap-2 text-xs text-gray-500">
        Group
        <select aria-label={`Group for ${book.name}`} className={`${field} min-w-0 max-w-full`} value={book.groupId ?? ""} disabled={busy} onChange={event => void assign(book, event.target.value)}>
          <option value="">Ungrouped</option>
          {groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
        </select>
      </label>}
    </div>;
  }

  const knownGroups = new Set(groups.map(g => g.id));
  const ungrouped = books.filter(book => !book.groupId || !knownGroups.has(book.groupId));
  return <section aria-label="Cashbook groups">
    <div className="flex items-center justify-between px-4 py-2">
      <p className="text-xs text-gray-500">Organize your cashbooks with optional groups</p>
      <button type="button" className={button} disabled={!loaded} onClick={() => { setManage(value => !value); setError(""); }}>{manage ? "Close groups" : "Manage groups"}</button>
    </div>
    {!loaded && !loadError && <p role="status" className="px-4 text-sm text-gray-500">Loading groups…</p>}
    {loadError && <p role="alert" className="px-4 text-sm text-red-700">{loadError} <button type="button" className="underline" onClick={() => setReload(value => value + 1)}>Retry</button></p>}
    {error && <p role="alert" className="px-4 py-2 text-sm text-red-700">{error}</p>}
    {manage && <div className="mx-4 mb-4 rounded-xl border p-4">
      <form onSubmit={event => void save(event)} className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">{editing ? "Rename group" : "New group name"}
          <input autoFocus required maxLength={100} value={name} disabled={busy} onChange={event => setName(event.target.value)} className={field} />
        </label>
        <button className={button} disabled={busy || !name.trim()}>{editing ? "Save name" : "Create group"}</button>
        {editing && <button type="button" disabled={busy} className={button} onClick={() => { setEditing(null); setName(""); }}>Cancel</button>}
      </form>
      {groups.length === 0 && <p className="mt-3 text-sm text-gray-500">Create a group, then use the selector below a cashbook to move it.</p>}
      <ul className="mt-3 divide-y">{groups.map(group => <li key={group.id} className="flex items-center gap-2 py-2 text-sm">
        <span dir="auto" className="min-w-0 flex-1 break-words">{group.name}</span>
        <button type="button" className={button} disabled={busy} aria-label={`Rename ${group.name}`} onClick={() => { setEditing(group.id); setName(group.name); }}>Rename</button>
        <button type="button" className={`${button} text-red-700`} disabled={busy} aria-label={`Delete ${group.name}`} onClick={() => setDeleting(group)}>Delete</button>
      </li>)}</ul>
    </div>}
    {!loaded || groups.length === 0 ? books.map(renderBook) : <>
      {groups.map(group => {
        const members = books.filter(book => book.groupId === group.id);
        if (searching && members.length === 0) return null;
        return <section key={group.id} aria-label={group.name} className="mb-3">
          <h2 dir="auto" className="px-4 py-2 text-sm font-semibold break-words">{group.name} ({members.length})</h2>
          {members.length ? members.map(renderBook) : <p className="px-4 pb-2 text-sm text-gray-500">No cashbooks in this group yet.</p>}
        </section>;
      })}
      {ungrouped.length > 0 && <section aria-label="Ungrouped cashbooks"><h2 className="px-4 py-2 text-sm font-semibold">Ungrouped ({ungrouped.length})</h2>{ungrouped.map(renderBook)}</section>}
    </>}
    <Dialog open={!!deleting} onOpenChange={open => { if (!open && !busy) setDeleting(null); }}>
      <DialogContent><DialogHeader><DialogTitle>Delete group “{deleting?.name}”?</DialogTitle></DialogHeader>
        <p className="text-sm text-gray-600">Its cashbooks will become ungrouped. All cashbooks and transactions will be kept.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2"><button className={button} disabled={busy} onClick={() => setDeleting(null)}>Cancel</button><button className={`${button} text-red-700`} disabled={busy} onClick={() => void remove()}>Delete group</button></div>
      </DialogContent>
    </Dialog>
  </section>;
}
