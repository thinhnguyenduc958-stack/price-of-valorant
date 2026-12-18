export function Footer() {
  return (
    <footer className="mt-12 border-t border-[#ECE8E1]/10 py-6">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 text-xs leading-relaxed text-[#8F9CA9] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>
          Công cụ ước tính chi phí nạp VP dựa trên bảng giá hiện tại. Không liên kết chính thức với Riot Games hay VALORANT.
        </p>
        <p className="shrink-0">Bảng giá tùy chỉnh được lưu cục bộ trên trình duyệt.</p>
      </div>
    </footer>
  );
}
