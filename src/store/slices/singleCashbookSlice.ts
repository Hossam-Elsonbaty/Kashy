import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import instance from "../../instance";

export interface CashbookEntry {
  amount: number;
  balanceAfter: number;
  categoryId?: string | null;
  categories?: { id: string; name: string }[];
  categoryIds?: string[];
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

type GroupedEntries = NonNullable<Cashbook["groupedEntries"]>[number];

interface CashbookPage extends Cashbook {
  pageNumber: number;
  hasNextPage: boolean;
}

interface CashbookState {
  currentCashbook: CashbookPage | null;
  path: string;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  requestId: string | null;
  loadingMore: boolean;
  loadMoreFailed: boolean;
}

const initialState: CashbookState = {
  currentCashbook: null,
  path: "",
  status: "idle",
  error: null,
  requestId: null,
  loadingMore: false,
  loadMoreFailed: false,
};

type PageRequest = { path: string; page: number };
type CashbookRequest = string | PageRequest;
const getPage = (request: CashbookRequest) => typeof request === "string" ? 1 : request.page;

export const getCashbookById = createAsyncThunk<
  CashbookPage,
  CashbookRequest,
  { state: { singleCashbook: CashbookState } }
>(
  "cashbooks/getCashbookById",
  async (request, { signal }) => {
    const path = typeof request === "string" ? request : request.path;
    const [id, filters] = path.split("?", 2);
    const params = new URLSearchParams(filters);
    params.set("pageNumber", String(getPage(request)));
    params.set("pageSize", "100");
    const response = await instance.get<CashbookPage>(`/api/cashbook/${id}?${params}`, { signal });
    return response.data;
  },
  {
    condition: (request, { getState }) => {
      if (typeof request === "string") return true;
      const state = getState().singleCashbook;
      return state.status === "succeeded" && !state.loadingMore &&
        state.path === request.path && !!state.currentCashbook?.hasNextPage &&
        request.page === state.currentCashbook.pageNumber + 1;
    },
  },
);

export const refreshCashbook = (id: string) =>
  (dispatch: (action: ReturnType<typeof getCashbookById>) => ReturnType<ReturnType<typeof getCashbookById>>,
    getState: () => { singleCashbook: CashbookState }) => {
    const { path } = getState().singleCashbook;
    return dispatch(getCashbookById(path.split("?")[0] === id ? path : id));
  };

function appendGroups(existing: GroupedEntries[], incoming: GroupedEntries[]) {
  const groups = new Map(existing.map(group => [group.groupDate, group]));
  const ids = new Set(existing.flatMap(group => (group.entries ?? []).map(entry => entry.id)));
  for (const group of incoming) {
    const added = (group.entries ?? []).filter(entry => {
      if (ids.has(entry.id)) return false;
      ids.add(entry.id);
      return true;
    });
    if (added.length === 0) continue;
    const previous = groups.get(group.groupDate);
    groups.set(group.groupDate, { ...group, entries: [...(previous?.entries ?? []), ...added] });
  }
  return Array.from(groups.values());
}

const singleCashbookSlice = createSlice({
  name: "singleCashbook",
  initialState,
  reducers: {
    resetCashbook: () => initialState,
  },
  extraReducers: (builder) => {
    builder.addCase(getCashbookById.pending, (state, action) => {
      state.requestId = action.meta.requestId;
      state.loadMoreFailed = false;
      state.error = null;
      if (typeof action.meta.arg === "string") {
        if (state.path !== action.meta.arg) state.currentCashbook = null;
        state.path = action.meta.arg;
        state.status = "loading";
        state.loadingMore = false;
      } else {
        state.loadingMore = true;
      }
    });
    builder.addCase(getCashbookById.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      const page = action.payload;
      state.currentCashbook = getPage(action.meta.arg) === 1 ? page : {
        ...page,
        groupedEntries: appendGroups(state.currentCashbook?.groupedEntries ?? [], page.groupedEntries ?? []),
      };
      state.status = "succeeded";
      state.loadingMore = false;
      state.requestId = null;
    });
    builder.addCase(getCashbookById.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.requestId = null;
      state.loadingMore = false;
      if (getPage(action.meta.arg) > 1) {
        state.loadMoreFailed = true;
      } else {
        state.status = action.meta.aborted ? "idle" : "failed";
        state.error = action.meta.aborted ? null : action.error.message ?? null;
      }
    });
  },
});

export const { resetCashbook } = singleCashbookSlice.actions;
export default singleCashbookSlice.reducer;
