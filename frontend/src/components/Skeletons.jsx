// CertiTrack - Skeleton Loading Components
export const CardSkeleton = () => (
  <div className="rounded-2xl border border-gray-200 p-6 space-y-4">
    <div className="skeleton h-4 w-1/3" />
    <div className="skeleton h-8 w-1/2" />
    <div className="skeleton h-3 w-2/3" />
  </div>
);

export const TableRowSkeleton = () => (
  <tr>
    {[...Array(5)].map((_, i) => (
      <td key={i} className="px-4 py-3"><div className="skeleton h-4 w-full" /></td>
    ))}
  </tr>
);

export const ListSkeleton = ({ count = 5 }) => (
  <div className="space-y-3">
    {[...Array(count)].map((_, i) => (
      <div key={i} className="flex items-center gap-4 p-4 rounded-xl border border-gray-200">
        <div className="skeleton w-10 h-10 rounded-full flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-4 w-1/3" />
          <div className="skeleton h-3 w-1/2" />
        </div>
      </div>
    ))}
  </div>
);

export default CardSkeleton;
