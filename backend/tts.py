"""TTS di server (espeak-ng, suara yang sama dengan notebook). Dipakai bila browser tidak punya suara Indonesia
atau pengguna memilih mesin suara 'Server'. Hasil di-cache karena kalimat peringatan sering berulang."""
import shutil
import subprocess
from functools import lru_cache

BASE_WPM = 160          # sama dengan BASE_RATE di notebook
MAX_CHARS = 200


def available() -> bool:
    return shutil.which("espeak-ng") is not None


@lru_cache(maxsize=512)
def _synth(text: str, wpm: int) -> bytes:
    # teks lewat stdin (bukan argumen) agar kalimat yang diawali '-' tidak dianggap opsi
    proc = subprocess.run(["espeak-ng", "-v", "id", "-s", str(wpm), "-g", "1", "--stdout"],
                          input=text.encode(), capture_output=True, timeout=10, check=True)
    return proc.stdout


def synth(text: str, rate: float = 1.0) -> bytes:
    wpm = int(min(max(BASE_WPM * rate, 100), 320) // 10 * 10)   # dibulatkan agar cache efektif
    return _synth(text.strip()[:MAX_CHARS], wpm)
