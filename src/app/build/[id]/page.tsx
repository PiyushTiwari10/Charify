import { redirect } from "next/navigation";

type BuildPageProps = { params: Promise<{ id: string }> };

export default async function BuildPage({ params }: BuildPageProps) {
  const { id } = await params;
  redirect(`/build/${id}/chat`);
}
