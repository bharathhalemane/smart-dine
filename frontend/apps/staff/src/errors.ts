import { ApiError, NetworkError, UploadError } from "@qr/api";

export const describeError = (error: unknown): string => {
    if (error instanceof NetworkError) return error.message;
    if (error instanceof UploadError) return error.message;
    if (error instanceof ApiError) {
        if (error.status === 429) return "Too many attempts. Please wait a few minutes and try again.";
        if (error.status >= 500) return "Something went wrong on our side. Please try again in a moment.";
        return error.message;
    }
    return "Something went wrong. Please try again.";
}

export const fieldError = (error: unknown, field: string): string | undefined => {
    return error instanceof ApiError ? error.fieldMessage(field) : undefined;
}
