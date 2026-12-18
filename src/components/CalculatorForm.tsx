import { AlertCircle } from 'lucide-react';
import type { FormEvent, RefObject } from 'react';
import { POPULAR_SKIN_PRICES } from '../types/pricing';
import { formatNumber } from '../utils/format';

interface CalculatorFormProps {
  skinName: string;
  skinPriceInput: string;
  currentVpInput: string;
  activeSkinPrice: number | null;
  errors: { skinPrice?: string; currentVp?: string };
  skinPriceRef: RefObject<HTMLInputElement | null>;
  currentVpRef: RefObject<HTMLInputElement | null>;
  onSkinNameChange: (value: string) => void;
  onSkinPriceChange: (value: string) => void;
  onCurrentVpChange: (value: string) => void;
  onSkinPriceBlur: () => void;
  onCurrentVpBlur: () => void;
  onSelectPreset: (vp: number) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function CalculatorForm({
  skinName,
  skinPriceInput,
  currentVpInput,
  activeSkinPrice,
  errors,
  skinPriceRef,
  currentVpRef,
  onSkinNameChange,
  onSkinPriceChange,
  onCurrentVpChange,
  onSkinPriceBlur,
  onCurrentVpBlur,
  onSelectPreset,
  onSubmit,
}: CalculatorFormProps) {
  return (
    <section
      aria-labelledby="calculator-heading"
      className="flex h-full flex-col border border-[#ECE8E1]/10 bg-[#161F2A] p-5 sm:p-7"
    >
      <div className="mb-6">
        <h1
          id="calculator-heading"
          className="font-display text-3xl font-bold tracking-[0.02em] text-[#ECE8E1] sm:text-4xl"
        >
          Quy đổi giá skin
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#A8B2BC]">
          Nhập giá VP của skin và số VP bạn đang có để tìm tổ hợp gói nạp tiết kiệm nhất.
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col gap-5">
        <div>
          <label
            htmlFor="skin-name"
            className="mb-2 flex items-baseline justify-between gap-2 text-sm font-medium text-[#ECE8E1]"
          >
            <span>Tên skin</span>
            <span className="text-xs font-normal text-[#8F9CA9]">Không bắt buộc</span>
          </label>
          <input
            id="skin-name"
            name="skinName"
            type="text"
            maxLength={80}
            value={skinName}
            onChange={(e) => onSkinNameChange(e.target.value)}
            placeholder="Ví dụ: Vandal Reaver"
            autoComplete="off"
            className="h-12 w-full border border-[#ECE8E1]/14 bg-[#0D141C] px-3.5 text-sm text-[#ECE8E1] placeholder:text-[#788694] transition-colors duration-150 hover:border-[#ECE8E1]/28 focus:border-[#FF4655] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="skin-price"
            className="mb-2 flex items-baseline justify-between gap-2 text-sm font-medium text-[#ECE8E1]"
          >
            <span>
              Giá skin <span className="text-[#FF6B77]" aria-hidden="true">*</span>
            </span>
            <span className="text-xs font-normal text-[#8F9CA9]">Bắt buộc</span>
          </label>
          <div className="relative">
            <input
              ref={skinPriceRef}
              id="skin-price"
              name="skinPrice"
              type="text"
              inputMode="numeric"
              required
              value={skinPriceInput}
              onChange={(e) => onSkinPriceChange(e.target.value)}
              onBlur={onSkinPriceBlur}
              placeholder="Ví dụ: 1.775"
              autoComplete="off"
              aria-invalid={Boolean(errors.skinPrice)}
              aria-describedby={errors.skinPrice ? 'skin-price-error' : undefined}
              className={`h-12 w-full border bg-[#0D141C] pl-3.5 pr-14 font-mono text-base font-medium tabular-nums text-[#ECE8E1] placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-[#788694] transition-colors duration-150 focus:outline-none ${
                errors.skinPrice
                  ? 'border-[#FF6B77] focus:border-[#FF6B77]'
                  : 'border-[#ECE8E1]/14 hover:border-[#ECE8E1]/28 focus:border-[#FF4655]'
              }`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 font-mono text-xs font-semibold tracking-wider text-[#8F9CA9]"
            >
              VP
            </span>
          </div>
          {errors.skinPrice && (
            <p
              id="skin-price-error"
              role="alert"
              className="mt-2 flex items-start gap-1.5 text-xs leading-snug text-[#FF808B]"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.skinPrice}</span>
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="current-vp"
            className="mb-2 flex items-baseline justify-between gap-2 text-sm font-medium text-[#ECE8E1]"
          >
            <span>VP hiện có trong tài khoản</span>
            <span className="text-xs font-normal text-[#8F9CA9]">Mặc định 0</span>
          </label>
          <div className="relative">
            <input
              ref={currentVpRef}
              id="current-vp"
              name="currentVp"
              type="text"
              inputMode="numeric"
              value={currentVpInput}
              onChange={(e) => onCurrentVpChange(e.target.value)}
              onBlur={onCurrentVpBlur}
              placeholder="0"
              autoComplete="off"
              aria-invalid={Boolean(errors.currentVp)}
              aria-describedby={errors.currentVp ? 'current-vp-error' : undefined}
              className={`h-12 w-full border bg-[#0D141C] pl-3.5 pr-14 font-mono text-base font-medium tabular-nums text-[#ECE8E1] placeholder:text-[#788694] transition-colors duration-150 focus:outline-none ${
                errors.currentVp
                  ? 'border-[#FF6B77] focus:border-[#FF6B77]'
                  : 'border-[#ECE8E1]/14 hover:border-[#ECE8E1]/28 focus:border-[#FF4655]'
              }`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 font-mono text-xs font-semibold tracking-wider text-[#8F9CA9]"
            >
              VP
            </span>
          </div>
          {errors.currentVp && (
            <p
              id="current-vp-error"
              role="alert"
              className="mt-2 flex items-start gap-1.5 text-xs leading-snug text-[#FF808B]"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.currentVp}</span>
            </p>
          )}
        </div>

        <div className="border-t border-[#ECE8E1]/10 pt-5">
          <div className="mb-3 text-xs font-medium text-[#A8B2BC]">Mức giá skin phổ biến</div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
            {POPULAR_SKIN_PRICES.map((price) => {
              const isSelected = activeSkinPrice === price && !errors.skinPrice;
              return (
                <button
                  key={price}
                  type="button"
                  onClick={() => onSelectPreset(price)}
                  aria-pressed={isSelected}
                  className={`h-11 cursor-pointer border px-2 font-mono text-xs font-medium tabular-nums whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] ${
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

        <div className="mt-auto pt-2">
          <button
            type="submit"
            className="valo-chamfer h-12 w-full cursor-pointer bg-[#D92B3A] px-6 text-sm font-bold tracking-[0.08em] text-[#FFFFFF] whitespace-nowrap transition-colors duration-150 hover:bg-[#C12331] active:bg-[#A91D29] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ECE8E1]"
          >
            TÍNH GIÁ NGAY
          </button>
        </div>
      </form>
    </section>
  );
}
