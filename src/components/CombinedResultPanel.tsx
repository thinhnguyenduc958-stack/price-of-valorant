import { AlertTriangle, CheckCircle2, Settings } from 'lucide-react';
import type { RefObject } from 'react';
import type { CombinedOptimizationResult } from '../types/pricing';
import { formatNumber, formatRp, formatVnd, formatVp } from '../utils/format';

interface CombinedResultPanelProps {
  result: CombinedOptimizationResult | null;
  hasValidationError: boolean;
  onOpenSettings: (tab: 'vp' | 'rp') => void;
  panelRef: RefObject<HTMLElement | null>;
}

export function CombinedResultPanel({
  result,
  hasValidationError,
  onOpenSettings,
  panelRef,
}: CombinedResultPanelProps) {
  if (!result) {
    return (
      <section
        ref={panelRef}
        aria-labelledby="combined-result-heading"
        aria-live="polite"
        className="flex h-full min-h-[420px] flex-col items-start justify-center border border-[#ECE8E1]/10 bg-[#161F2A] p-6 sm:p-8"
      >
        <h2
          id="combined-result-heading"
          className="font-display text-2xl font-bold tracking-[0.02em] text-[#ECE8E1] sm:text-3xl"
        >
          {hasValidationError ? 'Kiểm tra lại thông tin đã nhập' : 'Chưa có kết quả tính toán'}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#A8B2BC]">
          {hasValidationError
            ? 'Vui lòng sửa các trường đang báo lỗi ở bên trái để hệ thống tính tổng chi phí tối ưu.'
            : 'Nhập giá skin, số VP/RP hiện có và mức nâng cấp muốn mở để xem toàn bộ chi phí VNĐ.'}
        </p>
      </section>
    );
  }

  const isNoRp = result.status === 'no-rp-packages';
  const isNoVp = result.status === 'no-vp-packages';
  const isMissingTable = isNoRp || isNoVp;
  const isAlreadyEnough = result.status === 'already-enough';

  return (
    <section
      ref={panelRef}
      aria-labelledby="combined-result-heading"
      aria-live="polite"
      className="flex h-full flex-col border border-[#ECE8E1]/10 bg-[#161F2A] p-5 sm:p-7"
    >
      {/* Hero total VNĐ readout */}
      <div className="border-b border-[#ECE8E1]/10 pb-6">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#A8B2BC]">
          {result.skinName && (
            <>
              <span className="font-semibold text-[#ECE8E1]">{result.skinName}</span>
              <span aria-hidden="true" className="text-[#667380]">
                ·
              </span>
            </>
          )}
          <span className="font-mono tabular-nums">{formatVp(result.skinPrice)}</span>
          <span aria-hidden="true" className="text-[#667380]">
            +
          </span>
          <span className="font-mono tabular-nums">{formatRp(result.rpResult.totalRpNeeded)}</span>
        </div>

        <h2 id="combined-result-heading" className="mt-4 text-sm font-medium text-[#A8B2BC]">
          Tổng tiền VNĐ cần nạp (Skin + Nâng cấp)
        </h2>

        {isMissingTable ? (
          <div className="mt-3">
            <p className="flex items-start gap-2.5 text-base font-medium text-[#FF808B]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {isNoRp
                  ? 'Không có gói mua RP nào trong bảng giá để quy đổi sang VP.'
                  : 'Không có gói nạp VP nào trong bảng giá để quy đổi sang VNĐ.'}
              </span>
            </p>
            <button
              type="button"
              onClick={() => onOpenSettings(isNoRp ? 'rp' : 'vp')}
              className="mt-4 inline-flex h-10 cursor-pointer items-center gap-2 border border-[#ECE8E1]/20 bg-[#0D141C] px-4 text-sm font-medium text-[#ECE8E1] transition-colors duration-150 hover:border-[#FF4655] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655]"
            >
              <Settings className="h-4 w-4 text-[#A8B2BC]" aria-hidden="true" />
              <span>{isNoRp ? 'Mở cài đặt bảng giá RP' : 'Mở cài đặt bảng giá VP'}</span>
            </button>
          </div>
        ) : (
          <div className="mt-1.5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span
                data-testid="combined-total-vnd-value"
                className="font-display text-5xl font-bold leading-none tracking-[0.01em] tabular-nums text-[#ECE8E1] sm:text-6xl lg:text-[68px]"
              >
                {formatNumber(result.totalCostVnd)}
              </span>
              <span className="font-display text-2xl font-bold tracking-[0.04em] text-[#FF4655] sm:text-3xl">
                VNĐ
              </span>
            </div>

            {isAlreadyEnough ? (
              <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#4ADE80]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  VP hiện có đã đủ cho cả skin
                  {result.rpVpCost > 0n ? ' và các gói RP cần mua' : ''}, không cần nạp thêm VNĐ.
                </span>
              </p>
            ) : (
              <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#A8B2BC]">
                <span>
                  VP cần nạp:{' '}
                  <span className="font-mono font-semibold tabular-nums text-[#ECE8E1]">
                    {formatVp(result.vpToBuy)}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#667380]">
                  ·
                </span>
                <span>
                  Dư{' '}
                  <span className="font-mono font-semibold tabular-nums text-[#ECE8E1]">
                    {formatVp(result.leftoverVp)}
                  </span>{' '}
                  /{' '}
                  <span className="font-mono font-semibold tabular-nums text-[#ECE8E1]">
                    {formatRp(result.leftoverRp)}
                  </span>
                </span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* All 8 required output metrics */}
      <dl className="grid grid-cols-2 gap-x-5 gap-y-5 border-b border-[#ECE8E1]/10 py-6 sm:grid-cols-4 sm:gap-x-5">
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Giá mua skin</dt>
          <dd className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#ECE8E1] sm:text-[15px]">
            {formatVp(result.skinPrice)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Giá nâng cấp skin</dt>
          <dd className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#ECE8E1] sm:text-[15px]">
            {formatRp(result.rpResult.totalRpNeeded)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">VP để mua RP</dt>
          <dd className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#ECE8E1] sm:text-[15px]">
            {isNoRp ? '—' : formatVp(result.rpVpCost)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Tổng VP cần thiết</dt>
          <dd className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#FF6B77] sm:text-[15px]">
            {isNoRp ? '—' : formatVp(result.totalVpRequired)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Tổng tiền VNĐ cần nạp</dt>
          <dd className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#ECE8E1] sm:text-[15px]">
            {isMissingTable ? '—' : formatVnd(result.totalCostVnd)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Tổng VP nhận được</dt>
          <dd className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#ECE8E1] sm:text-[15px]">
            {isMissingTable ? '—' : formatVp(result.totalVpReceived)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">VP còn dư</dt>
          <dd className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#ECE8E1] sm:text-[15px]">
            {isMissingTable ? '—' : formatVp(result.leftoverVp)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">RP còn dư</dt>
          <dd className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#ECE8E1] sm:text-[15px]">
            {isNoRp ? '—' : formatRp(result.leftoverRp)}
          </dd>
        </div>
      </dl>

      {/* Step 1: RP bundle purchase breakdown */}
      <div className="border-b border-[#ECE8E1]/10 py-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#ECE8E1] sm:text-base">
            Bước 1: Gói mua RP (bằng VP)
          </h3>
          {result.rpResult.status === 'ok' && (
            <span className="font-mono text-xs tabular-nums text-[#8F9CA9]">
              Cần {formatRp(result.rpResult.rpToBuy)} · Nhận {formatRp(result.rpResult.totalRpReceived)}
            </span>
          )}
        </div>

        {result.rpResult.status === 'ok' ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px] sm:text-sm">
              <thead>
                <tr className="border-b border-[#ECE8E1]/12 text-left text-xs font-medium text-[#8F9CA9]">
                  <th scope="col" className="pb-2 pr-2 font-medium sm:pr-4">
                    Gói RP
                  </th>
                  <th scope="col" className="px-2 pb-2 text-right font-medium whitespace-nowrap sm:px-3">
                    <span className="sm:hidden">SL</span>
                    <span className="hidden sm:inline">Số lượng</span>
                  </th>
                  <th scope="col" className="pb-2 pl-2 text-right font-medium whitespace-nowrap sm:pl-4">
                    Chi phí VP
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8E1]/8">
                {result.rpResult.items.map((item) => (
                  <tr
                    key={item.pkg.id}
                    className="transition-colors duration-150 hover:bg-[#ECE8E1]/[0.03]"
                  >
                    <td className="py-2.5 pr-2 font-medium text-[#ECE8E1] sm:pr-4">{item.pkg.name}</td>
                    <td className="px-2 py-2.5 text-right font-mono font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:px-3">
                      {formatNumber(item.quantity)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:pl-4">
                      {formatVp(item.subtotalVp)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[#ECE8E1]/14">
                  <th scope="row" className="pt-2.5 pr-2 text-left text-xs font-semibold text-[#A8B2BC] sm:pr-4 sm:text-sm">
                    Cộng VP mua RP
                  </th>
                  <td className="px-2 pt-2.5 text-right font-mono text-xs font-semibold tabular-nums text-[#A8B2BC] whitespace-nowrap sm:px-3 sm:text-sm">
                    {formatNumber(result.rpResult.totalPackageCount)}
                  </td>
                  <td className="pt-2.5 pl-2 text-right font-mono text-xs font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:pl-4 sm:text-sm">
                    {formatVp(result.rpVpCost)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[#8F9CA9]">
            {isNoRp
              ? 'Thiếu bảng giá gói RP.'
              : result.rpResult.totalRpNeeded === 0
                ? 'Không chọn nâng cấp RP — chỉ tính chi phí mua skin.'
                : `RP hiện có (${formatRp(result.rpResult.currentRp)}) đã đủ, không cần mua thêm gói RP.`}
          </p>
        )}
      </div>

      {/* Step 2: VP top-up breakdown */}
      <div className="flex flex-1 flex-col pt-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#ECE8E1] sm:text-base">
            Bước 2: Gói nạp VP (bằng VNĐ)
          </h3>
          {result.status === 'ok' && (
            <span className="font-mono text-xs tabular-nums text-[#8F9CA9]">
              Tổng {formatNumber(result.totalVpPackageCount)} gói
            </span>
          )}
        </div>

        {result.status === 'ok' ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px] sm:text-sm">
              <thead>
                <tr className="border-b border-[#ECE8E1]/12 text-left text-xs font-medium text-[#8F9CA9]">
                  <th scope="col" className="pb-2 pr-2 font-medium sm:pr-4">
                    Gói nạp
                  </th>
                  <th scope="col" className="px-2 pb-2 text-right font-medium whitespace-nowrap sm:px-3">
                    <span className="sm:hidden">SL</span>
                    <span className="hidden sm:inline">Số lượng</span>
                  </th>
                  <th scope="col" className="pb-2 pl-2 text-right font-medium whitespace-nowrap sm:pl-4">
                    Thành tiền
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8E1]/8">
                {result.vpItems.map((item) => (
                  <tr
                    key={item.pkg.id}
                    className="transition-colors duration-150 hover:bg-[#ECE8E1]/[0.03]"
                  >
                    <td className="py-2.5 pr-2 sm:pr-4">
                      <div className="font-medium text-[#ECE8E1]">{item.pkg.name}</div>
                      <div className="mt-0.5 font-mono text-[11px] leading-snug tabular-nums text-[#8F9CA9] sm:text-xs">
                        <span className="hidden sm:inline">{formatVp(item.pkg.vp)} · </span>
                        {formatVnd(item.pkg.priceVnd)}/gói
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:px-3">
                      {formatNumber(item.quantity)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:pl-4">
                      {formatVnd(item.subtotalVnd)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[#ECE8E1]/16">
                  <th scope="row" className="pt-2.5 pr-2 text-left text-[13px] font-semibold text-[#ECE8E1] sm:pr-4 sm:text-sm">
                    Tổng cộng
                  </th>
                  <td className="px-2 pt-2.5 text-right font-mono text-[13px] font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:px-3 sm:text-sm">
                    {formatNumber(result.totalVpPackageCount)}
                  </td>
                  <td className="pt-2.5 pl-2 text-right font-mono text-[13px] font-semibold tabular-nums text-[#FF6B77] whitespace-nowrap sm:pl-4 sm:text-sm">
                    {formatVnd(result.totalCostVnd)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[#8F9CA9]">
            {isAlreadyEnough
              ? 'Không cần nạp thêm gói VP nào.'
              : isNoVp
                ? 'Thiếu bảng giá gói nạp VP.'
                : 'Cần cấu hình bảng giá RP trước để xác định tổng VP cần nạp.'}
          </p>
        )}

        <p className="mt-auto pt-4 text-xs leading-relaxed text-[#8F9CA9]">
          VP mua RP được cộng gộp với giá skin ({formatVp(result.skinPrice)} +{' '}
          {isNoRp ? '—' : formatVp(result.rpVpCost)} − {formatVp(result.currentVp)} hiện có) trước
          khi tối ưu gói nạp VNĐ, không tính tiền hai lần.
        </p>
      </div>
    </section>
  );
}
