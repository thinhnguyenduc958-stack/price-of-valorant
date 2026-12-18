import { AlertCircle, Info, Minus, Plus } from 'lucide-react';
import type { RefObject } from 'react';
import {
  MAX_UPGRADE_LEVELS,
  MAX_VARIANTS,
  RP_COST_PER_LEVEL,
  RP_COST_PER_VARIANT,
  type RpInputMode,
} from '../types/pricing';
import { formatRp, type RpFieldErrors } from '../utils/format';

interface RpInputFieldsProps {
  idPrefix: string;
  mode: RpInputMode;
  currentRpInput: string;
  upgradeLevelsInput: string;
  variantsInput: string;
  directRpInput: string;
  parsedLevels: number | null;
  parsedVariants: number | null;
  errors: RpFieldErrors;
  allowZeroDirect?: boolean;
  isNewSkinPurchase?: boolean;
  currentRpRef?: RefObject<HTMLInputElement | null>;
  upgradeLevelsRef?: RefObject<HTMLInputElement | null>;
  variantsRef?: RefObject<HTMLInputElement | null>;
  directRpRef?: RefObject<HTMLInputElement | null>;
  onModeChange: (mode: RpInputMode) => void;
  onCurrentRpChange: (value: string) => void;
  onUpgradeLevelsChange: (value: string) => void;
  onVariantsChange: (value: string) => void;
  onDirectRpChange: (value: string) => void;
  onBlurField: (field: keyof RpFieldErrors) => void;
}

