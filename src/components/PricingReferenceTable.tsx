import { Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { RpPackage, VpPackage } from '../types/pricing';
import { formatNumber, formatVnd, formatVp } from '../utils/format';

interface PricingReferenceTableProps {
  packages: readonly VpPackage[];
  rpPackages: readonly RpPackage[];
  isVpCustomized: boolean;
  isRpCustomized: boolean;
  preferredTab: 'vp' | 'rp';
  onOpenSettings: (tab: 'vp' | 'rp') => void;
}

export function PricingReferenceTable({
  packages,
  rpPackages,
  isVpCustomized,
  isRpCustomized,
  preferredTab,
  onOpenSettings,
}: PricingReferenceTableProps) {
  const [tableTab, setTableTab] = useState<'vp' | 'rp'>(preferredTab);

  useEffect(() => {
    setTableTab(preferredTab);
  }, [preferredTab]);

  const sortedVp = [...packages].sort((a, b) => a.vp - b.vp);
  const sortedRp = [...rpPackages].sort((a, b) => a.rp - b.rp);

  return (
    <section
      id="pricing-table"
      aria-labelledby="pricing-table-heading"
      className="scroll-mt-24 border border-[#ECE8E1]/10 bg-[#161F2A] p-5 sm:p-7"
    >
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="pricing-table-heading"
            className="font-display text-2xl font-bold tracking-[0.02em] text-[#ECE8E1] sm:text-3xl"
          >
            {tableTab === 'vp' ? 'Bảng giá nạp VP hiện tại' : 'Bảng giá mua Radianite (RP)'}
          </h2>
          <p className="mt-1 text-sm text-[#A8B2BC]">
            {tableTab === 'vp' ? (
              <>
                Tổng VP đã bao gồm bonus mặc định, không cộng thêm lần hai.
                {isVpCustomized ? ' Đang dùng bảng giá đã tùy chỉnh.' : ''}
              </>
            ) : (
              <>
                Quy đổi trực tiếp từ VP sang RP trong cửa hàng VALORANT.
                {isRpCustomized ? ' Đang dùng bảng giá đã tùy chỉnh.' : ''}
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Chọn bảng giá hiển thị"
            className="inline-flex border border-[#ECE8E1]/14 bg-[#0D141C] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tableTab === 'vp'}
              onClick={() => setTableTab('vp')}
              className={`h-9 cursor-pointer px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] ${
                tableTab === 'vp'
                  ? 'bg-[#1F2B39] text-[#ECE8E1]'
                  : 'text-[#A8B2BC] hover:text-[#ECE8E1]'
              }`}
            >
              Gói nạp VP
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tableTab === 'rp'}
              onClick={() => setTableTab('rp')}
              className={`h-9 cursor-pointer px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] ${
                tableTab === 'rp'
                  ? 'bg-[#1F2B39] text-[#ECE8E1]'
                  : 'text-[#A8B2BC] hover:text-[#ECE8E1]'
              }`}
            >
              Gói mua RP
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenSettings(tableTab)}
            className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 border border-[#ECE8E1]/16 bg-[#0D141C] px-4 text-sm font-medium text-[#ECE8E1] whitespace-nowrap transition-colors duration-150 hover:border-[#FF4655] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] sm:h-[46px]"
          >
            <Pencil className="h-3.5 w-3.5 text-[#A8B2BC]" aria-hidden="true" />
            <span>Chỉnh sửa</span>
          </button>
        </div>
      </div>

      {tableTab === 'vp' ? (
        sortedVp.length === 0 ? (
          <p className="border-t border-[#ECE8E1]/10 py-6 text-sm text-[#8F9CA9]">
            Chưa có gói nạp VP nào. Nhấn &ldquo;Chỉnh sửa&rdquo; để thêm gói mới hoặc khôi phục mặc định.
          </p>
        ) : (
          <>
            <ul className="divide-y divide-[#ECE8E1]/8 border-t border-[#ECE8E1]/12 sm:hidden">
              {sortedVp.map((pkg) => {
                const unitPrice = pkg.priceVnd / pkg.vp;
                return (
                  <li key={pkg.id} className="flex items-baseline justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#ECE8E1]">{pkg.name}</div>
                      <div className="mt-0.5 font-mono text-xs tabular-nums text-[#8F9CA9]">
                        {formatNumber(pkg.vp)} VP
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-sm font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap">
                        {formatVnd(pkg.priceVnd)}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#8F9CA9] whitespace-nowrap">
                        {unitPrice.toLocaleString('vi-VN', {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        })}{' '}
                        VNĐ/VP
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#ECE8E1]/12 text-left text-xs font-medium text-[#8F9CA9]">
                    <th scope="col" className="pb-2.5 pr-4 font-medium whitespace-nowrap">
                      Gói nạp
                    </th>
                    <th scope="col" className="px-4 pb-2.5 text-right font-medium whitespace-nowrap">
                      Tổng VP nhận được
                    </th>
                    <th scope="col" className="px-4 pb-2.5 text-right font-medium whitespace-nowrap">
                      Giá VNĐ
                    </th>
                    <th scope="col" className="pb-2.5 pl-4 text-right font-medium whitespace-nowrap">
                      Đơn giá / VP
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8E1]/8">
                  {sortedVp.map((pkg) => {
                    const unitPrice = pkg.priceVnd / pkg.vp;
                    return (
                      <tr
                        key={pkg.id}
                        className="transition-colors duration-150 hover:bg-[#ECE8E1]/[0.03]"
                      >
                        <td className="py-3 pr-4 font-medium text-[#ECE8E1] whitespace-nowrap">
                          {pkg.name}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#ECE8E1] whitespace-nowrap">
                          {formatNumber(pkg.vp)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#ECE8E1] whitespace-nowrap">
                          {formatVnd(pkg.priceVnd)}
                        </td>
                        <td className="py-3 pl-4 text-right font-mono text-xs tabular-nums text-[#A8B2BC] whitespace-nowrap">
                          {unitPrice.toLocaleString('vi-VN', {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}{' '}
                          VNĐ
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )
      ) : sortedRp.length === 0 ? (
        <p className="border-t border-[#ECE8E1]/10 py-6 text-sm text-[#8F9CA9]">
          Chưa có gói mua RP nào. Nhấn &ldquo;Chỉnh sửa&rdquo; để thêm gói mới hoặc khôi phục mặc định.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-[#ECE8E1]/8 border-t border-[#ECE8E1]/12 sm:hidden">
            {sortedRp.map((pkg) => {
              const unitPrice = pkg.priceVp / pkg.rp;
              return (
                <li key={pkg.id} className="flex items-baseline justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[#ECE8E1]">{pkg.name}</div>
                    <div className="mt-0.5 font-mono text-xs tabular-nums text-[#8F9CA9]">
                      {formatNumber(pkg.rp)} RP
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-sm font-semibold tabular-nums text-[#ECE8E1] whitespace-nowrap">
                      {formatVp(pkg.priceVp)}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#8F9CA9] whitespace-nowrap">
                      {unitPrice.toLocaleString('vi-VN', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 1,
                      })}{' '}
                      VP/RP
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#ECE8E1]/12 text-left text-xs font-medium text-[#8F9CA9]">
                  <th scope="col" className="pb-2.5 pr-4 font-medium whitespace-nowrap">
                    Gói RP
                  </th>
                  <th scope="col" className="px-4 pb-2.5 text-right font-medium whitespace-nowrap">
                    RP nhận được
                  </th>
                  <th scope="col" className="px-4 pb-2.5 text-right font-medium whitespace-nowrap">
                    Giá VP
                  </th>
                  <th scope="col" className="pb-2.5 pl-4 text-right font-medium whitespace-nowrap">
                    Đơn giá / RP
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8E1]/8">
                {sortedRp.map((pkg) => {
                  const unitPrice = pkg.priceVp / pkg.rp;
                  return (
                    <tr
                      key={pkg.id}
                      className="transition-colors duration-150 hover:bg-[#ECE8E1]/[0.03]"
                    >
                      <td className="py-3 pr-4 font-medium text-[#ECE8E1] whitespace-nowrap">
                        {pkg.name}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#ECE8E1] whitespace-nowrap">
                        {formatNumber(pkg.rp)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#ECE8E1] whitespace-nowrap">
                        {formatVp(pkg.priceVp)}
                      </td>
                      <td className="py-3 pl-4 text-right font-mono text-xs tabular-nums text-[#A8B2BC] whitespace-nowrap">
                        {unitPrice.toLocaleString('vi-VN', {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 1,
                        })}{' '}
                        VP
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
