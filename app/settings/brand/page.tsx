"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { getStudioBrand, saveStudioBrand } from "../actions";
import type { BrandColor } from "../actions";

type ContactType = "email" | "phone" | "whatsapp" | "instagram" | "website";
type ContactMethod = { id: string; type: ContactType; value: string };

const CONTACT_TYPE_LABELS: Record<ContactType, string> = {
  email: "Email",
  phone: "Phone",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  website: "Website",
};

const DEFAULT_COLORS: BrandColor[] = [
  { id: "primary", label: "Primary", hex: "#7C9E8A" },
  { id: "accent",  label: "Accent",  hex: "#C05C35" },
];

export default function BrandPage() {
  const [studioName, setStudioName]     = useState("");
  const [tagline, setTagline]           = useState("");
  const [logoUrl, setLogoUrl]           = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [colors, setColors]             = useState<BrandColor[]>(DEFAULT_COLORS);
  const [contactMethods, setContactMethods] = useState<ContactMethod[]>([
    { id: "c1", type: "email", value: "" },
  ]);
  const [loaded, setLoaded]             = useState(false);
  const [saveSuccess, setSaveSuccess]   = useState(false);
  const [isSaving, startSaveTransition] = useTransition();
  const logoInputRef                    = useRef<HTMLInputElement>(null);

  // Load real data from DB on mount
  useEffect(() => {
    getStudioBrand().then((data) => {
      setStudioName(data.name);
      setTagline(data.tagline ?? "");
      setLogoUrl(data.logoUrl ?? null);
      if (data.brandColors.length > 0) setColors(data.brandColors);
      if (data.contactMethods.length > 0) setContactMethods(data.contactMethods as ContactMethod[]);
      setLoaded(true);
    });
  }, []);

  async function handleLogoUpload(file: File) {
    setIsUploadingLogo(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed");
      setLogoUrl(json.url);
    } catch (e) {
      console.error("Logo upload failed:", e);
    } finally {
      setIsUploadingLogo(false);
    }
  }

  function addContact() {
    setContactMethods((prev) => [...prev, { id: `c-${Date.now()}`, type: "email", value: "" }]);
  }

  function updateContact(id: string, patch: Partial<ContactMethod>) {
    setContactMethods((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function removeContact(id: string) {
    setContactMethods((prev) => prev.filter((c) => c.id !== id));
  }

  function updateColor(id: string, hex: string) {
    setColors((prev) => prev.map((c) => (c.id === id ? { ...c, hex } : c)));
  }

  function updateColorLabel(id: string, label: string) {
    setColors((prev) => prev.map((c) => (c.id === id ? { ...c, label } : c)));
  }

  function addColor() {
    const id = `color-${Date.now()}`;
    setColors((prev) => [...prev, { id, label: "New colour", hex: "#D1D5DB" }]);
  }

  function removeColor(id: string) {
    setColors((prev) => prev.filter((c) => c.id !== id));
  }

  function handleSave() {
    startSaveTransition(async () => {
      await saveStudioBrand({
        name: studioName,
        tagline,
        logoUrl,
        brandColors: colors,
        contactMethods: contactMethods.filter((c) => c.value.trim() !== ""),
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Brand & Portal</h2>
          <p className="mt-0.5 text-sm text-grey-400">
            Customise how your studio appears to clients.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving || !loaded}
          className="flex items-center gap-1.5 rounded-btn bg-sage-600 px-4 py-2 text-sm font-medium text-white hover:bg-sage-700 transition-colors disabled:opacity-40"
        >
          {isSaving ? "Saving…" : saveSuccess ? (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              Saved
            </>
          ) : "Save Changes"}
        </button>
      </div>

      {/* Logo */}
      <Section title="Studio Logo">
        <div className="flex items-center gap-5">
          {/* Preview */}
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-[8px] border border-grey-border bg-white">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Studio logo" className="h-full w-full object-contain" />
            ) : (
              <span className="text-[22px] font-bold text-ink">
                {studioName.charAt(0).toUpperCase() || "?"}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => logoInputRef.current?.click()}
              disabled={isUploadingLogo}
              className="text-sm font-medium text-sage-600 hover:text-sage-900 transition-colors disabled:opacity-50"
            >
              {isUploadingLogo ? "Uploading…" : "Upload Logo"}
            </button>
            {logoUrl && (
              <button
                onClick={() => setLogoUrl(null)}
                className="text-sm font-medium text-grey-400 hover:text-terracotta-600 transition-colors"
              >
                Remove
              </button>
            )}
            <p className="text-[11px] text-grey-400">PNG, JPG, or SVG recommended</p>
          </div>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleLogoUpload(file);
              e.target.value = "";
            }}
          />
        </div>
      </Section>

      {/* Studio name */}
      <Section title="Studio Name">
        <input
          type="text"
          value={studioName}
          onChange={(e) => setStudioName(e.target.value)}
          className="field-input"
          style={{ background: "#FFFFFF", color: "#6B7280" }}
        />
      </Section>

      {/* Brand colours */}
      <Section title="Brand Colours">
        <div className="flex flex-col gap-3">
          {colors.map((color) => (
            <div key={color.id} className="flex items-center gap-3">
              {/* Swatch + color picker */}
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-[6px] border border-grey-border">
                <div className="h-full w-full" style={{ backgroundColor: color.hex }} />
                <input
                  type="color"
                  value={color.hex}
                  onChange={(e) => updateColor(color.id, e.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>

              {/* Label */}
              <input
                type="text"
                value={color.label}
                onChange={(e) => updateColorLabel(color.id, e.target.value)}
                className="field-input w-32"
                style={{ background: "#FFFFFF", color: "#6B7280" }}
              />

              {/* Hex value */}
              <input
                type="text"
                value={color.hex}
                onChange={(e) => {
                  let val = e.target.value;
                  if (!val.startsWith("#")) val = "#" + val;
                  val = val.slice(0, 7);
                  if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) updateColor(color.id, val);
                }}
                onPaste={(e) => {
                  e.preventDefault();
                  let text = e.clipboardData.getData("text").trim().replace(/\s/g, "");
                  if (!text.startsWith("#")) text = "#" + text;
                  text = text.slice(0, 7);
                  if (/^#[0-9A-Fa-f]{6}$/.test(text)) updateColor(color.id, text);
                }}
                className="field-input w-28 font-mono text-xs"
                style={{ background: "#FFFFFF", color: "#6B7280" }}
                maxLength={7}
              />

              {/* Remove */}
              {colors.length > 1 && (
                <button
                  onClick={() => removeColor(color.id)}
                  className="ml-auto text-grey-300 hover:text-terracotta-600 transition-colors"
                >
                  <RemoveIcon />
                </button>
              )}
            </div>
          ))}

          <button
            onClick={addColor}
            className="flex items-center gap-1.5 text-sm font-medium text-sage-600 hover:text-sage-900 transition-colors"
          >
            <PlusIcon />
            Add Another Colour
          </button>
        </div>
      </Section>

      {/* Contact details */}
      <Section title="Contact Details">
        <p className="mb-4 text-[12px] text-grey-400">
          Shown to clients in the &ldquo;Need help?&rdquo; menu on their portal.
        </p>
        <div className="flex flex-col gap-3">
          {contactMethods.map((method) => (
            <div key={method.id} className="flex items-center gap-2">
              {/* Type selector */}
              <select
                value={method.type}
                onChange={(e) => updateContact(method.id, { type: e.target.value as ContactType })}
                className="field-input w-36 shrink-0"
                style={{ background: "#FFFFFF", color: "#6B7280" }}
              >
                {(Object.keys(CONTACT_TYPE_LABELS) as ContactType[]).map((t) => (
                  <option key={t} value={t}>{CONTACT_TYPE_LABELS[t]}</option>
                ))}
              </select>

              {/* Value input */}
              <input
                type="text"
                value={method.value}
                onChange={(e) => updateContact(method.id, { value: e.target.value })}
                placeholder={
                  method.type === "email" ? "hello@yourstudio.com"
                  : method.type === "phone" || method.type === "whatsapp" ? "+44 7700 000000"
                  : method.type === "instagram" ? "@yourstudio"
                  : "https://yourstudio.com"
                }
                className="field-input flex-1"
                style={{ background: "#FFFFFF", color: "#6B7280" }}
              />

              {/* Remove */}
              {contactMethods.length > 1 && (
                <button
                  onClick={() => removeContact(method.id)}
                  className="shrink-0 text-grey-300 hover:text-terracotta-600 transition-colors"
                >
                  <RemoveIcon />
                </button>
              )}
            </div>
          ))}

          <button
            onClick={addContact}
            className="flex items-center gap-1.5 text-sm font-medium text-sage-600 hover:text-sage-900 transition-colors"
          >
            <PlusIcon />
            Add Another
          </button>
        </div>
      </Section>

      {/* White-label — locked upsell */}
      <div className="relative overflow-hidden rounded-card border border-grey-border bg-white p-5">
        {/* Lock overlay */}
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-card bg-white/80 backdrop-blur-[2px]">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-grey-light">
            <LockIcon />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-ink">Make It Yours</p>
            <p className="mt-0.5 text-[12px] text-grey-400">Remove Folivo branding and use your own domain.</p>
          </div>
          <a
            href="/settings/billing"
            className="rounded-btn bg-ink px-4 py-1.5 text-[12px] font-medium text-white hover:opacity-80 transition-opacity"
          >
            Upgrade to Unlock →
          </a>
        </div>

        {/* Blurred preview underneath */}
        <div className="pointer-events-none select-none opacity-40 blur-[2px]">
          <p className="mb-4 text-sm font-semibold text-ink">Make It Yours</p>
          <div className="flex flex-col gap-4">
            <div>
              <p className="mb-1.5 text-[12px] font-medium text-grey-500">Custom domain</p>
              <div className="field-input text-[12px] text-grey-400">proofs.yourstudio.com</div>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12px] font-medium text-grey-500">Remove "Powered by Folivo"</p>
                <p className="text-[11px] text-grey-400">Hide Folivo branding from your client portal footer.</p>
              </div>
              <div className="h-5 w-9 rounded-full bg-grey-light" />
            </div>
          </div>
        </div>
      </div>

      {/* Portal tagline */}
      <Section title="Portal Tagline">
        <input
          type="text"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          placeholder="A short line shown to clients on their portal"
          className="field-input"
          style={{ background: "#FFFFFF", color: "#6B7280" }}
        />
        <p className="mt-1.5 text-[11px] text-grey-400">
          Shown at the top of your client portal.
        </p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-grey-border bg-white p-5">
      <p className="mb-4 text-sm font-semibold text-ink">{title}</p>
      {children}
    </div>
  );
}

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function RemoveIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
