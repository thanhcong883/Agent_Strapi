import { useState, useEffect, useMemo, useCallback } from 'react';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import WelcomeSection from './components/sections/WelcomeSection';
import CategorySection from './components/sections/CategorySection';
import { useDocsData } from './hooks/useDocsData';

function parsePath(pathname: string) {
    const match = pathname.match(/^\/doc\/([^/]+)\/([^/]+)$/);
    if (match) return { catSlug: match[1], artSlug: match[2] };
    return null;
}

function App() {
    const { guides, loading, error } = useDocsData();
    const [pathname, setPathname] = useState(window.location.pathname);

    useEffect(() => {
        const onPopState = () => setPathname(window.location.pathname);
        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, []);

    const navigateTo = useCallback((path: string) => {
        window.history.pushState(null, '', path);
        setPathname(path);
        const el = document.getElementById('docs-content-top');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, []);

    const parsed = useMemo(() => parsePath(pathname), [pathname]);
    const isWelcome = !parsed;

    const { activeGuide, activeCategory, activeArticle } = useMemo(() => {
        if (!parsed) return { activeGuide: null, activeCategory: null, activeArticle: null };

        for (const guide of guides) {
            for (const cat of guide.categories) {
                if (cat.slug === parsed.catSlug) {
                    const art = cat.articles.find(a => a.slug === parsed.artSlug) || null;
                    return { activeGuide: guide, activeCategory: cat, activeArticle: art };
                }
            }
        }

        return { activeGuide: null, activeCategory: null, activeArticle: null };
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
            />
            <main className="main-content">
                <Header />
                <div className="content-body" id="docs-content-top">
                    {isWelcome && (
                        <WelcomeSection guides={guides} onNavigate={navigateTo} />
                    )}

                    {!isWelcome && activeGuide && activeArticle && (
                        <section>
                            <h2 style={{ marginBottom: '0.5rem' }}>{activeGuide.name}</h2>
                            {activeCategory && (
                                <h3 style={{
                                    marginBottom: '1.25rem',
                                    fontSize: '1rem',
                                    fontWeight: 600,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.06em',
                                    color: 'var(--text-muted)',
                                }}>
                                    {activeCategory.name}
                                </h3>
                            )}
                            <CategorySection category={activeCategory!} articleId={activeArticle.id} />
                        </section>
                    )}

                    {!isWelcome && !activeArticle && (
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
