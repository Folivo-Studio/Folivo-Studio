"use client";

import { useState, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ColorRow = { id: string; label: string; hex: string };

export type Step1Data = {
  studioName: string;
  logoFile: File | null;
  logoPreviewUrl: string | null;
  brandColors: ColorRow[];
};

export const DEFAULT_STEP1: Step1Data = {
  studioName: "",
  logoFile: null,
  logoPreviewUrl: null,
  brandColors: [
    { id: "primary",   label: "Primary",   hex: "#111827" },
    { id: "accent",    label: "Accent",    hex: "#7C9E8A" },
    { id: "secondary", label: "Secondary", hex: "#9CA3AF" },
  ],
};

interface Step1Props {
  initialData: Step1Data;
  onContinue: (data: Step1Data) => void;
  loading?: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isValidHex(hex: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(hex);
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Step1Brand({ initialData, onContinue, loading }: Step1Props) {
  const [studioName,    setStudioName]    = useState(initialData.studioName);
  const [logoFile,      setLogoFile]      = useState<File | null>(initialData.logoFile);
  const [logoPreview,   setLogoPreview]   = useState<string | null>(initialData.logoPreviewUrl);
  const [brandColors,   setBrandColors]   = useState<ColorRow[]>(
    initialData.brandColors.length ? initialData.brandColors : DEFAULT_STEP1.brandColors,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    const reader = new FileReader();
    reader.onload = () => setLogoPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  function removeLogo() {
    setLogoFile(null);
    setLogoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function updateColor(id: string, patch: Partial<ColorRow>) {
    setBrandColors((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function removeColor(id: string) {
    setBrandColors((cs) => cs.filter((c) => c.id !== id));
  }

  function addColor() {
    setBrandColors((cs) => [
      ...cs,
      { id: crypto.randomUUID(), label: "Custom", hex: "#AABBCC" },
    ]);
  }

  function handleContinue() {
    if (!studioName.trim()) return;
    onContinue({ studioName: studioName.trim(), logoFile, logoPreviewUrl: logoPreview, brandColors });
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl text-ink" style={{ fontWeight: 500 }}>Your Brand</h2>
        <p className="mt-1 text-sm" style={{ color: "#9CA3AF", fontWeight: 400 }}>
          This is how your studio appears to clients in the portal.
        </p>
      </div>

      {/* Logo upload */}
      <div className="rounded-card border border-grey-border bg-white p-5 shadow-card">
        <p className="mb-3 text-xs font-medium" style={{ color: "#6B7280" }}>Studio Logo</p>

        {logoPreview ? (
          <div className="flex items-center gap-4">
            <img
              src={logoPreview}
              alt="Logo preview"
              className="h-16 w-16 rounded-card border border-grey-border object-contain p-1"
              style={{ backgroundColor: "#FFFFFF" }}
            />
            <div>
              <p className="text-sm font-medium text-ink truncate max-w-[200px]">
                {logoFile?.name ?? "Uploaded logo"}
              </p>
              <button
                type="button"
                onClick={removeLogo}
                className="mt-1 text-xs"
                style={{ color: "#C05C35" }}
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-card border border-dashed py-8 text-center transition-colors"
            style={{ borderColor: "#D8DDE4", backgroundColor: "#FFFFFF" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "#A8C4B4";
              e.currentTarget.style.backgroundColor = "#EEF5F1";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "#D8DDE4";
              e.currentTarget.style.backgroundColor = "#FFFFFF";
            }}
          >
            <UploadIcon />
            <span className="text-sm font-medium" style={{ color: "#6B7280" }}>Upload Logo</span>
            <span className="text-xs" style={{ color: "#C4CAD2" }}>PNG or SVG · recommended 200×200 px</span>
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/svg+xml,image/jpeg,image/webp"
          className="sr-only"
          onChange={handleFileChange}
        />
      </div>

      {/* Studio name */}
      <div className="rounded-card border border-grey-border bg-white p-5 shadow-card">
        <label className="mb-1.5 block text-xs font-medium" style={{ color: "#6B7280" }}>
          Studio Name
        </label>
        <input
          type="text"
          value={studioName}
          onChange={(e) => setStudioName(e.target.value)}
          placeholder="e.g. Bloom Studio"
          className="field-input"
          style={{ background: "#FFFFFF", color: studioName ? "#111827" : undefined }}
          autoFocus
        />
      </div>

      {/* Brand colours */}
      <div className="rounded-card border border-grey-border bg-white p-5 shadow-card">
        <p className="mb-4 text-xs font-medium" style={{ color: "#6B7280" }}>Brand Colours</p>

        <div className="space-y-2.5">
          {brandColors.map((color) => (
            <ColorRowInput
              key={color.id}
              color={color}
              onChange={(patch) => updateColor(color.id, patch)}
              onRemove={brandColors.length > 1 ? () => removeColor(color.id) : undefined}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={addColor}
          className="mt-4 flex items-center gap-1.5 text-sm font-medium transition-colors"
          style={{ color: "#7C9E8A" }}
        >
          <PlusIcon />
          Add Another Colour
        </button>
      </div>

      {/* Portal preview */}
      <div>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wide" style={{ color: "#9CA3AF" }}>
          Client Portal Preview
        </p>
        <PortalPreview studioName={studioName} logoUrl={logoPreview} colors={brandColors} />
      </div>

      {/* Continue */}
      <button
        type="button"
        onClick={handleContinue}
        disabled={!studioName.trim() || !!loading}
        className="btn-primary w-full disabled:opacity-40"
        style={{ backgroundColor: "#111827" }}
      >
        {loading ? "Saving…" : "Continue →"}
      </button>
    </div>
  );
}

// ─── Color row ────────────────────────────────────────────────────────────────

function ColorRowInput({
  color,
  onChange,
  onRemove,
}: {
  color: ColorRow;
  onChange: (patch: Partial<ColorRow>) => void;
  onRemove?: () => void;
}) {
  const swatchRef = useRef<HTMLInputElement>(null);
  const valid = isValidHex(color.hex);

  return (
    <div className="flex items-center gap-2">
      {/* Label */}
      <input
        type="text"
        value={color.label}
        onChange={(e) => onChange({ label: e.target.value })}
        placeholder="Label"
        className="field-input"
        style={{ width: 112, background: "#FFFFFF", color: "#6B7280", fontSize: 13 }}
      />

      {/* Colour swatch — triggers native colour picker */}
      <div className="relative shrink-0">
        <div
          onClick={() => swatchRef.current?.click()}
          className="h-8 w-8 cursor-pointer rounded border border-grey-border transition-transform hover:scale-105"
          style={{ backgroundColor: valid ? color.hex : "#E5E7EB" }}
          title="Pick colour"
        />
        <input
          ref={swatchRef}
          type="color"
          value={valid ? color.hex : "#AABBCC"}
          onChange={(e) => onChange({ hex: e.target.value })}
          className="absolute left-0 top-0 h-0 w-0 opacity-0"
          tabIndex={-1}
        />
      </div>

      {/* Hex input */}
      <input
        type="text"
        value={color.hex}
        onChange={(e) => {
          const v = e.target.value;
          onChange({ hex: v.startsWith("#") ? v : "#" + v });
        }}
        maxLength={7}
        placeholder="#000000"
        className="field-input font-mono uppercase"
        style={{ width: 100, background: "#FFFFFF", color: "#6B7280", fontSize: 12 }}
      />

      {/* Remove */}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-1 text-sm transition-colors"
          style={{ color: "#C4CAD2" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "#C05C35")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#C4CAD2")}
          aria-label="Remove colour"
        >
          ✕
        </button>
      )}
    </div>
  );
}

// ─── Portal preview strip ─────────────────────────────────────────────────────

function PortalPreview({
  studioName,
  logoUrl,
  colors,
}: {
  studioName: string;
  logoUrl: string | null;
  colors: ColorRow[];
}) {
  const validColors = colors.filter((c) => isValidHex(c.hex));

  return (
    <div
      className="overflow-hidden rounded-card border border-grey-border shadow-card"
      style={{ backgroundColor: "#FFFFFF" }}
    >
      {/* Header strip */}
      <div className="flex items-center gap-3 border-b border-grey-divider px-4 py-3">
        {logoUrl ? (
          <img src={logoUrl} alt="" className="h-7 w-7 rounded object-contain" />
        ) : (
          <div
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-xs font-semibold text-white"
            style={{ backgroundColor: "#111827" }}
          >
            {studioName.charAt(0).toUpperCase() || "S"}
          </div>
        )}

        <span className="flex-1 text-sm font-medium text-ink">
          {studioName || <span style={{ color: "#C4CAD2" }}>Your Studio</span>}
        </span>

        <div className="flex items-center gap-1">
          {validColors.map((c) => (
            <div
              key={c.id}
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: c.hex, outline: "1.5px solid rgba(0,0,0,0.08)", outlineOffset: 1 }}
              title={c.label}
            />
          ))}
        </div>
      </div>

      {/* Body stub */}
      <div className="px-4 py-3">
        <div className="h-2 w-40 rounded-full" style={{ backgroundColor: "#F0F2F4" }} />
        <div className="mt-2 h-2 w-28 rounded-full" style={{ backgroundColor: "#F0F2F4" }} />
        <p className="mt-3 text-[11px]" style={{ color: "#9CA3AF" }}>
          Powered by <span style={{ color: "#7C9E8A" }}>folivo.</span>
        </p>
      </div>
    </div>
  );
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function UploadIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#C4CAD2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5"  y1="12" x2="19" y2="12" />
    </svg>
  );
}
