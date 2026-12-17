// Status lingkungan dari model indoor/outdoor + cuaca (muncul setelah prediksi stabil).
const WEATHER = { cerah: 'Cerah', berawan: 'Berawan', hujan: 'Hujan', minim_cahaya: 'Pencahayaan minim' };

export default function ContextChip({ context, active }) {
  if (context === null) return null;                       // model konteks tidak dipasang di server
  if (!active && !context) return null;
  const ready = Boolean(context?.io);
  const where = !ready ? 'Memeriksa lingkungan…' : context.io === 'indoor' ? 'Di dalam ruangan' : 'Di luar ruangan';
  const weather = ready && context.weather ? WEATHER[context.weather] ?? context.weather : null;
  return (
    <section className={`ctx ${ready ? `ctx--${context.io}` : 'ctx--wait'}`} aria-label="Lingkungan sekitar">
      <span className="ctx__label">Lingkungan</span>
      <strong className="ctx__where">{where}</strong>
      {weather && <span className="ctx__weather">{weather}</span>}
    </section>
  );
}
