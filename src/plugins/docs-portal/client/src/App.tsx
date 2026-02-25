import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import WelcomeSection from './components/sections/WelcomeSection';
import CategorySection from './components/sections/CategorySection';
import { useDocsData } from './hooks/useDocsData';

function App() {
  const { categories, loading, error } = useDocsData();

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

  return (
    <div className="app-container">
      <Sidebar categories={categories} />
      <main className="main-content">
        <Header />
        <div className="content-body">
          <WelcomeSection />

          {categories.map((category) => (
            <div key={category.id}>
              <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4rem 0' }} />
              <CategorySection category={category} />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default App;
