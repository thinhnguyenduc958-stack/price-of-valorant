import {
  MAX_PACKAGE_PRICE_VND,
  MAX_PACKAGE_VP,
  MAX_RP_INPUT,
  MAX_RP_PACKAGE_RP,
  MAX_RP_PACKAGE_VP,
  MAX_UPGRADE_LEVELS,
  MAX_VARIANTS,
  MAX_VP_INPUT,
  type RpInputMode,
} from '../types/pricing';

const viNumberFormatter = new Intl.NumberFormat('vi-VN');

export function formatNumber(value: number | bigint): string {
  return viNumberFormatter.format(value);
}

export function formatVnd(value: number | bigint): string {
  return `${viNumberFormatter.format(value)} VNĐ`;
}

export function formatVp(value: number | bigint): string {
  return `${viNumberFormatter.format(value)} VP`;
}

export function formatRp(value: number | bigint): string {
  return `${viNumberFormatter.format(value)} RP`;
}

export interface ParsedIntResult {
  valid: boolean;
  value: number | null;
  error?: string;
}

/**
 * Parses a Vietnamese-formatted integer string (e.g. "1.775", "1 775", "1775").
 * Rejects empty strings (when required), negatives, decimals, letters, and out-of-range values.
 */
export function parseIntegerInput(
  raw: string,
  options: {
    label: string;
    required: boolean;
    min: number;
    max: number;
    defaultValue?: number;
  }
): ParsedIntResult {
  const trimmed = raw.trim();

  if (trimmed === '') {
    if (options.required) {
      return { valid: false, value: null, error: `Vui lòng nhập ${options.label}.` };
    }
    return { valid: true, value: options.defaultValue ?? 0 };
  }

  if (trimmed.startsWith('-')) {
    return { valid: false, value: null, error: `${capitalize(options.label)} không được là số âm.` };
  }

  // Strip spaces used as visual separators
  const compact = trimmed.replace(/\s+/g, '');

  // Reject commas (commonly used as decimal separator in Vietnamese) or multiple invalid dots
  if (compact.includes(',')) {
    return {
      valid: false,
      value: null,
      error: `${capitalize(options.label)} phải là số nguyên (không nhập số thập phân).`,
    };
  }

  // Accept either pure digits ("1775") or valid Vietnamese dot-grouped thousands ("1.775", "1.000.000")
  const isPureDigits = /^\d+$/.test(compact);
  const isDotGrouped = /^\d{1,3}(\.\d{3})+$/.test(compact);

  if (!isPureDigits && !isDotGrouped) {
    if (/^\d+\.\d+$/.test(compact)) {
      return {
        valid: false,
        value: null,
        error: `${capitalize(options.label)} phải là số nguyên (dùng dấu chấm cho hàng nghìn, ví dụ 1.775).`,
      };
    }
    return {
      valid: false,
      value: null,
      error: `${capitalize(options.label)} chỉ được chứa chữ số.`,
    };
  }

  const normalized = compact.replace(/\./g, '');
  const numeric = Number(normalized);

  if (!Number.isSafeInteger(numeric)) {
    return {
      valid: false,
      value: null,
      error: `${capitalize(options.label)} tối đa là ${formatNumber(options.max)}.`,
    };
  }

  if (numeric < options.min) {
    return {
      valid: false,
      value: null,
      error:
        options.min === 1
          ? `${capitalize(options.label)} phải lớn hơn 0.`
          : `${capitalize(options.label)} tối thiểu là ${formatNumber(options.min)}.`,
    };
  }

  if (numeric > options.max) {
    return {
      valid: false,
      value: null,
      error: `${capitalize(options.label)} tối đa là ${formatNumber(options.max)}.`,
    };
  }

  return { valid: true, value: numeric };
}

export function validateCalculatorInputs(skinPriceRaw: string, currentVpRaw: string): {
  valid: boolean;
  skinPrice: number | null;
  currentVp: number | null;
  errors: { skinPrice?: string; currentVp?: string };
} {
  const skinRes = parseIntegerInput(skinPriceRaw, {
    label: 'giá skin (VP)',
    required: true,
    min: 1,
    max: MAX_VP_INPUT,
  });

  const currentRes = parseIntegerInput(currentVpRaw, {
    label: 'số VP hiện có',
    required: false,
    min: 0,
    max: MAX_VP_INPUT,
    defaultValue: 0,
  });

  const errors: { skinPrice?: string; currentVp?: string } = {};
  if (!skinRes.valid) errors.skinPrice = skinRes.error;
  if (!currentRes.valid) errors.currentVp = currentRes.error;

  return {
    valid: skinRes.valid && currentRes.valid,
    skinPrice: skinRes.value,
    currentVp: currentRes.value,
    errors,
  };
}

