export function Scene() {
  return (
    <svg
      className="scene"
      viewBox="0 0 400 184"
      role="img"
      aria-label="A cup of coffee and a cinnamon bun on a café counter"
    >
      <circle cx="318" cy="58" r="34" className="lamp" />
      <path d="M318 0v24" className="line" />
      <path d="M286 58a32 32 0 0 1 64 0z" className="shade" />
      <g className="steam">
        <path d="M112 74c-10-14 10-22 0-38M136 70c-10-14 10-22 0-38M160 74c-10-14 10-22 0-38" />
      </g>
      <ellipse cx="136" cy="172" rx="92" ry="12" className="plate" />
      <path d="M190 104c34-6 38 40-6 40" className="handle" />
      <path d="M78 88h116c0 48-18 82-58 82s-58-34-58-82z" className="cup" />
      <path d="M160 88h34c0 48-18 82-58 82 20-14 26-46 24-82z" className="cupshade" />
      <ellipse cx="136" cy="88" rx="58" ry="11" className="coffee" />
      <ellipse cx="300" cy="173" rx="72" ry="10" className="plate" />
      <path d="M238 168c0-34 26-52 62-52s62 18 62 52z" className="bun" />
      <path d="M262 160c0-22 16-32 38-32s36 12 36 28M280 160c0-12 8-18 20-18s18 8 18 16" className="swirl" />
      <g className="sugar">
        <path d="M270 134l5 2M300 121l6 0M330 134l4-3M348 150l3-4M288 146l5-2M250 152l4-3" />
      </g>
    </svg>
  )
}
