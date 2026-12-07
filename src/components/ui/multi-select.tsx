import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";

interface MultiSelectProps {
  label: string;
  allLabel: string;
  options: { id: string; name: string }[];
  value: string[];
  onChange: (value: string[]) => void;
  showSelectedNames?: boolean;
}

export function MultiSelect({ label, allLabel, options, value, onChange, showSelectedNames = false }: MultiSelectProps) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0, maxHeight: 320 });
  const selectedNames = options.filter(option => value.includes(option.id)).map(option => option.name);
  const summary = value.length === 0 ? allLabel
    : showSelectedNames ? selectedNames.join(", ") || `${value.length} selected`
    : value.length === 1 ? selectedNames[0] ?? "1 selected" : `${value.length} selected`;

  useEffect(() => {
    if (!open) return;
    const close = () => panel.current?.hidePopover();
    const onScroll = (event: Event) => {
      if (!(event.target instanceof Node) || !panel.current?.contains(event.target)) close();
    };
    window.addEventListener("resize", close);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", close);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  return <>
    <button
      type="button"
      popoverTarget={id}
      aria-label={`${label}: ${summary}`}
      aria-expanded={open}
      aria-controls={id}
      title={selectedNames.join(", ") || allLabel}
      className={`border-input flex ${showSelectedNames ? "min-h-9" : "h-9"} w-full min-w-40 items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-2 focus-visible:outline-ring`}
      onClick={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        const below = window.innerHeight - rect.bottom - 12;
        const above = rect.top - 12;
        const height = Math.min(320, Math.max(below, above));
        setPosition({
          top: below >= Math.min(320, above) ? rect.bottom + 4 : rect.top - height - 4,
          left: Math.max(8, Math.min(rect.left, window.innerWidth - 268)),
          maxHeight: height,
        });
      }}
    >
      <span className={showSelectedNames ? "max-w-64 whitespace-normal break-words text-left" : "max-w-48 truncate"}>{summary}</span>
      <ChevronDown className="size-4 shrink-0 opacity-50" />
    </button>
    {createPortal(<div
      id={id}
      ref={panel}
      popover="auto"
      onToggle={event => setOpen(event.newState === "open")}
      style={{ ...position, right: "auto", bottom: "auto", margin: 0, width: "min(260px, calc(100vw - 16px))" }}
      className="fixed overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
    >
      <fieldset aria-label={label}>
        <legend className="sr-only">{label}</legend>
        <button type="button" onClick={() => onChange([])} className="w-full rounded-sm px-2 py-2 text-left text-sm hover:bg-accent focus-visible:bg-accent">
          {allLabel}{value.length === 0 ? " ✓" : ""}
        </button>
        {options.map(option => <label key={option.id} className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2 text-sm hover:bg-accent focus-within:bg-accent">
          <input
            type="checkbox"
            checked={value.includes(option.id)}
            onChange={event => onChange(event.target.checked ? [...value, option.id] : value.filter(id => id !== option.id))}
          />
          <span>{option.name}</span>
        </label>)}
      </fieldset>
    </div>, document.body)}
  </>;
}
