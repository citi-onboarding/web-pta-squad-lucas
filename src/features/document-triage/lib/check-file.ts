export const MAX_FILE_BYTES = 10 * 1024 * 1024;

// Returns why the file cannot be sent, or null. The server judges the content.
export function checkFile(file: File) {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  if (!isPdf) {
    return "Escolha um arquivo PDF.";
  }

  if (file.size > MAX_FILE_BYTES) {
    return "O arquivo excede o limite de 10 MiB.";
  }

  return null;
}
