import { BookOpen, ChefHat, Plane, Sprout, Dices, Music, Trophy, Hammer, Clapperboard, Gamepad2, Palette, Flower2, Lightbulb, Coffee, PawPrint, Shirt, Gift, type LucideIcon } from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  lecture: BookOpen, cuisine: ChefHat, voyage: Plane, jardinage: Sprout, jeux: Dices, musique: Music, sport: Trophy,
  bricolage: Hammer, cinema: Clapperboard, jeuxvideo: Gamepad2, art: Palette, beaute: Flower2, tech: Lightbulb,
  the: Coffee, animaux: PawPrint, mode: Shirt,
};

export function InterestIcon({ k, size = 16 }: { k: string; size?: number }) {
  const I = MAP[k] ?? Gift;
  return <I size={size} aria-hidden="true" strokeWidth={1.9} />;
}
