import {
    authApi,
    createApiClient,
    hotelsApi,
    staffApi, 
    tablesApi,
    menuApi,
    mediaApi,
    orderFlowApi,
    routeOnboardingApi,
    billingProfileApi,
    floorApi,
    waiterApi,
    paymentSettingsApi
} from "@qr/api";

let signedOutListener: () => void = () => undefined;

export const setSignedOutListener = (listener: () => void) : void => {
    signedOutListener = listener;
}

export const api = createApiClient({ staffAuth: true, onSignedOut: () => signedOutListener()});

export const auth = authApi(api);
export const hotels = hotelsApi(api);
export const staff = staffApi(api)
export const tables = tablesApi(api);
export const menu = menuApi(api);
export const media = mediaApi(api);
export const orderFlow = orderFlowApi(api);
export const routeOnboarding = routeOnboardingApi(api);
export const billingProfile = billingProfileApi(api);
export const floor = floorApi(api);
export const waiter = waiterApi(api);
export const paymentSettings = paymentSettingsApi(api);