export function validatePackageInput(
  nameRaw: string,
  vpRaw: string,
  priceRaw: string
): {
  valid: boolean;
  name: string;
  vp: number | null;
  priceVnd: number | null;
  errors: { name?: string; vp?: string; priceVnd?: string };
} {
  const name = nameRaw.trim();
  const vpRes = parseIntegerInput(vpRaw, {
    label: 'tổng VP',
    required: true,
    min: 1,
    max: MAX_PACKAGE_VP,
  });
  const priceRes = parseIntegerInput(priceRaw, {
    label: 'giá VNĐ',
    required: true,
    min: 1,
    max: MAX_PACKAGE_PRICE_VND,
  });

  const errors: { name?: string; vp?: string; priceVnd?: string } = {};
  if (!name) {
    errors.name = 'Vui lòng nhập tên gói nạp.';
  } else if (name.length > 60) {
    errors.name = 'Tên gói nạp tối đa 60 ký tự.';
  }
  if (!vpRes.valid) errors.vp = vpRes.error;
  if (!priceRes.valid) errors.priceVnd = priceRes.error;

  return {
    valid: Object.keys(errors).length === 0,
    name,
    vp: vpRes.value,
    priceVnd: priceRes.value,
    errors,
  };
}

export interface RpFieldErrors {
  currentRp?: string;
  upgradeLevels?: string;
  variants?: string;
  directRp?: string;
}

export function validateRpInputs(params: {
  mode: RpInputMode;
  currentRpRaw: string;
  upgradeLevelsRaw: string;
  variantsRaw: string;
  directRpRaw: string;
  allowZeroDirect?: boolean;
}): {
  valid: boolean;
  currentRp: number | null;
  upgradeLevels: number | null;
  variants: number | null;
  directRp: number | null;
  errors: RpFieldErrors;
} {
  const currentRes = parseIntegerInput(params.currentRpRaw, {
    label: 'số RP hiện có',
    required: false,
    min: 0,
    max: MAX_RP_INPUT,
    defaultValue: 0,
  });

  const errors: RpFieldErrors = {};
  if (!currentRes.valid) errors.currentRp = currentRes.error;

  if (params.mode === 'breakdown') {
    const levelsRes = parseIntegerInput(params.upgradeLevelsRaw, {
      label: 'số cấp nâng cấp',
      required: false,
      min: 0,
      max: MAX_UPGRADE_LEVELS,
      defaultValue: 0,
    });
    const variantsRes = parseIntegerInput(params.variantsRaw, {
      label: 'số biến thể màu',
      required: false,
      min: 0,
      max: MAX_VARIANTS,
      defaultValue: 0,
    });
    if (!levelsRes.valid) errors.upgradeLevels = levelsRes.error;
    if (!variantsRes.valid) errors.variants = variantsRes.error;

    return {
      valid: Object.keys(errors).length === 0,
      currentRp: currentRes.value,
      upgradeLevels: levelsRes.value,
      variants: variantsRes.value,
      directRp: 0,
      errors,
    };
  }

  const directRes = parseIntegerInput(params.directRpRaw, {
    label: 'tổng RP cần dùng',
    required: !params.allowZeroDirect,
    min: params.allowZeroDirect ? 0 : 1,
    max: MAX_RP_INPUT,
    defaultValue: 0,
  });
  if (!directRes.valid) errors.directRp = directRes.error;

  return {
    valid: Object.keys(errors).length === 0,
    currentRp: currentRes.value,
    upgradeLevels: 0,
    variants: 0,
    directRp: directRes.value,
    errors,
  };
}

export function validateRpPackageInput(
  nameRaw: string,
  rpRaw: string,
  priceVpRaw: string
): {
  valid: boolean;
  name: string;
  rp: number | null;
  priceVp: number | null;
  errors: { name?: string; rp?: string; priceVp?: string };
} {
  const name = nameRaw.trim();
  const rpRes = parseIntegerInput(rpRaw, {
    label: 'RP nhận được',
    required: true,
    min: 1,
    max: MAX_RP_PACKAGE_RP,
  });
  const priceRes = parseIntegerInput(priceVpRaw, {
    label: 'giá VP',
    required: true,
    min: 1,
    max: MAX_RP_PACKAGE_VP,
  });

  const errors: { name?: string; rp?: string; priceVp?: string } = {};
  if (!name) {
    errors.name = 'Vui lòng nhập tên gói RP.';
  } else if (name.length > 60) {
    errors.name = 'Tên gói RP tối đa 60 ký tự.';
  }
  if (!rpRes.valid) errors.rp = rpRes.error;
  if (!priceRes.valid) errors.priceVp = priceRes.error;

  return {
    valid: Object.keys(errors).length === 0,
    name,
    rp: rpRes.value,
    priceVp: priceRes.value,
    errors,
  };
}

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}
