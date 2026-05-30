"use client";

import { useState, useEffect, useTransition } from "react";
import { getAccountData, saveAccountData } from "../actions";

export default function AccountPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail]       = useState("");
  const [loaded, setLoaded]     = useState(false);
  const [saved, setSaved]       = useState(false);
  const [isSaving, startSaveTransition] = useTransition();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    getAccountData().then((data) => {
      setFullName(data.fullName ?? "");
      setEmail(data.email);
      setLoaded(true);
    });
  }, []);

  function handleSave() {
    startSaveTransition(async () => {
      await saveAccountData({ fullName });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">Account</h2>
          <p className="mt-0.5 text-sm text-grey-400">Manage your personal account details.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving || !loaded}
          className="flex items-center gap-1.5 rounded-btn bg-ink px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {saved ? (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              Saved
            </>
          ) : isSaving ? "Saving…" : "Save Changes"}
        </button>
      </div>

      {/* Profile */}
      <div className="rounded-card border border-grey-border bg-white p-5">
        <p className="mb-4 text-sm font-semibold text-ink">Profile</p>
        <div className="flex flex-col gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-grey-400">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={!loaded}
              className="field-input"
              style={{ background: "#FFFFFF", color: "#6B7280" }}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-grey-400">Email Address</label>
            <input
              type="email"
              value={email}
              readOnly
              disabled
              className="field-input cursor-not-allowed opacity-60"
              style={{ background: "#F9FAFB", color: "#6B7280" }}
            />
            <p className="mt-1.5 text-[11px] text-grey-400">
              Your email can't be changed. Contact support if you need help.
            </p>
          </div>
        </div>
      </div>

      {/* Sign-in method */}
      <div className="rounded-card border border-grey-border bg-white p-5">
        <p className="mb-1.5 text-sm font-semibold text-ink">Sign-in Method</p>
        <p className="text-[12px] leading-relaxed text-grey-500">
          You sign in to Folivo with a <span className="font-medium text-ink">magic link</span> sent to your email — no password needed.
          Each link expires after 15 minutes and can only be used once.
        </p>
      </div>

      {/* Danger zone */}
      <div className="rounded-card border border-terracotta-400 bg-terracotta-50 p-5">
        <p className="mb-1.5 text-sm font-semibold text-terracotta-900">Danger Zone</p>
        <p className="mb-4 text-[12px] leading-relaxed text-terracotta-600">
          Deleting your studio account is permanent. All projects, client data, and files will be
          removed. You have a 30-day window to reactivate your account before data is permanently
          erased.
        </p>
        {showDeleteConfirm ? (
          <div className="flex flex-col gap-3">
            <p className="text-[12px] font-medium text-terracotta-900">
              To request account deletion, please email{" "}
              <a href="mailto:hello@folivo.studio" className="underline underline-offset-2">
                hello@folivo.studio
              </a>{" "}
              from your registered address. Our team will process your request within 2 business days.
            </p>
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="self-start text-[12px] text-grey-400 underline underline-offset-2 hover:text-ink transition-colors"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="text-sm font-medium text-terracotta-600 underline underline-offset-2 hover:text-terracotta-900 transition-colors"
          >
            Delete Studio Account
          </button>
        )}
      </div>
    </div>
  );
}
