import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Button } from "../../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import instance from "../../instance";
import { apiError } from "../../lib/chat";

interface Loan {
  id: string;
  cashbookId: string;
  cashbookName: string;
  cashbookAvailable: boolean;
  personName: string;
  direction: 0 | 1;
  originalAmount: number;
  remainingAmount: number;
  openedAt: string;
  repayments: { id: string; amount: number; paidOn: string }[];
}

const money = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const displayDate = (value: string) => format(parseISO(value.slice(0, 10)), "d MMM yyyy");

export default function Loans() {
  const [params] = useSearchParams();
  const cashbookId = params.get("cashbookId");
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState<Loan | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    instance.get<Loan[]>("/api/loans", {
      params: { cashbookId }, signal: controller.signal, skipGlobalLoader: true,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setLoans(data);
    }).catch(failure => {
      if (!controller.signal.aborted)
        setError(apiError(failure, "Could not load your loans.", "Could not reach Kashly. Try again."));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [cashbookId, reload]);

  const openLoans = loans.filter(loan => loan.remainingAmount > 0);
  const settledLoans = loans.filter(loan => loan.remainingAmount === 0);

  function repaymentSaved(updated: Loan) {
    setLoans(current => current.map(loan => loan.id === updated.id ? updated : loan));
    setSelected(null);
    setNotice(updated.remainingAmount === 0 ? "Repayment recorded. Loan settled." : "Repayment recorded.");
  }

  return <main className="min-h-dvh bg-gray-50 px-4 py-5 text-gray-900">
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to={cashbookId && loans[0]?.cashbookAvailable !== false ? `/book/${cashbookId}` : "/"}
            aria-label={cashbookId && loans[0]?.cashbookAvailable !== false ? "Back to cashbook" : "Back to cashbooks"}
            className="rounded-md p-2 hover:bg-gray-200"><ArrowLeft size={20} /></Link>
          <div>
            <h1 className="text-xl font-semibold">Loans</h1>
            {cashbookId && loans[0] && <p className="text-sm text-gray-600" dir="auto">{loans[0].cashbookName}</p>}
          </div>
        </div>
        {cashbookId && <Link className="text-sm font-medium text-yellow-900 hover:underline" to="/loans">All books</Link>}
      </header>
      {notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
      {loading ? <p role="status" className="text-sm text-gray-600">Loading loans…</p> : error ?
        <div className="space-y-2" role="alert">
          <p className="text-sm text-red-700">{error}</p>
          <Button variant="outline" onClick={() => setReload(value => value + 1)}>Retry</Button>
        </div> : <>
          <LoanSection title="Open" loans={openLoans} empty="No open loans." onRepay={setSelected} />
          <LoanSection title="Settled" loans={settledLoans} empty="No settled loans." onRepay={setSelected} />
        </>}
    </div>
    {selected && <RepaymentDialog key={selected.id} loan={selected} onClose={() => setSelected(null)} onSaved={repaymentSaved} />}
  </main>;
}

function LoanSection({ title, loans, empty, onRepay }: {
  title: string; loans: Loan[]; empty: string; onRepay: (loan: Loan) => void;
}) {
  return <section className="space-y-3">
    <h2 className="font-semibold">{title}</h2>
    {!loans.length && <p className="text-sm text-gray-600">{empty}</p>}
    {loans.map(loan => <article key={loan.id} className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-semibold" dir="auto">{loan.personName}</h3>
          <div className="flex flex-wrap gap-x-2 text-sm text-gray-600">
            <span>{loan.direction === 0 ? "You lent" : "You borrowed"}</span>
            {loan.cashbookAvailable
              ? <Link to={`/book/${loan.cashbookId}`} className="break-all hover:underline" dir="auto">{loan.cashbookName}</Link>
              : <span className="break-all" dir="auto">{loan.cashbookName}</span>}
          </div>
        </div>
        {loan.remainingAmount > 0 && <div>
          <p className="font-semibold tabular-nums">{money.format(loan.remainingAmount)}</p>
          <p className="text-xs text-gray-600">{loan.direction === 0 ? "Owed to you" : "You owe"}</p>
        </div>}
      </div>
      <details className="border-t border-gray-100 pt-3 text-sm">
        <summary className="cursor-pointer font-medium">Loan history</summary>
        <ul className="mt-2 space-y-1 text-gray-700">
          <li className="flex flex-wrap justify-between gap-x-3">
            <span>{loan.direction === 0 ? "Lent" : "Borrowed"} on {displayDate(loan.openedAt)}</span>
            <span className="tabular-nums">{money.format(loan.originalAmount)}</span>
          </li>
          {loan.repayments.map(payment => <li key={payment.id} className="flex flex-wrap justify-between gap-x-3">
            <span>Repaid on {displayDate(payment.paidOn)}</span>
            <span className="tabular-nums">{money.format(payment.amount)}</span>
          </li>)}
        </ul>
      </details>
      {loan.remainingAmount > 0 && (loan.cashbookAvailable ?
        <Button variant="outline" onClick={() => onRepay(loan)}>Record repayment</Button> :
        <p className="text-sm text-gray-600">Restore the original book to record a repayment.</p>)}
    </article>)}
  </section>;
}

function RepaymentDialog({ loan, onClose, onSaved }: {
  loan: Loan; onClose: () => void; onSaved: (updated: Loan) => void;
}) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<{ paymentId: string; amount: number; paidOn: string } | null>(null);
  const inFlight = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const value = Number(amount);
    if (!request.current || request.current.amount !== value || request.current.paidOn !== date)
      request.current = { paymentId: crypto.randomUUID(), amount: value, paidOn: date };
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      const { data } = await instance.post<Loan>(`/api/loans/${loan.id}/repayments`, request.current, { skipGlobalLoader: true });
      onSaved(data);
    } catch (failure) {
      setError(apiError(failure, "Could not record the repayment.",
        "Connection lost. Submit the same repayment again to confirm whether it was saved."));
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return <Dialog open onOpenChange={open => { if (!open && !inFlight.current) onClose(); }}>
    <DialogContent showCloseButton={!saving}>
      <DialogHeader>
        <DialogTitle>Record repayment</DialogTitle>
        <DialogDescription>
          {loan.direction === 0 ? `${loan.personName} owes you` : `You owe ${loan.personName}`} {money.format(loan.remainingAmount)}.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={event => void submit(event)} className="space-y-4" aria-busy={saving}>
        <div className="space-y-2">
          <Label htmlFor="repayment-amount">Amount</Label>
          <Input id="repayment-amount" type="number" inputMode="decimal" min="0.01" step="0.01"
            max={loan.remainingAmount} value={amount} onChange={event => setAmount(event.target.value)} disabled={saving} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="repayment-date">Date</Label>
          <Input id="repayment-date" type="date" min={loan.openedAt.slice(0, 10)}
            value={date} onChange={event => setDate(event.target.value)} disabled={saving} required />
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save repayment"}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
