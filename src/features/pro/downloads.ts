export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function certificate(
  id: string,
  details: { name: string; path: string; date: string },
) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const heading = await pdf.embedFont(StandardFonts.HelveticaBold);
  const body = await pdf.embedFont(StandardFonts.Helvetica);
  function write(text: string, y: number, size: number, font = body) {
    const safe = Array.from(text)
      .map((ch) => {
        try {
          font.encodeText(ch);
          return ch;
        } catch {
          return "?";
        }
      })
      .join("");
    const width = font.widthOfTextAtSize(safe, size);
    const adjusted = Math.min(size, (700 * size) / (width || 1));
    page.drawText(safe, {
      x: (842 - font.widthOfTextAtSize(safe, adjusted)) / 2,
      y,
      size: adjusted,
      font,
      color: rgb(0.14, 0.12, 0.24),
    });
  }
  page.drawRectangle({
    x: 25,
    y: 25,
    width: 792,
    height: 545,
    borderColor: rgb(0.42, 0.36, 0.9),
    borderWidth: 3,
  });
  write("Certificate of Completion", 440, 38, heading);
  write(details.name, 325, 28, heading);
  write("completed " + details.path, 253, 23);
  write(details.date, 175, 17);
  downloadBlob(
    new Blob([Uint8Array.from(await pdf.save())], { type: "application/pdf" }),
    id + "-certificate.pdf",
  );
}
