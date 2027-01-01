"use client";
import { useI18n } from "@/i18n/provider";

/** Chooses a number of weeks. They are real radio buttons, drawn as a row. */
export function WeekPicker({ title, max, weeks, onChange }: { title: string; max: number; weeks: number; onChange: (weeks: number) => void }) {
  const { t } = useI18n();
  return (
    <fieldset className="group">
      <legend className="eyebrow">{title}</legend>
      <div className="weeks">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <label key={n}>
            <input type="radio" name="weeks" aria-label={t.weeks(n)} checked={weeks === n} onChange={() => onChange(n)} />
            <span className="title-s" aria-hidden="true">{n}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
