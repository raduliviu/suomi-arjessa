import type { Word } from '../../content/types.ts'
import css from './WordList.module.css'

/** Finnish with its meaning, everyday form and note. */
export const WordList = ({ words }: { words: Pick<Word, 'fi' | 'en' | 'spoken' | 'note'>[] }) => (
  <ul className={css.list}>
    {words.map((w) => (
      <li key={w.fi}>
        <div>
          <b lang="fi">{w.fi}</b>
          <span>{w.en}</span>
          {w.spoken && (
            <small>
              Everyday: <i lang="fi">{w.spoken}</i>
            </small>
          )}
          {w.note && <small>{w.note}</small>}
        </div>
      </li>
    ))}
  </ul>
)
