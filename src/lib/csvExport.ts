import type { MatchData, Player } from '../types';
import { deriveStints } from './derive';
import { secondsToMMSS } from './format';

function csvField(s: string): string {
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function csvRow(fields: (string | number)[]): string {
  return fields.map((f) => csvField(String(f))).join(',');
}

function summaryRows(match: MatchData): string[][] {
  const stints = deriveStints(match.events, match.halfSeconds);
  const playersById = new Map<string, Player>();
  match.players.forEach((p) => playersById.set(p.id, p));

  const rows: string[][] = [];
  for (const p of match.players) {
    let firstHalf = 0;
    let secondHalf = 0;
    for (const st of stints) {
      if (st.playerId !== p.id) continue;
      let end: number;
      if (st.endRemaining !== null) {
        end = st.endRemaining;
      } else if (
        match.currentHalf === st.half &&
        match.currentRemainingSeconds !== null
      ) {
        end = match.currentRemainingSeconds;
      } else {
        end = st.startRemaining;
      }
      const dur = Math.max(0, st.startRemaining - end);
      if (st.half === 1) firstHalf += dur;
      else secondHalf += dur;
    }
    const total = firstHalf + secondHalf;
    rows.push([
      String(p.number),
      p.name,
      firstHalf > 0 ? secondsToMMSS(firstHalf) : '',
      secondHalf > 0 ? secondsToMMSS(secondHalf) : '',
      secondsToMMSS(total),
    ]);
  }
  rows.sort((a, b) => {
    const ta = parseTotal(a[4]);
    const tb = parseTotal(b[4]);
    if (tb !== ta) return tb - ta;
    return Number(a[0]) - Number(b[0]);
  });
  return rows;
}

function parseTotal(mmss: string): number {
  const [m, s] = mmss.split(':').map((x) => parseInt(x, 10));
  if (Number.isNaN(m) || Number.isNaN(s)) return 0;
  return m * 60 + s;
}

function timelineRows(match: MatchData): string[][] {
  const stints = deriveStints(match.events, match.halfSeconds);
  const playersById = new Map<string, Player>();
  match.players.forEach((p) => playersById.set(p.id, p));

  const rows: string[][] = [];
  for (const st of stints) {
    const p = playersById.get(st.playerId);
    if (!p) continue;
    const half = st.half === 1 ? '前半' : '後半';
    const start = secondsToMMSS(st.startRemaining);
    let end: string;
    let dur: string;
    let status: string;
    if (st.endRemaining !== null) {
      end = secondsToMMSS(st.endRemaining);
      dur = secondsToMMSS(st.startRemaining - st.endRemaining);
      status = '完了';
    } else if (
      match.currentHalf === st.half &&
      match.currentRemainingSeconds !== null
    ) {
      end = '';
      dur = secondsToMMSS(
        Math.max(0, st.startRemaining - match.currentRemainingSeconds)
      );
      status = '出場中';
    } else {
      end = '';
      dur = '';
      status = '出場中';
    }
    rows.push([String(p.number), p.name, half, start, end, dur, status]);
  }
  // Sort by half ascending, then by stint start (descending = larger remaining first)
  rows.sort((a, b) => {
    const ah = a[2] === '前半' ? 1 : 2;
    const bh = b[2] === '前半' ? 1 : 2;
    if (ah !== bh) return ah - bh;
    return parseTotal(b[3]) - parseTotal(a[3]);
  });
  return rows;
}

export function buildMatchCSV(match: MatchData, label?: string): string {
  const lines: string[] = [];
  if (label && label.trim()) {
    lines.push(`# ${label}`);
    lines.push('');
  }
  lines.push('# 出場時間サマリー');
  lines.push(csvRow(['背番号', '名前', '前半', '後半', '合計']));
  for (const r of summaryRows(match)) lines.push(csvRow(r));
  lines.push('');
  lines.push('# 出場タイムライン');
  lines.push(
    csvRow(['背番号', '名前', '前後半', '出場開始(残り)', '退場(残り)', '区間時間', '状態'])
  );
  for (const r of timelineRows(match)) lines.push(csvRow(r));
  return lines.join('\r\n');
}

export function downloadCSV(filename: string, content: string): void {
  const BOM = '﻿';
  const blob = new Blob([BOM + content], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function sanitizeFilename(s: string): string {
  return s.replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 60);
}

export function defaultFilename(label?: string, when?: number): string {
  const d = when !== undefined ? new Date(when) : new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const stamp = `${yyyy}${mm}${dd}-${hh}${mi}`;
  const safe = label ? sanitizeFilename(label) : '';
  return safe ? `futsal-${stamp}-${safe}.csv` : `futsal-${stamp}.csv`;
}
