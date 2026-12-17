"use client";
import { EmojiPicker } from "frimousse";

/** Sélecteur d'emojis (lib frimousse, données Emojibase servies en local depuis /public/emojibase) */
export function EmojiField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="field flex min-h-16 flex-wrap items-center gap-1" style={{ fontSize: 30 }} aria-live="polite">
        {value ? value : <span style={{ fontSize: 15, color: "#5B6474" }}>Choisis des emojis ci-dessous…</span>}
        {value && (
          <button type="button" className="btn btn-g ml-auto" style={{ minHeight: 32, fontSize: 13 }}
            onClick={() => onChange(Array.from(new Intl.Segmenter().segment(value)).slice(0, -1).map((s) => s.segment).join(""))}>
            Effacer le dernier
          </button>
        )}
      </div>
      <EmojiPicker.Root locale="fr" emojibaseUrl="/emojibase" columns={10} emojiVersion={14}
        onEmojiSelect={(e) => onChange(value + e.emoji)}
        className="flex flex-col overflow-hidden rounded-xl" style={{ height: 300, border: "1px solid #D3C3A0", background: "#fff" }}>
        <EmojiPicker.Search placeholder="Rechercher un emoji (sapin, neige…)" className="field" style={{ border: 0, borderBottom: "1px solid #E6D9BD", borderRadius: 0 }} />
        <EmojiPicker.Viewport className="relative flex-1 outline-hidden">
          <EmojiPicker.Loading className="absolute inset-0 flex items-center justify-center" style={{ color: "#5B6474", fontSize: 14 }}>Chargement…</EmojiPicker.Loading>
          <EmojiPicker.Empty className="absolute inset-0 flex items-center justify-center" style={{ color: "#5B6474", fontSize: 14 }}>Aucun emoji trouvé.</EmojiPicker.Empty>
          <EmojiPicker.List
            className="select-none pb-1.5"
            components={{
              CategoryHeader: ({ category, ...props }) => (
                <div {...props} style={{ ...props.style, background: "#fff", padding: "8px 10px 4px", fontSize: 12, fontWeight: 600, color: "#5B6474" }}>{category.label}</div>
              ),
              Row: ({ children, ...props }) => <div {...props} style={{ ...props.style, padding: "0 6px" }}>{children}</div>,
              Emoji: ({ emoji, ...props }) => (
                <button {...props} type="button" className="flex items-center justify-center rounded-md data-[active]:bg-[#F3E8CF]" style={{ width: 34, height: 34, fontSize: 20 }}>{emoji.emoji}</button>
              ),
            }}
          />
        </EmojiPicker.Viewport>
      </EmojiPicker.Root>
    </div>
  );
}
