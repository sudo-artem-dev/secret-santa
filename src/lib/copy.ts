/**
 * Copie un texte dans le presse-papier.
 * navigator.clipboard n'existe qu'en HTTPS ou sur localhost : sur le serveur de la formation (http://10.6.0.2)
 * on retombe sur l'ancienne méthode (zone de texte cachée + execCommand("copy")).
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (window.isSecureContext && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* on tente la méthode de secours */ }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { ok = false; }
  ta.remove();
  return ok;
}
