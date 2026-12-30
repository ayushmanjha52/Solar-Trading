import { householdView, isHosted } from "@/lib/hosted";
import { proxy } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return Response.json({ detail: "Household ids are numbers." }, { status: 404 });
  if (isHosted()) {
    const view = householdView(Number(id));
    return view
      ? Response.json(view)
      : Response.json({ detail: `There is no household ${id} on this feeder.` }, { status: 404 });
  }
  return proxy(`/api/households/${id}`);
}
