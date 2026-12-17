"use client";
import { X, Plus, Mailbox, Lock, CircleHelp, ListChecks, Shuffle, KeyRound, Smile, LockKeyhole } from "lucide-react";
import { EmojiField } from "@/components/EmojiField";
import { useActionState, useMemo, useState } from "react";
import { saveRiddle } from "@/app/actions/riddle";
import { Toast } from "@/components/Toast";
import { Submit } from "@/components/Submit";

const TYPES = [
  { k: "QUESTION", label: "Question libre", glyph: CircleHelp, sub: "Une devinette, une réponse" },
  { k: "QCM", label: "QCM", glyph: ListChecks, sub: "Plusieurs propositions" },
  { k: "ANAGRAM", label: "Anagramme", glyph: Shuffle, sub: "Lettres mélangées" },
  { k: "CAESAR", label: "Code César", glyph: KeyRound, sub: "Lettres décalées" },
  { k: "EMOJI", label: "Rébus emoji", glyph: Smile, sub: "Des emojis à déchiffrer" },
  { k: "PADLOCK", label: "Cadenas", glyph: LockKeyhole, sub: "Un code à 4 chiffres" },
] as const;
type K = (typeof TYPES)[number]["k"];

const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const caesarPreview = (t: string, n: number) => t.toUpperCase().replace(/[A-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 65 + n) % 26) + 65));

