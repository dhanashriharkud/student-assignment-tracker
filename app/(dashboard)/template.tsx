/** Re-mounts on every navigation, which replays the fade-up for smooth page transitions. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-fade-up">{children}</div>;
}
