import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';

export default function Sidebar() {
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
                <a
                    href="#cdn-guide"
                    className={`nav-item ${activeItem === 'cdn-guide' ? 'active' : ''}`}
                    onClick={(e) => {
                        e.preventDefault();
                        handleNavClick('cdn-guide');
                    }}
                >
                    CDN Configuration
                </a>
                <a
                    href="#storage-guide"
                    className={`nav-item ${activeItem === 'storage-guide' ? 'active' : ''}`}
                    onClick={(e) => {
                        e.preventDefault();
                        handleNavClick('storage-guide');
                    }}
                >
                    Storage Buckets
                </a>
                <a
                    href="#waf-guide"
                    className={`nav-item ${activeItem === 'waf-guide' ? 'active' : ''}`}
                    onClick={(e) => {
                        e.preventDefault();
                        handleNavClick('waf-guide');
                    }}
                >
                    WAF Security Rules
                </a>

                <div className="sidebar-title">API Reference</div>
                <a
                    href="#auth"
                    className={`nav-item ${activeItem === 'auth' ? 'active' : ''}`}
                    onClick={(e) => {
                        e.preventDefault();
                        handleNavClick('auth');
                    }}
                >
                    Authentication
                </a>
                <a
                    href="#cdn-api"
                    className={`nav-item ${activeItem === 'cdn-api' ? 'active' : ''}`}
                    onClick={(e) => {
                        e.preventDefault();
                        handleNavClick('cdn-api');
                    }}
                >
                    CDN Endpoints
                </a>
                <a
                    href="#storage-api"
                    className={`nav-item ${activeItem === 'storage-api' ? 'active' : ''}`}
                    onClick={(e) => {
                        e.preventDefault();
                        handleNavClick('storage-api');
                    }}
                >
                    Storage API
                </a>
                <a
                    href="#waf-api"
                    className={`nav-item ${activeItem === 'waf-api' ? 'active' : ''}`}
                    onClick={(e) => {
                        e.preventDefault();
                        handleNavClick('waf-api');
                    }}
                >
                    WAF API
                </a>

                <div className="sidebar-title">Support</div>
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
