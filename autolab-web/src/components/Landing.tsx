type AuthMode = 'login' | 'register'

export default function Landing({ onAuth }: { onAuth: (mode: AuthMode) => void }) {
  return (
    <div className="landing">
      <header className="landing-nav">
        <a className="landing-brand" href="#top"><span className="logo-mark">//</span> AutoLab</a>
        <nav aria-label="Ana sayfa menüsü">
          <a href="#features">Özellikler</a>
          <a href="#how">Nasıl çalışır?</a>
        </nav>
        <div className="landing-actions">
          <button className="secondary" onClick={() => onAuth('login')}>Giriş yap</button>
          <button onClick={() => onAuth('register')}>Hesap oluştur</button>
        </div>
      </header>

      <main id="top" className="landing-main">
        <section className="landing-hero">
          <div className="hero-content">
            <h1>Otomobilinin tüm<br className="desktop-break"/> dünyası bir arada.</h1>
            <p>Garajını yönet, yakıt ve bakım giderlerini takip et, araçların performansını karşılaştır.</p>
            <button onClick={() => onAuth('register')}>Garajını oluştur <span aria-hidden="true">→</span></button>
            <a className="hero-link" href="#features">Özellikleri keşfet</a>
          </div>
          <div className="hero-image">
            <img src="/images/civic-hero.png" alt="Bordo Honda Civic FC5, stüdyo garajında" fetchPriority="high"/>
            <span className="hero-caption">Honda Civic FC5 • Görsel örnek</span>
          </div>
        </section>

        <section className="landing-section" id="features">
          <div className="section-intro"><h2>Aracına dair ihtiyacın olanlar.</h2><p>Günlük kullanımdan performans merakına kadar.</p></div>
          <div className="feature-grid">
            <article className="feature-card">
              <div className="feature-symbol">⌂</div>
              <h3>Kişisel garaj</h3>
              <p>Birden fazla aracını ekle, teknik özelliklerini düzenle ve geçmişini sakla.</p>
            </article>
            <article className="feature-card">
              <div className="feature-symbol">₺</div>
              <h3>Gider ve bakım takibi</h3>
              <p>Yakıt, servis ve sigorta kayıtlarını tek yerde tut. Toplam masraflarını gör.</p>
            </article>
            <article className="feature-card">
              <div className="feature-symbol">↔</div>
              <h3>Performans laboratuvarı</h3>
              <p>Garajındaki iki aracı beygir, tork, hız, hızlanma ve güç/ağırlık oranlarını grafiklerle karşılaştır.</p>
            </article>
          <article className="feature-card"><div className="feature-symbol">◉</div><h3>Modifiye laboratuvarı</h3><p>3D renk, jant ve dış görünüm seçenekleriyle tasarımını planla; fiyat kaynaklarına göz at.</p></article><article className="feature-card"><h3>Sanayi ve servis</h3><p>Bakım tarihlerini, servis tekliflerini ve maliyetlerini planla.</p></article><article className="feature-card"><h3>Gider analizleri</h3><p>Aylık ve yıllık giderlerini araç ve kategori bazında incele.</p></article></div>
        </section>

        <section className="landing-section how-section" id="how">
          <div><h2>Kendi garajını oluştur.</h2><p>Test hesabınla giriş yap, araçlarını kaydet ve yönetmeye başla.</p><button onClick={() => onAuth('register')}>Başla</button></div>
          <div className="how-steps">
            <div><span>01</span><strong>Hesap oluştur</strong></div>
            <div><span>02</span><strong>Aracını ekle</strong></div>
            <div><span>03</span><strong>Garajını yönet</strong></div>
          </div>
        </section>
      </main>

      <footer className="landing-footer"><span>AutoLab · v0.9 geliştirme sürümü</span><a href="https://github.com/eneshtml76/AutoLab" target="_blank" rel="noreferrer">GitHub</a><span>Yerel test ortamı</span></footer>
    </div>
  )
}