export function RpInputFields({
  idPrefix,
  mode,
  currentRpInput,
  upgradeLevelsInput,
  variantsInput,
  directRpInput,
  parsedLevels,
  parsedVariants,
  errors,
  allowZeroDirect = false,
  isNewSkinPurchase = false,
  currentRpRef,
  upgradeLevelsRef,
  variantsRef,
  directRpRef,
  onModeChange,
  onCurrentRpChange,
  onUpgradeLevelsChange,
  onVariantsChange,
  onDirectRpChange,
  onBlurField,
}: RpInputFieldsProps) {
  const levels = parsedLevels ?? 0;
  const variants = parsedVariants ?? 0;
  const levelsRp = levels * RP_COST_PER_LEVEL;
  const variantsRp = variants * RP_COST_PER_VARIANT;
  const showVariantPrerequisiteWarning = mode === 'breakdown' && levels === 0 && variants > 0;

  const stepValue = (
    current: number,
    delta: number,
    max: number,
    setter: (val: string) => void,
    field: keyof RpFieldErrors
  ) => {
    const next = Math.min(max, Math.max(0, current + delta));
    setter(String(next));
    onBlurField(field);
  };

  return (
    <div className="space-y-4">
      {/* Input mode switch */}
      <div>
        <div className="mb-2 text-xs font-medium text-[#A8B2BC]">Cách tính RP cần dùng</div>
        <div
          role="group"
          aria-label="Chọn cách tính Radianite Points"
          className="grid grid-cols-2 border border-[#ECE8E1]/14 bg-[#0D141C] p-1"
        >
          <button
            type="button"
            aria-pressed={mode === 'breakdown'}
            onClick={() => onModeChange('breakdown')}
            className={`h-10 cursor-pointer px-2 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] sm:text-sm ${
              mode === 'breakdown'
                ? 'bg-[#1F2B39] text-[#ECE8E1]'
                : 'text-[#A8B2BC] hover:text-[#ECE8E1]'
            }`}
          >
            Cấp &amp; biến thể
          </button>
          <button
            type="button"
            aria-pressed={mode === 'direct'}
            onClick={() => onModeChange('direct')}
            className={`h-10 cursor-pointer px-2 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] sm:text-sm ${
              mode === 'direct'
                ? 'bg-[#1F2B39] text-[#ECE8E1]'
                : 'text-[#A8B2BC] hover:text-[#ECE8E1]'
            }`}
          >
            Nhập tổng RP
          </button>
        </div>
      </div>

      {mode === 'breakdown' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Upgrade levels */}
            <div>
              <label
                htmlFor={`${idPrefix}-levels`}
                className="mb-2 flex items-baseline justify-between gap-2 text-sm font-medium text-[#ECE8E1]"
              >
                <span>Cấp nâng cấp</span>
                <span className="font-mono text-xs font-normal tabular-nums text-[#8F9CA9]">
                  {RP_COST_PER_LEVEL} RP/cấp
                </span>
              </label>
              <div className="flex h-12">
                <button
                  type="button"
                  aria-label="Giảm số cấp nâng cấp"
                  disabled={levels <= 0}
                  onClick={() =>
                    stepValue(levels, -1, MAX_UPGRADE_LEVELS, onUpgradeLevelsChange, 'upgradeLevels')
                  }
                  className="flex w-11 shrink-0 cursor-pointer items-center justify-center border border-r-0 border-[#ECE8E1]/14 bg-[#0D141C] text-[#C8D0D8] transition-colors duration-150 hover:bg-[#1B2633] hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <input
                  ref={upgradeLevelsRef}
                  id={`${idPrefix}-levels`}
                  type="text"
                  inputMode="numeric"
                  value={upgradeLevelsInput}
                  onChange={(e) => onUpgradeLevelsChange(e.target.value)}
                  onBlur={() => onBlurField('upgradeLevels')}
                  autoComplete="off"
                  aria-invalid={Boolean(errors.upgradeLevels)}
                  aria-describedby={errors.upgradeLevels ? `${idPrefix}-levels-err` : undefined}
                  className={`h-full min-w-0 flex-1 border bg-[#0D141C] px-2 text-center font-mono text-base font-semibold tabular-nums text-[#ECE8E1] focus:z-10 focus:outline-none ${
                    errors.upgradeLevels
                      ? 'border-[#FF6B77] focus:border-[#FF6B77]'
                      : 'border-[#ECE8E1]/14 focus:border-[#FF4655]'
                  }`}
                />
                <button
                  type="button"
                  aria-label="Tăng số cấp nâng cấp"
                  disabled={levels >= MAX_UPGRADE_LEVELS}
                  onClick={() =>
                    stepValue(levels, 1, MAX_UPGRADE_LEVELS, onUpgradeLevelsChange, 'upgradeLevels')
                  }
                  className="flex w-11 shrink-0 cursor-pointer items-center justify-center border border-l-0 border-[#ECE8E1]/14 bg-[#0D141C] text-[#C8D0D8] transition-colors duration-150 hover:bg-[#1B2633] hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {errors.upgradeLevels ? (
                <p
                  id={`${idPrefix}-levels-err`}
                  role="alert"
                  className="mt-1.5 flex items-start gap-1 text-xs text-[#FF808B]"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.upgradeLevels}</span>
                </p>
              ) : (
                <p className="mt-1.5 font-mono text-xs tabular-nums text-[#8F9CA9]">
                  = {formatRp(levelsRp)}
                </p>
              )}
            </div>

            {/* Variants */}
            <div>
              <label
                htmlFor={`${idPrefix}-variants`}
                className="mb-2 flex items-baseline justify-between gap-2 text-sm font-medium text-[#ECE8E1]"
              >
                <span>Biến thể màu</span>
                <span className="font-mono text-xs font-normal tabular-nums text-[#8F9CA9]">
                  {RP_COST_PER_VARIANT} RP/màu
                </span>
              </label>
              <div className="flex h-12">
                <button
                  type="button"
                  aria-label="Giảm số biến thể màu"
                  disabled={variants <= 0}
                  onClick={() =>
                    stepValue(variants, -1, MAX_VARIANTS, onVariantsChange, 'variants')
                  }
                  className="flex w-11 shrink-0 cursor-pointer items-center justify-center border border-r-0 border-[#ECE8E1]/14 bg-[#0D141C] text-[#C8D0D8] transition-colors duration-150 hover:bg-[#1B2633] hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <input
                  ref={variantsRef}
                  id={`${idPrefix}-variants`}
                  type="text"
                  inputMode="numeric"
                  value={variantsInput}
                  onChange={(e) => onVariantsChange(e.target.value)}
                  onBlur={() => onBlurField('variants')}
                  autoComplete="off"
                  aria-invalid={Boolean(errors.variants)}
                  aria-describedby={errors.variants ? `${idPrefix}-variants-err` : undefined}
                  className={`h-full min-w-0 flex-1 border bg-[#0D141C] px-2 text-center font-mono text-base font-semibold tabular-nums text-[#ECE8E1] focus:z-10 focus:outline-none ${
                    errors.variants
                      ? 'border-[#FF6B77] focus:border-[#FF6B77]'
                      : 'border-[#ECE8E1]/14 focus:border-[#FF4655]'
                  }`}
                />
                <button
                  type="button"
                  aria-label="Tăng số biến thể màu"
                  disabled={variants >= MAX_VARIANTS}
                  onClick={() =>
                    stepValue(variants, 1, MAX_VARIANTS, onVariantsChange, 'variants')
                  }
                  className="flex w-11 shrink-0 cursor-pointer items-center justify-center border border-l-0 border-[#ECE8E1]/14 bg-[#0D141C] text-[#C8D0D8] transition-colors duration-150 hover:bg-[#1B2633] hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {errors.variants ? (
                <p
                  id={`${idPrefix}-variants-err`}
                  role="alert"
                  className="mt-1.5 flex items-start gap-1 text-xs text-[#FF808B]"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.variants}</span>
                </p>
              ) : (
                <p className="mt-1.5 font-mono text-xs tabular-nums text-[#8F9CA9]">
                  = {formatRp(variantsRp)}
                </p>
              )}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#8F9CA9]">
            Cấp đầu tiên đã được mở sẵn khi sở hữu skin (ví dụ skin 4 cấp cần mở thêm 3 cấp = 30 RP).
          </p>

          {showVariantPrerequisiteWarning && (
            <p
              role="note"
              className="flex items-start gap-2 border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-3 py-2 text-xs leading-relaxed text-[#FDE68A]"
            >
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FBBF24]" aria-hidden="true" />
              <span>
                {isNewSkinPurchase
                  ? 'Biến thể màu chỉ mở được sau khi nâng cấp skin đầy đủ. Nếu mua skin mới, hãy tăng thêm số cấp nâng cấp.'
                  : 'Biến thể màu chỉ mở được sau khi skin đã được nâng cấp đầy đủ các cấp trước đó.'}
              </span>
            </p>
          )}
        </div>
      ) : (
        <div>
          <label
            htmlFor={`${idPrefix}-direct-rp`}
            className="mb-2 flex items-baseline justify-between gap-2 text-sm font-medium text-[#ECE8E1]"
          >
            <span>
              Tổng RP cần sử dụng{' '}
              {!allowZeroDirect && (
                <span className="text-[#FF6B77]" aria-hidden="true">
                  *
                </span>
              )}
            </span>
            <span className="text-xs font-normal text-[#8F9CA9]">
              {allowZeroDirect ? 'Mặc định 0' : 'Bắt buộc'}
            </span>
          </label>
          <div className="relative">
            <input
              ref={directRpRef}
              id={`${idPrefix}-direct-rp`}
              type="text"
              inputMode="numeric"
              required={!allowZeroDirect}
              value={directRpInput}
              onChange={(e) => onDirectRpChange(e.target.value)}
              onBlur={() => onBlurField('directRp')}
              placeholder={allowZeroDirect ? '0' : 'Ví dụ: 75'}
              autoComplete="off"
              aria-invalid={Boolean(errors.directRp)}
              aria-describedby={errors.directRp ? `${idPrefix}-direct-rp-err` : undefined}
              className={`h-12 w-full border bg-[#0D141C] pl-3.5 pr-14 font-mono text-base font-medium tabular-nums text-[#ECE8E1] placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-[#788694] transition-colors duration-150 focus:outline-none ${
                errors.directRp
                  ? 'border-[#FF6B77] focus:border-[#FF6B77]'
                  : 'border-[#ECE8E1]/14 hover:border-[#ECE8E1]/28 focus:border-[#FF4655]'
              }`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 font-mono text-xs font-semibold tracking-wider text-[#8F9CA9]"
            >
              RP
            </span>
          </div>
          {errors.directRp && (
            <p
              id={`${idPrefix}-direct-rp-err`}
              role="alert"
              className="mt-2 flex items-start gap-1.5 text-xs leading-snug text-[#FF808B]"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.directRp}</span>
            </p>
          )}
        </div>
      )}

      {/* Current RP */}
      <div>
        <label
          htmlFor={`${idPrefix}-current-rp`}
          className="mb-2 flex items-baseline justify-between gap-2 text-sm font-medium text-[#ECE8E1]"
        >
          <span>RP hiện có trong tài khoản</span>
          <span className="text-xs font-normal text-[#8F9CA9]">Mặc định 0</span>
        </label>
        <div className="relative">
          <input
            ref={currentRpRef}
            id={`${idPrefix}-current-rp`}
            type="text"
            inputMode="numeric"
            value={currentRpInput}
            onChange={(e) => onCurrentRpChange(e.target.value)}
            onBlur={() => onBlurField('currentRp')}
            placeholder="0"
            autoComplete="off"
            aria-invalid={Boolean(errors.currentRp)}
            aria-describedby={errors.currentRp ? `${idPrefix}-current-rp-err` : undefined}
            className={`h-12 w-full border bg-[#0D141C] pl-3.5 pr-14 font-mono text-base font-medium tabular-nums text-[#ECE8E1] placeholder:text-[#788694] transition-colors duration-150 focus:outline-none ${
              errors.currentRp
                ? 'border-[#FF6B77] focus:border-[#FF6B77]'
                : 'border-[#ECE8E1]/14 hover:border-[#ECE8E1]/28 focus:border-[#FF4655]'
            }`}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 font-mono text-xs font-semibold tracking-wider text-[#8F9CA9]"
          >
            RP
          </span>
        </div>
        {errors.currentRp && (
          <p
            id={`${idPrefix}-current-rp-err`}
            role="alert"
            className="mt-2 flex items-start gap-1.5 text-xs leading-snug text-[#FF808B]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.currentRp}</span>
          </p>
        )}
      </div>
    </div>
  );
}
