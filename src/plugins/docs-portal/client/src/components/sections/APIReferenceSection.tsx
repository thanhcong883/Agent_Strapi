import Badge from '../shared/Badge';
import Card from '../shared/Card';
import CodeBlock from '../shared/CodeBlock';

export default function APIReferenceSection() {
    return (
        <section id="api-ref">
            <Badge style={{ marginBottom: '1rem' }}>Developer API</Badge>
            <h1 style={{ color: 'var(--text-main)' }}>API Reference</h1>

            <div id="auth">
                <h3>Authentication</h3>
                <p style={{ margin: '1rem 0' }}>
                    All API requests must include your API Key in the <code>X-EVG-KEY</code>{' '}
                    header.
                </p>
                <CodeBlock>{`curl -X GET "https://api.evgcloud.com/v1/cdn/zones" \\
     -H "X-EVG-KEY: your_api_key_here"`}</CodeBlock>
            </div>

            <div id="cdn-api" style={{ marginTop: '4rem' }}>
                <h3>CDN Endpoints</h3>
                <Card
                    style={{ marginTop: '2rem', borderLeft: '4px solid var(--primary)' }}
                >
                    <div style={{ display: 'flex', alignItems: 'start', gap: '1rem' }}>
                        <span className="api-meth meth-get">GET</span>
                        <div>
                            <strong>/v1/cdn/zones</strong>
                            <p
                                style={{
                                    fontSize: '0.875rem',
                                    color: 'var(--text-muted)',
                                    marginBottom: '1rem',
                                }}
                            >
                                List all configured CDN zones.
                            </p>
                            <div style={{ fontSize: '0.85rem' }}>
                                <strong>Query Params:</strong>
                                <code style={{ display: 'block', marginTop: '0.25rem' }}>
                                    page (int), limit (int)
                                </code>
                            </div>
                        </div>
                    </div>
                </Card>

                <Card style={{ marginTop: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'start', gap: '1rem' }}>
                        <span className="api-meth meth-post">POST</span>
                        <div>
                            <strong>/v1/cdn/purge</strong>
                            <p
                                style={{
                                    fontSize: '0.875rem',
                                    color: 'var(--text-muted)',
                                    marginBottom: '1rem',
                                }}
                            >
                                Trigger a cache purge for a specific zone.
                            </p>
                            <CodeBlock>{`{
  "zone_id": "z_12345",
  "paths": ["/static/*"]
}`}</CodeBlock>
                        </div>
                    </div>
                </Card>
            </div>

            <div id="waf-api" style={{ marginTop: '4rem' }}>
                <h3>WAF API</h3>
                <Card style={{ marginTop: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'start', gap: '1rem' }}>
                        <span className="api-meth meth-put">PUT</span>
                        <div>
                            <strong>/v1/waf/rules/{'{rule_id}'}</strong>
                            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                                Update an existing WAF security rule.
                            </p>
                        </div>
                    </div>
                </Card>
            </div>
        </section>
    );
}
