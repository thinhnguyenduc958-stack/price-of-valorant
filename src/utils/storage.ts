import {
  DEFAULT_RP_PACKAGES,
  DEFAULT_VP_PACKAGES,
  MAX_PACKAGE_PRICE_VND,
  MAX_PACKAGE_VP,
  MAX_RP_PACKAGE_RP,
  MAX_RP_PACKAGE_VP,
  type RpPackage,
  type VpPackage,
} from '../types/pricing';

const STORAGE_KEY = 'valo_price_converter_packages_v1';
const RP_STORAGE_KEY = 'valo_price_converter_rp_packages_v1';

export function cloneDefaultPackages(): VpPackage[] {
  return DEFAULT_VP_PACKAGES.map((pkg) => ({ ...pkg }));
}

export function loadStoredPackages(): VpPackage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return cloneDefaultPackages();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return cloneDefaultPackages();

    const sanitized: VpPackage[] = [];
    for (const entry of parsed) {
      if (typeof entry !== 'object' || entry === null) continue;
      const rec = entry as Record<string, unknown>;
      const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `pkg-${sanitized.length}`;
      const name = typeof rec.name === 'string' ? rec.name.trim() : '';
      const vp = typeof rec.vp === 'number' ? Math.floor(rec.vp) : NaN;
      const priceVnd = typeof rec.priceVnd === 'number' ? Math.floor(rec.priceVnd) : NaN;

      if (
        name &&
        Number.isSafeInteger(vp) &&
        vp >= 1 &&
        vp <= MAX_PACKAGE_VP &&
        Number.isSafeInteger(priceVnd) &&
        priceVnd >= 1 &&
        priceVnd <= MAX_PACKAGE_PRICE_VND
      ) {
        sanitized.push({ id, name, vp, priceVnd });
      }
    }

    return sanitized;
  } catch {
    return cloneDefaultPackages();
  }
}

export function saveStoredPackages(packages: readonly VpPackage[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(packages));
  } catch {
    // Ignore quota or restricted storage errors silently in offline mode.
  }
}

export function arePackagesDefault(packages: readonly VpPackage[]): boolean {
  if (packages.length !== DEFAULT_VP_PACKAGES.length) return false;
  return DEFAULT_VP_PACKAGES.every(
    (def, idx) =>
      packages[idx].name === def.name &&
      packages[idx].vp === def.vp &&
      packages[idx].priceVnd === def.priceVnd
  );
}

export function cloneDefaultRpPackages(): RpPackage[] {
  return DEFAULT_RP_PACKAGES.map((pkg) => ({ ...pkg }));
}

export function loadStoredRpPackages(): RpPackage[] {
  try {
    const raw = window.localStorage.getItem(RP_STORAGE_KEY);
    if (raw === null) return cloneDefaultRpPackages();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return cloneDefaultRpPackages();

    const sanitized: RpPackage[] = [];
    for (const entry of parsed) {
      if (typeof entry !== 'object' || entry === null) continue;
      const rec = entry as Record<string, unknown>;
      const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `rp-${sanitized.length}`;
      const name = typeof rec.name === 'string' ? rec.name.trim() : '';
      const rp = typeof rec.rp === 'number' ? Math.floor(rec.rp) : NaN;
      const priceVp = typeof rec.priceVp === 'number' ? Math.floor(rec.priceVp) : NaN;

      if (
        name &&
        Number.isSafeInteger(rp) &&
        rp >= 1 &&
        rp <= MAX_RP_PACKAGE_RP &&
        Number.isSafeInteger(priceVp) &&
        priceVp >= 1 &&
        priceVp <= MAX_RP_PACKAGE_VP
      ) {
        sanitized.push({ id, name, rp, priceVp });
      }
    }

    return sanitized;
  } catch {
    return cloneDefaultRpPackages();
  }
}

export function saveStoredRpPackages(packages: readonly RpPackage[]): void {
  try {
    window.localStorage.setItem(RP_STORAGE_KEY, JSON.stringify(packages));
  } catch {
    // Ignore quota or restricted storage errors silently in offline mode.
  }
}

export function areRpPackagesDefault(packages: readonly RpPackage[]): boolean {
  if (packages.length !== DEFAULT_RP_PACKAGES.length) return false;
  return DEFAULT_RP_PACKAGES.every(
    (def, idx) =>
      packages[idx].name === def.name &&
      packages[idx].rp === def.rp &&
      packages[idx].priceVp === def.priceVp
  );
}
