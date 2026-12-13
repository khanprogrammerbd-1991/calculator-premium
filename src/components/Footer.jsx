export default function Footer() {
  return (
    <footer
      data-html2canvas-ignore="true"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#1a365d] text-slate-200 border-t border-[#2b6cb0] py-2.5 px-4 no-print"
    >
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm text-center">
        <span>
          Developed by{" "}
          <strong className="text-white font-semibold">A K KHAN</strong>
        </span>
        <span className="text-slate-400">|</span>
        <span className="text-[#90cdf4] font-medium">@All rights reserved by Developer</span>
      </div>
    </footer>
  );
}