/** Catalogue placeholder, matching the hero and the first row of cards. */
export default function ShopLoading() {
  return (
    <>
      <div className="container-page pt-6 sm:pt-8">
        <div className="shimmer h-72 rounded-2xl sm:h-80" />
      </div>

      <div className="container-page py-8 sm:py-10">
        <div className="rail">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="shimmer h-11 w-32 shrink-0 rounded-full" key={index} />
          ))}
        </div>

        <div className="shimmer mt-5 h-[4.5rem] rounded-2xl" />

        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div className="overflow-hidden rounded-2xl bg-surface shadow-card" key={index}>
              <div className="shimmer aspect-square" />
              <div className="flex flex-col gap-3 p-4">
                <div className="shimmer h-4 w-4/5 rounded" />
                <div className="shimmer h-3 w-3/5 rounded" />
                <div className="shimmer h-6 w-1/2 rounded" />
                <div className="shimmer h-9 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
