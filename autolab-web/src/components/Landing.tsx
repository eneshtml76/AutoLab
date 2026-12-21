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
            Sign in
          </button>
          <button onClick={() => onAuth('register')}>Create account</button>
        </div>
      </header>
      <section>
        <div>
          <span className="kicker">PERSONAL GARAGE</span>
          <h1>
            Your car,
            <br />
            all in <em>one place.</em>
          </h1>
          <p>
            Track service dates, compare workshop quotes and preview new paint on your own photo.
          </p>
          <div className="actions">
            <button onClick={onDemo}>
              Open demo garage <ArrowRight />
            </button>
            <button className="secondary" onClick={onCompare}>
              Compare cars
            </button>
          </div>
          <small>Try a garage without signing up. Demo changes last for this session only.</small>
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
            <h3>{['My garage', 'Workshop', 'Performance', 'Customise'][i]}</h3>
            <p>
              {
                [
                  'Expenses and vehicle history',
                  'Parts and workshop directory',
                  'Specifications and power targets',
                  'Preview paint and wheels',
                ][i]
              }
            </p>
          </article>
        ))}
      </div>
    </main>
  )
}
