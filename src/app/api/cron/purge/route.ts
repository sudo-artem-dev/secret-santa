import { purgeExpiredFamilies } from "@/lib/purge";

// Déclenchable par un cron externe : curl -H "Authorization: Bearer $CRON_SECRET" /api/cron/purge
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const deleted = await purgeExpiredFamilies();
  return Response.json({ deleted });
}
