import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, BookOpen, ChevronRight, Search } from "lucide-react";
import { format } from "date-fns";
import instance from "../../instance";
import { Input } from "../../components/ui/input";
import { MultiSelect } from "../../components/ui/multi-select";

interface Option { id: string; name: string }
interface SearchEntry {
  id: string;
  cashbookId: string;
  cashbookName: string;
  name: string | null;
  amount: number;
  entryType: number;
  createdAt: string;
  categories: Option[];
  paymentMethodName: string | null;
}
interface SearchPage {
  items: SearchEntry[];
  totalCount: number;
  pageNumber: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
type Options = { categories: Option[]; methods: Option[]; books: Option[] };

export default function SearchAllBooks() {
  const [params, setParams] = useSearchParams();
  const query = params.toString();
  const [options, setOptions] = useState<Options>({ categories: [], methods: [], books: [] });
  const [optionsStatus, setOptionsStatus] = useState("loading");
  const [optionsAttempt, setOptionsAttempt] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ query: string; attempt: number; data?: SearchPage; error?: string }>();
  const current = result?.query === query && result.attempt === attempt ? result : undefined;
  const data = current?.data;
  const error = current?.error;
  const loading = !current;
  const keyword = params.get("keyword") ?? "";
  const categoryIds = params.getAll("categoryIds");
  const methodIds = params.getAll("paymentMethodIds");
  const bookIds = params.getAll("cashbookIds");
  const hasFilters = !!keyword || categoryIds.length > 0 || methodIds.length > 0 || bookIds.length > 0;

