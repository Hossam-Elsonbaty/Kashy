import { useState, type ComponentType } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { EmptyState } from "../components/EmptyData";
import ConfirmDelete from "../components/ConfirmDelete";
import Footer from "./home/components/footer/Footer";
import Loader from "../components/Loader";
import PageNotFound from "../components/PageNotFound";
import instance from "../instance";

export interface NamedItem {
  id: string;
  name: string;
}

interface NamedItemsPageProps {
  title: string;
  itemLabel: string;
  items: NamedItem[];
  status: "idle" | "loading" | "succeeded" | "failed";
  endpoint: string;
  Icon: ComponentType<{ className?: string }>;
  reload: () => void;
  emptyDescription: string;
  includeCategoryType?: boolean;
  deleteRelated?: boolean;
}

const NamedItemsPage = ({
  title,
  itemLabel,
  items,
  status,
  endpoint,
  Icon,
  reload,
  emptyDescription,
  includeCategoryType = false,
  deleteRelated = false,
}: NamedItemsPageProps) => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [itemToUpdate, setItemToUpdate] = useState<NamedItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState("");

  const handleCreate = async () => {
    try {
      await instance.post(endpoint, {
        name,
        ...(includeCategoryType ? { type: 0 } : {}),
      });
      reload();
      setIsAddOpen(false);
      toast.success(`${itemLabel} created successfully`);
    } catch (error) {
      console.error(`Create ${itemLabel.toLowerCase()} failed:`, error);
      toast.error("Operation failed");
    }
  };

  const handleUpdate = async () => {
    if (!itemToUpdate || !name) {
      toast.error("Operation failed");
      return;
    }

    try {
      await instance.put(`${endpoint}/${itemToUpdate.id}`, {
        id: itemToUpdate.id,
        name,
        ...(includeCategoryType ? { type: 0 } : {}),
      });
      reload();
      setIsUpdateOpen(false);
      toast.success(`${itemLabel} updated successfully`);
    } catch (error) {
      console.error(`Update ${itemLabel.toLowerCase()} failed:`, error);
      toast.error("Operation failed");
    }
  };

  const handleDelete = async () => {
    if (!itemToDelete) {
      toast.error("Operation failed");
      return;
    }

    try {
      const deleteUrl = `${endpoint}/${itemToDelete}${deleteRelated ? "?deleteRelated=true" : ""}`;
      await instance.delete(deleteUrl);
      reload();
      setIsDeleteOpen(false);
      toast.success(`${itemLabel} deleted successfully`);
    } catch (error) {
      console.error(`Delete ${itemLabel.toLowerCase()} failed:`, error);
      toast.error("Operation failed");
    }
  };

  if (status === "loading") return <Loader />;
  if (status === "failed") return <PageNotFound />;

  const openUpdate = (item: NamedItem) => {
    setItemToUpdate(item);
    setName(item.name);
    setIsUpdateOpen(true);
  };

  return (
    <main className="h-screen flex flex-col justify-between">
      <Toaster position="top-center" />
      <ConfirmDelete
        isOpen={isDeleteOpen}
        handleOpen={() => setIsDeleteOpen(false)}
        handleDelete={handleDelete}
      />
      <div>
        <div className="flex items-center gap-2 p-4 border-b bg-white">
          <button onClick={() => navigate(-1)}>
            <span className="sr-only">Go back</span>
            <ArrowLeft className="w-5 h-5 text-gray-700 cursor-pointer" />
          </button>
          <h2 className="font-medium text-gray-800">{title}</h2>
        </div>
        <div className="flex flex-col gap-3 p-4">
          <button
            className="p-4 border border-gray-300 text-gray-700"
            onClick={() => {
              setName("");
              setIsAddOpen(true);
            }}
          >
            Add New {itemLabel}
          </button>
          {items.length > 0 ? (
            items.map((item) => (
              <div key={item.id} className="bg-gray-200 p-2 flex items-center rounded-2xl gap-5">
                <span className="bg-gray-800 p-2 rounded-[50%] w-10 h-10 items-center flex justify-center">
                  <Icon className="text-[20px] text-amber-400" />
                </span>
                <p className="capitalize">{item.name}</p>
                <div className="ml-auto mr-2 flex gap-3 items-center">
                  <button onClick={() => openUpdate(item)} aria-label={`Edit ${item.name}`}>
                    <Pencil className="w-4 text-gray-700" />
                  </button>
                  <button
                    onClick={() => {
                      setItemToDelete(item.id);
                      setIsDeleteOpen(true);
                    }}
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 className="w-4 text-red-700" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              description={emptyDescription}
              actionLabel={`Add New ${itemLabel}`}
              onAction={() => setIsAddOpen(true)}
            />
          )}
        </div>
      </div>
      <Footer />
      {[
        {
          open: isAddOpen,
          close: () => setIsAddOpen(false),
          submit: handleCreate,
          heading: `Add New ${itemLabel}`,
          placeholder: `${itemLabel} Name`,
          value: name,
        },
        {
          open: isUpdateOpen,
          close: () => setIsUpdateOpen(false),
          submit: handleUpdate,
          heading: `Update ${itemLabel}`,
          placeholder: `${itemLabel} Name`,
          value: name,
        },
      ]
        .filter((modal) => modal.open)
        .map((modal) => (
          <div
            key={modal.heading}
            className="w-screen bg-black/60 h-screen fixed top-0"
            onClick={modal.close}
          >
            <div
              onClick={(event) => event.stopPropagation()}
              className="bg-gray-100 fixed w-full bottom-0 flex flex-col gap-3 p-4 rounded-t-xl"
            >
              <input
                type="text"
                value={modal.value}
                placeholder={modal.placeholder}
                className="w-full p-3 border border-gray-300 rounded-xs"
                onChange={(event) => setName(event.target.value)}
              />
              <button
                disabled={name.length < 2}
                className={
                  name.length < 2
                    ? "flex items-center p-4 justify-center text-sm text-gray-300 font-semibold bg-gray-400 rounded-sm"
                    : "cursor-pointer font-semibold text-sm flex items-center p-4 justify-center text-amber-800 bg-amber-500 rounded-sm"
                }
                onClick={modal.submit}
              >
                {modal.heading}
              </button>
            </div>
          </div>
        ))}
    </main>
  );
};

export default NamedItemsPage;
