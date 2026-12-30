import { HouseholdDetail } from "./HouseholdDetail";

export const metadata = { title: "Household · Local Energy Market" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <HouseholdDetail id={Number(id)} />;
}
