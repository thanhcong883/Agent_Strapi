import { useState, useEffect, useMemo, useCallback } from 'react';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import WelcomeSection from './components/sections/WelcomeSection';
import CategorySection from './components/sections/CategorySection';
import { useDocsData } from './hooks/useDocsData';

interface ParsedPath {
    guideSlug: string;
    catSlug?: string;
    artSlug?: string;
}

function parsePath(pathname: string): ParsedPath | null {
    const full = pathname.match(/^\/doc\/([^/]+)\/([^/]+)\/([^/]+)$/);
    if (full) return { guideSlug: full[1], catSlug: full[2], artSlug: full[3] };

    const guideOnly = pathname.match(/^\/doc\/([^/]+)\/?$/);
    if (guideOnly) return { guideSlug: guideOnly[1] };

    return null;
}

function App() {
    const { guides, loading, error } = useDocsData();
    const [pathname, setPathname] = useState(window.location.pathname);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        const onPopState = () => setPathname(window.location.pathname);
        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, []);

    const navigateTo = useCallback((path: string) => {
        window.history.pushState(null, '', path);
        setPathname(path);
        setSidebarOpen(false);
        const el = document.getElementById('docs-content-top');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, []);

    useEffect(() => {
        if (sidebarOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [sidebarOpen]);

    const parsed = useMemo(() => parsePath(pathname), [pathname]);
    const isWelcome = !parsed;

    const isGuideOverview = !!parsed && !parsed.catSlug;

    const { activeGuide, activeCategory, activeArticle } = useMemo(() => {
        if (!parsed) return { activeGuide: null, activeCategory: null, activeArticle: null };

        const guide = guides.find(g => g.slug === parsed.guideSlug);
        if (!guide) return { activeGuide: null, activeCategory: null, activeArticle: null };

        if (!parsed.catSlug) return { activeGuide: guide, activeCategory: null, activeArticle: null };

        const cat = guide.categories.find(c => c.slug === parsed.catSlug);
        if (!cat) return { activeGuide: guide, activeCategory: null, activeArticle: null };

        const art = parsed.artSlug ? (cat.articles.find(a => a.slug === parsed.artSlug) || null) : null;
        return { activeGuide: guide, activeCategory: cat, activeArticle: art };
    }, [parsed, guides]);

    if (loading) {
        return (
            <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                <div>Loading documentation...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                <div style={{ color: 'red' }}>Error: {error}</div>
            </div>
        );
    }

    return (
        <div className="app-container">
            <Sidebar
                guides={guides}
                pathname={pathname}
                onNavigate={navigateTo}
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />
            {sidebarOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                    aria-hidden="true"
                />
            )}
            <main className="main-content">
                <Header
                    guides={guides}
                    onNavigate={navigateTo}
                    onMenuClick={() => setSidebarOpen(v => !v)}
                />
                <div className="content-body" id="docs-content-top">
                    {isWelcome && (
                        <WelcomeSection guides={guides} onNavigate={navigateTo} />
                    )}

                    {/* Guide overview: Card Grid */}
                    {!isWelcome && isGuideOverview && activeGuide && (
                        <section>
                            <h2 style={{ marginBottom: '1.5rem', fontWeight: 700 }}>
                                {activeGuide.name}
                            </h2>
                            <div className="api-card-grid">
                                {activeGuide.categories.map((cat) => (
                                    <div key={cat.id} className="api-card">
                                        <div className="api-card-header">
                                            <span className="api-card-title">{cat.name}</span>
                                            <span className="api-card-count">{cat.articles.length}</span>
                                        </div>
                                        <div className="api-card-body">
                                            {cat.articles.map((art) => {
                                                const artPath = `/doc/${activeGuide.slug}/${cat.slug}/${art.slug}`;
                                                return (
                                                    <a
                                                        key={art.id}
                                                        href={artPath}
                                                        onClick={(e) => { e.preventDefault(); navigateTo(artPath); }}
                                                        className="api-card-link"
                                                    >
                                                        {art.title}
                                                    </a>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Single article view */}
                    {!isWelcome && !isGuideOverview && activeGuide && activeArticle && (
                        <section>
                            {activeCategory && (
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'baseline',
                                    marginBottom: '1.25rem',
                                }}>
                                    <h2 style={{
                                        fontWeight: 700,
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.04em',
                                        margin: 0,
                                    }}>
                                        {activeCategory.name}
                                    </h2>
                                    {activeGuide.type === 'api-reference' && activeGuide.serverUrl && (
                                        <span className="server-url-badge">
                                            Server: <code>{activeGuide.serverUrl}</code>
                                        </span>
                                    )}
                                </div>
                            )}
                            <CategorySection category={activeCategory!} articleId={activeArticle.id} />
                        </section>
                    )}

                    {!isWelcome && !isGuideOverview && !activeArticle && (
                        <div style={{ padding: '3rem 0', textAlign: 'center', color: 'var(--text-muted)' }}>
                            <p>Select an article from the sidebar to view its content.</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}

export default App;
