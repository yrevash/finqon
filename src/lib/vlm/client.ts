import { OcrData } from "@/types/voucher";
import { callQwen } from "./qwen";
import { extractJson } from "./parse-response";

export interface VlmResult {
  data: OcrData;
  provider: "qwen";
}

/**
 * VLM client — self-hosted Qwen VL via vLLM.
 * Accepts a data URI (data:image/jpeg;base64,...).
 */
export async function ocrImage(imageDataUri: string): Promise<VlmResult> {
  let rawText: string;
  try {
    rawText = await callQwen(imageDataUri);
  } catch (err) {
    const message = (err as Error).name === "AbortError" ? "timed out" : (err as Error).message;
    throw new Error(`Qwen OCR failed: ${message}`);
  }

  console.log(`[VLM] Qwen raw response (first 300 chars): ${rawText.slice(0, 300)}`);
  const data = extractJson(rawText);
  if (!data) {
    throw new Error("Qwen OCR failed: unparseable response");
  }
  return { data, provider: "qwen" };
}
