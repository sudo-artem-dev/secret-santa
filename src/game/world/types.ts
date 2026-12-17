/** Données du monde envoyées par le serveur : jamais de solution d'énigme ni de destinataire caché. */
export type EscapeState = "none" | "locked" | "waiting" | "todo" | "solved";

export type WorldData = {
  user: { name: string; isAdmin: boolean };
  families: { id: string; name: string }[];
  family: null | {
    id: string;
    name: string;
    countdown: string;
    drawn: boolean;
    isFamilyAdmin: boolean;
    members: number;
    lit: number;
    profileDone: boolean;
    riddleWritten: boolean;
    escape: EscapeState;
    revealed: boolean;
  };
};
