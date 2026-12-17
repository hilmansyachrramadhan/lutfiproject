import { useCallback, useEffect, useRef, useState } from 'react';
import { createSessionId, detectEndpoint, wsBase } from '../lib/detectApi.js';

const SEND_WIDTH = 640;
const HTTP_TIMEOUT_MS = 15000;
const MAX_HTTP_FAILS = 3;
export const DEMO_SRC = import.meta.env.VITE_DEMO_VIDEO || '/demo.mp4';
export const DEMO_JSON = import.meta.env.VITE_DEMO_TIMELINE || '/demo.json';
const INITIAL = { status: 'idle', result: null, frame: null, error: null, fps: 0, latency: 0, mode: 'live' };

/** demo.json = hasil deteksi + suara video pameran yang dihitung di awal (backend/precompute_demo.py). */
async function loadTimeline(url) {
  try {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j.frames) && j.frames.length ? j : null;
  } catch {
    return null; // tidak ada / bukan JSON: pakai deteksi langsung lewat server
  }
}

function captureJpegBlob(video, canvas) {
  if (!video?.videoWidth || !video?.videoHeight) return Promise.resolve(null);
  canvas.width = SEND_WIDTH;
  canvas.height = Math.round((SEND_WIDTH * video.videoHeight) / video.videoWidth);
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.65));
}

