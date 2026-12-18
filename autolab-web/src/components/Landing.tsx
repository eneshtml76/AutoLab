import { ArrowRight, CarFront, Wrench, ChartNoAxesCombined, Paintbrush } from 'lucide-react'
export default function Landing({
  onAuth,
  onCompare,
  onDemo,
}: {
  onAuth: (m: 'login' | 'register') => void
  onCompare: () => void
  onDemo: () => void
}) {
  return (
    <main className="welcome">
      <header>
        <strong className="word">
          <i />
          AutoLab
        </strong>
        <div className="actions">
          <button className="secondary" onClick={() => onAuth('login')}>
            Giriş yap
          </button>
          <button onClick={() => onAuth('register')}>Hesap oluştur</button>
        </div>
      </header>
      <section>
        <div>
          <span className="kicker">KİŞİSEL GARAJ</span>
          <h1>
            Aracınla ilgili
            <br />
            her şey <em>bir yerde.</em>
          </h1>
          <p>
            Bakım zamanını takip et, sanayiden aldığın teklifleri karşılaştır ve aracının yeni rengini
            kendi fotoğrafında dene.
          </p>
          <div className="actions">
            <button onClick={onDemo}>
              Örnek garajı aç <ArrowRight />
            </button>
            <button className="secondary" onClick={onCompare}>
              Araç karşılaştır
            </button>
          </div>
          <small>Örnek garajı kayıt olmadan dene. Değişiklikler oturum sonunda silinir.</small>
        </div>
        <div className="cover">
          <img src="/cars/0.jpg" alt="Honda Civic" />
          <a href="/cars/CREDITS.txt" target="_blank">
            Civic · Alexander Migl · CC BY-SA 4.0
          </a>
        </div>
      </section>
      <div className="perks">
        {[CarFront, Wrench, ChartNoAxesCombined, Paintbrush].map((I, i) => (
          <article key={i}>
            <I />
            <h3>{['Garajım', 'Sanayi & Servis', 'Performans', 'Modifiye'][i]}</h3>
            <p>
              {
                [
                  'Giderler ve araç geçmişi',
                  'Parça takibi ve servis rehberi',
                  'Teknik veriler ve güç hesabı',
                  'Fotoğrafta boya ve jant',
                ][i]
              }
            </p>
          </article>
        ))}
      </div>
    </main>
  )
}
