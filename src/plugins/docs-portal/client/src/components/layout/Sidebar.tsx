import { useState, useEffect } from 'react';
import { ShieldCheck, ChevronDown, ChevronRight } from 'lucide-react';
import type { Guide } from '../../types/docs';

interface SidebarProps {
    guides: Guide[];
    pathname: string;
    onNavigate: (path: string) => void;
}

function buildArticlePath(guideSlug: string, catSlug: string, artSlug: string) {
    return `/doc/${guideSlug}/${catSlug}/${artSlug}`;
}

export default function Sidebar({ guides, pathname, onNavigate }: SidebarProps) {
    const [expandedGuides, setExpandedGuides] = useState<Record<number, boolean>>({});
    const [expandedCategories, setExpandedCategories] = useState<Record<number, boolean>>({});

    const pathMatch = pathname.match(/^\/doc\/([^/]+)\/([^/]+)\/([^/]+)$/);
    const activeGuideSlug = pathMatch?.[1] ?? null;
    const activeCatSlug = pathMatch?.[2] ?? null;
    const activeArtSlug = pathMatch?.[3] ?? null;
    const isWelcome = !pathMatch;

    useEffect(() => {
        if (!activeGuideSlug || !activeCatSlug) return;
        const guide = guides.find(g => g.slug === activeGuideSlug);
        if (!guide) return;
        const cat = guide.categories.find(c => c.slug === activeCatSlug);
        if (!cat) return;
        setExpandedGuides(prev => ({ ...prev, [guide.id]: true }));
        setExpandedCategories(prev => ({ ...prev, [cat.id]: true }));
    }, [activeGuideSlug, activeCatSlug, guides]);

    const toggleGuide = (guideId: number) => {
        setExpandedGuides(prev => ({ ...prev, [guideId]: !prev[guideId] }));
    };

    const toggleCategory = (catId: number) => {
        setExpandedCategories(prev => ({ ...prev, [catId]: !prev[catId] }));
    };

    const handleClick = (e: React.MouseEvent, path: string) => {
        e.preventDefault();
        onNavigate(path);
    };

    return (
        <aside className="sidebar">
            {/* Logo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingLeft: '1rem', marginBottom: '2rem' }}>
                <div style={{ width: '32px', height: '32px', background: 'var(--primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ShieldCheck style={{ color: 'white', width: '20px' }} />
                </div>
                <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    EVG<span style={{ color: 'var(--primary)' }}>CLOUD</span>
                </span>
            </div>

            <nav>
                {/* ── WELCOME ── */}
                <a
                    href="/"
                    onClick={(e) => handleClick(e, '/')}
                    className={`sidebar-top-section ${isWelcome ? 'active' : ''}`}
                >
                    Welcome
                </a>

                <hr className="sidebar-divider" />

                {/* ── USER GUIDE ── */}
                <div className="sidebar-top-section" style={{ cursor: 'default' }}>User Guide</div>

                {guides.map((guide) => (
                    <div key={guide.id} style={{ marginBottom: '0.5rem' }}>
                        <button
                            type="button"
                            onClick={() => toggleGuide(guide.id)}
                            className="sidebar-guide-btn"
                        >
                            <span>{guide.name}</span>
                            {expandedGuides[guide.id]
                                ? <ChevronDown size={16} color="var(--text-muted)" />
                                : <ChevronRight size={16} color="var(--text-muted)" />
                            }
                        </button>

                        {expandedGuides[guide.id] && guide.categories.map((cat) => (
                            <div key={cat.id} style={{ paddingLeft: '1.25rem' }}>
                                <button
                                    type="button"
                                    onClick={() => toggleCategory(cat.id)}
                                    className="sidebar-cat-btn"
                                >
                                    <span>{cat.name}</span>
                                    {expandedCategories[cat.id]
                                        ? <ChevronDown size={12} color="var(--text-muted)" />
                                        : <ChevronRight size={12} color="var(--text-muted)" />
                                    }
                                </button>

                                {expandedCategories[cat.id] && (
                                    <div className="sidebar-art-list">
                                        {cat.articles.map((art) => {
                                            const artPath = buildArticlePath(guide.slug, cat.slug, art.slug);
                                            const isActive = activeGuideSlug === guide.slug && activeCatSlug === cat.slug && activeArtSlug === art.slug;
                                            return (
                                                <a
                                                    key={art.id}
                                                    href={artPath}
                                                    onClick={(e) => handleClick(e, artPath)}
                                                    className={`sidebar-art-link ${isActive ? 'active' : ''}`}
                                                >
                                                    {art.title}
                                                </a>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ))}

                <hr className="sidebar-divider" />

                {/* ── API REFERENCE ── */}
                <div className="sidebar-top-section" style={{ cursor: 'default' }}>API Reference</div>
                <div style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    Coming soon...
                </div>

                <hr className="sidebar-divider" />

                {/* ── SUPPORT ── */}
                <div className="sidebar-top-section" style={{ cursor: 'default' }}>Support</div>
                <a href="#" className="sidebar-art-link">Community</a>
                <a href="#" className="sidebar-art-link">Contact Support</a>
            </nav>
        </aside>
    );
}
