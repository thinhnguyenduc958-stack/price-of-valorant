export interface VpPackage {
  id: string;
  name: string;
  vp: number;
  priceVnd: number;
}

export interface PackageLineItem {
  pkg: VpPackage;
  quantity: bigint;
  subtotalVnd: bigint;
  totalVp: bigint;
}

export interface OptimizationResult {
  skinName: string;
  skinPrice: number;
  currentVp: number;
  neededVp: number;
  totalCostVnd: bigint;
  totalVpReceived: bigint;
  leftoverVp: bigint;
  totalPackageCount: bigint;
  items: PackageLineItem[];
  status: 'ok' | 'already-enough' | 'no-packages';
  /** True only in extreme adversarial custom tables where the exact bound exceeded the DP ceiling. */
  isApproximate: boolean;
}

export const DEFAULT_VP_PACKAGES: readonly VpPackage[] = [
  { id: 'pkg-52', name: 'Gói 52 VP', vp: 52, priceVnd: 10000 },
  { id: 'pkg-110', name: 'Gói 110 VP', vp: 110, priceVnd: 20000 },
  { id: 'pkg-275', name: 'Gói 275 VP', vp: 275, priceVnd: 50000 },
  { id: 'pkg-610', name: 'Gói 610 VP', vp: 610, priceVnd: 100000 },
  { id: 'pkg-1220', name: 'Gói 1.220 VP', vp: 1220, priceVnd: 200000 },
  { id: 'pkg-3040', name: 'Gói 3.040 VP', vp: 3040, priceVnd: 500000 },
  { id: 'pkg-6550', name: 'Gói 6.550 VP', vp: 6550, priceVnd: 1000000 },
  { id: 'pkg-13250', name: 'Gói 13.250 VP', vp: 13250, priceVnd: 2000000 },
] as const;

export const POPULAR_SKIN_PRICES: readonly number[] = [
  875,
  1275,
  1775,
  2175,
  2475,
  3550,
  4350,
] as const;

export const MAX_VP_INPUT = 100_000_000;
export const MAX_PACKAGE_VP = 10_000_000;
export const MAX_PACKAGE_PRICE_VND = 1_000_000_000;

export type ActiveTab = 'skin' | 'upgrade' | 'combined';
export type RpInputMode = 'breakdown' | 'direct';

export interface RpPackage {
  id: string;
  name: string;
  rp: number;
  priceVp: number;
}

export interface RpPackageLineItem {
  pkg: RpPackage;
  quantity: bigint;
  subtotalVp: bigint;
  totalRp: bigint;
}

export interface RpOptimizationResult {
  mode: RpInputMode;
  upgradeLevels: number;
  variants: number;
  levelsRp: number;
  variantsRp: number;
  totalRpNeeded: number;
  currentRp: number;
  rpToBuy: number;
  totalVpCost: bigint;
  totalRpReceived: bigint;
  leftoverRp: bigint;
  totalPackageCount: bigint;
  items: RpPackageLineItem[];
  status: 'ok' | 'already-enough' | 'no-packages';
  isApproximate: boolean;
}

export interface CombinedOptimizationResult {
  skinName: string;
  skinPrice: number;
  currentVp: number;
  rpResult: RpOptimizationResult;
  rpVpCost: bigint;
  totalVpRequired: bigint;
  vpToBuy: bigint;
  totalCostVnd: bigint;
  totalVpReceived: bigint;
  leftoverVp: bigint;
  leftoverRp: bigint;
  totalVpPackageCount: bigint;
  vpItems: PackageLineItem[];
  status: 'ok' | 'already-enough' | 'no-rp-packages' | 'no-vp-packages';
  isApproximate: boolean;
}

export const DEFAULT_RP_PACKAGES: readonly RpPackage[] = [
  { id: 'rp-20', name: 'Gói 20 RP', rp: 20, priceVp: 1600 },
  { id: 'rp-40', name: 'Gói 40 RP', rp: 40, priceVp: 2800 },
  { id: 'rp-80', name: 'Gói 80 RP', rp: 80, priceVp: 4800 },
] as const;

export const RP_COST_PER_LEVEL = 10;
export const RP_COST_PER_VARIANT = 15;
export const MAX_RP_INPUT = 1_000_000;
export const MAX_UPGRADE_LEVELS = 50;
export const MAX_VARIANTS = 50;
export const MAX_RP_PACKAGE_RP = 100_000;
export const MAX_RP_PACKAGE_VP = 10_000_000;

