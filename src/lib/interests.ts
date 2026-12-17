export const INTERESTS = [
  { key: "lecture", label: "Lecture", emoji: "📚" },
  { key: "cuisine", label: "Cuisine", emoji: "🍳" },
  { key: "voyage", label: "Voyage", emoji: "✈️" },
  { key: "jardinage", label: "Jardinage", emoji: "🌱" },
  { key: "jeux", label: "Jeux de société", emoji: "🎲" },
  { key: "musique", label: "Musique", emoji: "🎵" },
  { key: "sport", label: "Sport", emoji: "⚽" },
  { key: "bricolage", label: "Bricolage", emoji: "🔨" },
  { key: "cinema", label: "Cinéma", emoji: "🎬" },
  { key: "jeuxvideo", label: "Jeux vidéo", emoji: "🎮" },
  { key: "art", label: "Art & DIY", emoji: "🎨" },
  { key: "beaute", label: "Bien-être", emoji: "🧖" },
  { key: "tech", label: "High-tech", emoji: "💡" },
  { key: "the", label: "Thé & café", emoji: "☕" },
  { key: "animaux", label: "Animaux", emoji: "🐾" },
  { key: "mode", label: "Mode", emoji: "🧣" },
] as const;

export const interestLabel = (k: string) => INTERESTS.find((i) => i.key === k)?.label ?? k;
export const interestEmoji = (k: string) => INTERESTS.find((i) => i.key === k)?.emoji ?? "🎁";
