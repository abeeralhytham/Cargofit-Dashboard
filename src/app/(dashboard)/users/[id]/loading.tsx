import { Skeleton } from "@/components/ui/skeleton"

export default function UserDetailsLoading() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-4 w-14" />
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  )
}
