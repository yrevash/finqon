import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { ocrImage } from "@/lib/vlm/client";

// Allow up to 60s on Vercel (Hobby plan max) — VLM calls take 10-30s
export const maxDuration = 60;

const MAX_BASE64_SIZE = 2 * 10 * 1024 * 1024; // ~10MB base64 (roughly 7.5MB image)

// Qwen3-VL spends ~1 token per 32x32 px and vLLM runs with max_model_len 8034.
// A full-page 300dpi scan (~2480x3508) needs ~9000 tokens and gets rejected,
// so cap the long side: 1600px ≈ 1800 image tokens, leaving room for max_tokens.
const MAX_IMAGE_SIDE = 1600;

/**
 * POST /api/ocr
 * Runs OCR on a single base64 image using self-hosted Qwen VL.
 *
 * Body: { imageBase64: string }  (raw base64, no data URI prefix)
 * Returns: { data: OcrData, provider: "qwen" }
 */
export async function POST(request: NextRequest) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const { imageBase64 } = body;

    if (!imageBase64 || typeof imageBase64 !== "string") {
      return NextResponse.json(
        { error: "imageBase64 is required and must be a string" },
        { status: 400 }
      );
    }

    if (imageBase64.length > MAX_BASE64_SIZE) {
      return NextResponse.json(
        { error: "Image too large for OCR processing" },
        { status: 400 }
      );
    }

    const resized = await sharp(Buffer.from(imageBase64, "base64"))
      .resize(MAX_IMAGE_SIDE, MAX_IMAGE_SIDE, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer();
    const dataUri = `data:image/jpeg;base64,${resized.toString("base64")}`;
    console.log(`[OCR] Processing image (${Math.round(resized.length / 1024)}KB jpeg)`);
    console.log(`[OCR] Calling VLM at ${process.env.VLLM_HOST} with model ${process.env.VLLM_MODEL} and timeout ${process.env.VLM_TIMEOUT_MS}ms`);
    const result = await ocrImage(dataUri);
    console.log(`[OCR] Success: provider=${result.provider}, company=${result.data?.company || "unknown"}`);

    return NextResponse.json(result);
  } catch (err) {
    console.error("OCR error:", err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
