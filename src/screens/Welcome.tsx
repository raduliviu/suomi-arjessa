import { Link } from '@tanstack/react-router'
import { partsOf } from '../chapters/index.ts'
import { Hero } from '../components/Hero.tsx'
import { hasProgress } from '../lib/progress.ts'
import { useProgress } from '../lib/progress-context.ts'
import { preview } from '../lib/preview.ts'
import css from './Welcome.module.css'

export function Welcome() {
  const started = hasProgress(useProgress().state)
  const { Scene } = partsOf('hello')
  return (
    <>
      <Hero
        scene={<Scene />}
        bar={
          <>
            <b>Suomi arjessa</b>
            {!preview && <Link to="/sign-in">Sign in</Link>}
          </>
        }
      >
        <h1>Learn Finnish for everyday moments</h1>
      </Hero>
      <div className={`page ${css.wide}`}>
        <p className={css.about}>
          Say hello to a neighbour, order a coffee, and learn the grammar as you need it. For complete beginners.
        </p>
        {started ? (
          <Link to="/today" className="button primary wide">
            Continue
          </Link>
        ) : (
          <>
            <Link
              to="/chapters/$chapterId/$stepId"
              params={{ chapterId: 'hello', stepId: 'listen' }}
              className="button primary wide"
            >
              Start with Hello!
            </Link>
            <p className={`quiet ${css.note}`}>No account needed</p>
          </>
        )}
        <p className="quiet">The Finnish here hasn't been checked by a Finnish speaker yet.</p>
      </div>
    </>
  )
}
