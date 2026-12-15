"use client";

export function AttendToggle({
  attending,
  onChange,
}: {
  attending: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div role="group" aria-label="Reply" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <ReplyChoice
        selected={attending}
        onClick={() => onChange(true)}
        label="Joyfully accept"
      />
      <ReplyChoice
        selected={!attending}
        onClick={() => onChange(false)}
        label="Regretfully decline"
      />
    </div>
  );
}

function ReplyChoice({
  selected,
  onClick,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex min-h-14 items-center gap-3 border px-4 py-4 text-left transition-colors sm:py-3 ${
        selected
          ? "border-garden-moss bg-garden-moss text-garden-cream"
          : "border-garden-cream bg-garden-cream text-garden-moss hover:bg-garden-cream/90"
      }`}
    >
      <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full border border-current/70">
        {selected && <span className="size-2 rounded-full bg-current" />}
      </span>
      <span className="relative block font-edict text-[13px] uppercase tracking-[0.2em] sm:text-[12px] sm:tracking-[0.24em]">
        {label}
      </span>
    </button>
  );
}
