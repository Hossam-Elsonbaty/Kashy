import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { BiSolidCategory } from "react-icons/bi";
import type { AppDispatch, RootState } from "../../store/Store";
import { categoriesAction } from "../../store/slices/categoriesSlice";
import NamedItemsPage from "../NamedItemsPage";

const Categories = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { currentCategories, status } = useSelector((state: RootState) => state.categories);

  useEffect(() => {
    dispatch(categoriesAction());
  }, [dispatch]);

  return (
    <NamedItemsPage
      title="Categories"
      itemLabel="Category"
      items={currentCategories}
      status={status}
      endpoint="/api/Category"
      Icon={BiSolidCategory}
      reload={() => void dispatch(categoriesAction())}
      emptyDescription="There are no categories to show."
      includeCategoryType
      deleteRelated
    />
  );
};

export default Categories;
