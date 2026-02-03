interface CodeBlockProps {
    children: string;
    inline?: boolean;
}

export default function CodeBlock({ children, inline = false }: CodeBlockProps) {
    if (inline) {
        return <code>{children}</code>;
    }

    return (
        <pre>
            <code>{children}</code>
        </pre>
    );
}
