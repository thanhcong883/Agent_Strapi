import { useState, useRef, useEffect } from 'react';
import { Search, ExternalLink } from 'lucide-react';
import type { Guide } from '../../types/docs';

interface SearchResult {
    guide: Guide;
    catSlug: string;
    catName: string;
    article: { id: number; title: string; slug: string; content: string };
}

interface HeaderProps {
    guides: Guide[];
    onNavigate: (path: string) => void;
}

export default function Header({ guides, onNavigate }: HeaderProps) {
    const [query, setQuery] = useState('');
    const [focused, setFocused] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    const results: SearchResult[] = [];
    if (query.trim().length >= 2) {
        const q = query.toLowerCase();
        for (const guide of guides) {
            for (const cat of guide.categories) {
                for (const art of cat.articles) {
                    if (
                        art.title.toLowerCase().includes(q) ||
                        art.content.toLowerCase().includes(q)
                    ) {
                        results.push({
                            guide,
                            catSlug: cat.slug,
                            catName: cat.name,
                            article: art,
                        });
                    }
                    if (results.length >= 20) break;
                }
                if (results.length >= 20) break;
            }
            if (results.length >= 20) break;
        }
    }

    const showDropdown = focused && query.trim().length >= 2;

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
                setFocused(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (r: SearchResult) => {
        onNavigate(`/doc/${r.guide.slug}/${r.catSlug}/${r.article.slug}`);
        setQuery('');
        setFocused(false);
    };

    return (
        <header className="header">
            <div ref={wrapperRef} style={{ position: 'relative' }}>
                <div
                    className="search-bar"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        background: 'var(--bg-soft)',
                        padding: '0.5rem 1.5rem',
                        borderRadius: '9999px',
                        border: '1px solid var(--border)',
                        width: '400px',
                    }}
                >
                    <Search style={{ width: '18px', color: 'var(--text-muted)', flexShrink: 0 }} />
                    <input
                        type="text"
                        placeholder="Search documentation..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onFocus={() => setFocused(true)}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            outline: 'none',
                            width: '100%',
                            fontFamily: 'inherit',
                        }}
                    />
                </div>

                {showDropdown && (
                    <div style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        marginTop: '0.5rem',
                        background: 'var(--bg-main)',
                        border: '1px solid var(--border)',
                        borderRadius: '12px',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                        maxHeight: '400px',
                        overflowY: 'auto',
                        zIndex: 100,
                    }}>
                        {results.length === 0 ? (
                            <div style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                                No results found for "{query}"
                            </div>
                        ) : (
                            results.map((r, i) => (
                                <button
                                    key={`${r.article.id}-${i}`}
                                    type="button"
                                    onClick={() => handleSelect(r)}
                                    style={{
                                        display: 'block',
                                        width: '100%',
                                        textAlign: 'left',
                                        padding: '0.75rem 1.25rem',
                                        background: 'transparent',
                                        border: 'none',
                                        borderBottom: i < results.length - 1 ? '1px solid var(--border)' : 'none',
                                        cursor: 'pointer',
                                        fontFamily: 'inherit',
                                        transition: 'background 0.15s',
                                    }}
                                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-soft)')}
                                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                                >
                                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                                        {r.article.title}
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        {r.guide.name} / {r.catName}
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>

            <div
                className="header-actions"
                style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}
            >
                <a
                    href="#"
                    style={{
                        color: 'var(--text-muted)',
                        textDecoration: 'none',
                        fontWeight: 500,
                    }}
                >
                    v2.4.0
                </a>
                <a href="https://evgcloud.com/" className="btn-primary">
                    Visit Cloud Portal
                    <ExternalLink style={{ width: '16px' }} />
                </a>
            </div>
        </header>
    );
}
