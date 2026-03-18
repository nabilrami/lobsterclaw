import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

type Props = {
  label: string;
  required?: boolean;
  tip?: string;
  className?: string;
};

const TIP_WIDTH = 208; // w-52
const TIP_ESTIMATED_HEIGHT = 60;
const MARGIN = 8; // px from viewport edge

type Placement = 'above' | 'below';

type TooltipStyle = {
  top: number;
  left: number;
  placement: Placement;
};

function TooltipPortal({ anchor, tip }: { anchor: HTMLElement; tip: string }) {
  const [style, setStyle] = useState<TooltipStyle | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rect = anchor.getBoundingClientRect();
    const tipH = tooltipRef.current?.offsetHeight ?? TIP_ESTIMATED_HEIGHT;

    const spaceAbove = rect.top;
    const placement: Placement = spaceAbove >= tipH + MARGIN ? 'above' : 'below';

    let left = rect.left + rect.width / 2 - TIP_WIDTH / 2;
    left = Math.max(MARGIN, Math.min(left, window.innerWidth - TIP_WIDTH - MARGIN));

    const top = placement === 'above'
      ? rect.top - tipH - 6        // sit above the trigger with a 6px gap
      : rect.bottom + 6;           // sit below the trigger with a 6px gap

    setStyle({ top, left, placement });
  }, [anchor]);

  // Re-measure after content renders
  useEffect(() => {
    if (!tooltipRef.current || !style) return;
    const tipH = tooltipRef.current.offsetHeight;
    if (style.placement === 'above') {
      const rect = anchor.getBoundingClientRect();
      setStyle((s) => s ? { ...s, top: rect.top - tipH - 6 } : s);
    }
  }, [anchor, style?.placement]); // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(
    <div
      ref={tooltipRef}
      style={{ top: style?.top ?? -9999, left: style?.left ?? -9999 }}
      className={[
        'fixed z-[9999] pointer-events-none',
        'w-52 rounded bg-slate-800 border border-slate-600 px-2.5 py-1.5',
        'text-xs text-slate-300 leading-snug shadow-xl',
      ].join(' ')}
    >
      {tip}
      {/* Arrow — points toward the trigger */}
      {style?.placement === 'above' ? (
        <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-600" />
      ) : (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 border-4 border-transparent border-b-slate-600" />
      )}
    </div>,
    document.body,
  );
}

export function FieldLabel({ label, required, tip, className = '' }: Props) {
  const [hovered, setHovered] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);

  return (
    <span className={`text-xs text-slate-400 flex items-center gap-1 mb-1 ${className}`}>
      {label}
      {required && <span className="text-red-400">*</span>}
      {tip && (
        <span
          ref={triggerRef}
          className="ml-0.5 cursor-help text-slate-600 hover:text-slate-400 select-none text-[10px] border border-slate-600 hover:border-slate-500 rounded-full w-3.5 h-3.5 inline-flex items-center justify-center leading-none"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          ?
          {hovered && triggerRef.current && (
            <TooltipPortal anchor={triggerRef.current} tip={tip} />
          )}
        </span>
      )}
    </span>
  );
}
