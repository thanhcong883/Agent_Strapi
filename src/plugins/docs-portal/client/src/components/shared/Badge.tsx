interface BadgeProps {
    children: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
}

export default function Badge({ children, className = '', style }: BadgeProps) {
    return (
        <span className={`badge ${className}`} style={style}>
            {children}
        </span>
    );
}
