import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { Category } from '../../types/docs';

interface SidebarProps {
    categories: Category[];
}

export default function Sidebar({ categories }: SidebarProps) {
    const [activeItem, setActiveItem] = useState('welcome');

    const handleNavClick = (id: string) => {
        setActiveItem(id);
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <aside className="sidebar">
            <div
                className="logo"
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    paddingLeft: '1rem',
                    marginBottom: '2rem',
                }}
            >
                <div
                    style={{
                        width: '32px',
                        height: '32px',
                        background: 'var(--primary)',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <ShieldCheck style={{ color: 'white', width: '20px' }} />
                </div>
                <span
                    style={{
                        fontSize: '1.25rem',
                        fontWeight: 700,
                        color: 'var(--text-main)',
                    }}
                >
                    EVG<span style={{ color: 'var(--primary)' }}>CLOUD</span>
                </span>
            </div>

            <nav>
                <div className="sidebar-title">User Guide</div>
                <a
                    href="#welcome"
                    className={`nav-item ${activeItem === 'welcome' ? 'active' : ''}`}
                    onClick={(e) => {
                        e.preventDefault();
                        handleNavClick('welcome');
                    }}
                >
                    Welcome
                </a>

                {categories.map((category) => (
                    <div key={category.id}>
                        <div className="sidebar-title" style={{ marginTop: '1.5rem' }}>{category.name}</div>
                        {category.articles.map((article) => {
                            const articleId = `article-${article.slug}`;
                            return (
                                <a
                                    key={article.id}
                                    href={`#${articleId}`}
                                    className={`nav-item ${activeItem === articleId ? 'active' : ''}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        handleNavClick(articleId);
                                    }}
                                >
                                    {article.title}
                                </a>
                            );
                        })}
                    </div>
                ))}

                <div className="sidebar-title" style={{ marginTop: '2rem' }}>Support</div>
                <a href="#" className="nav-item">
                    Community
                </a>
                <a href="#" className="nav-item">
                    Contact Support
                </a>
            </nav>
        </aside>
    );
}
