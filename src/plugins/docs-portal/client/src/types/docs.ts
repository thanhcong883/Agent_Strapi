export interface StrapiArticle {
    id: number;
    documentId: string;
    title: string;
    slug: string;
    content: string;
    createdAt: string;
    updatedAt: string;
    publishedAt: string;
}

export interface StrapiCategory {
    id: number;
    documentId: string;
    name: string;
    slug: string;
    createdAt: string;
    updatedAt: string;
    publishedAt: string;
    articles?: StrapiArticle[];
}

export interface StrapiGuide {
    id: number;
    documentId: string;
    name: string;
    slug: string;
    code?: string;
    order?: number;
    type?: string;
    createdAt: string;
    updatedAt: string;
    publishedAt: string;
    categories?: StrapiCategory[];
}

export interface Article {
    id: number;
    title: string;
    slug: string;
    content: string;
}

export interface Category {
    id: number;
    name: string;
    slug: string;
    articles: Article[];
}

export interface Guide {
    id: number;
    name: string;
    slug: string;
    code?: string;
    order?: number;
    type?: string;
    serverUrl?: string;
    categories: Category[];
}
