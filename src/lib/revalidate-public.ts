import { revalidatePath, revalidateTag } from "next/cache";

export function revalidatePublicContent() {
  revalidateTag("public", "max");
  revalidatePath("/[locale]", "layout");
  revalidatePath("/sitemap.xml");
}
