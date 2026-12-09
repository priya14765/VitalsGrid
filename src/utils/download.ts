/** Saves text as a file and also copies it, because some sandboxes block downloads. @param text file content @param filename suggested name @returns void */
export function exportText(text: string, filename: string): void {
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = filename;
    a.click();
  } catch { /* download blocked: clipboard fallback below */ }
  try { void navigator.clipboard.writeText(text).catch(() => undefined); } catch { /* clipboard unavailable */ }
}
