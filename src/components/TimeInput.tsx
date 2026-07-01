import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { DEFAULT_HALF_SECONDS } from '../types';

function digitsFromSeconds(
  seconds: number | null,
  maxSeconds: number = DEFAULT_HALF_SECONDS
): string {
  if (seconds === null) return '';
  const safe = Math.max(0, Math.min(maxSeconds, Math.round(seconds)));
  const mm = Math.floor(safe / 60);
  const ss = safe % 60;
  // Always represent in 4 digits when minutes >= 10, otherwise minimal digits
  if (mm === 0 && ss === 0) return '0';
  if (mm === 0) return ss.toString();
  return mm.toString() + ss.toString().padStart(2, '0');
}

function formatDigits(d: string): string {
  if (d === '') return '';
  // Right-to-left: last 2 digits = seconds, rest = minutes
  const ss = (d.length >= 2 ? d.slice(-2) : d).padStart(2, '0');
  if (d.length <= 2) return `0:${ss}`;
  const mm = d.slice(0, -2).replace(/^0+/, '') || '0';
  return `${mm}:${ss}`;
}

type Parsed =
  | { kind: 'empty' }
  | { kind: 'valid'; seconds: number }
  | { kind: 'invalid' };

function parseDigits(
  d: string,
  maxSeconds: number = DEFAULT_HALF_SECONDS
): Parsed {
  if (d === '') return { kind: 'empty' };
  const ssStr = (d.length >= 2 ? d.slice(-2) : d).padStart(2, '0');
  const ss = parseInt(ssStr, 10);
  const mm = d.length > 2 ? parseInt(d.slice(0, -2), 10) : 0;
  if (ss >= 60) return { kind: 'invalid' };
  const total = mm * 60 + ss;
  if (total > maxSeconds) return { kind: 'invalid' };
  return { kind: 'valid', seconds: total };
}

function normalizeInput(raw: string): string {
  // Convert full-width digits ０-９ to half-width 0-9, strip non-digits, take last 4
  const halfWidth = raw.replace(/[０-９]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0xfee0)
  );
  return halfWidth.replace(/\D/g, '').slice(-4);
}

export function TimeInput({
  valueSeconds,
  onChange,
  autoFocus,
  maxSeconds = DEFAULT_HALF_SECONDS,
}: {
  valueSeconds: number | null;
  onChange: (seconds: number | null) => void;
  autoFocus?: boolean;
  maxSeconds?: number;
}) {
  const [digits, setDigits] = useState(() =>
    digitsFromSeconds(valueSeconds, maxSeconds)
  );
  const lastEmittedRef = useRef<number | null>(valueSeconds);

  // Re-sync from parent only when parent's value differs from what we last emitted.
  // This prevents wiping the user's in-progress digits while still reflecting
  // external resets (e.g., timer reset on half boundary).
  useEffect(() => {
    if (valueSeconds !== lastEmittedRef.current) {
      setDigits(digitsFromSeconds(valueSeconds, maxSeconds));
      lastEmittedRef.current = valueSeconds;
    }
  }, [valueSeconds, maxSeconds]);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const next = normalizeInput(e.target.value);
    setDigits(next);
    const parsed = parseDigits(next, maxSeconds);
    if (parsed.kind === 'valid') {
      lastEmittedRef.current = parsed.seconds;
      onChange(parsed.seconds);
    } else if (parsed.kind === 'empty') {
      lastEmittedRef.current = null;
      onChange(null);
    }
    // 'invalid' (e.g., last 2 digits >= 60): keep user's digits visible but
    // don't propagate. The red border tells them to fix it.
  }

  const display = formatDigits(digits);
  const parsed = parseDigits(digits, maxSeconds);
  const invalid = parsed.kind === 'invalid';

  return (
    <div className="flex flex-col items-center gap-1.5">
      <input
        className={[
          'input font-mono text-2xl text-center tracking-wider w-[180px]',
          invalid
            ? '!border-red-400 focus:!border-red-500 focus:!ring-red-200'
            : '',
        ].join(' ')}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        placeholder="MM:SS"
        value={display}
        onChange={handleChange}
        onFocus={(e) => e.currentTarget.select()}
        autoFocus={autoFocus}
      />
      <p className="text-[11px] text-muted">
        {invalid ? (
          <span className="text-red-600">秒は0〜59の範囲で入力してください</span>
        ) : (
          <>数字だけ入力（例: <span className="font-mono">1830</span> → <span className="font-mono">18:30</span>）</>
        )}
      </p>
    </div>
  );
}
