import type { FormEvent, RefObject } from 'react';
import type { RpInputMode } from '../types/pricing';
import type { RpFieldErrors } from '../utils/format';
import { RpInputFields } from './RpInputFields';

interface UpgradeFormProps {
  mode: RpInputMode;
  currentRpInput: string;
  upgradeLevelsInput: string;
  variantsInput: string;
  directRpInput: string;
  parsedLevels: number | null;
  parsedVariants: number | null;
  errors: RpFieldErrors;
  currentRpRef: RefObject<HTMLInputElement | null>;
  upgradeLevelsRef: RefObject<HTMLInputElement | null>;
  variantsRef: RefObject<HTMLInputElement | null>;
  directRpRef: RefObject<HTMLInputElement | null>;
  onModeChange: (mode: RpInputMode) => void;
  onCurrentRpChange: (value: string) => void;
  onUpgradeLevelsChange: (value: string) => void;
  onVariantsChange: (value: string) => void;
  onDirectRpChange: (value: string) => void;
  onBlurField: (field: keyof RpFieldErrors) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function UpgradeForm(props: UpgradeFormProps) {
  return (
    <section
      aria-labelledby="upgrade-heading"
      className="flex h-full flex-col border border-[#ECE8E1]/10 bg-[#161F2A] p-5 sm:p-7"
    >
      <div className="mb-6">
        <h1
          id="upgrade-heading"
          className="font-display text-3xl font-bold tracking-[0.02em] text-[#ECE8E1] sm:text-4xl"
        >
          Tính Radianite nâng cấp
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#A8B2BC]">
          Tính lượng RP cần mua và tìm tổ hợp gói Radianite tốn ít VP nhất.
        </p>
      </div>

      <form onSubmit={props.onSubmit} noValidate className="flex flex-1 flex-col gap-5">
        <RpInputFields
          idPrefix="upgrade"
          mode={props.mode}
          currentRpInput={props.currentRpInput}
          upgradeLevelsInput={props.upgradeLevelsInput}
          variantsInput={props.variantsInput}
          directRpInput={props.directRpInput}
          parsedLevels={props.parsedLevels}
          parsedVariants={props.parsedVariants}
          errors={props.errors}
          currentRpRef={props.currentRpRef}
          upgradeLevelsRef={props.upgradeLevelsRef}
          variantsRef={props.variantsRef}
          directRpRef={props.directRpRef}
          onModeChange={props.onModeChange}
          onCurrentRpChange={props.onCurrentRpChange}
          onUpgradeLevelsChange={props.onUpgradeLevelsChange}
          onVariantsChange={props.onVariantsChange}
          onDirectRpChange={props.onDirectRpChange}
          onBlurField={props.onBlurField}
        />

        <div className="mt-auto pt-2">
          <button
            type="submit"
            className="valo-chamfer h-12 w-full cursor-pointer bg-[#D92B3A] px-6 text-sm font-bold tracking-[0.08em] text-[#FFFFFF] whitespace-nowrap transition-colors duration-150 hover:bg-[#C12331] active:bg-[#A91D29] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ECE8E1]"
          >
            TÍNH CHI PHÍ RP
          </button>
        </div>
      </form>
    </section>
  );
}
