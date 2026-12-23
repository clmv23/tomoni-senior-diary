/** Shows right after a tab is pressed, while the page gets its data. */
export default function Loading() {
  return (
    <p role="status" className="font-heading text-2xl font-bold motion-safe:animate-pulse">
      Opening page…
    </p>
  );
}
