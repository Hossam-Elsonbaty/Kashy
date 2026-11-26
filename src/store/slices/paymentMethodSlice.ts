import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import instance from "../../instance";

export interface PaymentMethod {
  id: string;
  name: string;
}

interface PaymentMethodsState {
  currentPaymentMethods: PaymentMethod[];
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

export const PaymentMethodsAction = createAsyncThunk(
  "getAllPaymentMethods",
  async () => {
    const res = await instance.get<{ items: PaymentMethod[] }>(`/api/PaymentMethod`);
    return res.data.items;
  }
);

const PaymentMethodsSlice = createSlice({
  name: "PaymentMethods",
  initialState: {
    currentPaymentMethods: [],
    status: "idle",
    error: null,
  } as PaymentMethodsState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(PaymentMethodsAction.pending, (state) => {
      state.status = "loading";
    });
    builder.addCase(PaymentMethodsAction.fulfilled, (state, action) => {
      state.currentPaymentMethods = action.payload;
      state.status = "succeeded";
    });
    builder.addCase(PaymentMethodsAction.rejected, (state, action) => {
      state.status = "failed";
      state.error = action.error.message || null;
    });
  },
});
export default PaymentMethodsSlice.reducer;
