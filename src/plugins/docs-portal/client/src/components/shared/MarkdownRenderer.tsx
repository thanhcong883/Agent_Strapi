import { useRef, useEffect, useMemo } from 'react';
import { marked } from 'marked';

marked.setOptions({
    gfm: true,
    breaks: true,
});

interface MarkdownRendererProps {
    content: string;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    const html = useMemo(() => {
        if (!content) return '';
        const result = marked.parse(content);
        return typeof result === 'string' ? result : '';
    }, [content]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const scripts = container.querySelectorAll('script');
        const executed: HTMLScriptElement[] = [];

        scripts.forEach((orig) => {
            const script = document.createElement('script');
            Array.from(orig.attributes).forEach((attr) =>
                script.setAttribute(attr.name, attr.value),
            );
            script.textContent = orig.textContent;
            orig.parentNode?.insertBefore(script, orig);
            orig.remove();
            executed.push(script);
        });

        return () => {
            executed.forEach((s) => {
                if (s.parentNode) s.parentNode.removeChild(s);
            });
        };
    }, [html]);

    return (
        <div
            ref={containerRef}
            className="markdown-content"
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
}
