/** Shown when a page's code can't be fetched, or when the page breaks. */
export const Failed = () => (
  <div className="page">
    <h1 className="spaced">This page didn't open</h1>
    <p>Check your connection, then try again.</p>
    <button className="primary" onClick={() => location.reload()}>
      Try again
    </button>
  </div>
)
