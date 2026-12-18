import { AlertTriangle, CheckCircle2, Settings } from 'lucide-react';
import type { RefObject } from 'react';
import type { OptimizationResult } from '../types/pricing';
import { formatNumber, formatVnd, formatVp } from '../utils/format';

interface ResultPanelProps {
  result: OptimizationResult | null;
  hasValidationError: boolean;
  onOpenSettings: () => void;
  panelRef: RefObject<HTMLElement | null>;
}

export function ResultPanel({
  result,
  hasValidationError,
  onOpenSettings,
  panelRef,
}: ResultPanelProps) {
  if (!result) {
    return (
      <section
        ref={panelRef}
        aria-labelledby="result-heading"
        aria-live="polite"
        className="flex h-full min-h-[420px] flex-col items-start justify-center border border-[#ECE8E1]/10 bg-[#161F2A] p-6 sm:p-8"
      >
        <h2
          id="result-heading"
          className="font-display text-2xl font-bold tracking-[0.02em] text-[#ECE8E1] sm:text-3xl"
        >
          {hasValidationError ? 'Kiểm tra lại thông tin đã nhập' : 'Chưa có kết quả tính toán'}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#A8B2BC]">
          {hasValidationError
            ? 'Vui lòng sửa các trường đang báo lỗi ở bên trái để hệ thống tính phương án nạp VP tối ưu.'
            : 'Nhập giá skin bằng VP hoặc chọn một mức giá phổ biến ở bên trái để xem tổng chi phí VNĐ thấp nhất.'}
        </p>
      </section>
    );
  }

  const isNoPackages = result.status === 'no-packages';
  const isAlreadyEnough = result.status === 'already-enough';

  return (
    <section
      ref={panelRef}
      aria-labelledby="result-heading"
      aria-live="polite"
      className="flex h-full flex-col border border-[#ECE8E1]/10 bg-[#161F2A] p-5 sm:p-7"
    >
      {/* Hero cost readout */}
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
          <span className="font-mono tabular-nums">Giá skin: {formatVp(result.skinPrice)}</span>
        </div>

        <h2
          id="result-heading"
          className="mt-4 text-sm font-medium text-[#A8B2BC]"
        >
          Tổng chi phí dự kiến
        </h2>

        {isNoPackages ? (
          <div className="mt-3">
            <p className="flex items-start gap-2.5 text-base font-medium text-[#FF808B]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Không có gói nạp nào trong bảng giá để tính toán.</span>
            </p>
            <button
              type="button"
              onClick={onOpenSettings}
              className="mt-4 inline-flex h-10 cursor-pointer items-center gap-2 border border-[#ECE8E1]/20 bg-[#0D141C] px-4 text-sm font-medium text-[#ECE8E1] transition-colors duration-150 hover:border-[#FF4655] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655]"
            >
              <Settings className="h-4 w-4 text-[#A8B2BC]" aria-hidden="true" />
              <span>Mở cài đặt bảng giá</span>
            </button>
          </div>
        ) : (
          <div className="mt-1.5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span
                data-testid="total-cost-value"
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
                <span>Bạn đã có đủ VP để mua skin này, không cần nạp thêm.</span>
              </p>
            ) : (
              <p className="mt-2.5 text-sm text-[#A8B2BC]">
                VP còn dư sau khi mua:{' '}
                <span className="font-mono font-semibold tabular-nums text-[#ECE8E1]">
                  {formatVp(result.leftoverVp)}
                </span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* 6 key VP metrics separated by clean hairlines */}
      <dl className="grid grid-cols-2 gap-x-5 gap-y-5 border-b border-[#ECE8E1]/10 py-6 sm:grid-cols-3 sm:gap-x-6">
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Giá skin</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#ECE8E1]">
            {formatVp(result.skinPrice)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">VP hiện có</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#ECE8E1]">
            {formatVp(result.currentVp)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">VP cần nạp</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#FF6B77]">
            {formatVp(result.neededVp)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Tổng tiền cần thanh toán</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#ECE8E1]">
            {isNoPackages ? '—' : formatVnd(result.totalCostVnd)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">Tổng VP nhận được</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#ECE8E1]">
            {isNoPackages ? '—' : formatVp(result.totalVpReceived)}
          </dd>
        </div>
        <div className="flex flex-col justify-between">
          <dt className="text-xs leading-snug text-[#8F9CA9]">VP còn lại sau khi mua</dt>
          <dd className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[#ECE8E1]">
            {isNoPackages ? '—' : formatVp(result.leftoverVp)}
          </dd>
        </div>
      </dl>

      {/* Optimal top-up breakdown table */}
      <div className="flex flex-1 flex-col pt-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-[#ECE8E1]">Chi tiết phương án nạp</h3>
          {result.status === 'ok' && (
            <span className="font-mono text-xs tabular-nums text-[#8F9CA9]">
              Tổng {formatNumber(result.totalPackageCount)} gói
            </span>
          )}
        </div>

        {result.status === 'ok' ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[13px] sm:text-sm">
                <thead>
                  <tr className="border-b border-[#ECE8E1]/12 text-left text-xs font-medium text-[#8F9CA9]">
                    <th scope="col" className="pb-2.5 pr-2 font-medium sm:pr-4">
                      Gói nạp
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
                          <span className="hidden sm:inline">{formatVp(item.pkg.vp)} · </span>
                          {formatVnd(item.pkg.priceVnd)}/gói
                        </div>
                      </td>
                      <td className="px-2 py-3 text-right font-mono font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:px-3">
                        {formatNumber(item.quantity)}
                      </td>
                      <td className="py-3 pl-2 text-right font-mono font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap sm:pl-4">
                        {formatVnd(item.subtotalVnd)}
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
                      {formatVnd(result.totalCostVnd)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <p className="mt-auto pt-4 text-xs leading-relaxed text-[#8F9CA9]">
              {result.isApproximate
                ? 'Bảng giá tùy chỉnh có chênh lệch tỷ giá rất nhỏ nên kết quả được ước lượng cận tối ưu ở phần VP lớn.'
                : 'Tối ưu tự động theo chi phí VNĐ thấp nhất; khi nhiều tổ hợp cùng giá, ưu tiên phương án dư ít VP nhất.'}
            </p>
          </>
        ) : (
          <p className="py-4 text-sm text-[#8F9CA9]">
            {isAlreadyEnough
              ? 'Không cần mua thêm gói nạp nào.'
              : 'Hãy thêm ít nhất một gói nạp hoặc khôi phục bảng giá mặc định trong phần Cài đặt.'}
          </p>
        )}
      </div>
    </section>
  );
}
