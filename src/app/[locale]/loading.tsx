export default function Loading() {
  return (
    <div aria-hidden="true" className="min-h-screen bg-white">
      <div className="container-page pt-28 md:pt-[7.5rem]">
        <div className="h-3 w-28 rounded-full bg-mist" />
        <div className="mt-5 h-12 w-full max-w-2xl rounded-xl bg-ice sm:h-16" />
        <div className="mt-5 h-4 w-full max-w-xl rounded-full bg-ice" />
        <div className="mt-3 h-4 w-full max-w-md rounded-full bg-ice" />
        <div className="mt-10 aspect-square w-full max-w-[600px] rounded-2xl bg-ice md:mx-auto" />
      </div>
    </div>
  );
}
