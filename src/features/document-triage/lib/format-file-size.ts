const KB = 1024;
export const MB = KB * KB;

export function formatFileSize(bytes: number) {
  return bytes < MB
    ? `${Math.ceil(bytes / KB).toLocaleString("pt-BR")} KB`
    : `${(bytes / MB).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
}
