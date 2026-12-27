import { Link } from '@tanstack/react-router'
import { Card } from '../components/Card.tsx'
import { WordList } from '../components/WordList.tsx'
import { dueWords, practised, reviewMinutes } from '../lib/progress.ts'
import { useProgress } from '../lib/progress-context.ts'
import css from './Words.module.css'

export function Words() {
  const { state } = useProgress()
  const due = dueWords(state, new Date()).length
  const minutes = reviewMinutes(due)
  const chapters = practised(state)
  return (
    <div className="page">
      <h1 className={css.title}>Words</h1>
      {due > 0 && (
        <Card tone="main">
          <div className={css.review}>
            <div>
              <h2>{due} to review</h2>
              <p>
                About {minutes} {minutes === 1 ? 'minute' : 'minutes'}
              </p>
            </div>
            <Link to="/words/review" className="button pink">
              Review
            </Link>
          </div>
        </Card>
      )}
      {chapters.map(({ chapter, words }) => (
        <section key={chapter.id} className={css.chapter}>
          <h2>{chapter.title}</h2>
          <WordList words={words} />
        </section>
      ))}
      {chapters.length === 0 && (
        <>
          <p>Words you practise will show up here.</p>
          <Link to="/today" className="button primary">
            Go to Today
          </Link>
        </>
      )}
    </div>
  )
}
