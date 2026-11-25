export default function SectionLabel({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <p className="flex items-center gap-3 label-spec text-muted-foreground">
            <span aria-hidden="true" className="h-px w-8 bg-ember" />
            {children}
        </p>
    );
}
