import Card from '../shared/Card';
import MarkdownRenderer from '../shared/MarkdownRenderer';
import type { Category } from '../../types/docs';

interface CategorySectionProps {
    category: Category;
    articleId?: number;
}

export default function CategorySection({ category, articleId }: CategorySectionProps) {
    const article = articleId
        ? category.articles.find(a => a.id === articleId)
        : null;

    if (article) {
        return (
            <section id={`article-${article.slug}`}>
                <div className="article-container" style={{ marginBottom: '3rem' }}>
                    <h4 style={{ marginBottom: '1rem', color: 'var(--text-main)', fontSize: '1.25rem' }}>
                        {article.title}
                    </h4>
                    <Card>
                        <MarkdownRenderer content={article.content} />
                    </Card>
                </div>
            </section>
        );
    }

    return (
        <section id={`category-${category.slug}`}>
            <div className="category-articles">
                {category.articles.map((art) => (
                    <div key={art.id} id={`article-${art.slug}`} className="article-container" style={{ marginBottom: '3rem' }}>
                        <h4 style={{ marginBottom: '1rem', color: 'var(--text-main)' }}>{art.title}</h4>
                        <Card>
                            <MarkdownRenderer content={art.content} />
                        </Card>
                    </div>
                ))}
            </div>
        </section>
    );
}
