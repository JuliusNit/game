// Tondatei als ArrayBuffer laden. Im Einzeldatei-Build stecken die Aufnahmen als data:-Adresse in der Seite;
// fetch() darauf ist auf dem Testlink gesperrt (Sicherheitsregeln der Seite), deshalb selbst entpacken.
export async function tonLaden(url) {
  if (!url.startsWith('data:')) return (await fetch(url)).arrayBuffer();
  const s = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b.buffer;
}
