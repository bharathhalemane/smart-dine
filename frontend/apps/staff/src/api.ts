import { authApi, createApiClient, hotelsApi } from "@qr/api";

let signedOutListener: () => void = () => undefined;

export const setSignedOutListener = (listener: () => void) : void => {
    signedOutListener = listener;
}

export const api = createApiClient({ staffAuth: true, onSignedOut: () => signedOutListener()});

export const auth = authApi(api);
export const hotels = hotelsApi(api);
