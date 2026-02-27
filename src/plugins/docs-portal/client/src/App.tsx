import { useEffect, useState } from 'react';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import WelcomeSection from './components/sections/WelcomeSection';
import CategorySection from './components/sections/CategorySection';
import { useDocsData } from './hooks/useDocsData';

function App() {
  const { guides, loading, error } = useDocsData();

  const [selectedGuideId, setSelectedGuideId] = useState<number | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [expandedGuideId, setExpandedGuideId] = useState<number | null>(null);

  // Khởi tạo lựa chọn mặc định sau khi dữ liệu guides được load
  useEffect(() => {
    if (!guides.length) return;

    const firstGuide = guides[0];
    setSelectedGuideId((prev) => prev ?? firstGuide.id);
    setExpandedGuideId((prev) => prev ?? firstGuide.id);
  }, [guides]);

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

  const handleSelectGuide = (guideId: number) => {
    // Toggle expand/collapse danh sách category của guide
    setExpandedGuideId((current) => (current === guideId ? null : guideId));

    // Khi chọn guide mới (hoặc mở lại), chuyển nội dung sang guide đó + category đầu tiên
    if (selectedGuideId !== guideId) {
      setSelectedGuideId(guideId);
      const guide = guides.find((g) => g.id === guideId);
      const firstCategory = guide?.categories[0];
      setSelectedCategoryId(firstCategory ? firstCategory.id : null);
    }
  };

  const handleSelectCategory = (categoryId: number | null) => {
    setSelectedCategoryId(categoryId);
    const el = document.getElementById('docs-content-top');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectWelcome = () => {
    setSelectedGuideId(null);
    setSelectedCategoryId(null);
    setExpandedGuideId(null);
    const el = document.getElementById('welcome');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeGuide = guides.find((g) => g.id === selectedGuideId) || guides[0];
  const activeCategory =
    activeGuide?.categories.find((c) => c.id === selectedCategoryId) || activeGuide?.categories[0];

  return (
    <div className="app-container">
      <Sidebar
        guides={guides}
        selectedGuideId={selectedGuideId}
        expandedGuideId={expandedGuideId}
        selectedCategoryId={selectedCategoryId}
        onSelectGuide={handleSelectGuide}
        onSelectCategory={handleSelectCategory}
        onSelectWelcome={handleSelectWelcome}
      />
      <main className="main-content">
        <Header />
        <div className="content-body" id="docs-content-top">
          {/* Chỉ hiển thị trang Welcome khi chưa chọn category nào */}
          {!activeCategory && <WelcomeSection />}

          {activeGuide && activeCategory && (
            <section id={`guide-${activeGuide.code || activeGuide.slug}`}>
              <h2 style={{ marginBottom: '1.25rem' }}>{activeGuide.name}</h2>
              <CategorySection category={activeCategory} />
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
