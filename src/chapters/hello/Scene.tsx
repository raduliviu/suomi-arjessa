import css from './Scene.module.css'

export function Scene() {
  return (
    <svg
      className={css.scene}
      viewBox="0 0 400 184"
      role="img"
      aria-label="Two neighbours greeting each other by a door"
    >
      <path d="M150 184V34h100v150z" className={css.frame} />
      <path d="M160 184V44h80v140z" className={css.door} />
      <path d="M176 92h48v16h-48z" className={css.plate} />
      <path d="M182 100h36" className={css.letters} />
      <circle cx="229" cy="122" r="4.5" className={css.knob} />
      <path d="M34 184c0-44 16-66 42-66s42 22 42 66z" className={css.coat} />
      <path d="M108 140c16-6 24-20 25-38" className={css.sleeve} />
      <circle cx="134" cy="95" r="9" className={css.fair} />
      <circle cx="76" cy="90" r="25" className={css.fair} />
      <path d="M50 92c-2-24 10-36 27-36s28 12 25 32c-14 0-26-4-33-13-4 8-10 14-19 17z" className={css.dark} />
      <path d="M284 184c0-44 16-66 42-66s42 22 42 66z" className={css.jumper} />
      <circle cx="326" cy="90" r="25" className={css.brown} />
      <path d="M300 88c0-22 12-32 27-32 16 0 27 11 25 34v24c-10-4-11-22-12-34-12 2-28 0-40 8z" className={css.grey} />
      <path d="M84 100q-6 7-14 2M318 102q8 5 14-2" className={css.smile} />
      <path
        d="M12 12h72a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H60l-4 9-9-9H12a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z"
        className={css.bubble}
      />
      <text x="48" y="35" className={css.words} lang="fi">
        Hei!
      </text>
      <path
        d="M312 4h72a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8h-34l-9 9-4-9h-25a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z"
        className={css.bubble}
      />
      <text x="348" y="27" className={css.words} lang="fi">
        Moi!
      </text>
    </svg>
  )
}
