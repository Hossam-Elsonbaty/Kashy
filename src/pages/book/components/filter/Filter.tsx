import './filter.css';
import { MultiSelect } from '../../../../components/ui/multi-select';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../components/ui/select';
import { useDispatch, useSelector } from 'react-redux';
import { Input } from '../../../../components/ui/input';
import { useEffect, useState } from 'react';
import { format } from "date-fns"
import type { AppDispatch, RootState } from '../../../../store/Store';
import { categoriesAction } from '../../../../store/slices/categoriesSlice';
import { PaymentMethodsAction } from '../../../../store/slices/paymentMethodSlice';
import { getCashbookById } from '../../../../store/slices/singleCashbookSlice';
import { useParams } from 'react-router-dom';

interface FilterParams {
  type?: number | string;
  categoryIds: string[];
  paymentMethodIds: string[];
  fromDate?: string;
  toDate?: string;
  searchableLetters?: string;
}

const BookFilter = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { currentCategories } = useSelector((state: RootState) => state.categories);
  const { currentPaymentMethods } = useSelector((state: RootState) => state.PaymentMethods);
  const { id } = useParams(); 
  const [filters, setFilters] = useState<FilterParams>({
    type: 'all',
    categoryIds: [],
    paymentMethodIds: [],
    searchableLetters: ''
  });
  const handleChange = (field: keyof FilterParams, value: string | number | string[]) => {
    const updatedFilters = { ...filters };
    
    switch (field) {
      case "fromDate":
        if (value) {
          updatedFilters.fromDate = value as string;
        } else {
          delete updatedFilters.fromDate;
        }
        break;
      case "toDate":
        if (value) {
          updatedFilters.toDate = value as string;
        } else {
          delete updatedFilters.toDate;
        }
        break;
      case "categoryIds":
        updatedFilters.categoryIds = value as string[];
        break;
      case "paymentMethodIds":
        updatedFilters.paymentMethodIds = value as string[];
        break;
      case "searchableLetters":
        updatedFilters.searchableLetters = value as string;
        break;
      case "type":
        updatedFilters.type = value as string | number;
        break;
      default:
        break;
    }
    
    setFilters(updatedFilters);
    applyFilters(updatedFilters);
  };

  const applyFilters = (currentFilters: FilterParams) => {
    const queryParams = new URLSearchParams();
    
    if (currentFilters.type !== undefined && currentFilters.type !== 'all') {
      queryParams.append('type', currentFilters.type.toString());
    }
    currentFilters.categoryIds.forEach(id => queryParams.append('categoryIds', id));
    currentFilters.paymentMethodIds.forEach(id => queryParams.append('paymentMethodIds', id));
    if (currentFilters.fromDate) {
      const formattedFromDate = format(new Date(currentFilters.fromDate), "MM-dd-yyyy");
      queryParams.append('fromDate', formattedFromDate);
    }
    if (currentFilters.toDate) {
      const formattedToDate = format(new Date(currentFilters.toDate), "MM-dd-yyyy");
      queryParams.append('toDate', formattedToDate);
    }
    if (currentFilters.searchableLetters && currentFilters.searchableLetters.trim() !== '') {
      queryParams.append('searchableLetters', currentFilters.searchableLetters);
    }
    
    const queryString = queryParams.toString();
    const fullUrl = queryString ? `${id}?${queryString}` : id;
    dispatch(getCashbookById(fullUrl || ''));
  };
  useEffect(() => {
    dispatch(categoriesAction());
    dispatch(PaymentMethodsAction());
  }, [dispatch]);
  return (
    <div className='flex flex-col gap-2'>
      <div className='filter-swiper gap-3.5 border-b border-gray-300 flex items-center p-2 overflow-x-auto whitespace-nowrap max-w-full'>
        <div className='flex items-center p-1 min-w-[webkit-fill-available] gap-3.5'>
          <label className="text-sm font-medium mb-1 block">From Date</label>
          <Input
            type="date"
            value={filters.fromDate || ""}
            onChange={(e) => handleChange("fromDate", e.target.value)}
          />
        </div>
        <div className='flex items-center p-1 min-w-[webkit-fill-available] gap-3.5'>
          <label className="text-sm font-medium mb-1 block">To Date</label>
          <Input
            type="date"
            value={filters.toDate || ""}
            onChange={(e) => handleChange("toDate", e.target.value)}
          />
        </div>
        <div className='flex items-center p-1 min-w-[webkit-fill-available] gap-3.5'>
          <label className="text-sm font-medium mb-1 block">Category</label>
          <MultiSelect
            label="Categories"
            allLabel="All Categories"
            showSelectedNames
            options={currentCategories ?? []}
            value={filters.categoryIds}
            onChange={value => handleChange("categoryIds", value)}
          />
        </div>
        <div className='flex items-center p-1 min-w-[webkit-fill-available] gap-3.5'>
          <label className="text-sm font-medium mb-1 block">Payment Method</label>
          <MultiSelect
            label="Payment Methods"
            allLabel="All Methods"
            options={currentPaymentMethods ?? []}
            value={filters.paymentMethodIds}
            onChange={value => handleChange("paymentMethodIds", value)}
          />
        </div>
        <div className='flex items-center p-1 min-w-[webkit-fill-available] gap-3.5'>
          <label className="text-sm font-medium mb-1 block">Entry Type</label>
          <Select 
            value={filters.type?.toString()} 
            onValueChange={(val) => handleChange("type", val)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select Entry Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="1">Cash IN</SelectItem>
              <SelectItem value="0">Cash Out</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className='px-2'>
        <Input
          type="text"
          value={filters.searchableLetters || ''}
          placeholder='search...'
          onChange={(e) => handleChange("searchableLetters", e.target.value)}
        />
      </div>
    </div>
  );
};

export default BookFilter;
