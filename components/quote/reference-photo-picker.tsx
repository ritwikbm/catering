"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";

export function ReferencePhotoPicker() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [files]);

  function syncInput(next: File[]) {
    if (!inputRef.current) return;

    const transfer = new DataTransfer();
    next.forEach((file) => transfer.items.add(file));
    inputRef.current.files = transfer.files;
  }

  function addFiles(selected: FileList | null) {
    if (!selected) return;

    const incoming = Array.from(selected);
    const combined = [...files, ...incoming];

    if (combined.length > 5) {
      setError("You can add up to 5 photos.");
      return;
    }

    const validTypes = ["image/jpeg", "image/png", "image/webp"];

    if (
      incoming.some(
        (file) =>
          !validTypes.includes(file.type) ||
          file.size > 5 * 1024 * 1024
      )
    ) {
      setError("Use JPG, PNG or WebP photos under 5 MB each.");
      return;
    }

    setError("");
    setFiles(combined);
    syncInput(combined);

    if (inputRef.current) inputRef.current.value = "";
  }

  function removeFile(index: number) {
    const next = files.filter((_, i) => i !== index);
    setFiles(next);
    syncInput(next);
    setError("");
  }

  return (
    <section className="space-y-3">
      <div>
        <p className="text-sm font-semibold text-forest-deep">
          Add reference photos
        </p>
        <p className="mt-1 text-xs text-muted">
          Food inspiration, menu examples, venue photos or anything
          that helps explain what you need.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        name="reference_photos"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={(event) => addFiles(event.target.files)}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={files.length >= 5}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-forest/40 bg-forest-soft px-4 py-3 text-sm font-semibold text-forest disabled:opacity-50"
      >
        <ImagePlus className="h-5 w-5" />
        Add Photos {files.length > 0 ? `(${files.length}/5)` : ""}
      </button>

      {error && (
        <p className="text-xs text-red-600">{error}</p>
      )}

      {previews.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {previews.map((src, index) => (
            <div
              key={`${files[index].name}-${index}`}
              className="relative aspect-square overflow-hidden rounded-xl border border-charcoal/10 bg-gray-50"
            >
              <img
                src={src}
                alt={`Reference photo ${index + 1}`}
                className="h-full w-full object-cover"
              />

              <button
                type="button"
                onClick={() => removeFile(index)}
                aria-label="Remove photo"
                className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="text-[11px] text-muted">
        Maximum 5 photos · JPG, PNG or WebP · 5 MB per photo
      </p>
    </section>
  );
}