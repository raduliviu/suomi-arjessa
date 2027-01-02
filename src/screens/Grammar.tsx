import { Link } from '@tanstack/react-router'
import { builtChapters } from '../../content/chapters.ts'
import type { Chapter, GrammarTopic } from '../../content/types.ts'
import { Rules } from '../components/Rules.tsx'
import { FlagButton } from './bits.tsx'
import css from './Grammar.module.css'

/** Everything there is to look up, by chapter. */
export const Grammar = () => (
  <div className="page">
    <h1>Grammar</h1>
    {builtChapters.map((chapter) => (
      <section key={chapter.id} className={css.chapter}>
        <h2>{chapter.title}</h2>
        <ul className={css.list}>
          {chapter.grammar.map((t) => (
            <li key={t.id}>
              <Link to="/grammar/$topicId" params={{ topicId: t.id }}>
                <b>{t.title}</b>
                <span>{t.summary}</span>
                <i lang="fi">{t.glance}</i>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
)

export const Topic = ({ topic, chapter }: { topic: GrammarTopic; chapter: Chapter }) => (
  <div className="page">
    <p className={css.where}>
      <Link to="/grammar">Grammar</Link> /{' '}
      <Link to="/chapters/$chapterId" params={{ chapterId: chapter.id }}>
        {chapter.title}
      </Link>
    </p>
    <h1 className={css.title}>{topic.title}</h1>
    <p>{topic.summary}</p>
    {topic.term && <p className="quiet">In grammar books: {topic.term.toLowerCase()}</p>}
    <div className={css.rules}>
      <Rules topic={topic} />
    </div>
    {topic.note && <p className="tip">{topic.note}</p>}
    {topic.practise && (
      <Link
        to="/chapters/$chapterId/$stepId"
        params={{ chapterId: chapter.id, stepId: topic.practise }}
        className="button primary wide"
      >
        Practise this
      </Link>
    )}
    <p className="quiet">The Finnish here has not yet been checked by a Finnish speaker.</p>
    <FlagButton text={`Grammar: ${topic.title}`} />
  </div>
)
