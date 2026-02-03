import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import WelcomeSection from './components/sections/WelcomeSection';
import CDNGuideSection from './components/sections/CDNGuideSection';
import StorageGuideSection from './components/sections/StorageGuideSection';
import WAFGuideSection from './components/sections/WAFGuideSection';
import APIReferenceSection from './components/sections/APIReferenceSection';

function App() {
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <Header />
        <div className="content-body">
          <WelcomeSection />

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4rem 0' }} />

          <CDNGuideSection />

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4rem 0' }} />

          <StorageGuideSection />

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4rem 0' }} />

          <WAFGuideSection />

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '6rem 0' }} />

          <APIReferenceSection />
        </div>
      </main>
    </div>
  );
}

export default App;
