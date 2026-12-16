import React from 'react';

interface AdBannerSlotProps {
  /** Slot identifier (e.g. 'home_mid', 'result_bottom') for connecting AdSense / Kakao AdFit later */
  slotId: string;
  label?: string;
}

/**
 * Fixed-height, zero-CLS (Cumulative Layout Shift) ad container.
 * When approved for Google AdSense or Kakao AdFit, replace the inner placeholder
 * with `<ins class="adsbygoogle" ... />` or `<ins class="kakao_ad_area" ... />`.
 */
export const AdBannerSlot: React.FC<AdBannerSlotProps> = ({
  slotId,
  label = 'AD SLOT · 애드센스 / 카카오 애드핏 배너 영역 (CLS 방지 고정 높이)',
}) => {
  return (
    <aside
      data-ad-slot={slotId}
      aria-label="광고 영역"
      className="flex min-h-[96px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-3 text-center"
    >
      <span className="font-mono-num rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
        SPONSORED · {slotId}
      </span>
      <p className="mt-1.5 text-[11px] text-slate-500">{label}</p>
    </aside>
  );
};
