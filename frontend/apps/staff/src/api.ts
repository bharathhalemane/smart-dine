import { authApi, createApiClient, hotelsApi, staffApi, tablesApi } from "@qr/api";

let signedOutListener: () => void = () => undefined;

export const setSignedOutListener = (listener: () => void) : void => {
    signedOutListener = listener;
}

export const api = createApiClient({ staffAuth: true, onSignedOut: () => signedOutListener()});

export const auth = authApi(api);
export const hotels = hotelsApi(api);
export const staff = staffApi(api)
export const tables = tablesApi(api);