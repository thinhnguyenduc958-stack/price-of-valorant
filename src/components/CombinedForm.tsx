import { AlertCircle } from 'lucide-react';
import type { FormEvent, RefObject } from 'react';
import { POPULAR_SKIN_PRICES, type RpInputMode } from '../types/pricing';
import { formatNumber, type RpFieldErrors } from '../utils/format';
import { RpInputFields } from './RpInputFields';

interface CombinedFormProps {
  skinName: string;
  skinPriceInput: string;
  currentVpInput: string;
  activeSkinPrice: number | null;
  skinErrors: { skinPrice?: string; currentVp?: string };
  rpMode: RpInputMode;
  currentRpInput: string;
  upgradeLevelsInput: string;
  variantsInput: string;
  directRpInput: string;
  parsedLevels: number | null;
  parsedVariants: number | null;
  rpErrors: RpFieldErrors;
  skinPriceRef: RefObject<HTMLInputElement | null>;
  currentVpRef: RefObject<HTMLInputElement | null>;
  currentRpRef: RefObject<HTMLInputElement | null>;
  upgradeLevelsRef: RefObject<HTMLInputElement | null>;
  variantsRef: RefObject<HTMLInputElement | null>;
  directRpRef: RefObject<HTMLInputElement | null>;
  onSkinNameChange: (value: string) => void;
  onSkinPriceChange: (value: string) => void;
  onCurrentVpChange: (value: string) => void;
  onSkinPriceBlur: () => void;
  onCurrentVpBlur: () => void;
  onSelectPreset: (vp: number) => void;
  onRpModeChange: (mode: RpInputMode) => void;
  onCurrentRpChange: (value: string) => void;
  onUpgradeLevelsChange: (value: string) => void;
  onVariantsChange: (value: string) => void;
  onDirectRpChange: (value: string) => void;
  onRpBlurField: (field: keyof RpFieldErrors) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function CombinedForm(props: CombinedFormProps) {
  return (
    <section
      aria-labelledby="combined-heading"
      className="flex h-full flex-col border border-[#ECE8E1]/10 bg-[#161F2A] p-5 sm:p-7"
    >
      <div className="mb-6">
        <h1
          id="combined-heading"
          className="font-display text-3xl font-bold tracking-[0.02em] text-[#ECE8E1] sm:text-4xl"
        >
          Tổng chi phí hoàn thiện
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#A8B2BC]">
          Gộp VP mua skin và VP mua RP rồi tối ưu gói nạp VNĐ trong một lần duy nhất.
        </p>
      </div>

      <form onSubmit={props.onSubmit} noValidate className="flex flex-1 flex-col gap-5">
        {/* Skin & VP section */}
        <div className="space-y-4">
          <div className="text-xs font-semibold tracking-[0.04em] text-[#A8B2BC]">
            1. Thông tin skin &amp; VP
          </div>

          <div>
            <label
              htmlFor="combined-skin-name"
              className="mb-2 flex items-baseline justify-between gap-2 text-sm font-medium text-[#ECE8E1]"
            >
              <span>Tên skin</span>
              <span className="text-xs font-normal text-[#8F9CA9]">Không bắt buộc</span>
            </label>
            <input
              id="combined-skin-name"
              type="text"
              maxLength={80}
              value={props.skinName}
              onChange={(e) => props.onSkinNameChange(e.target.value)}
              placeholder="Ví dụ: Vandal Reaver"
              autoComplete="off"
              className="h-11 w-full border border-[#ECE8E1]/14 bg-[#0D141C] px-3.5 text-sm text-[#ECE8E1] placeholder:text-[#788694] transition-colors duration-150 hover:border-[#ECE8E1]/28 focus:border-[#FF4655] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="combined-skin-price"
                className="mb-2 flex items-baseline justify-between gap-2 text-sm font-medium text-[#ECE8E1]"
              >
                <span>
                  Giá skin <span className="text-[#FF6B77]" aria-hidden="true">*</span>
                </span>
              </label>
              <div className="relative">
                <input
                  ref={props.skinPriceRef}
                  id="combined-skin-price"
                  type="text"
                  inputMode="numeric"
                  required
                  value={props.skinPriceInput}
                  onChange={(e) => props.onSkinPriceChange(e.target.value)}
                  onBlur={props.onSkinPriceBlur}
                  placeholder="1.775"
                  autoComplete="off"
                  aria-invalid={Boolean(props.skinErrors.skinPrice)}
                  aria-describedby={props.skinErrors.skinPrice ? 'combined-skin-price-err' : undefined}
                  className={`h-12 w-full border bg-[#0D141C] pl-3 pr-11 font-mono text-base font-medium tabular-nums text-[#ECE8E1] placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-[#788694] transition-colors duration-150 focus:outline-none ${
                    props.skinErrors.skinPrice
                      ? 'border-[#FF6B77] focus:border-[#FF6B77]'
                      : 'border-[#ECE8E1]/14 hover:border-[#ECE8E1]/28 focus:border-[#FF4655]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 font-mono text-xs font-semibold text-[#8F9CA9]"
                >
                  VP
                </span>
              </div>
              {props.skinErrors.skinPrice && (
                <p
                  id="combined-skin-price-err"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1 text-xs text-[#FF808B]"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{props.skinErrors.skinPrice}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="combined-current-vp"
                className="mb-2 flex items-baseline justify-between gap-2 text-sm font-medium text-[#ECE8E1]"
              >
                <span>VP hiện có</span>
              </label>
              <div className="relative">
                <input
                  ref={props.currentVpRef}
                  id="combined-current-vp"
                  type="text"
                  inputMode="numeric"
                  value={props.currentVpInput}
                  onChange={(e) => props.onCurrentVpChange(e.target.value)}
                  onBlur={props.onCurrentVpBlur}
                  placeholder="0"
                  autoComplete="off"
                  aria-invalid={Boolean(props.skinErrors.currentVp)}
                  aria-describedby={props.skinErrors.currentVp ? 'combined-current-vp-err' : undefined}
                  className={`h-12 w-full border bg-[#0D141C] pl-3 pr-11 font-mono text-base font-medium tabular-nums text-[#ECE8E1] placeholder:text-[#788694] transition-colors duration-150 focus:outline-none ${
                    props.skinErrors.currentVp
                      ? 'border-[#FF6B77] focus:border-[#FF6B77]'
                      : 'border-[#ECE8E1]/14 hover:border-[#ECE8E1]/28 focus:border-[#FF4655]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 font-mono text-xs font-semibold text-[#8F9CA9]"
                >
                  VP
                </span>
              </div>
              {props.skinErrors.currentVp && (
                <p
                  id="combined-current-vp-err"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1 text-xs text-[#FF808B]"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{props.skinErrors.currentVp}</span>
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
            {POPULAR_SKIN_PRICES.map((price) => {
              const isSelected = props.activeSkinPrice === price && !props.skinErrors.skinPrice;
              return (
                <button
                  key={price}
                  type="button"
                  onClick={() => props.onSelectPreset(price)}
                  aria-pressed={isSelected}
                  className={`h-10 cursor-pointer border px-1.5 font-mono text-xs font-medium tabular-nums whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] ${
                    isSelected
                      ? 'border-[#FF4655] bg-[#FF4655]/14 text-[#ECE8E1]'
                      : 'border-[#ECE8E1]/12 bg-[#0D141C] text-[#C8D0D8] hover:border-[#ECE8E1]/32 hover:text-[#ECE8E1]'
                  }`}
                >
                  {formatNumber(price)} VP
                </button>
              );
            })}
          </div>
        </div>

        {/* RP section */}
        <div className="border-t border-[#ECE8E1]/10 pt-5">
          <div className="mb-3 text-xs font-semibold tracking-[0.04em] text-[#A8B2BC]">
            2. Nâng cấp &amp; Radianite (RP)
          </div>
          <RpInputFields
            idPrefix="combined"
            mode={props.rpMode}
            currentRpInput={props.currentRpInput}
            upgradeLevelsInput={props.upgradeLevelsInput}
            variantsInput={props.variantsInput}
            directRpInput={props.directRpInput}
            parsedLevels={props.parsedLevels}
            parsedVariants={props.parsedVariants}
            errors={props.rpErrors}
            allowZeroDirect
            isNewSkinPurchase
            currentRpRef={props.currentRpRef}
            upgradeLevelsRef={props.upgradeLevelsRef}
            variantsRef={props.variantsRef}
            directRpRef={props.directRpRef}
            onModeChange={props.onRpModeChange}
            onCurrentRpChange={props.onCurrentRpChange}
            onUpgradeLevelsChange={props.onUpgradeLevelsChange}
            onVariantsChange={props.onVariantsChange}
            onDirectRpChange={props.onDirectRpChange}
            onBlurField={props.onRpBlurField}
          />
        </div>

        <div className="mt-auto pt-2">
          <button
            type="submit"
            className="valo-chamfer h-12 w-full cursor-pointer bg-[#D92B3A] px-6 text-sm font-bold tracking-[0.08em] text-[#FFFFFF] whitespace-nowrap transition-colors duration-150 hover:bg-[#C12331] active:bg-[#A91D29] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ECE8E1]"
          >
            TÍNH TỔNG CHI PHÍ
          </button>
        </div>
      </form>
    </section>
  );
}
