import fs from "fs";
import mammoth from "mammoth";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

const cleanText = (text) =>
  text
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\t/g, " ")
    .trim();

export const limitTextSize = (text, maxChars = 12000) => {
  if (!text) return "";
  return text.length <= maxChars ? text : text.slice(0, maxChars);
};

export const extractTextFromFile = async (file) => {
  const { mimetype, path } = file;
  let text = "";

  if (mimetype === "application/pdf") {
    const buffer = new Uint8Array(fs.readFileSync(path));
    const pdf = await pdfjs.getDocument({ data: buffer }).promise;

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((item) => item.str).join(" ") + "\n";
    }
  }

  else if (
    mimetype ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ path });
    text = result.value;
  }

  else if (mimetype === "text/plain") {
    text = fs.readFileSync(path, "utf-8");
  }

  else {
    throw new Error("Unsupported file type");
  }

  return limitTextSize(cleanText(text));
};
