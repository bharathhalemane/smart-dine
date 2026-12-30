export { createApiClient, newIdempotencyKey } from "./client";
export type { ApiClient, ApiClientOptions, RequestOptions } from "./client";
export { ApiError, NetworkError } from "./errors";
export type { FieldIssue, ProblemDetails } from "./errors";
export type { Session, User } from "./types";
export { authApi } from "./auth";
export type { AuthApi } from "./auth";

export { hotelsApi } from "./hotels";
export type {
    CreateHotelInput,
    Hotel,
    HotelRole,
    HotelStatus,
    HotelsApi,
    MyHotel,
    MyPermissions,
    Permission,
    UpdateHotelInput,
} from "./hotels";

export { staffApi } from "./staff";
export type {
    Invitation,
    InvitationAccepted,
    InvitationPreview,
    InvitationStatus,
    PermissionSettings,
    StaffApi,
    StaffMember,
} from "./staff";

export {tablesApi} from "./tables";
export type {
    CreateTableInput,
    DiningTable,
    IssuedQr,
    QrStatus,
    TablesApi,
    UpdateTableInput
} from "./tables";

export { menuApi } from "./menu";
export type {
    AddOnGroup,
    AddOnOption,
    CreateCategoryInput,
    CreateItemInput,
    Diet,
    MenuApi,
    MenuCategory,
    MenuItem,
    MenuVariant,
    UpdateCategoryInput,
    UpdateItemInput
} from "./menu";

export {
    ALLOWED_IMAGE_TYPES, DEFAULT_MAX_IMAGE_BYTES,
    mediaApi,
    UploadError
} from "./media";

export type {
    MediaApi, 
    MediaAsset,
    UploadTicket
} from "./media";

export type {
    AddOnGroupInput,
    AddOnOptionInput,
    VariantInput
} from "./menu";

export { orderFlowApi} from "./order-flow";
export type {
    CartLine,
    CustomerOrder,
    KitchenOrder,
    OrderStatus,
    PaymentSource,
    PricedCart,
    PublicMenu,
    ScanResult,
    PublicMenuItem,
    OrderAuditEntry,
    OrderAuditLineReport,
    StaffOrderDetail,
} from "./order-flow";


export {routeOnboardingApi} from "./payout-onboarding";
export { paymentSettingsApi } from "./payment-settings";
export type { HotelPaymentSettings, PaymentSettingsApi, UpdateHotelPaymentSettingsInput } from "./payment-settings";

export type {
    RouteAddressInput,
    RouteOnboardingApi,
    RouteOnboardingStatus,
    RouteOnboardingView,
    StartRouteOnboardingInput,
    RouteOnboardingRequirement,
} from "./payout-onboarding";

export { billingProfileApi } from "./billing-profile";
export type {
    BillingProfile,
    BillingProfileApi,
    UpdateBillingProfileInput,
} from "./billing-profile";

export { customerBillingApi, mergeBillLines } from "./customer-billing";
export type {
    BillLine,
    BillLineType,
    CustomerBill,
    CustomerBillingApi,
    CustomerPaymentOptions,
    DiscountView,
    GuestTotal,
    OnlinePaymentStart,
    OnlinePaymentStatus,
    OnlinePaymentView,
    PaymentMethod,
    PaymentTiming,
} from "./customer-billing";

export { floorApi, mergePrintableLines } from "./floor";
export type {
    AddDiscountInput,
    DiscountType,
    FloorApi,
    FloorTable,
    PaymentReceipt,
    PaymentRecord,
    PaymentStatus,
    PrintableBill,
    PrintableCharge,
    PrintableLine,
    PrintablePaid,
    PrintableRestaurant,
    RecordPaymentInput,
    StaffBill,
    TableState,
} from "./floor";

export { waiterApi } from "./waiter";
export type {
    ClearableTable,
    WaiterApi,
    WaiterAssignment,
    WaiterOrderAction,
    WaiterScope,
    WaiterTask,
} from "./waiter";
