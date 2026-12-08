// Small, valid PDF files written by hand, so that the e2e tests run the real
// PDF.js against known content without binary fixtures in the repository.

type PdfFile = { name: string; mimeType: string; buffer: Buffer };

// Object N is the (N + 1)th entry; the first one must be the catalog.
function buildPdf(objects: string[], name: string): PdfFile {
  let body = "%PDF-1.7\n";
  const offsets = objects.map((object, index) => {
    const offset = Buffer.byteLength(body, "latin1");
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;

    return `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  const xref = Buffer.byteLength(body, "latin1");
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.join("")}`;
  body += `trailer\n<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;

  return {
    name,
    mimeType: "application/pdf",
    buffer: Buffer.from(body, "latin1"),
  };
}

function stream(content: string) {
  return `<</Length ${Buffer.byteLength(content, "latin1")}>>\nstream\n${content}\nendstream`;
}

function textPage(parent: number, contents: number, font: number) {
  return `<</Type/Page/Parent ${parent} 0 R/MediaBox[0 0 300 300]/Resources<</Font<</F1 ${font} 0 R>>>>/Contents ${contents} 0 R>>`;
}

function line(text: string) {
  return `BT /F1 20 Tf 30 200 Td (${text}) Tj ET`;
}

// Three pages; the word "Pedido" appears on the first and on the last page.
export function threePagePdf(name = "pedido-tres-paginas.pdf") {
  return buildPdf(
    [
      "<</Type/Catalog/Pages 2 0 R>>",
      "<</Type/Pages/Kids[3 0 R 4 0 R 5 0 R]/Count 3>>",
      textPage(2, 6, 9),
      textPage(2, 7, 9),
      textPage(2, 8, 9),
      stream(line("Pedido de compra 1001")),
      stream(line("Itens e quantidades")),
      stream(line("Pedido confirmado")),
      "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
    ],
    name,
  );
}

export const HOSTILE_FLAG = "__distriluxHostilePdf";

// A document whose embedded script and font matrix would set a flag on the
// page if either ran as code in the portal: an OpenAction JavaScript, and a
// FontMatrix in the shape of CVE-2024-4367 (code injected through a matrix
// value that older PDF.js versions compiled with `new Function`).
export function hostilePdf(name = "pedido-hostil.pdf") {
  const script = `window.${HOSTILE_FLAG} = 'script'; app.alert('script');`;
  const matrix = `[0.001 0 0 0.001 0 (0\\); window.${HOSTILE_FLAG} = 'font'; //)]`;

  return buildPdf(
    [
      "<</Type/Catalog/Pages 2 0 R/OpenAction 4 0 R/Names<</JavaScript<</Names[(boot) 4 0 R]>>>>>>",
      "<</Type/Pages/Kids[3 0 R]/Count 1>>",
      textPage(2, 5, 6),
      `<</S/JavaScript/JS(${script})>>`,
      stream(line("Pedido com conteudo hostil")),
      `<</Type/Font/Subtype/Type3/FontBBox[0 0 1000 1000]/FontMatrix${matrix}/CharProcs<</a 7 0 R>>/Encoding<</Type/Encoding/Differences[65/a]>>/FirstChar 65/LastChar 65/Widths[1000]/Resources<<>>>>`,
      stream("1000 0 0 0 1000 1000 d1 0 0 1000 1000 re f"),
    ],
    name,
  );
}
