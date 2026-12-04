'use client';

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn-outline w-full !py-2.5 text-[13px]"
    >
      Print receipt
    </button>
  );
}
