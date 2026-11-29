interface AdminSectionHeaderProps {
  title: string;
  description: string;
}

export function AdminSectionHeader({
  title,
  description,
}: AdminSectionHeaderProps) {
  return (
    <header className="border-b pb-5">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider uppercase text-primary">
          Workspace Administration
        </p>
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </header>
  );
}
