/**
 * Shown while the server renders the product.
 *
 * Without it Next holds the previous page until the new one is ready, so
 * tapping a card on a slow connection feels like nothing happened and invites a
 * second tap. The shape mirrors the real layout so nothing jumps when it
 * resolves.
 */
export default function ProductLoading() {
  return (
    <div className="container-page py-8">
      <div className="shimmer h-4 w-56 rounded" />

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="flex flex-col gap-3">
          <div className="shimmer aspect-square rounded-2xl" />
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="shimmer aspect-square rounded-xl" key={index} />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="shimmer h-4 w-24 rounded" />
          <div className="shimmer h-9 w-4/5 rounded" />
          <div className="shimmer h-5 w-3/5 rounded" />
          <div className="mt-2 flex gap-2">
            <div className="shimmer h-7 w-24 rounded-full" />
            <div className="shimmer h-7 w-20 rounded-full" />
          </div>
          <div className="shimmer mt-2 h-10 w-40 rounded" />
          <div className="shimmer mt-4 h-12 w-full rounded-full" />
          <div className="shimmer mt-6 h-24 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
