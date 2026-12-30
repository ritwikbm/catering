
"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X, Upload } from "lucide-react";

type ImageUploadFieldProps = {
  name: string;
  label: string;
  multiple?: boolean;
  currentImages?: string[];
  removalName?: string;
  maxFiles?: number;
  helperText?: string;
  clickablePreview?: boolean;
  previewAspect?: "cover" | "square";
};

export function ImageUploadField({
  name,
  label,
  multiple = false,
  currentImages = [],
  removalName,
  maxFiles = 8,
  helperText = "JPG, PNG or WebP · Maximum 5 MB per image",
  clickablePreview = false,
  previewAspect = "cover",
}: ImageUploadFieldProps) {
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

  function updateInput(nextFiles: File[]) {
    if (!inputRef.current) return;

    const transfer = new DataTransfer();
    nextFiles.forEach((file) => transfer.items.add(file));
    inputRef.current.files = transfer.files;
    setFiles(nextFiles);
  }

  function handleSelection(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selected = Array.from(event.target.files || []);
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    const invalid = selected.find(
      (file) =>
        !allowedTypes.includes(file.type) ||
        file.size > 5 * 1024 * 1024
    );

    if (invalid) {
      setError(
        "Use JPG, PNG or WebP images. Each image must be under 5 MB."
      );
      updateInput(files);
      return;
    }

    const nextFiles = multiple
      ? [...files, ...selected].slice(0, maxFiles)
      : selected.slice(0, 1);

    setError("");
    updateInput(nextFiles);
  }

  function removeSelected(index: number) {
    updateInput(files.filter((_, i) => i !== index));
    setError("");
  }

  const hasCurrentImages = currentImages.length > 0;

  return (
    <section className="space-y-3">
      <div>
        <p className="text-sm font-semibold text-[#263A30]">{label}</p>
        <p className="mt-1 text-xs text-[#89847C]">{helperText}</p>
      </div>

      {clickablePreview && !hasCurrentImages && !multiple && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-label={`Choose ${label.toLowerCase()}`}
          className={`group relative block w-full overflow-hidden rounded-2xl border border-dashed border-[#C9D3C8] bg-[#F1F3EF] text-[#34513E] transition-colors hover:bg-[#E8EDE5] ${
            previewAspect === "square" ? "aspect-square max-w-[220px]" : "aspect-[16/7]"
          }`}
        >
          <span className="absolute inset-0 flex items-center justify-center gap-2 bg-black/10 text-sm font-semibold text-[#34513E] transition-colors group-hover:bg-black/15">
            <Upload className="h-4 w-4" />
            Add {label}
          </span>
        </button>
      )}

      {hasCurrentImages && (
        <div
          className={
            multiple
              ? "grid grid-cols-2 gap-3 sm:grid-cols-3"
              : "grid grid-cols-1 gap-3"
          }
        >
          {currentImages.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="overflow-hidden rounded-2xl border border-[#EEE7DE] bg-[#FCFAF7]"
            >
              {clickablePreview && !multiple ? (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  aria-label={`Change ${label.toLowerCase()}`}
                  className="group relative block w-full text-left"
                >
                  <div className={previewAspect === "square" ? "aspect-square" : "aspect-[16/7]"}>
                    <img
                      src={url}
                      alt={`${label} ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="absolute inset-0 flex items-center justify-center gap-2 bg-black/20 text-sm font-semibold text-white opacity-100 transition-all sm:bg-black/0 sm:opacity-0 sm:group-hover:bg-black/35 sm:group-hover:opacity-100 focus-visible:bg-black/40 focus-visible:opacity-100">
                    <Upload className="h-4 w-4" />
                    Change photo
                  </span>
                </button>
              ) : (
                <div className={multiple || previewAspect === "square" ? "aspect-square" : "aspect-[16/7]"}>
                  <img
                    src={url}
                    alt={`${label} ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              {removalName && (
                <label className="flex min-h-10 cursor-pointer items-center gap-2 px-3 text-xs text-[#77746E]">
                  <input
                    type="checkbox"
                    name={removalName}
                    value={multiple ? url : undefined}
                    className="h-4 w-4 accent-[#263A30]"
                  />
                  Remove current image
                </label>
              )}
            </div>
          ))}
        </div>
      )}

      {previews.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {previews.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="relative overflow-hidden rounded-2xl border border-[#D8E2D8] bg-[#F5F7F3]"
            >
              <div className={multiple || previewAspect === "square" ? "aspect-square" : "aspect-[16/7]"}>
                <img
                  src={url}
                  alt={`Selected image ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>

              <button
                type="button"
                onClick={() => removeSelected(index)}
                aria-label="Remove selected image"
                className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/65 text-white shadow-sm hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>

              <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-1 text-[10px] font-medium text-[#263A30]">
                Selected
              </span>
            </div>
          ))}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        onChange={handleSelection}
        className="sr-only"
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={multiple && files.length >= maxFiles}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#C9D3C8] bg-[#F7F8F5] px-4 text-sm font-semibold text-[#34513E] transition-colors hover:border-[#819A83] hover:bg-[#EEF2EB] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {multiple ? (
          <ImagePlus className="h-[18px] w-[18px]" />
        ) : (
          <Upload className="h-[18px] w-[18px]" />
        )}
        {multiple
          ? files.length > 0
            ? "Add More Photos"
            : "＋ Add Photos"
          : files.length > 0
            ? "Choose Another Photo"
            : "Choose Photo"}
      </button>

      {multiple && (
        <p className="text-[11px] text-[#89847C]">
          {files.length} of {maxFiles} new photos selected.
        </p>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
