import { Link } from '@tanstack/react-router'

export const NotFound = () => (
  <div className="page">
    <h1 className="spaced">Not found</h1>
    <p>There's no page at this address.</p>
    <Link to="/today" className="button primary">
      Go to Today
    </Link>
  </div>
)
