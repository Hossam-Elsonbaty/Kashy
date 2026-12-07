import { useEffect, useId, useState, type FormEvent } from "react";
import { useDispatch } from "react-redux";
import axios from "axios";
import instance from "../../../instance";
import type { AppDispatch } from "../../../store/Store";
import { cashbooksAction } from "../../../store/slices/cashbooksSlice";
import type { Item } from "../Home";
import Book from "./cashbook/Book";
import CashbookActions from "./cashbook/CashbookActions";
import { ChevronDown, ChevronRight } from "lucide-react";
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
  const reservedNameErrorId = useId();
  const isReservedName = name.trim().toLowerCase() === "all";
  const [deleting, setDeleting] = useState<Group | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  useEffect(() => {
    const controller = new AbortController();
    instance.get<Group[]>("/api/CashbookGroup", { signal: controller.signal, skipGlobalLoader: true })
      .then(({ data }) => { setGroups(data); setLoaded(true); setLoadError(""); })
      .catch(() => { if (!controller.signal.aborted) setLoadError("Could not load your groups."); });
    return () => controller.abort();
  }, [reload]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || isReservedName || busy) return;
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
    if (busy) return;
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
    return <Book key={book.id} item={book} actions={<CashbookActions book={book} groups={groups} groupsLoaded={loaded} disabled={busy} onAssign={assign} />} />;
  }

  function renderGroup(id: string, label: string, members: Item[]) {
    const isCollapsed = collapsed.has(id);
    return <section key={id} aria-label={`${label} cashbooks`} className="mb-3">
      <h2><button type="button" aria-expanded={!isCollapsed} aria-controls={`cashbook-group-${id}`}
        className="flex w-full items-center gap-2 rounded-lg px-4 py-2 text-left text-sm font-semibold hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-amber-500"
        onClick={() => setCollapsed(current => {
          const next = new Set(current);
          if (next.has(id)) next.delete(id); else next.add(id);
          return next;
        })}>
        {isCollapsed ? <ChevronRight size={16} className="shrink-0" /> : <ChevronDown size={16} className="shrink-0" />}
        <span dir="auto" className="min-w-0 break-words">{label}</span><span className="text-gray-500">({members.length})</span>
      </button></h2>
      <div id={`cashbook-group-${id}`} hidden={isCollapsed}>
        {members.length ? members.map(renderBook) : <p className="px-4 pb-2 text-sm text-gray-500">No cashbooks in this group yet.</p>}
      </div>
    </section>;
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
          <input autoFocus required maxLength={100} value={name} disabled={busy} aria-invalid={isReservedName} aria-describedby={isReservedName ? reservedNameErrorId : undefined} onChange={event => setName(event.target.value)} className={field} />
          {isReservedName && <span id={reservedNameErrorId} role="alert" className="text-sm text-red-700">This name is reserved. Choose another group name.</span>}
        </label>
        <button className={button} disabled={busy || !name.trim() || isReservedName}>{editing ? "Save name" : "Create group"}</button>
        {editing && <button type="button" disabled={busy} className={button} onClick={() => { setEditing(null); setName(""); }}>Cancel</button>}
      </form>
      {groups.length === 0 && <p className="mt-3 text-sm text-gray-500">Create a group, then use a cashbook’s three-dot menu to move it.</p>}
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
        return renderGroup(group.id, group.name, members);
      })}
      {ungrouped.length > 0 && renderGroup("ungrouped", "All", ungrouped)}
    </>}
    <Dialog open={!!deleting} onOpenChange={open => { if (!open && !busy) setDeleting(null); }}>
      <DialogContent><DialogHeader><DialogTitle>Delete group “{deleting?.name}”?</DialogTitle></DialogHeader>
        <p className="text-sm text-gray-600">Its cashbooks will move to All. All cashbooks and transactions will be kept.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2"><button className={button} disabled={busy} onClick={() => setDeleting(null)}>Cancel</button><button className={`${button} text-red-700`} disabled={busy} onClick={() => void remove()}>Delete group</button></div>
      </DialogContent>
    </Dialog>
  </section>;
}