/** Mengelola kamera, koneksi deteksi ke FastAPI (HTTP stateless / WebSocket stream), dan hasil deteksi. */
export function useDetector() {
  const [state, setState] = useState(INITIAL);
  const videoRef = useRef(null);
  const wsRef = useRef(null);
  const abortRef = useRef(null);
  const mediaRef = useRef(null);
  const timerRef = useRef(null);
  const inflightRef = useRef(0); // waktu frame terakhir dikirim, 0 = tidak ada
  const lastRef = useRef(0);
  const cfgRef = useRef({ boost: 1, rate: 1 });
  const stoppedRef = useRef(true);
  const rafRef = useRef(0);
  const sessionRef = useRef(0); // naik tiap start/stop agar proses async lama dibatalkan

  const cleanup = useCallback(() => {
    stoppedRef.current = true;
    sessionRef.current += 1;
    clearTimeout(timerRef.current);
    cancelAnimationFrame(rafRef.current);
    abortRef.current?.abort();
    abortRef.current = null;
    wsRef.current?.close();
    wsRef.current = null;
    mediaRef.current?.getTracks().forEach((t) => t.stop());
    mediaRef.current = null;
    const v = videoRef.current;
    if (v) {
      v.srcObject = null;
      if (v.getAttribute('src')) { v.pause(); v.removeAttribute('src'); v.load(); }
    }
    inflightRef.current = 0;
  }, []);

  const stop = useCallback(() => {
    cleanup();
    setState(INITIAL);
  }, [cleanup]);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(async ({ source, streamUrl, serverUrl, boost, rate, scenario = 'demo', facing = 'environment' }) => {
    cleanup();
    const sid = sessionRef.current;
    stoppedRef.current = false;
    cfgRef.current = { boost, rate };
    setState({ ...INITIAL, status: 'connecting' });

    if (source === 'camera') {
      try {
        const media = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        mediaRef.current = media;
        videoRef.current.srcObject = media;
        await videoRef.current.play();
      } catch (e) {
        cleanup();
        setState({ ...INITIAL, status: 'error', error: e.name === 'NotAllowedError' ? 'camera-denied' : 'camera-failed' });
        return;
      }
    }

    if (source === 'video') {
      try {
        const v = videoRef.current;
        v.src = scenario === 'demo' ? DEMO_SRC : `/${scenario}.mp4`;
        v.loop = true;
        v.muted = true;
        await v.play();
      } catch {
        cleanup();
        setState({ ...INITIAL, status: 'error', error: 'video-failed' });
        return;
      }

      // Video tetap: pakai hasil yang sudah dihitung, sehingga kotak, jarak, dan suara selalu pas dengan gambar.
      const tl = await loadTimeline(scenario === 'demo' ? DEMO_JSON : `/${scenario}.json`);
      if (sessionRef.current !== sid) return;
      if (tl) {
        const frames = tl.frames;
        let last = -1;
        const find = (t) => { // indeks terakhir dengan frames[i].t <= t
          let lo = 0, hi = frames.length - 1, ans = -1;
          while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            if (frames[mid].t <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
          }
          return ans;
        };
        const tick = () => {
          if (sessionRef.current !== sid) return;
          const idx = find(videoRef.current?.currentTime ?? 0);
          if (idx !== last) {
            if (idx < last) last = -1; // video mengulang dari awal
            let speech = null, context_speech = null;
            for (let i = last + 1; i <= idx; i++) {
              if (frames[i].speech) speech = frames[i].speech;
              if (frames[i].context_speech) context_speech = frames[i].context_speech;
            }
            last = idx;
            if (idx >= 0) setState((s) => ({ ...s, result: { ...frames[idx], type: 'result', speech, context_speech } }));
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        setState({ ...INITIAL, status: 'live', mode: 'timeline', fps: Math.round(tl.fps || 10) });
        tick();
        return;
      }
    }

    const canvas = document.createElement('canvas');

    // Mode stream ESP32-CAM tetap memakai WebSocket /ws/stream (server menarik stream lokal).
    if (source === 'stream') {
      const path = `/ws/stream?url=${encodeURIComponent(streamUrl)}`;
      const ws = new WebSocket(wsBase(serverUrl) + path);
      wsRef.current = ws;
      ws.onopen = () => ws.send(JSON.stringify({ type: 'config', ...cfgRef.current }));
      ws.onmessage = (ev) => {
        if (wsRef.current !== ws) return;
        const msg = JSON.parse(ev.data);
        const rtt = inflightRef.current ? performance.now() - inflightRef.current : 0;
        inflightRef.current = 0;
        if (msg.type === 'ready') {
          setState((s) => ({ ...s, status: 'live' }));
        } else if (msg.type === 'error') {
          cleanup();
          setState({ ...INITIAL, status: 'error', error: msg.code });
        } else if (msg.type === 'result') {
          const now = performance.now();
          const dt = now - lastRef.current;
          lastRef.current = now;
          setState((s) => ({
            ...s,
            status: 'live',
            result: { ...msg, rtt },
            latency: Math.round(s.latency ? 0.8 * s.latency + 0.2 * rtt : rtt),
            frame: msg.frame ?? s.frame,
            fps: dt > 0 ? Math.round(0.8 * s.fps + 0.2 * (1000 / dt)) : s.fps,
          }));
        }
      };
      ws.onclose = () => {
        if (wsRef.current !== ws || stoppedRef.current) return;
        cleanup();
        setState({ ...INITIAL, status: 'error', error: 'server' });
      };
      return;
    }

    // Mode kamera & video (tanpa demo.json): HTTP POST /api/detect agar kompatibel penuh dengan Vercel Serverless.
    const httpSessionId = createSessionId();
    let failCount = 0;

    const tickHttp = async () => {
      if (stoppedRef.current || sessionRef.current !== sid) return;
      const blob = await captureJpegBlob(videoRef.current, canvas);
      if (stoppedRef.current || sessionRef.current !== sid) return;
      if (!blob) {
        timerRef.current = setTimeout(tickHttp, 50);
        return;
      }

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      const timeoutId = setTimeout(() => ctrl.abort(), HTTP_TIMEOUT_MS);
      const t0 = performance.now();

      try {
        const res = await fetch(detectEndpoint(serverUrl, cfgRef.current), {
          method: 'POST',
          headers: {
            'Content-Type': 'image/jpeg',
            'X-Session-Id': httpSessionId,
          },
          body: blob,
          signal: ctrl.signal,
        });
        clearTimeout(timeoutId);
        if (stoppedRef.current || sessionRef.current !== sid) return;

        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) {
          throw new Error(`HTTP ${res.status}`);
        }
        const msg = await res.json();
        if (stoppedRef.current || sessionRef.current !== sid) return;

        failCount = 0;
        const rtt = performance.now() - t0;
        const now = performance.now();
        const dt = now - lastRef.current;
        lastRef.current = now;
        setState((s) => ({
          ...s,
          status: 'live',
          result: { ...msg, rtt },
          latency: Math.round(s.latency ? 0.8 * s.latency + 0.2 * rtt : rtt),
          fps: dt > 0 ? Math.round(0.8 * s.fps + 0.2 * (1000 / dt)) : s.fps,
        }));
      } catch (err) {
        clearTimeout(timeoutId);
        if (stoppedRef.current || sessionRef.current !== sid) return;
        if (err?.name === 'AbortError') {
          // Timeout (misal cold start awal): hitung sebagai kegagalan sementara.
        }
        failCount += 1;
        if (failCount >= MAX_HTTP_FAILS) {
          cleanup();
          setState({ ...INITIAL, status: 'error', error: 'server' });
          return;
        }
      }

      if (!stoppedRef.current && sessionRef.current === sid) {
        timerRef.current = setTimeout(tickHttp, 50);
      }
    };

    tickHttp();
  }, [cleanup]);

  const sendConfig = useCallback((cfg) => {
    cfgRef.current = cfg;
    const ws = wsRef.current;
    if (ws?.readyState === 1) ws.send(JSON.stringify({ type: 'config', ...cfg }));
  }, []);

  return { ...state, videoRef, start, stop, sendConfig };
}
