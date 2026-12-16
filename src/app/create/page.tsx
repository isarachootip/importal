import { CreateJobView } from "@/components/views/create-job-view";

export default async function CreatePage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const { draft } = await searchParams;
  return <CreateJobView initialDraftKey={typeof draft === "string" ? draft : null} />;
}
