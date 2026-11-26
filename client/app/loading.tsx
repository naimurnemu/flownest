import { DetailSkeleton } from "@/components/feedback/page-skeleton";

export default function RootLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl p-6">
      <DetailSkeleton />
    </div>
  );
}
