import { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, ChevronDown, ChevronRight, Mail, Phone, Copy, Check, X } from 'lucide-react';
import type { Guide } from '../../types/docs';

interface SidebarProps {
    guides: Guide[];
    pathname: string;
    onNavigate: (path: string) => void;
    open?: boolean;
    onClose?: () => void;
}

function buildArticlePath(guideSlug: string, catSlug: string, artSlug: string) {
    return `/doc/${guideSlug}/${catSlug}/${artSlug}`;
}

export default function Sidebar({ guides, pathname, onNavigate, open = false, onClose }: SidebarProps) {
    const [expandedGuides, setExpandedGuides] = useState<Record<number, boolean>>({});
    const [expandedCategories, setExpandedCategories] = useState<Record<number, boolean>>({});

    const userGuides = guides.filter(g => g.type !== 'api-reference');
    const apiGuides = guides.filter(g => g.type === 'api-reference');

    const fullMatch = pathname.match(/^\/doc\/([^/]+)\/([^/]+)\/([^/]+)$/);
    const guideOnlyMatch = pathname.match(/^\/doc\/([^/]+)\/?$/);
    const activeGuideSlug = fullMatch?.[1] ?? guideOnlyMatch?.[1] ?? null;
    const activeCatSlug = fullMatch?.[2] ?? null;
    const activeArtSlug = fullMatch?.[3] ?? null;
    const isWelcome = !fullMatch && !guideOnlyMatch;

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

    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const handleClick = (e: React.MouseEvent, path: string) => {
        e.preventDefault();
        onNavigate(path);
    };

    const copyToClipboard = useCallback((text: string, key: string) => {
        navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
    }, []);

    return (
        <aside className={`sidebar${open ? ' open' : ''}`}>
            {/* Logo */}
            <div className="sidebar-logo">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '32px', height: '32px', background: 'var(--primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ShieldCheck style={{ color: 'white', width: '20px' }} />
                    </div>
                    <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        EVG<span style={{ color: 'var(--primary)' }}>CLOUD</span>
                    </span>
                </div>
                <button
                    type="button"
                    className="sidebar-close-btn"
                    aria-label="Close navigation"
                    onClick={onClose}
                >
                    <X size={20} />
                </button>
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

                {userGuides.map((guide) => (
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

                {apiGuides.map((guide) => (
                    <div key={guide.id} style={{ marginBottom: '0.5rem' }}>
                        <button
                            type="button"
                            onClick={() => {
                                toggleGuide(guide.id);
                                onNavigate(`/doc/${guide.slug}`);
                            }}
                            className={`sidebar-guide-btn ${activeGuideSlug === guide.slug && !activeCatSlug ? 'active' : ''}`}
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

                {/* ── SUPPORT ── */}
                <div className="sidebar-top-section" style={{ cursor: 'default' }}>Support</div>
                <div className="sidebar-support">
                    <button type="button" className="sidebar-support-link" onClick={() => copyToClipboard('support@evgcloud.com', 'email')}>
                        <Mail size={14} />
                        <span>support@evgcloud.com</span>
                        {copiedKey === 'email' ? <Check size={12} className="copy-icon copied" /> : <Copy size={12} className="copy-icon" />}
                    </button>
                    <button type="button" className="sidebar-support-link" onClick={() => copyToClipboard('0985386150', 'thang')}>
                        <Phone size={14} />
                        <span>Mr Thắng: 0985 386 150</span>
                        {copiedKey === 'thang' ? <Check size={12} className="copy-icon copied" /> : <Copy size={12} className="copy-icon" />}
                    </button>
                    <button type="button" className="sidebar-support-link" onClick={() => copyToClipboard('0934695484', 'cuong')}>
                        <Phone size={14} />
                        <span>Mr Cường: 0934 695 484</span>
                        {copiedKey === 'cuong' ? <Check size={12} className="copy-icon copied" /> : <Copy size={12} className="copy-icon" />}
                    </button>
                </div>
            </nav>
        </aside>
    );
}
