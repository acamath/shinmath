'use client';
import { useEffect } from 'react';

const KEY = 'shm_last_seen';
const LIMIT = 30 * 60 * 1000; // 30분 넘게 지나서 다시 열면 처음 화면으로

/** 무료수업 페이지를 나중에 다시 열면(탭 복원·새로 접속) 처음 화면으로 보냄. home 에서는 시각만 기록 */
export default function FreshStart({ home }: { home?: boolean }) {
  useEffect(() => {
    const stamp = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch {} };
    const stale = () => {
      try { const t = Number(localStorage.getItem(KEY)); return t > 0 && Date.now() - t > LIMIT; } catch { return false; }
    };
    const check = () => {
      if (!home && stale()) { stamp(); location.replace('/'); return; }
      stamp();
    };
    check();
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) check(); };
    const onVis = () => (document.visibilityState === 'visible' ? check() : stamp());
    window.addEventListener('pageshow', onShow);
    document.addEventListener('visibilitychange', onVis);
    return () => { window.removeEventListener('pageshow', onShow); document.removeEventListener('visibilitychange', onVis); };
  }, [home]);
  return null;
}
