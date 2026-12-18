/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { type FormEvent, useMemo, useRef, useState } from 'react';
import { CalculatorForm } from './components/CalculatorForm';
import { CombinedForm } from './components/CombinedForm';
import { CombinedResultPanel } from './components/CombinedResultPanel';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PricingReferenceTable } from './components/PricingReferenceTable';
import { ResultPanel } from './components/ResultPanel';
import { SettingsModal, type SettingsTab } from './components/SettingsModal';
import { UpgradeForm } from './components/UpgradeForm';
import { UpgradeResultPanel } from './components/UpgradeResultPanel';
import type { ActiveTab, RpInputMode, RpPackage, VpPackage } from './types/pricing';
import {
  formatNumber,
  type RpFieldErrors,
  validateCalculatorInputs,
  validateRpInputs,
} from './utils/format';
import {
  optimizeCombinedSkinUpgrade,
  optimizeRpPurchase,
  optimizeTopUp,
} from './utils/optimizer';
import {
  arePackagesDefault,
  areRpPackagesDefault,
  cloneDefaultPackages,
  cloneDefaultRpPackages,
  loadStoredPackages,
  loadStoredRpPackages,
  saveStoredPackages,
  saveStoredRpPackages,
} from './utils/storage';

const INITIAL_SKIN_PRICE_VP = 1775;

