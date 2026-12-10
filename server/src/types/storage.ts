export const STORAGE_PROVIDERS = ['local', 'gridfs'] as const
export type StorageProvider = (typeof STORAGE_PROVIDERS)[number]
