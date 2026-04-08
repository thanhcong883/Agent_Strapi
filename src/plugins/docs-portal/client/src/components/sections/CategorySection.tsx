import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import Card from '../shared/Card';
import type { Category } from '../../types/docs';

interface CategorySectionProps {
    category: Category;
    articleId?: number;
}

export default function CategorySection({ category, articleId }: CategorySectionProps) {
    const article = articleId
        ? category.articles.find(a => a.id === articleId)
        : null;

    // Show single article if articleId is provided
    if (article) {
        return (
            <section id={`article-${article.slug}`}>
                <div className="article-container" style={{ marginBottom: '3rem' }}>
                    <h4 style={{ marginBottom: '1rem', color: 'var(--text-main)', fontSize: '1.25rem' }}>
                        {article.title}
                    </h4>
                    <Card>
                        <div className="markdown-content">
                            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                                {article.content}
                            </ReactMarkdown>
                        </div>
                    </Card>
                </div>
            </section>
        );
    }

    // Fallback: show all articles in category
    return (
        <section id={`category-${category.slug}`}>
            <div className="category-articles">
                {category.articles.map((art) => (
                    <div key={art.id} id={`article-${art.slug}`} className="article-container" style={{ marginBottom: '3rem' }}>
                        <h4 style={{ marginBottom: '1rem', color: 'var(--text-main)' }}>{art.title}</h4>
                        <Card>
                            <div className="markdown-content">
                                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                                    {art.content}
                                </ReactMarkdown>
                            </div>
                        </Card>
                    </div>
                ))}
            </div>
        </section>
    );
}
