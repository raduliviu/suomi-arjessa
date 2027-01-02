import { Link, useLocation } from '@tanstack/react-router'
import { GrammarIcon, PathIcon, SettingsIcon, TodayIcon, WordsIcon } from './icons.tsx'
import css from './Menu.module.css'

/** Along the bottom on phones, down the side on wide screens. */
export function Menu() {
  // A chapter is part of the path, so the path stays marked there.
  const inChapter = useLocation({ select: (l) => l.pathname.startsWith('/chapters/') })
  return (
    <nav className={css.menu} aria-label="Main">
      <b className={css.name}>Suomi arjessa</b>
      <Link to="/today">
        <TodayIcon /> Today
      </Link>
      <Link to="/path" aria-current={inChapter ? 'true' : undefined}>
        <PathIcon /> Path
      </Link>
      <Link to="/words">
        <WordsIcon /> Words
      </Link>
      <Link to="/grammar">
        <GrammarIcon /> Grammar
      </Link>
      <Link to="/settings" className={css.settings}>
        <SettingsIcon /> Settings
      </Link>
    </nav>
  )
}
