import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { IoMdWallet } from "react-icons/io";
interface Item {
  balance: number;
  createdAt: string;
  description: string;
  iconUrl: null;
  id: string;
  isDeleted: boolean;
  name: string;
  updatedAt: string;
  userId: string;
}
export interface CashBook {
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  items?: Item[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}
const Book = ({ item, actions }: { item: Item; actions?: ReactNode }) => {
  return (
      <section
        className="m-2 flex items-center gap-2 pl-4 pr-2 bg-[#eee] rounded-lg"
      >
        <Link to={`/book/${item.id}?name=${encodeURIComponent(item.name)}`} className="flex min-w-0 flex-1 items-center gap-[10px] py-2 rounded-lg focus-visible:outline-2 focus-visible:outline-amber-500">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7052001c]">
            <IoMdWallet className="text-[24px] text-yellow-500" />
          </div>
          <div className="book-info min-w-0">
            <p dir="auto" className="break-words text-[16px] capitalize text-gray-800">{item.name}</p>
            <p className="text-[10px] font-medium text-gray-500">{item.updatedAt}</p>
          </div>
          <p className={`ml-auto shrink-0 text-[14px] font-medium ${item.balance >= 0 ? "text-green-600" : "text-red-600"}`}>
            {item.balance}
          </p>
        </Link>
        {actions}
      </section>
  );
};

export default Book;
