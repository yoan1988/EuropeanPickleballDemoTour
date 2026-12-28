export default function Loading() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <div className="h-8 w-56 rounded-lg bg-ice" />
      <div className="h-4 w-80 rounded-full bg-ice" />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="h-36 rounded-2xl bg-ice" />
        <div className="h-36 rounded-2xl bg-ice" />
      </div>
    </div>
  );
}
