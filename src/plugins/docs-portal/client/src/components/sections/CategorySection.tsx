import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Card from '../shared/Card';
import type { Category } from '../../types/docs';

interface CategorySectionProps {
    category: Category;
}

export default function CategorySection({ category }: CategorySectionProps) {
    return (
        <section id={`category-${category.slug}`}>
            <h3
                style={{
                    marginBottom: '1.25rem',
                    fontSize: '1rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--text-muted)',
                }}
            >
                {category.name}
            </h3>
            
            <div className="category-articles">
                {category.articles.map((article) => (
                    <div key={article.id} id={`article-${article.slug}`} className="article-container" style={{ marginBottom: '3rem' }}>
                        <h4 style={{ marginBottom: '1rem', color: 'var(--text-main)' }}>{article.title}</h4>
                        
                        <Card style={{ background: 'var(--bg-soft)', padding: '1.5rem' }}>
                            <div className="markdown-content">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {article.content}
                                </ReactMarkdown>
                            </div>
                        </Card>
                    </div>
                ))}
            </div>
        </section>
    );
}
