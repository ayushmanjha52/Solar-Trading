import { HOSTED_ORDER_MESSAGE, isHosted } from "@/lib/hosted";
import { proxy } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (isHosted()) return Response.json({ detail: HOSTED_ORDER_MESSAGE }, { status: 503 });
  const { id } = await params;
  return proxy(`/api/orders/${encodeURIComponent(id)}`, { method: "DELETE" });
}
