import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { PDFDocument } from "pdf-lib";
import { uploadFile } from "@/lib/storage";

const MAX_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
const ALLOWED_TYPES = ["application/pdf", "image/png", "image/jpeg"];

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
    }
    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json({ error: "File too large (max 50 MB)" }, { status: 400 });
    }

    const ext = file.name.split(".").pop() ?? "bin";
    const filename = `${randomBytes(12).toString("hex")}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    // Count pages for PDFs so we can create one proofPage per page
    let pageCount = 1;
    if (file.type === "application/pdf") {
      try {
        const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        pageCount = pdfDoc.getPageCount();
      } catch {
        pageCount = 1;
      }
    }

    const { url } = await uploadFile(buffer, filename, file.type);

    return NextResponse.json({
      url,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      pageCount,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
