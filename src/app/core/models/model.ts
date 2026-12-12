/**
 * Types du contrat de l'API Immo CD (miroir des DTO Java du backend, lots 1 et 2).
 * À terme, ce fichier sera remplacé par le client généré depuis openapi.json (voir le plan d'implémentation).
 */

export type Role = 'ADMIN' | 'AGENCY_OWNER' | 'AGENT' | 'PROPERTY_OWNER' | 'BUYER' | 'TENANT' | 'USER' | '';
export type PropertyType = 'MAISON' | 'TERRAIN' | 'BUREAU' | 'BOUTIQUE' | 'ENTREPOT' | 'IMMEUBLE';
export type TransactionType = 'SALE' | 'RENT';
export type CurrencyCode = 'USD' | 'CDF';
export type PropertyStatus = 'PENDING' | 'PUBLISHED' | 'RESERVED' | 'SOLD' | 'RENTED' | 'REJECTED';
export type VisitRequestStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED' | 'COMPLETED';

/** Date-heure sans fuseau renvoyée par l'API (LocalDateTime), ex. « 2026-12-05T10:00:00 ». */
export type LocalDateTime = string;

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface PageQuery {
  page?: number;
  size?: number;
  /** ex. « price,asc » */
  sort?: string;
}

export interface FieldViolation {
  field: string;
  message: string;
}

export interface ApiError {
  timestamp?: string;
  status: number;
  error?: string;
  /** Code applicatif stable : c'est lui que l'interface interprète, jamais le message. */
  code: string;
  message: string;
  path?: string;
  fieldErrors?: FieldViolation[];
}

// ---------------------------------------------------------------- utilisateurs et authentification

export interface UserResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: Role;
  profilePhotoUrl: string | null;
  enabled: boolean;
  createdAt: LocalDateTime;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserResponse;
  refreshToken: string;
  refreshExpiresIn: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  password: string;
  role: Role;
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  phone?: string | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// ---------------------------------------------------------------- annonces

export interface Address {
  country?: string | null;
  province: string;
  city: string;
  commune?: string | null;
  neighborhood: string;
  street?: string | null;
  streetNumber?: string | null;
  landmark?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface OwnerSummary {
  id: number;
  fullName: string;
  phone: string | null;
  profilePhotoUrl: string | null;
  role: Role;
}

export interface Photo {
  id: number;
  url: string;
  thumbnailUrl: string;
  width: number | null;
  height: number | null;
  position: number;
}

export interface Property {
  id: number;
  title: string;
  description: string;
  propertyType: PropertyType;
  transactionType: TransactionType;
  price: number;
  currency: CurrencyCode;
  surfaceArea: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  address: Address;
  owner: OwnerSummary;
  status: PropertyStatus;
  rejectionReason: string | null;
  createdAt: LocalDateTime;
  updatedAt: LocalDateTime;
  photos: string[];
  photoDetails: Photo[];
  coverThumbnailUrl: string | null;
}

export interface PropertyRequest {
  title: string;
  description: string;
  propertyType: PropertyType;
  transactionType: TransactionType;
  price: number;
  currency: CurrencyCode;
  surfaceArea?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  address: Address;
}

/** Tous les critères sont facultatifs. */
export interface SearchCriteria {
  keyword?: string | null;
  propertyType?: PropertyType | null;
  transactionType?: TransactionType | null;
  province?: string | null;
  city?: string | null;
  commune?: string | null;
  neighborhood?: string | null;
  currency?: CurrencyCode | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  minBedrooms?: number | null;
  minSurface?: number | null;
  maxSurface?: number | null;
}

export interface StatusChangeRequest {
  status: PropertyStatus;
  reason?: string | null;
}

// ---------------------------------------------------------------- locataire / acheteur

export interface PropertySummary {
  id: number;
  title: string;
  transactionType: TransactionType;
  price: number;
  currency: CurrencyCode;
  city: string | null;
  neighborhood: string | null;
  status: PropertyStatus;
  coverPhotoUrl: string | null;
}

export interface ContactSummary {
  id: number;
  fullName: string;
  phone: string | null;
  email: string | null;
  profilePhotoUrl: string | null;
}

export interface VisitRequest {
  id: number;
  property: PropertySummary;
  requester: ContactSummary;
  owner: ContactSummary;
  status: VisitRequestStatus;
  preferredAt: LocalDateTime;
  confirmedAt: LocalDateTime | null;
  message: string | null;
  ownerMessage: string | null;
  /** Actions permises à l'utilisateur courant, calculées par l'API. */
  allowedTransitions: VisitRequestStatus[];
  createdAt: LocalDateTime;
  updatedAt: LocalDateTime;
}

export interface VisitRequestCreate {
  preferredAt: LocalDateTime;
  message?: string | null;
}

export interface VisitStatusChange {
  status: VisitRequestStatus;
  message?: string | null;
  confirmedAt?: LocalDateTime | null;
}

export interface SavedSearch {
  id: number;
  name: string;
  criteria: SearchCriteria;
  newCount: number;
  lastCheckedAt: LocalDateTime;
  createdAt: LocalDateTime;
}
