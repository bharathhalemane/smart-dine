import { createApiClient, orderFlowApi } from "@qr/api";

export {
  type CartLine,
  type CustomerOrder,
  type OrderStatus,
  type PaymentSource,
  type PricedCart,
  type PublicMenu,
  type ScanResult,
  type PublicMenuItem
} from "@qr/api";

export const customerApi = orderFlowApi(
  createApiClient({ staffAuth: false }),
);