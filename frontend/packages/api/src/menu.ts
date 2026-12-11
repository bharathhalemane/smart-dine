import type {ApiClient} from "./client";

export type Diet = "VEG" | "NON_VEG" | "EGG" | "VEGAN";

export interface MenuCategory {
    id: string;
    name: string;
    description: string | null;
    sortOrder: number;
    active: boolean;
    createdAt: string;
}

export interface MenuVariant{
    id: string;
    name: string;
    priceDeltaMinor: number;
}

export interface AddOnOption{
    id: string;
    name: string;
    priceMinor: number;
}

export interface AddOnGroup{
    id: string;
    name: string;
    minSelect: number;
    maxSelect: number;
    options: AddOnOption[];
}

export interface MenuItem {
    id: string;
    categoryId: string;
    name: string;
    description: string | null;
    priceMinor: number;
    currency: string;
    diet: Diet | null;
    sortOrder: number;
    active: boolean;
    available: boolean;
    createdAt: string;
    variants: MenuVariant[];
    addOnGroups: AddOnGroup[];
    imageUrl: string | null;
}

export interface CreateCategoryInput {
    name: string;
    description?: string;    
}

export interface UpdateCategoryInput{
    name?: string;
    description?: string;
    active?: boolean;
}

export interface CreateItemInput {
    categoryId: string;
    name: string;
    description?: string;
    priceMinor: number;
    diet?: Diet;
}

export interface UpdateItemInput {
    categoryId?: string;
    name?: string;
    description?: string;
    priceMinor?: number;
    diet?: Diet;
    active?: boolean;
}

export interface VariantInput {
    id?: string;
    name: string;
    priceDeltaMinor: number;
}

export interface AddOnOptionInput {
    id?: string;
    name: string;
    priceMinor: number;
}

export interface AddOnGroupInput {
    id?: string;
    name: string;
    minSelect: number;
    maxSelect: number;
    options: AddOnOptionInput[];
}

export const menuApi = (api: ApiClient) => {
    const base = (hotelId: string) => `/api/v1/hotels/${hotelId}/menu`;
    return {
        categories: (hotelId: string) => api.get<MenuCategory[]>(`${base(hotelId)}/categories`, { query: { includeInactive: true } }),
        createCategory: (hotelId: string, input: CreateCategoryInput) => api.post<MenuCategory>(`${base(hotelId)}/categories`, { body: input }),
        updateCategory: (hotelId: string, categoryId: string, input: UpdateCategoryInput) => api.patch<MenuCategory>(`${base(hotelId)}/categories/${categoryId}`, { body: input }),
        hideCategory: (hotelId: string, categoryId: string) => api.delete<void>(`${base(hotelId)}/categories/${categoryId}`),

        reorderCategories: (hotelId: string, categoryIds: string[]) => api.put<MenuCategory[]>(`${base(hotelId)}/categories/order`, { body: { categoryIds } }),
        items: (hotelId: string) => api.get<MenuItem[]>(`${base(hotelId)}/items`, { query: { includeInactive: true } }),
        
        visibleItems: (hotelId: string) => api.get<MenuItem[]>(`${base(hotelId)}/items`),
        visibleCategories: (hotelId: string) => api.get<MenuCategory[]>(`${base(hotelId)}/categories`),
        item: (hotelId: string, itemId: string) => api.get<MenuItem>(`${base(hotelId)}/items/${itemId}`),
        createItem: (hotelId: string, input: CreateItemInput) => api.post<MenuItem>(`${base(hotelId)}/items`, { body: input }),
        updateItem: (hotelId: string, itemId: string, input: UpdateItemInput) => api.patch<MenuItem>(`${base(hotelId)}/items/${itemId}`, { body: input }),
        hideItem: (hotelId: string, itemId: string) => api.delete<void>(`${base(hotelId)}/items/${itemId}`),

        setImage: (hotelId: string, itemId: string, assetId: string) => api.put<MenuItem>(`${base(hotelId)}/items/${itemId}/image`, { body: { assetId } }),
        clearImage: (hotelId: string, itemId: string) => api.delete<MenuItem>(`${base(hotelId)}/items/${itemId}/image`),
        replaceVariants: (hotelId: string, itemId: string, variants: VariantInput[]) => api.put<MenuItem>(`${base(hotelId)}/items/${itemId}/variants`, { body: { variants } }),
        replaceAddOnGroups: (hotelId : string, itemId: string, groups: AddOnGroupInput[]) => api.put<MenuItem>(`${base(hotelId)}/items/${itemId}/add-on-groups`, {body: {groups}}),

        setAvailable: (hotelId: string, itemId: string, available: boolean) => api.put<MenuItem>(`${base(hotelId)}/items/${itemId}/availability`, { body: { available } }),
    };
}

export type MenuApi = ReturnType<typeof menuApi>;