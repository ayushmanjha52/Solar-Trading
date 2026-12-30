import { Evidence } from "./Evidence";

export const metadata = { title: "Settlement evidence · Local Energy Market" };

export default async function Page({ params }: { params: Promise<{ g: string }> }) {
  const { g } = await params;
  return <Evidence g={Number(g)} />;
}
