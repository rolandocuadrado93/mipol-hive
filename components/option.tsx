import type { ReactNode } from "react";

/** One choice in a group. It is a real radio button, so the keyboard and screen readers work. */
export function Option({ group, title, note, price, checked, disabled = false, onChoose }: {
  group: string;
  title: string;
  note?: string;
  price?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChoose: () => void;
}) {
  return (
    <label className="option">
      <input type="radio" name={group} checked={checked} disabled={disabled} onChange={onChoose} />
      <span className="row-text"><span className="strong">{title}</span>{note && <span className="note">{note}</span>}</span>
      {price && <span className="strong price">{price}</span>}
    </label>
  );
}
