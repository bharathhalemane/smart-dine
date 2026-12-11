import type { ApiClient } from "./client";

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const DEFAULT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export interface UploadTicket {
    assetId: string;
    maxBytes: number;
    upload: {
        method: string;
        url: string;
        headers: Record<string, string>;
        expiresAt: string;
    };
}

export interface MediaAsset {
    assetId: string;
    status: "PENDING" | "READY" | "REJECTED" | "EXPIRED" | "DELETED";
    url: string | null;
}

export class UploadError extends Error {
    readonly reason: "type" | "size" | "storage" | "network";
    constructor(reason: UploadError["reason"], message: string) {
        super(message);
        this.name = "UploadError";
        this.reason = reason;
    }
}


export const mediaApi = (api: ApiClient, fetchImpl: typeof fetch = (...a) => fetch(...a)) => {
    const base = (hotelId: string) => `/api/v1/hotels/${hotelId}/media`;
    return {
        requestUpload: (hotelId: string, file: { type: string; size: number }) => api.post<UploadTicket>(`${base(hotelId)}/uploads`, {
            body: { purpose: "MENU_ITEM", contentType: file.type, sizeBytes: file.size },
        }),
        complete: (hotelId: string, assetId: string) => api.post<MediaAsset>(`${base(hotelId)}/${assetId}/complete`),

        async uploadMenuImage(hotelId: string, file: File): Promise<string> {
            if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
                throw new UploadError("type", "Use a JPG, PNG or WebP photo.");
            }
            if (file.size > DEFAULT_MAX_IMAGE_BYTES) {
                throw new UploadError("size", "That photo is too big. Photos can be at most 5 MB.");
            }
            const ticket = await this.requestUpload(hotelId, file);
            if (file.size > ticket.maxBytes) {
                throw new UploadError("size", `That photo is too big. Photos can be at most ${Math.floor(ticket.maxBytes / (1024 * 1024))} MB.`);
            }

            let response: Response;
            try {
                response = await fetchImpl(ticket.upload.url, {
                    method: ticket.upload.method,
                    headers: ticket.upload.headers,
                    body: file,
                    credentials: "omit",
                });
            } catch {
                throw new UploadError("network", "We could not reach the image storage. Check your connection and try again.");
            }
            if (!response.ok) {
                throw new UploadError("storage", "The image storage refused the photo. Please try again.");
            }
            const done = await this.complete(hotelId, ticket.assetId);
            if (done.status !== "READY") {
                throw new UploadError("storage", "That file could not be used as a photo.");
            }
            return done.assetId;
        },
    };
}

export type MediaApi = ReturnType<typeof mediaApi>;