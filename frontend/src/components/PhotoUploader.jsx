import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { api, errMsg, imgUrl } from "@/lib/api";

export default function PhotoUploader({ photos, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const input = useRef(null);

  const upload = async (files) => {
    setError("");
    setUploading(true);
    const added = [];
    for (const file of Array.from(files).slice(0, 10 - photos.length)) {
      const form = new FormData();
      form.append("file", file);
      try {
        const { data } = await api.post("/uploads", form);
        added.push(data.url);
      } catch (e) {
        setError(errMsg(e));
      }
    }
    onChange([...photos, ...added]);
    setUploading(false);
    if (input.current) input.current.value = "";
  };

  return (
    <div data-testid="photo-uploader">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {photos.map((p, i) => (
          <div key={p} className="group relative aspect-square overflow-hidden rounded-2xl bg-slate-100">
            <img src={imgUrl(p)} alt="" className="h-full w-full object-cover" />
            {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold uppercase">Naslovna</span>}
            <button type="button" onClick={() => onChange(photos.filter((x) => x !== p))} className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-slate-700 hover:text-red-600" aria-label="Odstrani sliko" data-testid={`photo-remove-${i}`}><X className="h-3.5 w-3.5" /></button>
          </div>
        ))}
        {photos.length < 10 && (
          <button type="button" onClick={() => input.current?.click()} disabled={uploading} className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-500 transition-colors hover:border-[#22C55E] hover:text-[#16A34A]" data-testid="photo-upload-button">
            {uploading ? <Loader2 className="h-6 w-6 animate-spin text-[#22C55E]" /> : <ImagePlus className="h-6 w-6" />}
            {uploading ? "Nalagam…" : "Dodaj sliko"}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => e.target.files?.length && upload(e.target.files)} data-testid="photo-file-input" />
      {error && <p className="mt-2 text-sm text-red-600" data-testid="photo-upload-error">{error}</p>}
    </div>
  );
}
