import { MultiSelect } from "../../components/ui/multi-select";
import { useEffect, useState } from "react"
import { Button } from "../../components/ui/button"
import { Input } from "../../components/ui/input"
import { Label } from "../../components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select"
import { format } from "date-fns"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import instance from "../../instance"
import toast, { Toaster } from 'react-hot-toast';
import { useDispatch, useSelector } from "react-redux"
import type { AppDispatch, RootState } from "../../store/Store"
import { categoriesAction } from "../../store/slices/categoriesSlice"
import Loader from "../../components/Loader"
import PageNotFound from "../../components/PageNotFound"
import { PaymentMethodsAction, type PaymentMethod } from "../../store/slices/paymentMethodSlice"
import { apiError } from "../../lib/chat"
const AddEntry = () => {
  const { currentCategories, status } = useSelector((state: RootState) => state.categories);
  const { currentPaymentMethods } = useSelector((state: RootState) => state.PaymentMethods);
  const dispatch = useDispatch<AppDispatch>()
  const location = useLocation();
  const navigate = useNavigate();
  const {id} = useParams()
  const searchParams = new URLSearchParams(location.search);
  const type = searchParams.get("type");
  const [isLoan, setIsLoan] = useState(false)
  const [loanPersonName, setLoanPersonName] = useState("")
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    cashbookId: id,
    amount:0,
    creationDate: format(new Date(), "yyyy-MM-dd"),
    creationTime: format(new Date(), "HH:mm:ss"),
    name: "",
    paymentMethodId:"",
    categoryIds: [] as string[]
  })
  const handleChange = (field: string, value: string | number | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }
  useEffect(()=>{
    dispatch(categoriesAction())
    dispatch(PaymentMethodsAction())
  },[dispatch])
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    if (isLoan && !loanPersonName.trim()) {
      toast.error("Enter the person's name.")
      return
    }
    setSaving(true)
    instance.post('/api/entry',{
      cashbookId: formData.cashbookId,
      categoryIds: formData.categoryIds,
      paymentMethodId: formData.paymentMethodId || null,
      amount: formData.amount,
      creationDate: formData.creationDate,
      creationTime: formData.creationTime.length === 5 ? `${formData.creationTime}:00` : formData.creationTime,
      name: formData.name,
      entryType: type==="in" ? 1 : 0,
      loanPersonName: isLoan ? loanPersonName.trim() : undefined,
    })
    .then(()=>{
      toast.success(isLoan ? "Loan saved." : "Successful operation")
      setTimeout(() => navigate(-1), 500)
    })
    .catch(err => {
      toast.error(apiError(err, "Could not save the entry.", "Connection lost. Check the book before trying again."))
      setSaving(false)
    })
  }
  if (status === "loading") {
    return <Loader/>;
  }
  if (status === "failed") {
    return <PageNotFound/>;
  }
  return (
    <main className="max-w-md mx-auto space-y-5 flex flex-col gap-0 h-dvh">
      <Toaster position="top-center"/>
      <h2 className={`text-center ${type === "in"? "text-green-700" :"text-red-700"}  font-semibold p-4 text-lg`}>
        {type === "in"? "Add Cash In Entry" : "Add Cash Out Entry"}
      </h2>
      <form onSubmit={handleSubmit} className="flex flex-col p-3 gap-10 h-full" >
        {/* Date and Time Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1">
            <Label>Date</Label>
            <div className="relative mt-2 max-w-36">
              <Input
                type="date"
                value={formData.creationDate}
                onChange={(e) => handleChange("creationDate", e.target.value)}
              />
            </div>
          </div>
          <div className="flex-1">
            <Label>Time</Label>
            <div className="relative mt-2 max-w-39">
              <Input
                type="time"
                value={formData.creationTime}
                onChange={(e) => handleChange("creationTime", e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={isLoan} onChange={event => setIsLoan(event.target.checked)} />
            {type === "in" ? "I'm borrowing this money" : "I'm lending this money"}
          </label>
          {isLoan && <div>
            <Label htmlFor="loan-person">{type === "in" ? "Who are you borrowing from?" : "Who are you lending to?"}</Label>
            <Input id="loan-person" value={loanPersonName} onChange={event => setLoanPersonName(event.target.value)}
              maxLength={100} required className="mt-2" dir="auto" />
          </div>}
        </div>
        {/* Name */}
        <div>
          <Label htmlFor="name">
            Label {!isLoan && <span className="text-red-500">*</span>}
          </Label>
          <Input
            id="name"
            type="text"
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            placeholder="Entry label"
            required={!isLoan}
            maxLength={400}
            className="mt-2"
          />
        </div>
        {/* Amount */}
        <div>
          <Label htmlFor="amount">
            Amount <span className="text-red-500">*</span>
          </Label>
          <Input
            id="amount"
            type="number"
            min={isLoan ? "0.01" : undefined}
            step={isLoan ? "0.01" : undefined}
            value={formData.amount}
            onChange={(e) => handleChange("amount", Number(e.target.value))}
            placeholder="Enter amount"
            required
            className="mt-2"
          />
        </div>
        {/* Category */}
        <div>
          <Label className="mb-2">Categories</Label>
          <MultiSelect
            label="Categories"
            allLabel="No categories"
            options={currentCategories ?? []}
            value={formData.categoryIds}
            onChange={value => handleChange("categoryIds", value)}
          />
          {formData.categoryIds.length > 0 && <p className="mt-2 text-sm text-gray-600">
            {currentCategories?.filter(category => formData.categoryIds.includes(category.id)).map(category => category.name).join(", ")}
          </p>}

        </div>
        {/* Payment Mode */}
        <div>
          <Label className="mb-2">Payment Method</Label>
          <Select onValueChange={(val) => handleChange("paymentMethodId", val)} >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select Payment Method" />
            </SelectTrigger>
            <SelectContent>
              {currentPaymentMethods&& currentPaymentMethods.map((method:PaymentMethod)=>
                <SelectItem key={method.id} value={method.id}>{method.name}</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
        {/* <div>
          <Label>Payment Method</Label>
          <div className="flex gap-2 mt-1">
            <Button
              type="button"
              variant={formData.paymentMethodName === "cash" ? "default" : "outline"}
              onClick={() => handleChange("paymentMethodName", 0)}
            >
              Cash
            </Button>
            <Button
              disabled
              type="button"
              variant={formData.paymentMethodName === "online" ? "default" : "outline"}
              onClick={() => handleChange("paymentMethodName", 1)}
            >
              Online
            </Button>
          </div>
        </div> */}
        {/* Save Button */}
        <Button type="submit" disabled={saving} className="w-full mt-auto">
          {saving ? "Saving…" : "Save"}
        </Button>
      </form>
    </main>
  )
}

export default AddEntry
