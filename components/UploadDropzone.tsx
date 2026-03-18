"use client";

import { useCallback, useRef, useState } from "react";
import type { UploadedFile } from "@/lib/types";

const MAX_TOTAL_MB = 500;

const FILE_TYPE_LABELS: Record<string, string> = {
  "image/svg+xml": "SVG",
  "image/png": "PNG",
  "image/jpeg": "JPG",
  "image/webp": "WEBP",
  "image/gif": "GIF",
  "video/mp4": "MP4",
  "video/quicktime": "MOV",
  "font/ttf": "TTF",
  "font/otf": "OTF",
  "font/woff": "WOFF",
  "font/woff2": "WOFF2",
  "application/pdf": "PDF",
  "application/postscript": "AI/EPS",
};

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function getStatusIcon(status: UploadedFile["status"]) {
  if (status === "done") return <span className="text-green-500">✓</span>;
  if (status === "error") return <span className="text-red-500">✗</span>;
  if (status === "uploading") return <span className="text-brand-500 animate-spin">↻</span>;
  return <span className="text-gray-300">○</span>;
}

interface Props {
  files: UploadedFile[];
  onChange: (files: UploadedFile[]) => void;
}

export default function UploadDropzone({ files, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const totalMB = files.reduce((acc, f) => acc + f.file.size / 1024 / 1024, 0);

  const addFiles = useCallback(
    (newFiles: FileList | File[]) => {
      const arr = Array.from(newFiles);
      const remaining = MAX_TOTAL_MB - totalMB;
      let added = 0;
      const toAdd: UploadedFile[] = [];

      for (const file of arr) {
        const fileMB = file.size / 1024 / 1024;
        if (added + fileMB > remaining) continue;
        if (files.some((f) => f.file.name === file.name)) continue;
        toAdd.push({ file, progress: 0, status: "idle" });
        added += fileMB;
      }

      if (toAdd.length > 0) onChange([...files, ...toAdd]);
    },
    [files, onChange, totalMB]
  );

  const removeFile = (name: string) => {
    onChange(files.filter((f) => f.file.name !== name));
  };

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      addFiles(e.dataTransfer.files);
    },
    [addFiles]
  );

  return (
    <div className="space-y-3">
      {/* Drop Area */}
      <div
        onDrop={onDrop}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
          dragging
            ? "border-brand-500 bg-brand-50"
            : "border-gray-200 hover:border-brand-300 hover:bg-gray-50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          accept="image/*,video/*,.pdf,.ai,.eps,.svg,.ttf,.otf,.woff,.woff2,.zip"
          onChange={(e) => e.target.files && addFiles(e.target.files)}
        />
        <div className="text-4xl mb-3">📁</div>
        <p className="font-medium text-gray-700">
          Dateien hier ablegen oder <span className="text-brand-500">auswählen</span>
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Logos · Bilder · Videos · Fonts · Dokumente · max. {MAX_TOTAL_MB} MB gesamt
        </p>
      </div>

      {/* Quota bar */}
      {files.length > 0 && (
        <div>
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{files.length} Datei{files.length !== 1 ? "en" : ""}</span>
            <span>{totalMB.toFixed(1)} / {MAX_TOTAL_MB} MB</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full transition-all ${
                totalMB / MAX_TOTAL_MB > 0.9 ? "bg-red-400" : "bg-brand-500"
              }`}
              style={{ width: `${Math.min((totalMB / MAX_TOTAL_MB) * 100, 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {files.map((f) => (
            <div
              key={f.file.name}
              className="flex items-center gap-3 px-3 py-2 bg-gray-50 rounded-lg text-sm"
            >
              <span className="w-5 text-center">{getStatusIcon(f.status)}</span>
              <div className="flex-1 min-w-0">
                <p className="truncate font-medium text-gray-700">{f.file.name}</p>
                {f.status === "uploading" && (
                  <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                    <div
                      className="bg-brand-500 h-1 rounded-full transition-all"
                      style={{ width: `${f.progress}%` }}
                    />
                  </div>
                )}
                {f.status === "error" && (
                  <p className="text-xs text-red-500">{f.error}</p>
                )}
              </div>
              <span className="text-xs text-gray-400 flex-shrink-0">
                {FILE_TYPE_LABELS[f.file.type] ?? f.file.type.split("/")[1]?.toUpperCase() ?? "?"}
              </span>
              <span className="text-xs text-gray-400 flex-shrink-0">{formatSize(f.file.size)}</span>
              {f.status === "idle" && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); removeFile(f.file.name); }}
                  className="text-gray-300 hover:text-red-400 transition-colors"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
