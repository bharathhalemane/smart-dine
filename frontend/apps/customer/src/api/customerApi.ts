import { createApiClient, customerBillingApi, orderFlowApi } from "@qr/api";

export {
  type CartLine,
  type CustomerOrder,
  type OrderStatus,
  type PaymentSource,
  type PricedCart,
  type PublicMenu,
  type ScanResult,
  type PublicMenuItem,
  type CustomerBill,
  type CustomerPaymentOptions,
  type OnlinePaymentStart,
  type OnlinePaymentView,
} from "@qr/api";

const client = createApiClient({ staffAuth: false})

export const customerApi = orderFlowApi(client);
export const customerBilling = customerBillingApi(client);