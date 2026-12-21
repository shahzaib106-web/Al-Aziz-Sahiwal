import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionContext } from "@/lib/supabase/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { validateImageBytes } from "@/lib/validations/upload";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`api-upload:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many upload attempts. Please wait a minute." }, { status: 429 });
  }

  const session = await getSessionContext();
  if (!session || !session.profile || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Only restaurant administrators can upload images." }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Send multipart/form-data with a file field." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "Please choose an image file to upload." }, { status: 400 });
  }

  const allowedBuckets = ["menu-images", "restaurant-gallery", "brand-assets"] as const;
  const rawBucket = String(formData.get("bucket") || "menu-images");
  const bucket = (allowedBuckets as readonly string[]).includes(rawBucket) ? rawBucket : "menu-images";

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const result = validateImageBytes(bytes.byteLength, file.type, bytes);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const objectPath = `menu/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${result.ext}`;
  const admin = createAdminClient();
  const { error: uploadError } = await admin.storage.from(bucket).upload(objectPath, bytes, {
    contentType: result.mime,
    upsert: false,
    cacheControl: "3600"
  });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data } = admin.storage.from(bucket).getPublicUrl(objectPath);
  return NextResponse.json(
    {
      imagePath: objectPath,
      path: objectPath,
      publicUrl: data.publicUrl
    },
    { status: 201 }
  );
}
