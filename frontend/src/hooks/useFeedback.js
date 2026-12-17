import { useCallback, useEffect, useRef } from 'react';

const VIBRATION = { danger: [220, 80, 220, 80, 220], warning: [160, 90, 160], info: [] };
const FREQ = { danger: 988, warning: 740, info: 523 };
const PULSES = { danger: 3, warning: 2, info: 1 };
const PAN = { kiri: -1, depan: 0, kanan: 1 };

/** Suara (TTS), bip stereo, getar, dan aturan kapan peringatan perlu diucapkan. */
export function useFeedback(settings) {
  const cfg = useRef(settings);
  cfg.current = settings;
  const audioRef = useRef(null);
  const voiceRef = useRef(null);
  const audioElRef = useRef(null);
  const lastTextRef = useRef('');

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const pick = () => {
      voiceRef.current = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('id')) ?? null;
    };
    pick();
    speechSynthesis.addEventListener('voiceschanged', pick);
    return () => speechSynthesis.removeEventListener('voiceschanged', pick);
  }, []);

  const speakBrowser = useCallback((text, interrupt, rate) => {
    if (!('speechSynthesis' in window)) return;
    if (interrupt) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'id-ID';
    if (voiceRef.current) u.voice = voiceRef.current;
    u.rate = Math.min(Math.max(rate ?? cfg.current.rate, 0.5), 3);
    u.volume = cfg.current.volume;
    speechSynthesis.speak(u);
  }, []);

  // TTS server (espeak-ng): satu elemen <audio> dipakai ulang agar izin putar dari sentuhan pertama tetap berlaku
  const speakServer = useCallback((text, rate) => {
    const base = (cfg.current.serverUrl || '').trim().replace(/\/$/, '');
    const a = (audioElRef.current ??= new Audio());
    a.onerror = () => speakBrowser(text, true, rate);   // server tanpa espeak-ng: kembali ke suara browser
    a.src = `${base}/api/tts?text=${encodeURIComponent(text)}&rate=${(rate ?? cfg.current.rate).toFixed(2)}`;
    a.volume = cfg.current.volume;
    a.play().catch(() => {});
  }, [speakBrowser]);

  const speak = useCallback((text, { interrupt = false, rate } = {}) => {
    const r = Math.min(Math.max(rate ?? cfg.current.rate, 0.5), 3);
    const engine = cfg.current.engine;
    const useServer = engine === 'server' || (engine === 'auto' && !voiceRef.current);   // auto: server bila tidak ada suara Indonesia
    if (useServer) {
      if (interrupt && 'speechSynthesis' in window) speechSynthesis.cancel();
      speakServer(text, r);
    } else {
      speakBrowser(text, interrupt, r);
    }
  }, [speakBrowser, speakServer]);

  const beep = useCallback((zone, level) => {
    const AC = window.AudioContext || window.webkitAudioContext;
    const freq = FREQ[level];
    if (!AC || !freq) return;
    const ctx = (audioRef.current ??= new AC());
    if (ctx.state === 'suspended') ctx.resume();
    const out = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (out) { out.pan.value = PAN[zone] ?? 0; out.connect(ctx.destination); }
    for (let i = 0; i < PULSES[level]; i++) {
      const t = ctx.currentTime + i * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      osc.connect(gain);
      gain.connect(out ?? ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    }
  }, []);

  const vibrate = useCallback((level) => {
    const p = VIBRATION[level];
    if (p?.length && navigator.vibrate) navigator.vibrate(p);
  }, []);

  /** Dipanggil tiap hasil baru. Server (narrator.py) memutuskan apa dan kapan diucapkan; `speech` ada bila perlu bicara. */
  const handle = useCallback((r) => {
    if (r.rtt > 2000) return null; // hasil terlalu lama di jalan: objeknya mungkin sudah lewat, jangan diucapkan
    let said = null;
    const sp = r.speech;
    if (sp) {
      lastTextRef.current = sp.text;
      if (sp.level !== 'info') {
        if (cfg.current.beep) beep(sp.zone, sp.level);
        if (cfg.current.vibrate) vibrate(sp.level);
      }
      if (cfg.current.voice) speak(sp.text, { interrupt: true, rate: sp.rate });
      said = sp.text;
    }
    // Konteks (indoor/outdoor + cuaca): prioritas rendah, diantrekan sesudah peringatan bahaya, tidak memotongnya.
    const cs = r.context_speech;
    if (cs) {
      if (!sp) lastTextRef.current = cs.text;
      if (cfg.current.voice) speak(cs.text, { interrupt: false });
      said = said ?? cs.text;
    }
    return said;
  }, [beep, speak, vibrate]);

  const repeat = useCallback(() => {
    speak(lastTextRef.current || 'Belum ada pesan.', { interrupt: true });
  }, [speak]);

  const reset = useCallback(() => {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    audioElRef.current?.pause();
  }, []);

  return { handle, speak, beep, vibrate, repeat, reset };
}
