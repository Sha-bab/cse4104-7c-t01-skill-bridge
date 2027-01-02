export const STORAGE_PROVIDERS = ['local', 'gridfs', 's3'] as const
export type StorageProvider = (typeof STORAGE_PROVIDERS)[number]
