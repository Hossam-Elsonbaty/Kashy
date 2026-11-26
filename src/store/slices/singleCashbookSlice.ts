import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import instance from "../../instance";

export interface CashbookEntry {
  amount: number;
  balanceAfter: number;
  categoryId?: string | null;
  categoryName: string | null;
  createdAtDate: string;
  createdAtTime: string;
  createdBy: string;
  entryType: number;
  id: string;
  name: string;
  paymentMethodId?: string | null;
  paymentMethodName: string | null;
}

export interface Cashbook {
  groupedEntries?: { entries?: CashbookEntry[]; groupDate: string }[];
  id: string;
  name: string;
  netBalance: number;
  totalEntries: number;
  totalIn: number;
  totalOut: number;
}

interface SingleCashbookState {
  currentCashbook: Cashbook | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

export const getCashbookById = createAsyncThunk(
  "cashbooks/getCashbookById",
  async (pathWithQuery: string) => {
    const res = await instance.get<Cashbook>(`/api/cashbook/${pathWithQuery}`);
    return res.data;
  }
);

const singleCashbookSlice = createSlice({
  name: "singleCashbook",
  initialState: {
    currentCashbook: null,
    status: "idle",
    error: null,
  } as SingleCashbookState,
  reducers: {
    resetCashbook: (state) => {
      state.currentCashbook = null;
      state.status = "idle";
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(getCashbookById.pending, (state) => {
      state.status = "loading";
    });
    builder.addCase(getCashbookById.fulfilled, (state, action) => {
      state.currentCashbook = action.payload;
      state.status = "succeeded";
    });
    builder.addCase(getCashbookById.rejected, (state, action) => {
      state.status = "failed";
      state.error = action.error.message || null;
    });
  },
});

export const { resetCashbook } = singleCashbookSlice.actions;
export default singleCashbookSlice.reducer;
