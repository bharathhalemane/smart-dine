import type { ApiClient } from "./client";
import type { User } from "./types";

export const authApi = (api: ApiClient) => {
    return {
        register: (input: { name: string; email: string; password: string }) => api.post<User>("/api/v1/auth/register", { body: input }),
        verifyEmail: (token: string) => api.post<void>("/api/v1/auth/verify-email", { body: { token } }),
                
        resendVerification: (email: string) => api.post<void>("/api/v1/auth/resend-verification", { body: { email } }),
                
        forgotPassword: (email: string) => api.post<void>("/api/v1/auth/forgot-password", { body: { email } }),
                
        resetPassword: (token: string, newPassword: string) => api.post<void>("/api/v1/auth/reset-password", { body: { token, newPassword } }),
        me: () => api.get<User>("/api/v1/auth/me"),
    };
}

export type AuthApi = ReturnType<typeof authApi>;