export default function RiddleForm({ familyId, existing }: { familyId: string; existing: { type: string; prompt: string; options: string[]; hint1: string; hint2: string } | null }) {
  const [state, action] = useActionState(saveRiddle.bind(null, familyId), undefined);
  const [type, setType] = useState<K>((existing?.type as K) ?? "ANAGRAM");
  const [question, setQuestion] = useState(existing && !["ANAGRAM", "CAESAR"].includes(existing.type) ? existing.prompt : "");
  const [answer, setAnswer] = useState("");
  const [shift, setShift] = useState(3);
  const [options, setOptions] = useState<string[]>(existing?.options.length ? existing.options : ["", "", ""]);
  const [correct, setCorrect] = useState(-1);
  const [hint1, setHint1] = useState(existing?.hint1 ?? "");
  const [hint2, setHint2] = useState(existing?.hint2 ?? "");

  // Aperçu côté client : il ne voit que ce que l'auteur tape (la réponse n'est jamais renvoyée par le serveur)
  const preview = useMemo(() => {
    if (type === "ANAGRAM") return strip(answer).split("").reverse().join(" ") + (answer ? "  (mélangé à l’envoi)" : "");
    if (type === "CAESAR") return caesarPreview(strip(answer), shift);
    if (type === "EMOJI") return question;
    if (type === "PADLOCK") return "_ _ _ _";
    return "";
  }, [type, answer, shift, question]);

  const qLabel = { QUESTION: "Énoncé", QCM: "Question", ANAGRAM: "Consigne (facultatif)", CAESAR: "Consigne (facultatif)", EMOJI: "Rébus en emojis", PADLOCK: "Indice qui mène au code" }[type];
  const aLabel = { QUESTION: "Réponse attendue", ANAGRAM: "Mot à deviner (il sera mélangé)", CAESAR: "Message secret (il sera chiffré)", EMOJI: "Réponse attendue", PADLOCK: "Code à 4 chiffres", QCM: "" }[type];

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
      <form action={action} className="card flex flex-col gap-6 p-6 sm:p-8">
        <input type="hidden" name="type" value={type} />
        <div>
          <p className="lbl">Type d’énigme</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {TYPES.map((t) => (
              <button type="button" key={t.k} className={`type ${type === t.k ? "on" : ""}`} aria-pressed={type === t.k} onClick={() => setType(t.k)}>
                <span className="ti"><t.glyph size={20} aria-hidden="true" /></span>
                <span className="text-left"><b style={{ display: "block", fontSize: 15 }}>{t.label}</b><small style={{ color: "#5B6474" }}>{t.sub}</small></span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="lbl" htmlFor={type === "EMOJI" ? undefined : "question"}>{qLabel}</label>
          {type === "EMOJI" ? (<><input type="hidden" name="question" value={question} /><EmojiField value={question} onChange={setQuestion} /></>) : (
          <textarea className="field" id="question" name="question" rows={3} value={question} onChange={(e) => setQuestion(e.target.value)}
            placeholder={{ QUESTION: "Je tombe sans jamais me faire mal…", QCM: "Combien de rennes tirent le traîneau, Rudolph compris ?", ANAGRAM: "Remets ces lettres dans l’ordre : elles forment ce qui recouvre le village ce soir.", CAESAR: "Décale chaque lettre de 3 rangs en arrière.", EMOJI: "", PADLOCK: "Les jours entre Noël et le jour de l’an, puis le nombre de rennes." }[type]} />)}
        </div>
        {type === "QCM" ? (
          <div>
            <p className="lbl">Propositions · coche la bonne réponse</p>
            <input type="hidden" name="correct" value={correct} />
            <div className="flex flex-col gap-2">
              {options.map((o, i) => (
                <div key={i} className={`opt ${correct === i ? "on" : ""}`}>
                  <input type="radio" name="correct-radio" checked={correct === i} onChange={() => setCorrect(i)} aria-label={`Proposition ${i + 1} correcte`} style={{ width: 18, height: 18, accentColor: "#0F5132" }} />
                  <input className="field" style={{ border: 0, boxShadow: "none" }} name="option" value={o} placeholder={`Proposition ${i + 1}`} onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} />
                  {options.length > 2 && <button type="button" className="mx" aria-label="Retirer" onClick={() => { setOptions(options.filter((_, j) => j !== i)); setCorrect(-1); }}><X size={16} /></button>}
                </div>
              ))}
              {options.length < 6 && <button type="button" className="btn btn-g" onClick={() => setOptions([...options, ""])}><Plus className="i" aria-hidden="true" />Ajouter une proposition</button>}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <div>
              <label className="lbl" htmlFor="answer">{aLabel}</label>
              <input className="field" id="answer" name="answer" required value={answer} onChange={(e) => setAnswer(e.target.value)}
                inputMode={type === "PADLOCK" ? "numeric" : undefined} maxLength={type === "PADLOCK" ? 4 : 80} pattern={type === "PADLOCK" ? "\\d{4}" : undefined}
                placeholder={type === "PADLOCK" ? "0708" : "NEIGE"} autoComplete="off" />
              <p className="hint">Majuscules, accents et espaces ne comptent pas. {existing && "Ressaisis la réponse pour modifier l’énigme."}</p>
            </div>
            {type === "CAESAR" && (
              <div><label className="lbl" htmlFor="shift">Décalage</label><input className="field" id="shift" name="shift" type="number" min={1} max={25} value={shift} onChange={(e) => setShift(Number(e.target.value) || 3)} style={{ width: 90 }} /></div>
            )}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="lbl" htmlFor="hint1">Indice 1 · débloqué après 2 essais</label><input className="field" id="hint1" name="hint1" value={hint1} onChange={(e) => setHint1(e.target.value)} placeholder="C’est blanc et froid" /></div>
          <div><label className="lbl" htmlFor="hint2">Indice 2 · débloqué après 4 essais</label><input className="field" id="hint2" name="hint2" value={hint2} onChange={(e) => setHint2(e.target.value)} placeholder="Ça commence par N" /></div>
        </div>
        <Toast state={state} />
        <div className="flex flex-wrap gap-3">
          <Submit><Mailbox className="i" aria-hidden="true" />Déposer à la poste</Submit>
          <a className="btn btn-g" href={`/familles/${familyId}`}>Retour</a>
        </div>
      </form>

      <aside className="h-fit rounded-2xl p-6" style={{ background: "#0B1D3A", color: "#FFF8E7" }}>
        <p style={{ fontSize: 13, letterSpacing: 1.2, textTransform: "uppercase", color: "#D4A017", fontWeight: 600 }}>Aperçu · ce que verra ton destinataire</p>
        <p className="mt-4 pill" style={{ background: "rgba(255,248,231,.12)" }}>{TYPES.find((t) => t.k === type)!.label}</p>
        <p className="mt-3" style={{ fontSize: 16, lineHeight: 1.5, color: "#C9D3E3", whiteSpace: "pre-wrap" }}>{type === "EMOJI" ? "Devine ce que cache ce rébus :" : question || "Ton énoncé apparaîtra ici."}</p>
        {preview && <p className="mt-4" style={{ fontSize: type === "EMOJI" ? 40 : 26, fontWeight: 700, letterSpacing: 3, color: "#F1CF6A", fontFamily: type === "EMOJI" ? undefined : "ui-monospace,Menlo,monospace", wordBreak: "break-word" }}>{preview}</p>}
        {type === "QCM" && (
          <div className="mt-4 flex flex-col gap-2">{options.filter(Boolean).map((o, i) => <span key={i} className="rounded-lg px-3 py-2" style={{ border: "1px solid rgba(255,248,231,.3)" }}>{o}</span>)}</div>
        )}
        <div className="mt-6 flex flex-col gap-2" style={{ fontSize: 14, color: "#AFBBD0" }}>
          <p className="flex items-center gap-2"><Lock size={14} aria-hidden="true" />Indice 1 · dans 2 essais</p><p className="flex items-center gap-2"><Lock size={14} aria-hidden="true" />Indice 2 · dans 4 essais</p>
        </div>
        <p className="mt-6" style={{ fontSize: 13, color: "#AFBBD0" }}>Signée « Ton père Noël mystère ». Ton nom n’apparaît nulle part.</p>
      </aside>
    </div>
  );
}
