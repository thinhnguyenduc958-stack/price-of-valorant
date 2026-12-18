import { Settings } from 'lucide-react';

interface HeaderProps {
  onOpenSettings: () => void;
  isCustomized: boolean;
}

export function Header({ onOpenSettings, isCustomized }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[#ECE8E1]/10 bg-[#0F1720]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-8 lg:px-8">
        <a
          href="#calculator"
          className="flex min-w-0 shrink-0 items-center gap-3 justify-self-start focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4655]"
        >
          <span
            aria-hidden="true"
            className="valo-chamfer flex h-9 w-9 shrink-0 items-center justify-center bg-[#D92B3A]"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-[#FFFFFF]" aria-hidden="true">
              <path d="M3 5.5v5.1l7.1 7.9h3.8L3 5.5Zm18 0-6.2 7.7h3.9L21 10.6V5.5Z" />
            </svg>
          </span>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-[0.04em] text-[#ECE8E1] whitespace-nowrap sm:text-xl">
              VALO PRICE CONVERTER
            </span>
            <span className="mt-1 text-[10px] font-medium tracking-[0.14em] text-[#8F9CA9] whitespace-nowrap sm:text-[11px]">
              VALORANT VP TO VND
            </span>
          </span>
        </a>

        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center justify-self-center gap-7 text-sm font-medium text-[#A8B2BC] md:flex"
        >
          <a
            href="#calculator"
            className="whitespace-nowrap shrink-0 py-1 transition-colors duration-150 hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4655]"
          >
            Tính giá
          </a>
          <a
            href="#pricing-table"
            className="whitespace-nowrap shrink-0 py-1 transition-colors duration-150 hover:text-[#ECE8E1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4655]"
          >
            Bảng giá
          </a>
        </nav>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={isCustomized ? 'Cài đặt bảng giá (đã tùy chỉnh)' : 'Cài đặt bảng giá'}
          className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 justify-self-end border border-[#ECE8E1]/18 bg-[#161F2A] px-3.5 text-sm font-medium text-[#ECE8E1] whitespace-nowrap transition-colors duration-150 hover:border-[#FF4655] hover:bg-[#1C2735] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4655] sm:h-10 sm:px-4"
        >
          <Settings className="h-4 w-4 text-[#A8B2BC]" aria-hidden="true" />
          <span>Cài đặt</span>
        </button>
      </div>
    </header>
  );
}
