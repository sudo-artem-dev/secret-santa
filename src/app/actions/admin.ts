"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { purgeExpiredFamilies } from "@/lib/purge";

export async function purgeNow() {
  const user = await requireUser();
  if (!user.isAdmin) redirect("/familles");
  await purgeExpiredFamilies();
  revalidatePath("/admin");
}
