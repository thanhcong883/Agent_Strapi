import { ShieldCheck } from 'lucide-react';
import type { Guide } from '../../types/docs';

interface SidebarProps {
    guides: Guide[];
    selectedGuideId: number | null;
    selectedCategoryId: number | null;
    expandedGuideId: number | null;
    onSelectGuide: (guideId: number) => void;
    onSelectCategory: (categoryId: number | null) => void;
    onSelectWelcome: () => void;
}

export default function Sidebar({
    guides,
    selectedGuideId,
    selectedCategoryId,
    expandedGuideId,
    onSelectGuide,
    onSelectCategory,
    onSelectWelcome,
}: SidebarProps) {
    const handleScrollToTop = () => {
        document.getElementById('welcome')?.scrollIntoView({ behavior: 'smooth' });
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
                    className="nav-item"
                    onClick={(e) => {
                        e.preventDefault();
                        onSelectWelcome();
                        handleScrollToTop();
                    }}
                >
                    Welcome
                </a>

                {guides.map((guide) => (
                    <div key={guide.id} style={{ marginTop: '1.5rem' }}>
                        {/* Guide level */}
                        <button
                            type="button"
                            onClick={() => onSelectGuide(guide.id)}
                            className={`nav-item ${selectedGuideId === guide.id ? 'active' : ''}`}
                            style={{
                                width: '100%',
                                textAlign: 'left',
                                background: 'none',
                                border: 'none',
                                paddingLeft: '1rem',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.08em',
                            }}
                        >
                            {guide.name}
                        </button>

                        {/* Chỉ hiển thị category khi guide đang được mở (expanded) */}
                        {expandedGuideId === guide.id &&
                            guide.categories.map((category) => (
                                <button
                                    key={category.id}
                                    type="button"
                                    onClick={() => onSelectCategory(category.id)}
                                    className={`nav-item ${selectedCategoryId === category.id ? 'active' : ''}`}
                                    style={{
                                        width: '100%',
                                        textAlign: 'left',
                                        paddingLeft: '2rem',
                                        fontSize: '0.9rem',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                    }}
                                >
                                    {category.name}
                                </button>
                            ))}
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
