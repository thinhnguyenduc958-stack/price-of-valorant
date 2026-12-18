import { AlertCircle, Check, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { RpPackage, VpPackage } from '../types/pricing';
import {
  formatNumber,
  formatRp,
  formatVnd,
  formatVp,
  validatePackageInput,
  validateRpPackageInput,
} from '../utils/format';

export type SettingsTab = 'vp' | 'rp';

interface SettingsModalProps {
  isOpen: boolean;
  initialTab: SettingsTab;
  packages: readonly VpPackage[];
  rpPackages: readonly RpPackage[];
  isCustomized: boolean;
  isRpCustomized: boolean;
  onClose: () => void;
  onAddPackage: (name: string, vp: number, priceVnd: number) => void;
  onUpdatePackage: (id: string, name: string, vp: number, priceVnd: number) => void;
  onDeletePackage: (id: string) => void;
  onResetDefaults: () => void;
  onAddRpPackage: (name: string, rp: number, priceVp: number) => void;
  onUpdateRpPackage: (id: string, name: string, rp: number, priceVp: number) => void;
  onDeleteRpPackage: (id: string) => void;
  onResetRpDefaults: () => void;
}

interface UnifiedRow {
  id: string;
  name: string;
  amount: number;
  cost: number;
}

interface RowFieldErrors {
  name?: string;
  amount?: string;
  cost?: string;
}

export function SettingsModal({
  isOpen,
  initialTab,
  packages,
  rpPackages,
  isCustomized,
  isRpCustomized,
  onClose,
  onAddPackage,
  onUpdatePackage,
  onDeletePackage,
  onResetDefaults,
  onAddRpPackage,
  onUpdateRpPackage,
  onDeleteRpPackage,
  onResetRpDefaults,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCost, setEditCost] = useState('');
  const [editErrors, setEditErrors] = useState<RowFieldErrors>({});

  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCost, setNewCost] = useState('');
  const [newErrors, setNewErrors] = useState<RowFieldErrors>({});

  const [confirmingReset, setConfirmingReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setEditingId(null);
      setEditErrors({});
      setNewName('');
      setNewAmount('');
      setNewCost('');
      setNewErrors({});
      setConfirmingReset(false);
    }
  }, [isOpen, initialTab]);

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = window.setTimeout(() => {
      setStatusMessage(null);
    }, 3000);
  };

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (editingId !== null) {
          setEditingId(null);
          setEditErrors({});
        } else if (confirmingReset) {
          setConfirmingReset(false);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, editingId, confirmingReset, onClose]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const isVp = activeTab === 'vp';
  const currentCustomized = isVp ? isCustomized : isRpCustomized;

  const rows: UnifiedRow[] = isVp
    ? [...packages]
        .sort((a, b) => a.vp - b.vp)
        .map((p) => ({ id: p.id, name: p.name, amount: p.vp, cost: p.priceVnd }))
    : [...rpPackages]
        .sort((a, b) => a.rp - b.rp)
        .map((p) => ({ id: p.id, name: p.name, amount: p.rp, cost: p.priceVp }));

  const switchTab = (next: SettingsTab) => {
    if (next === activeTab) return;
    setActiveTab(next);
    setEditingId(null);
    setEditErrors({});
    setNewName('');
    setNewAmount('');
    setNewCost('');
    setNewErrors({});
    setConfirmingReset(false);
    setStatusMessage(null);
  };

  const validateRow = (nameRaw: string, amountRaw: string, costRaw: string) => {
    if (isVp) {
      const res = validatePackageInput(nameRaw, amountRaw, costRaw);
      return {
        valid: res.valid,
        name: res.name,
        amount: res.vp,
        cost: res.priceVnd,
        errors: { name: res.errors.name, amount: res.errors.vp, cost: res.errors.priceVnd },
      };
    }
    const res = validateRpPackageInput(nameRaw, amountRaw, costRaw);
    return {
      valid: res.valid,
      name: res.name,
      amount: res.rp,
      cost: res.priceVp,
      errors: { name: res.errors.name, amount: res.errors.rp, cost: res.errors.priceVp },
    };
  };

  const startEditing = (row: UnifiedRow) => {
    setEditingId(row.id);
    setEditName(row.name);
    setEditAmount(String(row.amount));
    setEditCost(String(row.cost));
    setEditErrors({});
    setConfirmingReset(false);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditErrors({});
  };

  const handleSaveEdit = (event: FormEvent<HTMLFormElement>, id: string) => {
    event.preventDefault();
    const res = validateRow(editName, editAmount, editCost);
    if (!res.valid || res.amount === null || res.cost === null) {
      setEditErrors(res.errors);
      return;
    }
    if (isVp) {
      onUpdatePackage(id, res.name, res.amount, res.cost);
    } else {
      onUpdateRpPackage(id, res.name, res.amount, res.cost);
    }
    setEditingId(null);
    setEditErrors({});
    flashStatus(`Đã cập nhật "${res.name}" và lưu vào trình duyệt.`);
  };

  const handleAddSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const unit = isVp ? 'VP' : 'RP';
    const autoName = newName.trim() || (newAmount.trim() ? `Gói ${newAmount.trim()} ${unit}` : '');
    const res = validateRow(autoName, newAmount, newCost);
    if (!res.valid || res.amount === null || res.cost === null) {
      setNewErrors(res.errors);
      return;
    }
    if (isVp) {
      onAddPackage(res.name, res.amount, res.cost);
    } else {
      onAddRpPackage(res.name, res.amount, res.cost);
    }
    setNewName('');
    setNewAmount('');
    setNewCost('');
    setNewErrors({});
    setConfirmingReset(false);
    flashStatus(`Đã thêm "${res.name}" và lưu vào trình duyệt.`);
  };

  const handleDelete = (row: UnifiedRow) => {
    if (editingId === row.id) {
      setEditingId(null);
      setEditErrors({});
    }
    if (isVp) {
      onDeletePackage(row.id);
    } else {
      onDeleteRpPackage(row.id);
    }
    setConfirmingReset(false);
    flashStatus(`Đã xóa "${row.name}".`);
  };

  const handleConfirmReset = () => {
    if (isVp) {
      onResetDefaults();
      flashStatus('Đã khôi phục bảng giá VP mặc định.');
    } else {
      onResetRpDefaults();
      flashStatus('Đã khôi phục bảng giá RP mặc định.');
    }
    setEditingId(null);
    setEditErrors({});
    setNewErrors({});
    setConfirmingReset(false);
  };

  const formatAmount = (n: number) => (isVp ? formatVp(n) : formatRp(n));
  const formatCost = (n: number) => (isVp ? formatVnd(n) : formatVp(n));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060A0E]/80 p-3 backdrop-blur-xs sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col border border-[#ECE8E1]/16 bg-[#161F2A]"
      >
        {/* Modal header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#ECE8E1]/10 px-5 py-3.5 sm:px-6">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-2xl font-bold tracking-[0.02em] text-[#ECE8E1] sm:text-3xl"
            >
              Cài đặt bảng giá
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#A8B2BC] sm:text-sm">
              Thêm, sửa hoặc xóa các gói VP và RP. Mọi thay đổi được lưu tự động trên trình duyệt.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt bảng giá"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-[#ECE8E1]/14 bg-[#0D141C] text-[#A8B2BC] transition-colors duration-150 hover:border-[#FF4655] hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* VP / RP settings tab bar */}
        <div
          role="tablist"
          aria-label="Chọn bảng giá cần chỉnh sửa"
          className="flex border-b border-[#ECE8E1]/10 bg-[#121A23] px-5 sm:px-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isVp}
            onClick={() => switchTab('vp')}
            className={`relative h-11 cursor-pointer border-b-2 px-1 pr-5 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] ${
              isVp
                ? 'border-[#FF4655] text-[#ECE8E1]'
                : 'border-transparent text-[#A8B2BC] hover:text-[#ECE8E1]'
            }`}
          >
            Gói nạp VP ({packages.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isVp}
            onClick={() => switchTab('rp')}
            className={`relative h-11 cursor-pointer border-b-2 px-4 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] ${
              !isVp
                ? 'border-[#FF4655] text-[#ECE8E1]'
                : 'border-transparent text-[#A8B2BC] hover:text-[#ECE8E1]'
            }`}
          >
            Gói mua RP ({rpPackages.length})
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {statusMessage && (
            <div
              role="status"
              className="mb-3.5 flex items-center gap-2 border border-[#4ADE80]/30 bg-[#4ADE80]/10 px-3.5 py-2 text-xs font-medium text-[#86EFAC] sm:text-sm"
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Existing packages list */}
          <div>
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#ECE8E1]">
                {isVp ? 'Danh sách gói nạp VP' : 'Danh sách gói mua RP'}
              </h3>
              <span className="font-mono text-xs tabular-nums text-[#8F9CA9]">
                {rows.length} gói
              </span>
            </div>

            {rows.length === 0 ? (
              <p className="border border-[#ECE8E1]/10 bg-[#0D141C] px-4 py-6 text-center text-sm text-[#A8B2BC]">
                Chưa có gói nào. Thêm gói mới bên dưới hoặc nhấn &ldquo;Khôi phục mặc định&rdquo;.
              </p>
            ) : (
              <ul className="divide-y divide-[#ECE8E1]/10 border-y border-[#ECE8E1]/10">
                {rows.map((row) => {
                  const isEditing = editingId === row.id;

                  if (isEditing) {
                    return (
                      <li key={row.id} className="bg-[#0D141C]/70 py-3.5">
                        <form
                          onSubmit={(e) => handleSaveEdit(e, row.id)}
                          noValidate
                          className="space-y-3 px-2 sm:px-3"
                        >
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                            <div className="sm:col-span-5">
                              <label
                                htmlFor={`edit-name-${row.id}`}
                                className="mb-1 block text-xs text-[#A8B2BC]"
                              >
                                {isVp ? 'Tên gói nạp' : 'Tên gói RP'}
                              </label>
                              <input
                                id={`edit-name-${row.id}`}
                                type="text"
                                maxLength={60}
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                aria-invalid={Boolean(editErrors.name)}
                                className="h-10 w-full border border-[#ECE8E1]/18 bg-[#0D141C] px-3 text-sm text-[#ECE8E1] focus:border-[#FF4655] focus:outline-none"
                              />
                              {editErrors.name && (
                                <p role="alert" className="mt-1 text-xs text-[#FF808B]">
                                  {editErrors.name}
                                </p>
                              )}
                            </div>
                            <div className="sm:col-span-3">
                              <label
                                htmlFor={`edit-amount-${row.id}`}
                                className="mb-1 block text-xs text-[#A8B2BC]"
                              >
                                {isVp ? 'Tổng VP' : 'RP nhận được'}
                              </label>
                              <input
                                id={`edit-amount-${row.id}`}
                                type="text"
                                inputMode="numeric"
                                value={editAmount}
                                onChange={(e) => setEditAmount(e.target.value)}
                                aria-invalid={Boolean(editErrors.amount)}
                                className="h-10 w-full border border-[#ECE8E1]/18 bg-[#0D141C] px-3 font-mono text-sm tabular-nums text-[#ECE8E1] focus:border-[#FF4655] focus:outline-none"
                              />
                              {editErrors.amount && (
                                <p role="alert" className="mt-1 text-xs text-[#FF808B]">
                                  {editErrors.amount}
                                </p>
                              )}
                            </div>
                            <div className="sm:col-span-4">
                              <label
                                htmlFor={`edit-cost-${row.id}`}
                                className="mb-1 block text-xs text-[#A8B2BC]"
                              >
                                {isVp ? 'Giá VNĐ' : 'Giá VP'}
                              </label>
                              <input
                                id={`edit-cost-${row.id}`}
                                type="text"
                                inputMode="numeric"
                                value={editCost}
                                onChange={(e) => setEditCost(e.target.value)}
                                aria-invalid={Boolean(editErrors.cost)}
                                className="h-10 w-full border border-[#ECE8E1]/18 bg-[#0D141C] px-3 font-mono text-sm tabular-nums text-[#ECE8E1] focus:border-[#FF4655] focus:outline-none"
                              />
                              {editErrors.cost && (
                                <p role="alert" className="mt-1 text-xs text-[#FF808B]">
                                  {editErrors.cost}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={cancelEditing}
                              className="h-9 cursor-pointer border border-[#ECE8E1]/16 bg-transparent px-3.5 text-xs font-medium text-[#C8D0D8] transition-colors duration-150 hover:border-[#ECE8E1]/35 hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655]"
                            >
                              Hủy
                            </button>
                            <button
                              type="submit"
                              className="h-9 cursor-pointer bg-[#D92B3A] px-4 text-xs font-semibold text-[#FFFFFF] transition-colors duration-150 hover:bg-[#C12331] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ECE8E1]"
                            >
                              Lưu thay đổi
                            </button>
                          </div>
                        </form>
                      </li>
                    );
                  }

                  return (
                    <li
                      key={row.id}
                      className="flex flex-wrap items-center justify-between gap-2.5 py-2 transition-colors duration-150 hover:bg-[#ECE8E1]/[0.02] sm:grid sm:grid-cols-[minmax(0,1fr)_96px_124px_auto] sm:items-center sm:gap-3"
                    >
                      <div className="min-w-0 flex-1 sm:flex-none">
                        <div className="truncate text-sm font-medium text-[#ECE8E1]">{row.name}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-xs tabular-nums text-[#A8B2BC] sm:hidden">
                          <span>{formatAmount(row.amount)}</span>
                          <span aria-hidden="true" className="text-[#667380]">
                            ·
                          </span>
                          <span>{formatCost(row.cost)}</span>
                        </div>
                      </div>

                      <div className="hidden text-right font-mono text-xs tabular-nums text-[#C8D0D8] whitespace-nowrap sm:block">
                        {formatAmount(row.amount)}
                      </div>
                      <div className="hidden text-right font-mono text-xs font-medium tabular-nums text-[#ECE8E1] whitespace-nowrap sm:block">
                        {formatCost(row.cost)}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditing(row)}
                          aria-label={`Sửa ${row.name}`}
                          className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-[#ECE8E1]/14 bg-[#0D141C] px-3 text-xs font-medium text-[#C8D0D8] transition-colors duration-150 hover:border-[#ECE8E1]/35 hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] sm:h-8 sm:px-2.5"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          aria-label={`Xóa ${row.name}`}
                          className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-[#ECE8E1]/14 bg-[#0D141C] px-3 text-xs font-medium text-[#C8D0D8] transition-colors duration-150 hover:border-[#FF6B77] hover:text-[#FF808B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] sm:h-8 sm:px-2.5"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Add new package form */}
          <div className="mt-4">
            <h3 className="mb-2.5 text-sm font-semibold text-[#ECE8E1]">
              {isVp ? 'Thêm gói nạp VP mới' : 'Thêm gói mua RP mới'}
            </h3>
            <form onSubmit={handleAddSubmit} noValidate className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label htmlFor="new-pkg-name" className="mb-1 block text-xs text-[#A8B2BC]">
                    {isVp ? 'Tên gói nạp' : 'Tên gói RP'}
                  </label>
                  <input
                    id="new-pkg-name"
                    type="text"
                    maxLength={60}
                    value={newName}
                    onChange={(e) => {
                      setNewName(e.target.value);
                      if (newErrors.name) setNewErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder={isVp ? 'Ví dụ: Gói 500 VP' : 'Ví dụ: Gói 10 RP'}
                    aria-invalid={Boolean(newErrors.name)}
                    className="h-10 w-full border border-[#ECE8E1]/14 bg-[#0D141C] px-3 text-sm text-[#ECE8E1] placeholder:text-[#788694] focus:border-[#FF4655] focus:outline-none"
                  />
                  {newErrors.name && (
                    <p role="alert" className="mt-1 flex items-start gap-1 text-xs text-[#FF808B]">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{newErrors.name}</span>
                    </p>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor="new-pkg-amount" className="mb-1 block text-xs text-[#A8B2BC]">
                    {isVp ? 'Tổng VP' : 'RP nhận được'}{' '}
                    <span className="text-[#FF6B77]" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="new-pkg-amount"
                    type="text"
                    inputMode="numeric"
                    value={newAmount}
                    onChange={(e) => {
                      setNewAmount(e.target.value);
                      if (newErrors.amount) {
                        setNewErrors((prev) => ({ ...prev, amount: undefined }));
                      }
                    }}
                    placeholder={isVp ? '500' : '10'}
                    aria-invalid={Boolean(newErrors.amount)}
                    className="h-10 w-full border border-[#ECE8E1]/14 bg-[#0D141C] px-3 font-mono text-sm tabular-nums text-[#ECE8E1] placeholder:font-sans placeholder:text-[#788694] focus:border-[#FF4655] focus:outline-none"
                  />
                  {newErrors.amount && (
                    <p role="alert" className="mt-1 flex items-start gap-1 text-xs text-[#FF808B]">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{newErrors.amount}</span>
                    </p>
                  )}
                </div>

                <div className="sm:col-span-4">
                  <label htmlFor="new-pkg-cost" className="mb-1 block text-xs text-[#A8B2BC]">
                    {isVp ? 'Giá VNĐ' : 'Giá VP'}{' '}
                    <span className="text-[#FF6B77]" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="new-pkg-cost"
                    type="text"
                    inputMode="numeric"
                    value={newCost}
                    onChange={(e) => {
                      setNewCost(e.target.value);
                      if (newErrors.cost) {
                        setNewErrors((prev) => ({ ...prev, cost: undefined }));
                      }
                    }}
                    placeholder={isVp ? formatNumber(100000) : formatNumber(800)}
                    aria-invalid={Boolean(newErrors.cost)}
                    className="h-10 w-full border border-[#ECE8E1]/14 bg-[#0D141C] px-3 font-mono text-sm tabular-nums text-[#ECE8E1] placeholder:font-sans placeholder:text-[#788694] focus:border-[#FF4655] focus:outline-none"
                  />
                  {newErrors.cost && (
                    <p role="alert" className="mt-1 flex items-start gap-1 text-xs text-[#FF808B]">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{newErrors.cost}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex h-10 cursor-pointer items-center gap-2 bg-[#D92B3A] px-4 text-sm font-semibold text-[#FFFFFF] whitespace-nowrap transition-colors duration-150 hover:bg-[#C12331] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ECE8E1]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{isVp ? 'Thêm gói nạp' : 'Thêm gói RP'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Modal footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE8E1]/10 bg-[#121A23] px-5 py-3.5 sm:px-6">
          <div>
            {confirmingReset ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#ECE8E1]">
                  {isVp ? 'Khôi phục 8 gói VP mặc định?' : 'Khôi phục 3 gói RP mặc định?'}
                </span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="h-9 cursor-pointer bg-[#D92B3A] px-3 text-xs font-semibold text-[#FFFFFF] transition-colors duration-150 hover:bg-[#C12331] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ECE8E1]"
                >
                  Xác nhận
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="h-9 cursor-pointer border border-[#ECE8E1]/16 px-3 text-xs font-medium text-[#C8D0D8] transition-colors duration-150 hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655]"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!currentCustomized}
                onClick={() => setConfirmingReset(true)}
                className="inline-flex h-10 cursor-pointer items-center gap-2 border border-[#ECE8E1]/14 bg-[#0D141C] px-3.5 text-xs font-medium text-[#C8D0D8] whitespace-nowrap transition-colors duration-150 hover:border-[#ECE8E1]/35 hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Khôi phục mặc định</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-10 cursor-pointer border border-[#ECE8E1]/20 bg-[#161F2A] px-5 text-sm font-medium text-[#ECE8E1] whitespace-nowrap transition-colors duration-150 hover:border-[#ECE8E1]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