  // Keep filters in the URL so opening an entry and going back preserves the search.
  function changeFilter(key: string, values: string[]) {
    const next = new URLSearchParams(params);
    next.delete(key);
    next.delete("pageNumber");
    values.filter(Boolean).forEach(value => next.append(key, value));
    setParams(next, { replace: true });
  }

  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal, skipGlobalLoader: true };
    Promise.all([
      instance.get<{ items: Option[] }>("/api/Category", config),
      instance.get<{ items: Option[] }>("/api/PaymentMethod", config),
      instance.get<{ items: Option[] }>("/api/Cashbook", config),
    ]).then(([categories, methods, books]) => {
      if (controller.signal.aborted) return;
      setOptions({ categories: categories.data.items, methods: methods.data.items, books: books.data.items });
      setOptionsStatus("ready");
    }).catch(() => {
      if (!controller.signal.aborted) setOptionsStatus("error");
    });
    return () => controller.abort();
  }, [optionsAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const request = new URLSearchParams(query);
      request.set("pageSize", "50");
      instance.get<SearchPage>(`/api/Entry/search?${request}`, {
        signal: controller.signal, skipGlobalLoader: true,
      }).then(({ data }) => {
        if (!controller.signal.aborted) setResult({ query, attempt, data });
      }).catch(() => {
        if (!controller.signal.aborted) setResult({ query, attempt, error: "Couldn't search your books. Please try again." });
      });
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, attempt]);

  function goToPage(page: number) {
    const next = new URLSearchParams(params);
    next.set("pageNumber", String(page));
    setParams(next, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return <main className="min-h-dvh bg-gray-50 text-gray-900">
    <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4">
        <Link to="/" aria-label="Back to books" className="rounded-md p-2 hover:bg-gray-100"><ArrowLeft size={20} /></Link>
        <div><h1 className="text-lg font-semibold">Search all books</h1><p className="text-xs text-gray-500">Find transactions across your books</p></div>
      </div>
    </header>
    <div className="mx-auto max-w-4xl space-y-5 p-4">
      <section aria-label="Search and filters" className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <div className="relative">
          <Search size={18} aria-hidden="true" className="absolute top-3 left-3 text-gray-400" />
          <Input autoFocus type="search" aria-label="Search transactions" maxLength={500} placeholder="Search descriptions, categories, or payment methods" value={keyword} onChange={event => changeFilter("keyword", [event.target.value])} className="h-11 pl-10" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="min-w-0 space-y-1"><p className="text-xs font-medium text-gray-600">Categories</p><MultiSelect label="Categories" allLabel="All categories" options={options.categories} value={categoryIds} onChange={values => changeFilter("categoryIds", values)} /></div>
          <div className="min-w-0 space-y-1"><p className="text-xs font-medium text-gray-600">Payment methods</p><MultiSelect label="Payment methods" allLabel="All payment methods" options={options.methods} value={methodIds} onChange={values => changeFilter("paymentMethodIds", values)} /></div>
          <div className="min-w-0 space-y-1"><p className="text-xs font-medium text-gray-600">Books</p><MultiSelect label="Books" allLabel="All books" options={options.books} value={bookIds} onChange={values => changeFilter("cashbookIds", values)} /></div>
        </div>
        {optionsStatus === "loading" && <p className="text-xs text-gray-500">Loading filter options…</p>}
        {optionsStatus === "error" && <p role="alert" className="text-sm text-red-700">Couldn't load filter options. <button type="button" className="underline" onClick={() => { setOptionsStatus("loading"); setOptionsAttempt(value => value + 1); }}>Retry</button></p>}
        {hasFilters && <button type="button" onClick={() => setParams({}, { replace: true })} className="text-sm font-medium text-yellow-900 underline">Clear all filters</button>}
      </section>
      <section aria-label="Search results" aria-busy={loading}>
        <div role="status" className="mb-3 text-sm text-gray-600">{loading ? "Searching your books…" : data ? `${data.totalCount} matching transaction${data.totalCount === 1 ? "" : "s"}` : "Search unavailable"}</div>
        {error && <div role="alert" className="rounded-xl border border-red-200 bg-white p-6 text-center"><p>{error}</p><button type="button" onClick={() => setAttempt(value => value + 1)} className="mt-3 font-medium underline">Retry search</button></div>}
        {data && data.items.length === 0 && <div className="rounded-xl border border-gray-200 bg-white px-4 py-12 text-center"><Search className="mx-auto mb-3 text-gray-400" size={28} /><p className="font-medium">No transactions found</p><p className="mt-1 text-sm text-gray-500">{hasFilters ? "Try another keyword or clear some filters." : "Transactions will appear here once you add them to a book."}</p></div>}
        {data && data.items.length > 0 && <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
          {data.items.map(entry => <li key={entry.id}><Link to={`/book/${entry.cashbookId}/${entry.id}`} className="flex items-center gap-3 p-4 hover:bg-yellow-50 focus-visible:bg-yellow-50">
            <div className="min-w-0 flex-1">
              <p className="mb-1 flex items-center gap-1 text-xs font-medium text-yellow-900"><BookOpen size={13} className="shrink-0" /><span className="truncate">{entry.cashbookName}</span></p>
              <p className="break-words font-medium">{entry.name || "Untitled transaction"}</p>
              <p className="mt-1 text-xs text-gray-500">{format(new Date(entry.createdAt), "dd MMM yyyy, h:mm a")}</p>
              <div className="mt-2 flex flex-wrap gap-1">{entry.categories.map(category => <span key={category.id} className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-600">{category.name}</span>)}{entry.paymentMethodName && <span className="rounded bg-yellow-50 px-2 py-1 text-xs text-yellow-900">{entry.paymentMethodName}</span>}</div>
            </div>
            <div className="shrink-0 text-right"><p className={`font-semibold ${entry.entryType === 1 ? "text-green-700" : "text-red-700"}`}>{entry.entryType === 1 ? "+" : "−"}{entry.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p><p className="text-xs text-gray-500">Cash {entry.entryType === 1 ? "in" : "out"}</p></div><ChevronRight size={16} className="shrink-0 text-gray-400" />
          </Link></li>)}
        </ul>}
        {data && data.totalPages > 1 && <nav aria-label="Results pages" className="mt-4 flex items-center justify-between gap-3 text-sm"><button type="button" disabled={!data.hasPreviousPage} onClick={() => goToPage(data.pageNumber - 1)} className="rounded-lg border bg-white px-4 py-2 disabled:opacity-40">Previous</button><span>Page {data.pageNumber} of {data.totalPages}</span><button type="button" disabled={!data.hasNextPage} onClick={() => goToPage(data.pageNumber + 1)} className="rounded-lg border bg-white px-4 py-2 disabled:opacity-40">Next</button></nav>}
      </section>
    </div>
  </main>;
}
