import { useState, useRef, useEffect } from 'react';
import { Search, ExternalLink, Menu, ShieldCheck } from 'lucide-react';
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
    onMenuClick?: () => void;
}

export default function Header({ guides, onNavigate, onMenuClick }: HeaderProps) {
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
            <button
                type="button"
                className="mobile-menu-btn"
                aria-label="Toggle navigation"
                onClick={onMenuClick}
            >
                <Menu size={22} />
            </button>

            <a
                href="/"
                className="mobile-brand"
                onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/');
                }}
            >
                <div className="mobile-brand-logo">
                    <ShieldCheck size={16} />
                </div>
                <span className="mobile-brand-text">
                    EVG<span style={{ color: 'var(--primary)' }}>CLOUD</span>
                </span>
            </a>

            <div ref={wrapperRef} className="header-search-wrap">
                <div className="search-bar">
                    <Search className="search-icon" />
                    <input
                        type="text"
                        placeholder="Search documentation..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onFocus={() => setFocused(true)}
                        className="search-input"
                    />
                </div>

                {showDropdown && (
                    <div className="search-dropdown">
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

            <div className="header-actions">
                <a href="#" className="header-version">
                    v2.4.0
                </a>
                <a href="https://evgcloud.com/" className="btn-primary header-cta">
                    <span className="header-cta-text">Visit Cloud Portal</span>
                    <ExternalLink style={{ width: '16px' }} />
                </a>
            </div>
        </header>
    );
}
