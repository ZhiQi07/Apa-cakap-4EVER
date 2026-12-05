export interface ToneLevel {
  level: number;
  label: string;
  text: string;
}

export default function ToneSliderResults({ levels }: { levels: ToneLevel[] }) {
  if (!levels || !levels.length) return null;

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <span className="text-xs font-bold uppercase text-amber-600">Tone Levels Preview</span>
      {levels.map((item) => (
        <div key={item.level} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
          <div className="text-xs font-semibold text-slate-500">
            Level {item.level}: {item.label}
          </div>
          <p className="text-sm text-slate-900 mt-0.5">{item.text}</p>
        </div>
      ))}
    </div>
  );
}