export default function AnimeCardSkeleton() {
  return (
    <div aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap: '0.68rem' }}>
      <div className="skeleton" style={{ aspectRatio: '2 / 3', width: '100%' }} />
      <div className="skeleton" style={{ height: 16, width: '82%' }} />
      <div className="skeleton" style={{ height: 12, width: '56%' }} />
    </div>
  );
}
