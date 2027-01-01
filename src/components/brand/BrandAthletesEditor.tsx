"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Loader2, Plus, Send, Trash2 } from "lucide-react";
import { submitBrandAthletes } from "@/actions/brand-portal";
import {
  MAX_BRAND_ATHLETES,
  normalizeAthletes,
  type BrandAthlete,
} from "@/lib/athletes";
import type { BrandPortalState, BrandSubmission } from "@/lib/types";

const initialState: BrandPortalState = {};

interface AthleteRow {
  key: string;
  id: string;
  name: string;
  instagram: string;
  photoUrl: string;
  fileName: string;
  previewUrl: string;
}

function makeRows(source: unknown): AthleteRow[] {
  return normalizeAthletes(source).map((athlete) => ({
    key: athlete.id,
    id: athlete.id,
    name: athlete.name,
    instagram: athlete.instagram,
    photoUrl: athlete.photo_url,
    fileName: "",
    previewUrl: "",
  }));
}

function FieldError({
  errors,
  name,
}: {
  errors?: Record<string, string>;
  name: string;
}) {
  if (!errors?.[name]) return null;
  return <p className="field-error">{errors[name]}</p>;
}

export default function BrandAthletesEditor({
  brandAthletes,
  pendingSubmission,
  rejectedSubmission,
}: {
  brandAthletes: BrandAthlete[];
  pendingSubmission?: BrandSubmission | null;
  rejectedSubmission?: BrandSubmission | null;
}) {
  const source = pendingSubmission?.payload?.athletes ?? rejectedSubmission?.payload?.athletes ?? brandAthletes;
  const [rows, setRows] = useState<AthleteRow[]>(() => makeRows(source));
  const [state, formAction, pending] = useActionState(submitBrandAthletes, initialState);

  const updateRow = (key: string, update: Partial<AthleteRow>) => {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...update } : row)));
  };

  const addRow = () => {
    if (rows.length >= MAX_BRAND_ATHLETES) return;
    const key = crypto.randomUUID();
    setRows((current) => [
      ...current,
      { key, id: "", name: "", instagram: "", photoUrl: "", fileName: "", previewUrl: "" },
    ]);
  };

  const removeRow = (key: string) => {
    setRows((current) => {
      const target = current.find((row) => row.key === key);
      if (target?.previewUrl.startsWith("blob:")) URL.revokeObjectURL(target.previewUrl);
      return current.filter((row) => row.key !== key);
    });
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    setRows((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  return (
    <form action={formAction} className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <div>
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Brand athletes
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Add up to {MAX_BRAND_ATHLETES} sponsored players. Each athlete needs one
          photo, full name and Instagram account. Athletes appear on your public
          brand page after admin approval.
        </p>
      </div>

      {pendingSubmission && (
        <div className="rounded-xl border border-[#EBED00]/60 bg-[#EBED00]/10 px-4 py-3 text-sm text-navy">
          <strong>Pending admin review.</strong> Saving this form updates your
          pending athlete changes.
        </div>
      )}
      {!pendingSubmission && rejectedSubmission && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong>Rejected changes loaded.</strong>{" "}
          {rejectedSubmission.rejection_reason || "Adjust the athlete details and submit again."}
        </div>
      )}
      {state.error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          {state.error}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-ice/50 px-5 py-8 text-center">
          <p className="text-sm text-muted">No brand athletes added yet.</p>
          <button type="button" onClick={addRow} className="btn btn-secondary btn-sm mt-4">
            <Plus size={15} />
            Add athlete
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((row, index) => {
            const preview = row.previewUrl || row.photoUrl;
            return (
              <div key={row.key} className="rounded-xl border border-line bg-ice/30 p-4">
                <input type="hidden" name="athlete_id" value={row.id} />
                <input type="hidden" name="athlete_photo_url" value={row.photoUrl} />
                <div className="grid gap-4 md:grid-cols-[150px_1fr]">
                  <div>
                    <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-line bg-white">
                      {preview ? (
                        <Image
                          src={preview}
                          alt={row.name || "Athlete photo"}
                          fill
                          unoptimized={preview.startsWith("blob:")}
                          sizes="180px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="text-xs font-600 text-muted">No photo</span>
                      )}
                    </div>
                    <label className="admin-label mt-2 block" htmlFor={`athlete-photo-${row.key}`}>
                      Photo *
                    </label>
                    <input
                      id={`athlete-photo-${row.key}`}
                      name="athlete_photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(event) => {
                        const file = event.target.files?.[0] ?? null;
                        if (row.previewUrl.startsWith("blob:")) URL.revokeObjectURL(row.previewUrl);
                        updateRow(row.key, {
                          previewUrl: file ? URL.createObjectURL(file) : "",
                          fileName: file?.name ?? "",
                        });
                      }}
                      className="mt-1 block w-full text-xs text-muted file:mr-2 file:rounded-full file:border-0 file:bg-navy file:px-3 file:py-1.5 file:font-display file:text-[0.68rem] file:font-700 file:uppercase file:tracking-[0.06em] file:text-white"
                    />
                    {row.fileName && (
                      <p className="mt-1 truncate text-[0.68rem] text-muted">{row.fileName}</p>
                    )}
                    <FieldError errors={state.fieldErrors} name={`athlete_${index}_photo`} />
                  </div>
                  <div className="grid gap-3">
                    <div>
                      <label className="admin-label" htmlFor={`athlete-name-${row.key}`}>
                        Full name *
                      </label>
                      <input
                        id={`athlete-name-${row.key}`}
                        name="athlete_name"
                        type="text"
                        required
                        maxLength={120}
                        value={row.name}
                        onChange={(event) => updateRow(row.key, { name: event.target.value })}
                        className="admin-input"
                        placeholder="Athlete full name"
                      />
                      <FieldError errors={state.fieldErrors} name={`athlete_${index}_name`} />
                    </div>
                    <div>
                      <label className="admin-label" htmlFor={`athlete-instagram-${row.key}`}>
                        Instagram account *
                      </label>
                      <input
                        id={`athlete-instagram-${row.key}`}
                        name="athlete_instagram"
                        type="text"
                        required
                        maxLength={200}
                        value={row.instagram}
                        onChange={(event) => updateRow(row.key, { instagram: event.target.value })}
                        className="admin-input"
                        placeholder="@handle or https://instagram.com/handle"
                      />
                      <FieldError errors={state.fieldErrors} name={`athlete_${index}_instagram`} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => moveRow(index, -1)}
                        disabled={index === 0}
                        className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-600 text-navy hover:bg-white disabled:opacity-40"
                      >
                        <ArrowUp size={13} />
                        Up
                      </button>
                      <button
                        type="button"
                        onClick={() => moveRow(index, 1)}
                        disabled={index === rows.length - 1}
                        className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-600 text-navy hover:bg-white disabled:opacity-40"
                      >
                        <ArrowDown size={13} />
                        Down
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRow(row.key)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-600 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={13} />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={addRow}
            disabled={rows.length >= MAX_BRAND_ATHLETES}
            className="btn btn-secondary btn-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={15} />
            Add athlete
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? <Loader2 size={18} className="animate-spin" /> : <Send size={17} />}
          {pending ? "Submitting…" : "Submit athletes for approval"}
        </button>
        <p className="text-xs text-muted">Changes are reviewed by admin before appearing publicly.</p>
      </div>
    </form>
  );
}
