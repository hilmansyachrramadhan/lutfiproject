import { useState } from 'react';

export default function CameraView({ videoRef, source, frame, detections, live, show, onPaused, children }) {
  // Rasio mengikuti gambar asli, agar kotak deteksi tetap pas tanpa gambar gepeng.
  const [ratio, setRatio] = useState(16 / 9);
  return (
    <section className={`camera ${show ? '' : 'camera--blind'}`} style={{ aspectRatio: ratio }} aria-label="Pratinjau gambar">
      {/* Video harus tetap ada di DOM karena dipakai untuk mengambil frame. */}
      <video ref={videoRef} playsInline muted className={source === 'stream' ? 'is-hidden' : ''}
             onPlay={() => onPaused(false)} onPause={() => onPaused(true)}
             onLoadedMetadata={(e) => setRatio(e.target.videoWidth / e.target.videoHeight)} />
      {source === 'stream' && frame && (
        <img src={`data:image/jpeg;base64,${frame}`} alt="" onLoad={(e) => setRatio(e.target.naturalWidth / e.target.naturalHeight)} />
      )}
      {live && <><i className="guide" style={{ left: '40%' }} /><i className="guide" style={{ left: '60%' }} /></>}
      {live && detections.map((d, i) => (
        <div key={i} className={`box box--${d.level}`}
             style={{ left: `${d.box[0] * 100}%`, top: `${d.box[1] * 100}%`,
                      width: `${(d.box[2] - d.box[0]) * 100}%`, height: `${(d.box[3] - d.box[1]) * 100}%` }}>
          <span>{d.label}{d.near ? ' dekat' : d.distance != null ? ` ${d.distance.toFixed(1)} m` : ''} ({Math.round(d.conf * 100)}%)</span>
        </div>
      ))}
      {children}
    </section>
  );
}
