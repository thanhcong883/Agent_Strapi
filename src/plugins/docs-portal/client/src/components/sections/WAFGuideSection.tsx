import { CheckCircle } from 'lucide-react';
import Card from '../shared/Card';

export default function WAFGuideSection() {
    return (
        <section id="waf-guide">
            <h2>WAF Security Rules</h2>
            <p style={{ margin: '1.5rem 0' }}>
                Protect your web applications from common exploits (OWASP Top 10) and DDoS
                attacks. Our Web Application Firewall (WAF) inspects traffic at the edge
                with &lt; 1ms latency.
            </p>

            <Card>
                <ul style={{ listStyle: 'none' }}>
                    <li
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                            marginBottom: '1rem',
                        }}
                    >
                        <CheckCircle style={{ color: '#10B981', width: '18px' }} />
                        SQL Injection &amp; XSS Protection
                    </li>
                    <li
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                            marginBottom: '1rem',
                        }}
                    >
                        <CheckCircle style={{ color: '#10B981', width: '18px' }} />
                        IP Reputation &amp; Geo-blocking
                    </li>
                    <li
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                        }}
                    >
                        <CheckCircle style={{ color: '#10B981', width: '18px' }} />
                        Custom Rate Limiting Rules
                    </li>
                </ul>
            </Card>
        </section>
    );
}
