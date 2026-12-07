import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useDispatch } from "react-redux";
import { MoreVertical, Pencil, FolderInput, Trash2, Check } from "lucide-react";
import axios from "axios";
import instance from "../../../../instance";
import type { AppDispatch } from "../../../../store/Store";
import { cashbooksAction } from "../../../../store/slices/cashbooksSlice";
import type { Item } from "../../Home";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../components/ui/dialog";

const field = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm";
const button = "rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50";
const menuItem = "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-gray-100 focus:bg-gray-100 focus:outline-none disabled:opacity-50";

export default function CashbookActions({ book, groups, groupsLoaded, disabled, onAssign }: {
  book: Item;
  groups: { id: string; name: string }[];
  groupsLoaded: boolean;
  disabled: boolean;
  onAssign: (book: Item, groupId: string) => Promise<void>;
}) {
  const dispatch = useDispatch<AppDispatch>();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState(false);
  const [moving, setMoving] = useState(false);
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!menu) return;
    root.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setMenu(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [menu, moving]);

  function closeMenu() { setMenu(false); trigger.current?.focus(); }
  function openDialog(value: "edit" | "delete") {
    closeMenu(); setError(""); setName(book.name); setDescription(book.description ?? ""); setDialog(value);
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy || (dialog === "edit" && !name.trim())) return;
    setBusy(true); setError("");
    try {
      if (dialog === "edit") {
        await instance.put(`/api/Cashbook/${book.id}`, { id: book.id, name: name.trim(), description: description.trim() }, { skipGlobalLoader: true });
      } else {
        await instance.delete(`/api/Cashbook/${book.id}?deleteRelated=true`, { skipGlobalLoader: true });
      }
      await dispatch(cashbooksAction({ skipGlobalLoader: true })).unwrap();
      setDialog(null);
    } catch (failure) {
      setError(axios.isAxiosError(failure) && Array.isArray(failure.response?.data)
        ? failure.response.data.join(" ")
        : "Could not complete the request. Refresh to see the latest changes before trying again.");
    } finally { setBusy(false); }
  }

  return <>
    <div ref={root} className="relative shrink-0" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false);
    }}>
      <button ref={trigger} type="button" aria-label={`Actions for ${book.name}`} aria-haspopup="menu" aria-expanded={menu} aria-controls={menu ? id : undefined}
        disabled={disabled || busy} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-amber-500 disabled:opacity-50"
        onClick={() => { setMoving(false); setMenu(value => !value); }}
        onKeyDown={event => { if (event.key === "ArrowDown") { event.preventDefault(); setMoving(false); setMenu(true); } }}>
        <MoreVertical size={20} />
      </button>
      {menu && <div id={id} role="menu" aria-label={`Actions for ${book.name}`} className="absolute right-0 top-full z-30 mt-1 max-h-72 w-60 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-lg"
        onKeyDown={event => {
          if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeMenu(); }
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)'));
            const current = items.indexOf(document.activeElement as HTMLButtonElement);
            const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (current + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
            items[next]?.focus();
          }
        }}>
        {moving ? <>
          <button type="button" role="menuitem" className={menuItem} onClick={() => setMoving(false)}>← Back</button>
          <p className="px-3 py-2 text-xs font-medium text-gray-500">Move to group</p>
          {[{ id: "", name: "Ungrouped" }, ...groups].map(group => <button key={group.id} type="button" role="menuitem" className={menuItem}
            disabled={(book.groupId ?? "") === group.id} onClick={() => { closeMenu(); void onAssign(book, group.id); }}>
            <span dir="auto" className="min-w-0 flex-1 break-words">{group.name}</span>{(book.groupId ?? "") === group.id && <Check size={16} />}
          </button>)}
        </> : <>
          <button type="button" role="menuitem" className={menuItem} onClick={() => openDialog("edit")}><Pencil size={16} />Edit cashbook</button>
          <button type="button" role="menuitem" className={menuItem} disabled={!groupsLoaded || groups.length === 0} onClick={() => setMoving(true)}><FolderInput size={16} />Move to group</button>
          <button type="button" role="menuitem" className={`${menuItem} text-red-700`} onClick={() => openDialog("delete")}><Trash2 size={16} />Delete cashbook</button>
        </>}
      </div>}
    </div>
    <Dialog open={dialog !== null} onOpenChange={open => { if (!open && !busy) { setDialog(null); trigger.current?.focus(); } }}>
      <DialogContent role={dialog === "delete" ? "alertdialog" : "dialog"} showCloseButton={!busy} onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus(); }} onOpenAutoFocus={event => {
        if (dialog === "delete") { event.preventDefault(); document.getElementById(`${id}-cancel`)?.focus(); }
      }}>
        <DialogHeader>
          <DialogTitle>{dialog === "delete" ? `Delete “${book.name}”?` : "Edit cashbook"}</DialogTitle>
          <DialogDescription>{dialog === "delete" ? "This permanently deletes this cashbook and all its transactions. This cannot be undone." : "Update the cashbook name and description."}</DialogDescription>
        </DialogHeader>
        {dialog === "edit" ? <form onSubmit={event => void submit(event)} className="grid gap-4">
          <label className="grid gap-1 text-sm">Name<input autoFocus required value={name} onChange={event => setName(event.target.value)} disabled={busy} className={field} /></label>
          <label className="grid gap-1 text-sm">Description<textarea rows={3} value={description} onChange={event => setDescription(event.target.value)} disabled={busy} className={field} /></label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-2"><button type="button" className={button} disabled={busy} onClick={() => setDialog(null)}>Cancel</button><button type="submit" className={button} disabled={busy || !name.trim()}>{busy ? "Saving…" : "Save changes"}</button></div>
        </form> : <>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-2"><button id={`${id}-cancel`} type="button" className={button} disabled={busy} onClick={() => setDialog(null)}>Cancel</button><button type="button" className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white hover:bg-red-700 disabled:opacity-50" disabled={busy} onClick={() => void submit()}>{busy ? "Deleting…" : "Delete cashbook"}</button></div>
        </>}
      </DialogContent>
    </Dialog>
  </>;
}
