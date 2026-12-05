// Local copy until the formatters move to src/shared (design D5).
// A value that is not exactly 14 digits is returned as is.
export function formatCnpj(cnpj: string) {
  return cnpj.replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
    "$1.$2.$3/$4-$5",
  );
}
