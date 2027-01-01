export function Avatar({ name }: { name: string }) {
  const hue = [...name].reduce((sum, char) => sum + char.charCodeAt(0) * 7, 0) % 360;
  const initials = name.split(' ').map((part) => part[0]).join('').slice(0, 2);
  return (
    <span className="avatar" style={{ background: `hsl(${hue} 70% 88%)`, color: `hsl(${hue} 55% 24%)` }} aria-hidden="true">
      {initials}
    </span>
  );
}