const TABS: readonly { id: ActiveTab; label: string }[] = [
  { id: 'skin', label: 'MUA SKIN' },
  { id: 'upgrade', label: 'NÂNG CẤP SKIN' },
  { id: 'combined', label: 'TỔNG CHI PHÍ' },
] as const;

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('skin');

  // Persisted VP & RP package tables
  const [packages, setPackages] = useState<VpPackage[]>(() => loadStoredPackages());
  const [rpPackages, setRpPackages] = useState<RpPackage[]>(() => loadStoredRpPackages());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('vp');

  // Shared Skin / VP inputs
  const [skinName, setSkinName] = useState('');
  const [skinPriceInput, setSkinPriceInput] = useState(() => formatNumber(INITIAL_SKIN_PRICE_VP));
  const [currentVpInput, setCurrentVpInput] = useState('0');
  const [skinTouched, setSkinTouched] = useState({ skinPrice: false, currentVp: false });
  const [skinSubmitted, setSkinSubmitted] = useState(false);

  // Shared Radianite (RP) inputs (default: 3 upgrade levels + 1 color variant = 45 RP)
  const [rpMode, setRpMode] = useState<RpInputMode>('breakdown');
  const [currentRpInput, setCurrentRpInput] = useState('0');
  const [upgradeLevelsInput, setUpgradeLevelsInput] = useState('3');
  const [variantsInput, setVariantsInput] = useState('1');
  const [directRpInput, setDirectRpInput] = useState('45');
  const [rpTouched, setRpTouched] = useState<Record<keyof RpFieldErrors, boolean>>({
    currentRp: false,
    upgradeLevels: false,
    variants: false,
    directRp: false,
  });
  const [rpSubmitted, setRpSubmitted] = useState(false);
  const [combinedSubmitted, setCombinedSubmitted] = useState(false);

  // Refs for focus on invalid submit & smooth scroll to result on mobile
  const skinPriceRef = useRef<HTMLInputElement | null>(null);
  const currentVpRef = useRef<HTMLInputElement | null>(null);
  const currentRpRef = useRef<HTMLInputElement | null>(null);
  const upgradeLevelsRef = useRef<HTMLInputElement | null>(null);
  const variantsRef = useRef<HTMLInputElement | null>(null);
  const directRpRef = useRef<HTMLInputElement | null>(null);
  const resultPanelRef = useRef<HTMLElement | null>(null);

  // Validations
  const skinValidation = useMemo(
    () => validateCalculatorInputs(skinPriceInput, currentVpInput),
    [skinPriceInput, currentVpInput]
  );

  const rpValidationUpgrade = useMemo(
    () =>
      validateRpInputs({
        mode: rpMode,
        currentRpRaw: currentRpInput,
        upgradeLevelsRaw: upgradeLevelsInput,
        variantsRaw: variantsInput,
        directRpRaw: directRpInput,
        allowZeroDirect: false,
      }),
    [rpMode, currentRpInput, upgradeLevelsInput, variantsInput, directRpInput]
  );

  const rpValidationCombined = useMemo(
    () =>
      validateRpInputs({
        mode: rpMode,
        currentRpRaw: currentRpInput,
        upgradeLevelsRaw: upgradeLevelsInput,
        variantsRaw: variantsInput,
        directRpRaw: directRpInput,
        allowZeroDirect: true,
      }),
    [rpMode, currentRpInput, upgradeLevelsInput, variantsInput, directRpInput]
  );

  const showSkinErrors = skinSubmitted || (activeTab === 'combined' && combinedSubmitted);
  const visibleSkinErrors = useMemo(
    () => ({
      skinPrice:
        showSkinErrors || skinTouched.skinPrice ? skinValidation.errors.skinPrice : undefined,
      currentVp:
        showSkinErrors || skinTouched.currentVp ? skinValidation.errors.currentVp : undefined,
    }),
    [showSkinErrors, skinTouched, skinValidation.errors]
  );

  const buildVisibleRpErrors = (
    raw: RpFieldErrors,
    forceAll: boolean
  ): RpFieldErrors => ({
    currentRp: forceAll || rpTouched.currentRp ? raw.currentRp : undefined,
    upgradeLevels: forceAll || rpTouched.upgradeLevels ? raw.upgradeLevels : undefined,
    variants: forceAll || rpTouched.variants ? raw.variants : undefined,
    directRp: forceAll || rpTouched.directRp ? raw.directRp : undefined,
  });

  const visibleRpErrorsUpgrade = useMemo(
    () => buildVisibleRpErrors(rpValidationUpgrade.errors, rpSubmitted),
    [rpValidationUpgrade.errors, rpSubmitted, rpTouched]
  );

  const visibleRpErrorsCombined = useMemo(
    () => buildVisibleRpErrors(rpValidationCombined.errors, combinedSubmitted),
    [rpValidationCombined.errors, combinedSubmitted, rpTouched]
  );

  // Optimization results
  const skinResult = useMemo(() => {
    if (
      !skinValidation.valid ||
      skinValidation.skinPrice === null ||
      skinValidation.currentVp === null
    ) {
      return null;
    }
    return optimizeTopUp(skinValidation.skinPrice, skinValidation.currentVp, packages, skinName);
  }, [skinValidation, packages, skinName]);

  const rpResult = useMemo(() => {
    if (
      !rpValidationUpgrade.valid ||
      rpValidationUpgrade.currentRp === null ||
      rpValidationUpgrade.upgradeLevels === null ||
      rpValidationUpgrade.variants === null ||
      rpValidationUpgrade.directRp === null
    ) {
      return null;
    }
    return optimizeRpPurchase(
      {
        mode: rpMode,
        currentRp: rpValidationUpgrade.currentRp,
        upgradeLevels: rpValidationUpgrade.upgradeLevels,
        variants: rpValidationUpgrade.variants,
        directRp: rpValidationUpgrade.directRp,
      },
      rpPackages
    );
  }, [rpValidationUpgrade, rpMode, rpPackages]);

  const combinedResult = useMemo(() => {
    if (
      !skinValidation.valid ||
      skinValidation.skinPrice === null ||
      skinValidation.currentVp === null ||
      !rpValidationCombined.valid ||
      rpValidationCombined.currentRp === null ||
      rpValidationCombined.upgradeLevels === null ||
      rpValidationCombined.variants === null ||
      rpValidationCombined.directRp === null
    ) {
      return null;
    }
    return optimizeCombinedSkinUpgrade({
      skinName,
      skinPrice: skinValidation.skinPrice,
      currentVp: skinValidation.currentVp,
      rpInput: {
        mode: rpMode,
        currentRp: rpValidationCombined.currentRp,
        upgradeLevels: rpValidationCombined.upgradeLevels,
        variants: rpValidationCombined.variants,
        directRp: rpValidationCombined.directRp,
      },
      vpPackages: packages,
      rpPackages,
    });
  }, [skinValidation, rpValidationCombined, skinName, rpMode, packages, rpPackages]);

  const isVpCustomized = useMemo(() => !arePackagesDefault(packages), [packages]);
  const isRpCustomized = useMemo(() => !areRpPackagesDefault(rpPackages), [rpPackages]);

  // VP package CRUD
  const updateVpPackages = (updater: (prev: VpPackage[]) => VpPackage[]) => {
    setPackages((prev) => {
      const next = updater(prev);
      saveStoredPackages(next);
      return next;
    });
  };

  const handleAddPackage = (name: string, vp: number, priceVnd: number) => {
    const id = `pkg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    updateVpPackages((prev) => [...prev, { id, name, vp, priceVnd }]);
  };

  const handleUpdatePackage = (id: string, name: string, vp: number, priceVnd: number) => {
    updateVpPackages((prev) =>
      prev.map((pkg) => (pkg.id === id ? { ...pkg, name, vp, priceVnd } : pkg))
    );
  };

  const handleDeletePackage = (id: string) => {
    updateVpPackages((prev) => prev.filter((pkg) => pkg.id !== id));
  };

  const handleResetDefaults = () => {
    updateVpPackages(() => cloneDefaultPackages());
  };

  // RP package CRUD
  const updateRpPackages = (updater: (prev: RpPackage[]) => RpPackage[]) => {
    setRpPackages((prev) => {
      const next = updater(prev);
      saveStoredRpPackages(next);
      return next;
    });
  };

  const handleAddRpPackage = (name: string, rp: number, priceVp: number) => {
    const id = `rp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    updateRpPackages((prev) => [...prev, { id, name, rp, priceVp }]);
  };

  const handleUpdateRpPackage = (id: string, name: string, rp: number, priceVp: number) => {
    updateRpPackages((prev) =>
      prev.map((pkg) => (pkg.id === id ? { ...pkg, name, rp, priceVp } : pkg))
    );
  };

  const handleDeleteRpPackage = (id: string) => {
    updateRpPackages((prev) => prev.filter((pkg) => pkg.id !== id));
  };

  const handleResetRpDefaults = () => {
    updateRpPackages(() => cloneDefaultRpPackages());
  };

  const openSettings = (tab?: SettingsTab) => {
    setSettingsInitialTab(tab ?? (activeTab === 'upgrade' ? 'rp' : 'vp'));
    setIsSettingsOpen(true);
  };

  const scrollToResultOnMobile = () => {
    if (window.matchMedia('(max-width: 1023px)').matches) {
      resultPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const focusFirstRpError = (errs: RpFieldErrors) => {
    if (errs.upgradeLevels) upgradeLevelsRef.current?.focus();
    else if (errs.variants) variantsRef.current?.focus();
    else if (errs.directRp) directRpRef.current?.focus();
    else if (errs.currentRp) currentRpRef.current?.focus();
  };

  const handleSelectPreset = (vp: number) => {
    setSkinPriceInput(formatNumber(vp));
    setSkinTouched((prev) => ({ ...prev, skinPrice: true }));
    if (skinValidation.errors.currentVp) {
      setSkinSubmitted(true);
      currentVpRef.current?.focus();
    }
  };

  const handleSkinSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSkinSubmitted(true);
    setSkinTouched({ skinPrice: true, currentVp: true });
    if (!skinValidation.valid) {
      if (skinValidation.errors.skinPrice) skinPriceRef.current?.focus();
      else if (skinValidation.errors.currentVp) currentVpRef.current?.focus();
      return;
    }
    scrollToResultOnMobile();
  };

  const handleRpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRpSubmitted(true);
    setRpTouched({ currentRp: true, upgradeLevels: true, variants: true, directRp: true });
    if (!rpValidationUpgrade.valid) {
      focusFirstRpError(rpValidationUpgrade.errors);
      return;
    }
    scrollToResultOnMobile();
  };

  const handleCombinedSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCombinedSubmitted(true);
    setSkinTouched({ skinPrice: true, currentVp: true });
    setRpTouched({ currentRp: true, upgradeLevels: true, variants: true, directRp: true });
    if (!skinValidation.valid) {
      if (skinValidation.errors.skinPrice) skinPriceRef.current?.focus();
      else if (skinValidation.errors.currentVp) currentVpRef.current?.focus();
      return;
    }
    if (!rpValidationCombined.valid) {
      focusFirstRpError(rpValidationCombined.errors);
      return;
    }
    scrollToResultOnMobile();
  };

  const handleRpBlurField = (field: keyof RpFieldErrors) => {
    setRpTouched((prev) => ({ ...prev, [field]: true }));
  };

  const hasAnyRpError = (errs: RpFieldErrors) =>
    Boolean(errs.currentRp || errs.upgradeLevels || errs.variants || errs.directRp);

  return (
    <div className="flex min-h-screen flex-col bg-[#0F1720] text-[#ECE8E1]">
      <Header
        onOpenSettings={() => openSettings()}
        isCustomized={isVpCustomized || isRpCustomized}
      />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pt-8">
        {/* 3 primary calculator tabs */}
        <div
          id="calculator"
          className="scroll-mt-24 mb-5 border-b border-[#ECE8E1]/12 sm:mb-6"
        >
          <div
            role="tablist"
            aria-label="Chế độ tính toán"
            className="grid grid-cols-3 sm:inline-flex sm:gap-8"
          >
            {TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={isSelected}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-12 cursor-pointer border-b-2 px-2 font-display text-base font-bold tracking-[0.06em] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] sm:h-11 sm:px-1 sm:text-lg ${
                    isSelected
                      ? 'border-[#FF4655] text-[#ECE8E1]'
                      : 'border-transparent text-[#8F9CA9] hover:text-[#ECE8E1]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab 1: Buy Skin */}
        {activeTab === 'skin' && (
          <div
            role="tabpanel"
            id="panel-skin"
            aria-labelledby="tab-skin"
            className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-7"
          >
            <div className="lg:col-span-5">
              <CalculatorForm
                skinName={skinName}
                skinPriceInput={skinPriceInput}
                currentVpInput={currentVpInput}
                activeSkinPrice={skinValidation.skinPrice}
                errors={visibleSkinErrors}
                skinPriceRef={skinPriceRef}
                currentVpRef={currentVpRef}
                onSkinNameChange={setSkinName}
                onSkinPriceChange={setSkinPriceInput}
                onCurrentVpChange={setCurrentVpInput}
                onSkinPriceBlur={() => setSkinTouched((prev) => ({ ...prev, skinPrice: true }))}
                onCurrentVpBlur={() => setSkinTouched((prev) => ({ ...prev, currentVp: true }))}
                onSelectPreset={handleSelectPreset}
                onSubmit={handleSkinSubmit}
              />
            </div>

            <div className="lg:col-span-7">
              <ResultPanel
                result={skinResult}
                hasValidationError={Boolean(
                  visibleSkinErrors.skinPrice || visibleSkinErrors.currentVp
                )}
                onOpenSettings={() => openSettings('vp')}
                panelRef={resultPanelRef}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Upgrade Skin (RP) */}
        {activeTab === 'upgrade' && (
          <div
            role="tabpanel"
            id="panel-upgrade"
            aria-labelledby="tab-upgrade"
            className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-7"
          >
            <div className="lg:col-span-5">
              <UpgradeForm
                mode={rpMode}
                currentRpInput={currentRpInput}
                upgradeLevelsInput={upgradeLevelsInput}
                variantsInput={variantsInput}
                directRpInput={directRpInput}
                parsedLevels={rpValidationUpgrade.upgradeLevels}
                parsedVariants={rpValidationUpgrade.variants}
                errors={visibleRpErrorsUpgrade}
                currentRpRef={currentRpRef}
                upgradeLevelsRef={upgradeLevelsRef}
                variantsRef={variantsRef}
                directRpRef={directRpRef}
                onModeChange={setRpMode}
                onCurrentRpChange={setCurrentRpInput}
                onUpgradeLevelsChange={setUpgradeLevelsInput}
                onVariantsChange={setVariantsInput}
                onDirectRpChange={setDirectRpInput}
                onBlurField={handleRpBlurField}
                onSubmit={handleRpSubmit}
              />
            </div>

            <div className="lg:col-span-7">
              <UpgradeResultPanel
                result={rpResult}
                hasValidationError={hasAnyRpError(visibleRpErrorsUpgrade)}
                onOpenRpSettings={() => openSettings('rp')}
                onSwitchToCombined={() => setActiveTab('combined')}
                panelRef={resultPanelRef}
              />
            </div>
          </div>
        )}

        {/* Tab 3: Combined Total Cost (Skin + Upgrade) */}
        {activeTab === 'combined' && (
          <div
            role="tabpanel"
            id="panel-combined"
            aria-labelledby="tab-combined"
            className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-7"
          >
            <div className="lg:col-span-5">
              <CombinedForm
                skinName={skinName}
                skinPriceInput={skinPriceInput}
                currentVpInput={currentVpInput}
                activeSkinPrice={skinValidation.skinPrice}
                skinErrors={visibleSkinErrors}
                rpMode={rpMode}
                currentRpInput={currentRpInput}
                upgradeLevelsInput={upgradeLevelsInput}
                variantsInput={variantsInput}
                directRpInput={directRpInput}
                parsedLevels={rpValidationCombined.upgradeLevels}
                parsedVariants={rpValidationCombined.variants}
                rpErrors={visibleRpErrorsCombined}
                skinPriceRef={skinPriceRef}
                currentVpRef={currentVpRef}
                currentRpRef={currentRpRef}
                upgradeLevelsRef={upgradeLevelsRef}
                variantsRef={variantsRef}
                directRpRef={directRpRef}
                onSkinNameChange={setSkinName}
                onSkinPriceChange={setSkinPriceInput}
                onCurrentVpChange={setCurrentVpInput}
                onSkinPriceBlur={() => setSkinTouched((prev) => ({ ...prev, skinPrice: true }))}
                onCurrentVpBlur={() => setSkinTouched((prev) => ({ ...prev, currentVp: true }))}
                onSelectPreset={handleSelectPreset}
                onRpModeChange={setRpMode}
                onCurrentRpChange={setCurrentRpInput}
                onUpgradeLevelsChange={setUpgradeLevelsInput}
                onVariantsChange={setVariantsInput}
                onDirectRpChange={setDirectRpInput}
                onRpBlurField={handleRpBlurField}
                onSubmit={handleCombinedSubmit}
              />
            </div>

            <div className="lg:col-span-7">
              <CombinedResultPanel
                result={combinedResult}
                hasValidationError={
                  Boolean(visibleSkinErrors.skinPrice || visibleSkinErrors.currentVp) ||
                  hasAnyRpError(visibleRpErrorsCombined)
                }
                onOpenSettings={(tab) => openSettings(tab)}
                panelRef={resultPanelRef}
              />
            </div>
          </div>
        )}

        <div className="mt-6 lg:mt-8">
          <PricingReferenceTable
            packages={packages}
            rpPackages={rpPackages}
            isVpCustomized={isVpCustomized}
            isRpCustomized={isRpCustomized}
            preferredTab={activeTab === 'upgrade' ? 'rp' : 'vp'}
            onOpenSettings={(tab) => openSettings(tab)}
          />
        </div>
      </main>

      <Footer />

      <SettingsModal
        isOpen={isSettingsOpen}
        initialTab={settingsInitialTab}
        packages={packages}
        rpPackages={rpPackages}
        isCustomized={isVpCustomized}
        isRpCustomized={isRpCustomized}
        onClose={() => setIsSettingsOpen(false)}
        onAddPackage={handleAddPackage}
        onUpdatePackage={handleUpdatePackage}
        onDeletePackage={handleDeletePackage}
        onResetDefaults={handleResetDefaults}
        onAddRpPackage={handleAddRpPackage}
        onUpdateRpPackage={handleUpdateRpPackage}
        onDeleteRpPackage={handleDeleteRpPackage}
        onResetRpDefaults={handleResetRpDefaults}
      />
    </div>
  );
}
