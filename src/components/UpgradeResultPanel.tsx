import { AlertTriangle, ArrowRight, CheckCircle2, Settings } from 'lucide-react';
import type { RefObject } from 'react';
import type { RpOptimizationResult } from '../types/pricing';
import { formatNumber, formatRp, formatVp } from '../utils/format';

interface UpgradeResultPanelProps {
  result: RpOptimizationResult | null;
  hasValidationError: boolean;
  onOpenRpSettings: () => void;
  onSwitchToCombined: () => void;
  panelRef: RefObject<HTMLElement | null>;
}

export function UpgradeResultPanel({
  result,
  hasValidationError,
  onOpenRpSettings,
  onSwitchToCombined,
  panelRef,
}: UpgradeResultPanelProps) {
  if (!result) {
    return (
      <section
        ref={panelRef}
        aria-labelledby="upgrade-result-heading"
        aria-live="polite"
        className="flex h-full min-h-[420px] flex-col items-start justify-center border border-[#ECE8E1]/10 bg-[#161F2A] p-6 sm:p-8"
      >
        <h2
          id="upgrade-result-heading"
          className="font-display text-2xl font-bold tracking-[0.02em] text-[#ECE8E1] sm:text-3xl"
        >
          {hasValidationError ? 'Kiểm tra lại thông tin đã nhập' : 'Chưa có kết quả tính toán'}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#A8B2BC]">
          {hasValidationError
            ? 'Vui lòng sửa các trường đang báo lỗi ở bên trái để hệ thống tìm gói mua RP tối ưu.'
            : 'Chọn số cấp nâng cấp, biến thể màu hoặc nhập trực tiếp tổng RP cần dùng ở bên trái.'}
        </p>
      </section>
    );
  }

  const isNoPackages = result.status === 'no-packages';
  const isAlreadyEnough = result.status === 'already-enough';

  return (
    <section
      ref={panelRef}
      aria-labelledby="upgrade-result-heading"
      aria-live="polite"
      className="flex h-full flex-col border border-[#ECE8E1]/10 bg-[#161F2A] p-5 sm:p-7"
    >
      {/* Hero VP cost readout */}
      <div className="border-b border-[#ECE8E1]/10 pb-6">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#A8B2BC]">
          <span className="font-mono tabular-nums">
            Tổng RP cần dùng: {formatRp(result.totalRpNeeded)}
          </span>
          {result.mode === 'breakdown' && (result.upgradeLevels > 0 || result.variants > 0) && (
            <>
              <span aria-hidden="true" className="text-[#667380]">
                ·
              </span>
              <span className="text-xs text-[#8F9CA9]">
                {result.upgradeLevels} cấp ({formatRp(result.levelsRp)}) + {result.variants} biến thể (
                {formatRp(result.variantsRp)})
              </span>
            </>
          )}
        </div>

        <h2 id="upgrade-result-heading" className="mt-4 text-sm font-medium text-[#A8B2BC]">
          Tổng VP phải chi để mua RP
        </h2>

        {isNoPackages ? (
          <div className="mt-3">
            <p className="flex items-start gap-2.5 text-base font-medium text-[#FF808B]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Không có gói mua RP nào trong bảng giá để tính toán.</span>
            </p>
            <button
              type="button"
              onClick={onOpenRpSettings}
              className="mt-4 inline-flex h-10 cursor-pointer items-center gap-2 border border-[#ECE8E1]/20 bg-[#0D141C] px-4 text-sm font-medium text-[#ECE8E1] transition-colors duration-150 hover:border-[#FF4655] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655]"
            >
              <Settings className="h-4 w-4 text-[#A8B2BC]" aria-hidden="true" />
              <span>Mở cài đặt bảng giá RP</span>
            </button>
          </div>
        ) : (
          <div className="mt-1.5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span
                data-testid="rp-total-vp-value"
                className="font-display text-5xl font-bold leading-none tracking-[0.01em] tabular-nums text-[#ECE8E1] sm:text-6xl lg:text-[68px]"
              >
                {formatNumber(result.totalVpCost)}
              </span>
              <span className="font-display text-2xl font-bold tracking-[0.04em] text-[#FF4655] sm:text-3xl">
                VP
              </span>
            </div>

            {isAlreadyEnough ? (
              <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#4ADE80]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {result.totalRpNeeded === 0
                    ? 'Chưa chọn cấp nâng cấp hoặc biến thể nào.'
                    : 'Bạn đã có đủ RP, không cần mua thêm.'}
                </span>
              </p>
            ) : (
              <p className="mt-2.5 text-sm text-[#A8B2BC]">
                RP còn dư sau khi mở:{' '}
                <span className="font-mono font-semibold tabular-nums text-[#ECE8E1]">
                  {formatRp(result.leftoverRp)}
                </span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* 6 RP metrics */}
      <dl className="grid grid-cols-2 gap-x-5 gap-y-5 border-b border-[#ECE8E1]/10 py-6 sm:grid-cols-3 sm:gap-x-6">
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Tổng RP cần dùng</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#ECE8E1]">
            {formatRp(result.totalRpNeeded)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">RP hiện có</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#ECE8E1]">
            {formatRp(result.currentRp)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">RP cần mua</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#FF6B77]">
            {formatRp(result.rpToBuy)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Tổng VP phải chi</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#ECE8E1]">
            {isNoPackages ? '—' : formatVp(result.totalVpCost)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Tổng RP nhận được</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#ECE8E1]">
            {isNoPackages ? '—' : formatRp(result.totalRpReceived)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">RP còn dư</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#ECE8E1]">
            {isNoPackages ? '—' : formatRp(result.leftoverRp)}
          </dd>
        </div>
      </dl>

      {/* RP package breakdown table */}
      <div className="flex flex-1 flex-col pt-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-[#ECE8E1]">Các gói RP cần mua</h3>
          {result.status === 'ok' && (
            <span className="font-mono text-xs tabular-nums text-[#8F9CA9]">
              Tổng {formatNumber(result.totalPackageCount)} gói
            </span>
          )}
        </div>

        {result.status === 'ok' ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px] sm:text-sm">
              <thead>
                <tr className="border-b border-[#ECE8E1]/12 text-left text-xs font-medium text-[#8F9CA9]">
                  <th scope="col" className="pb-2.5 pr-2 font-medium sm:pr-4">
                    Gói RP
                  </th>
                  <th scope="col" className="px-2 pb-2.5 text-right font-medium whitespace-nowrap sm:px-3">
                    <span className="sm:hidden">SL</span>
                    <span className="hidden sm:inline">Số lượng</span>
                  </th>
                  <th scope="col" className="pb-2.5 pl-2 text-right font-medium whitespace-nowrap sm:pl-4">
                    Thành tiền
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8E1]/8">
                {result.items.map((item) => (
                  <tr
                    key={item.pkg.id}
                    className="transition-colors duration-150 hover:bg-[#ECE8E1]/[0.03]"
                  >
                    <td className="py-3 pr-2 sm:pr-4">
                      <div className="font-medium text-[#ECE8E1]">{item.pkg.name}</div>
                      <div className="mt-0.5 font-mono text-[11px] leading-snug tabular-nums text-[#8F9CA9] sm:text-xs">
                        <span className="hidden sm:inline">{formatRp(item.pkg.rp)} · </span>
                        {formatVp(item.pkg.priceVp)}/gói
                      </div>
                    </td>
                    <td className="px-2 py-3 text-right font-mono font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:px-3">
                      {formatNumber(item.quantity)}
                    </td>
                    <td className="py-3 pl-2 text-right font-mono font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:pl-4">
                      {formatVp(item.subtotalVp)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[#ECE8E1]/16">
                  <th scope="row" className="pt-3 pr-2 text-left text-[13px] font-semibold text-[#ECE8E1] sm:pr-4 sm:text-sm">
                    Tổng cộng
                  </th>
                  <td className="px-2 pt-3 text-right font-mono text-[13px] font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:px-3 sm:text-sm">
                    {formatNumber(result.totalPackageCount)}
                  </td>
                  <td className="pt-3 pl-2 text-right font-mono text-[13px] font-semibold tabular-nums text-[#FF6B77] whitespace-nowrap sm:pl-4 sm:text-sm">
                    {formatVp(result.totalVpCost)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <p className="py-4 text-sm text-[#8F9CA9]">
            {isAlreadyEnough
              ? 'Không cần mua thêm gói RP nào.'
              : 'Hãy thêm ít nhất một gói RP hoặc khôi phục bảng giá mặc định trong phần Cài đặt.'}
          </p>
        )}

        <div className="mt-auto flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-[#8F9CA9]">
            Ưu tiên tổng VP thấp nhất; khi cùng mức VP, ưu tiên phương án dư ít RP nhất.
          </p>
          {result.status === 'ok' && (
            <button
              type="button"
              onClick={onSwitchToCombined}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 border border-[#ECE8E1]/18 bg-[#0D141C] px-3.5 text-xs font-medium text-[#ECE8E1] whitespace-nowrap transition-colors duration-150 hover:border-[#FF4655] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655]"
            >
              <span>Quy đổi sang VNĐ</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#A8B2BC]" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
