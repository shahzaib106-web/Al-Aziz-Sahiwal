import { NextResponse } from "next/server";
import { getPublicMenu } from "@/features/menu/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const menu = await getPublicMenu();
  return NextResponse.json(
    {
      categories: menu.categories,
      items: menu.items,
      settings: menu.settings,
      counts: {
        categories: menu.categories.length,
        items: menu.items.length
      }
    },
    {
      headers: {
        "Cache-Control": "public, max-age=15, stale-while-revalidate=30"
      }
    }
  );
}
