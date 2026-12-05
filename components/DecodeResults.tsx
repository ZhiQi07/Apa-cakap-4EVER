export interface DecodeData {
  variety?: string;
  vibe_tag?: string;
  plain_meaning: string;
  subtext: string;
  slang_chips?: { term: string; meaning: string }[];
  suggested_replies?: {
    polite?: string;
    local?: string;
  };
}

export default function DecodeResults({ data }: { data: DecodeData }) {
  if (!data) return null;

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-wrap gap-2">
        {data.variety && (
          <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
            {data.variety}
          </span>
        )}
        {data.vibe_tag && (
          <span className="text-xs font-semibold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
            {data.vibe_tag}
          </span>
        )}
      </div>

      <div>
        <span className="text-xs font-bold uppercase text-amber-600">Plain Meaning</span>
        <p className="text-sm text-slate-800 mt-1">{data.plain_meaning}</p>
      </div>

      <div>
        <span className="text-xs font-bold uppercase text-amber-600">Subtext / Vibe</span>
        <p className="text-sm text-slate-800 mt-1">{data.subtext}</p>
      </div>

      <div>
        <span className="text-xs font-bold uppercase text-amber-600">Slang Chips</span>
        <div className="flex flex-wrap gap-2 mt-1.5">
          {data.slang_chips?.map((chip, i) => (
            <span
              key={i}
              className="text-xs bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full"
            >
              <strong>{chip.term}:</strong> {chip.meaning}
            </span>
          ))}
        </div>
      </div>

      {data.suggested_replies && (
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <span className="text-xs font-bold uppercase text-amber-600">Suggested Replies</span>
          {data.suggested_replies.polite && (
            <p className="text-xs bg-slate-50 p-2.5 rounded-xl text-slate-700">
              <strong>Polite:</strong> {data.suggested_replies.polite}
            </p>
          )}
          {data.suggested_replies.local && (
            <p className="text-xs bg-slate-50 p-2.5 rounded-xl text-slate-700">
              <strong>Local:</strong> {data.suggested_replies.local}
            </p>
          )}
        </div>
      )}
    </div>
  );
}