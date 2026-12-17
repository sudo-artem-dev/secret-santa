export const INTERESTS = [
  { key: "lecture", label: "Lecture" },
  { key: "cuisine", label: "Cuisine" },
  { key: "voyage", label: "Voyage" },
  { key: "jardinage", label: "Jardinage" },
  { key: "jeux", label: "Jeux de société" },
  { key: "musique", label: "Musique" },
  { key: "sport", label: "Sport" },
  { key: "bricolage", label: "Bricolage" },
  { key: "cinema", label: "Cinéma" },
  { key: "jeuxvideo", label: "Jeux vidéo" },
  { key: "art", label: "Art & DIY" },
  { key: "beaute", label: "Bien-être" },
  { key: "tech", label: "High-tech" },
  { key: "the", label: "Thé & café" },
  { key: "animaux", label: "Animaux" },
  { key: "mode", label: "Mode" },
] as const;

export const interestLabel = (k: string) => INTERESTS.find((i) => i.key === k)?.label ?? k;
