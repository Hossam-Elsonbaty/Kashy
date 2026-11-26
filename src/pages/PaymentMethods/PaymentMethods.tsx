import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CreditCard } from "lucide-react";
import type { AppDispatch, RootState } from "../../store/Store";
import { PaymentMethodsAction } from "../../store/slices/paymentMethodSlice";
import NamedItemsPage from "../NamedItemsPage";

const PaymentMethods = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { currentPaymentMethods, status } = useSelector(
    (state: RootState) => state.PaymentMethods,
  );

  useEffect(() => {
    dispatch(PaymentMethodsAction());
  }, [dispatch]);

  return (
    <NamedItemsPage
      title="Payment Methods"
      itemLabel="Payment Method"
      items={currentPaymentMethods}
      status={status}
      endpoint="/api/PaymentMethod"
      Icon={CreditCard}
      reload={() => void dispatch(PaymentMethodsAction())}
      emptyDescription="There are no payment methods to show."
    />
  );
};

export default PaymentMethods;
