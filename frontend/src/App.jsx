import axios from 'axios'
import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'

const API_BASE = 'http://127.0.0.1:8000'
const api = axios.create({ baseURL: API_BASE })

function buildSeatRows(totalSeats, columns = 10) {
  const rows = []
  for (let index = 0; index < totalSeats; index += columns) {
    rows.push(
      Array.from(
        { length: Math.min(columns, totalSeats - index) },
        (_, offset) => `S${index + offset + 1}`,
      ),
    )
  }
  return rows
}

function buildSeatLayout(rows, columns) {
  return Array.from({ length: rows }, (_, rowIndex) =>
    Array.from({ length: columns }, (_, colIndex) => `S${rowIndex * columns + colIndex + 1}`),
  )
}

function getEmbedTrailerUrl(url) {
  if (!url) return ''
  try {
    const parsed = new URL(url)
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v')
      return id ? `https://www.youtube.com/embed/${id}` : url
    }
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '')
      return id ? `https://www.youtube.com/embed/${id}` : url
    }
    return url
  } catch {
    return ''
  }
}

function getAuth() {
  return {
    token: localStorage.getItem('token') || '',
    role: localStorage.getItem('role') || '',
    name: localStorage.getItem('name') || '',
  }
}

function authHeaders() {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function Navbar() {
  const { role, name } = getAuth()
  const navigate = useNavigate()

  function logout() {
    localStorage.clear()
    navigate('/login')
  }

  return (
    <nav className="navbar navbar-expand-lg bg-dark navbar-dark px-3">
      <Link className="navbar-brand" to="/">Movie Booking</Link>
      <div className="collapse navbar-collapse show">
        <div className="navbar-nav me-auto">
          <Link className="nav-link" to="/">Movies</Link>
          {role === 'user' && <Link className="nav-link" to="/history">My Bookings</Link>}
          {role === 'admin' && <Link className="nav-link" to="/admin">Admin</Link>}
        </div>
        <div className="text-white d-flex gap-2 align-items-center">
          {name ? <span>{name}</span> : null}
          {name ? <button className="btn btn-sm btn-outline-light" onClick={logout}>Logout</button> : <Link className="btn btn-sm btn-light" to="/login">Login</Link>}
        </div>
      </div>
    </nav>
  )
}

function LoginPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      const endpoint = mode === 'login' ? '/login' : '/register'
      const payload = mode === 'login' ? { email: form.email, password: form.password } : form
      const { data } = await api.post(endpoint, payload)
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('role', data.role)
      localStorage.setItem('name', data.name)
      navigate(data.role === 'admin' ? '/admin' : '/')
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to continue')
    }
  }

  return (
    <div className="container py-5" style={{ maxWidth: 520 }}>
      <h3>{mode === 'login' ? 'Login' : 'Register'}</h3>
      <form onSubmit={submit} className="card p-3 mt-3">
        {mode === 'register' && <input className="form-control mb-2" placeholder="Name" onChange={(e) => setForm({ ...form, name: e.target.value })} required />}
        <input type="email" className="form-control mb-2" placeholder="Email" onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input type="password" className="form-control mb-2" placeholder="Password" onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <button className="btn btn-primary">{mode === 'login' ? 'Login' : 'Create account'}</button>
      </form>
      <button className="btn btn-link px-0 mt-2" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'No account? Register' : 'Already have an account? Login'}
      </button>
    </div>
  )
}

function MoviesPage() {
  const [movies, setMovies] = useState([])
  const [filters, setFilters] = useState({ city: '', category: '', language: '', search: '', sort: 'latest' })

  useEffect(() => {
    api.get('/movies', { params: filters }).then((res) => setMovies(res.data)).catch(() => setMovies([]))
  }, [filters.city, filters.category, filters.language, filters.search, filters.sort])

  return (
    <div className="container py-4">
      <h3>Now Showing</h3>
      <div className="row g-2 mb-3">
        <div className="col-md-2"><input placeholder="Search" className="form-control" onChange={(e) => setFilters({ ...filters, search: e.target.value })} /></div>
        <div className="col-md-2"><input placeholder="City" className="form-control" onChange={(e) => setFilters({ ...filters, city: e.target.value })} /></div>
        <div className="col-md-2"><input placeholder="Category" className="form-control" onChange={(e) => setFilters({ ...filters, category: e.target.value })} /></div>
        <div className="col-md-2"><input placeholder="Language" className="form-control" onChange={(e) => setFilters({ ...filters, language: e.target.value })} /></div>
        <div className="col-md-2">
          <select className="form-select" onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
            <option value="latest">Latest</option>
            <option value="popularity">Popularity</option>
          </select>
        </div>
      </div>
      <div className="row g-3">
        {movies.map((movie) => (
          <div className="col-md-4" key={movie.id}>
            <div className="card h-100">
              {movie.poster_url ? (
                <img
                  src={movie.poster_url}
                  alt={movie.title}
                  className="card-img-top"
                  style={{ height: 320, objectFit: 'cover' }}
                />
              ) : null}
              <div className="card-body">
                <h5>{movie.title}</h5>
                <p className="text-muted">{movie.category} | {movie.language} | {movie.city}</p>
                <p>{movie.description}</p>
                <Link className="btn btn-sm btn-primary" to={`/movie/${movie.id}`}>View Shows</Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function MovieDetailsPage({ movieId }) {
  const [movie, setMovie] = useState(null)
  const [shows, setShows] = useState([])

  useEffect(() => {
    api.get(`/movies/${movieId}`).then((res) => setMovie(res.data)).catch(() => setMovie(null))
    api.get('/shows', { params: { movie_id: movieId } }).then((res) => setShows(res.data)).catch(() => setShows([]))
  }, [movieId])

  if (!movie) return <div className="container py-4">Movie not found.</div>

  return (
    <div className="container py-4">
      <div className="row g-2 mb-4">
        {movie.poster_url && (
          <div className="col-md-3">
            <img
              src={movie.poster_url}
              alt={`${movie.title} poster`}
              className="img-fluid rounded shadow-sm w-100"
              style={{ height: '320px', objectFit: 'cover' }}
            />
          </div>
        )}
        {movie.images && movie.images.map((imgUrl, index) => (
          <div className="col-md-3" key={index}>
            <img
              src={imgUrl}
              alt={`${movie.title} gallery ${index + 1}`}
              className="img-fluid rounded shadow-sm w-100"
              style={{ height: '320px', objectFit: 'cover' }}
            />
          </div>
        ))}
      </div>
      <h3>{movie.title}</h3>
      <p>{movie.description}</p>
      {movie.trailer_url ? (
        <div className="mt-4 mb-4">
          <h5>Trailer</h5>
          <div className="ratio ratio-16x9">
            <iframe
              src={getEmbedTrailerUrl(movie.trailer_url)}
              title={`${movie.title} trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      ) : null}
      <h5>Show Timings</h5>
      <div className="d-flex gap-2 flex-wrap">
        {shows.map((show) => (
          <Link key={show.id} className="btn btn-outline-primary" to={`/book/${show.id}`}>
            {new Date(show.start_time).toLocaleString()}
          </Link>
        ))}
      </div>
    </div>
  )
}

function BookingPage({ showId }) {
  const navigate = useNavigate()
  const [booked, setBooked] = useState([])
  const [selected, setSelected] = useState([])
  const [message, setMessage] = useState('')
  const [totalSeats, setTotalSeats] = useState(0)
  const [columns, setColumns] = useState(10)
  const [layout, setLayout] = useState([])

  useEffect(() => {
    api
      .get(`/shows/${showId}/seats`)
      .then((res) => {
        setBooked(res.data.booked_seats)
        setTotalSeats(res.data.total_seats)
        setColumns(res.data.columns || 10)
        setLayout(res.data.layout || [])
      })
      .catch(() => {
        setBooked([])
        setTotalSeats(0)
        setLayout([])
      })
  }, [showId])

  const bookedSet = useMemo(() => new Set(booked), [booked])
  const seatRows = useMemo(() => {
    if (layout.length) return layout
    return buildSeatRows(totalSeats, columns)
  }, [layout, totalSeats, columns])

  function toggleSeat(seat) {
    if (!seat || bookedSet.has(seat)) return
    setSelected((prev) => (prev.includes(seat) ? prev.filter((s) => s !== seat) : [...prev, seat]))
  }

  async function bookNow() {
    if (!selected.length) return
    try {
      await api.post('/bookings', { show_id: Number(showId), seats: selected }, { headers: authHeaders() })
      setMessage('Booking confirmed. QR ticket generated.')
      setTimeout(() => navigate('/history'), 900)
    } catch (err) {
      setMessage(err?.response?.data?.detail || 'Booking failed')
    }
  }

  return (
    <div className="container py-4">
      <h4>Select Seats</h4>
      <div className="mb-3">
        <div className="d-flex flex-wrap gap-3 align-items-center">
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-success" style={{ width: 16, height: 16 }} /> Selected
          </div>
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-secondary" style={{ width: 16, height: 16 }} /> Booked
          </div>
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-light border" style={{ width: 16, height: 16 }} /> Available
          </div>
        </div>
        <div className="text-muted mt-2">
          {selected.length} selected • {booked.length} booked • {totalSeats} total seats
        </div>
      </div>

      <div className="card p-3 mb-3">
        {seatRows.length ? (
          seatRows.map((row, rowIndex) => (
            <div key={rowIndex} className="d-flex align-items-center mb-2">
              <div className="me-3 text-muted" style={{ width: 24, minWidth: 24 }}>
                {String.fromCharCode(65 + rowIndex)}
              </div>
              <div className="d-flex flex-wrap gap-2">
                {row.map((seat, colIndex) => (
                  <button
                    key={`${rowIndex}-${colIndex}-${seat}`}
                    type="button"
                    className={`btn btn-sm ${
                      !seat ? 'btn-outline-secondary disabled' : bookedSet.has(seat) ? 'btn-secondary' : selected.includes(seat) ? 'btn-success' : 'btn-outline-dark'
                    }`}
                    onClick={() => toggleSeat(seat)}
                    disabled={!seat || bookedSet.has(seat)}
                    style={{ minWidth: 52 }}
                  >
                    {seat || ' '}
                  </button>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="text-muted">Loading seat layout…</div>
        )}
      </div>

      <button className="btn btn-primary" onClick={bookNow} disabled={!selected.length}>
        Book Selected Seats
      </button>
      {message && <div className="alert alert-info mt-3">{message}</div>}
    </div>
  )
}

function BookingHistoryPage() {
  const [bookings, setBookings] = useState([])
  useEffect(() => {
    api.get('/bookings', { headers: authHeaders() }).then((res) => setBookings(res.data)).catch(() => setBookings([]))
  }, [])
  return (
    <div className="container py-4">
      <h4>My Bookings</h4>
      <div className="list-group">
        {bookings.map((b) => (
          <div key={b.id} className="list-group-item d-flex justify-content-between align-items-center py-3">
            <div>
              <h5 className="mb-2">Show #{b.show_id}</h5>
              <p className="mb-1"><strong>Seats:</strong> {b.selected_seats.join(', ')}</p>
              <p className="mb-1"><strong>Amount:</strong> Rs {b.total_price}</p>
              <p className="mb-0">
                <strong>Status:</strong> <span className={`badge ${b.status === 'confirmed' ? 'bg-success' : 'bg-secondary'}`}>{b.status}</span>
              </p>
            </div>
            {b.qr_code_data && (
              <div className="text-center">
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(b.qr_code_data)}`} 
                  alt="Ticket QR Code" 
                  className="img-thumbnail" 
                />
                <div className="small text-muted mt-2" style={{ maxWidth: 120, wordWrap: 'break-word' }}>
                  {b.qr_code_data}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function AdminPage() {
  const [stats, setStats] = useState(null)
  const [bookings, setBookings] = useState([])
  const [theaters, setTheaters] = useState([])
  const [screens, setScreens] = useState([])
  const [form, setForm] = useState({
    title: '',
    description: '',
    language: '',
    duration: '02:00:00',
    category: '',
    city: '',
    poster_url: '',
    trailer_url: '',
  })
  const [theaterForm, setTheaterForm] = useState({ name: '', city: '', address: '' })
  const [screenForm, setScreenForm] = useState({ theater_id: '', name: '', rows: 5, columns: 10 })
  const [screenLayout, setScreenLayout] = useState(buildSeatLayout(5, 10))
  const [screenMessage, setScreenMessage] = useState('')

  useEffect(() => {
    api.get('/admin/stats', { headers: authHeaders() }).then((res) => setStats(res.data)).catch(() => setStats(null))
    api.get('/admin/bookings', { headers: authHeaders() }).then((res) => setBookings(res.data)).catch(() => setBookings([]))
    api.get('/admin/theaters', { headers: authHeaders() }).then((res) => setTheaters(res.data)).catch(() => setTheaters([]))
    api.get('/admin/screens', { headers: authHeaders() }).then((res) => setScreens(res.data)).catch(() => setScreens([]))
  }, [])

  async function addMovie(e) {
    e.preventDefault()
    await api.post('/movies', form, { headers: authHeaders() })
    setForm({
      title: '',
      description: '',
      language: '',
      duration: '02:00:00',
      category: '',
      city: '',
      poster_url: '',
      trailer_url: '',
    })
    alert('Movie created')
  }

  function updateLayout(rows, columns) {
    const rowCount = Math.max(1, Math.min(12, Number(rows)))
    const columnCount = Math.max(1, Math.min(12, Number(columns)))
    setScreenForm((prev) => ({ ...prev, rows: rowCount, columns: columnCount }))
    setScreenLayout(buildSeatLayout(rowCount, columnCount))
  }

  function toggleLayoutCell(rowIndex, colIndex) {
    setScreenLayout((current) =>
      current.map((row, rIndex) =>
        row.map((seat, cIndex) => {
          if (rIndex !== rowIndex || cIndex !== colIndex) return seat
          return seat ? '' : `S${rowIndex * screenForm.columns + cIndex + 1}`
        }),
      ),
    )
  }

  async function addTheater(e) {
    e.preventDefault()
    await api.post('/admin/theaters', theaterForm, { headers: authHeaders() })
    setTheaterForm({ name: '', city: '', address: '' })
    const res = await api.get('/admin/theaters', { headers: authHeaders() })
    setTheaters(res.data)
    setScreenMessage('Theater added successfully.')
  }

  async function addScreen(e) {
    e.preventDefault()
    if (!screenForm.theater_id) {
      setScreenMessage('Please select a theater.')
      return
    }
    const totalSeats = screenLayout.flat().filter((seat) => seat).length
    const payload = {
      theater_id: Number(screenForm.theater_id),
      name: screenForm.name,
      total_seats: totalSeats,
      layout: screenLayout,
    }
    await api.post('/admin/screens', payload, { headers: authHeaders() })
    setScreenForm((prev) => ({ ...prev, name: '' }))
    const res = await api.get('/admin/screens', { headers: authHeaders() })
    setScreens(res.data)
    setScreenMessage('Screen created with custom seat layout.')
  }

  return (
    <div className="container py-4">
      <h4>Admin Dashboard</h4>
      {stats && (
        <div className="row g-2 mb-4">
          <div className="col-md-2"><div className="card p-2">Movies: {stats.total_movies}</div></div>
          <div className="col-md-2"><div className="card p-2">Shows: {stats.total_shows}</div></div>
          <div className="col-md-2"><div className="card p-2">Users: {stats.total_users}</div></div>
          <div className="col-md-3"><div className="card p-2">Bookings: {stats.total_bookings}</div></div>
          <div className="col-md-3"><div className="card p-2">Revenue: Rs {stats.total_revenue}</div></div>
        </div>
      )}
      <form className="card p-3 mb-3" onSubmit={addMovie}>
        <h6>Add Movie</h6>
        <input className="form-control mb-2" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <textarea className="form-control mb-2" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        <div className="row g-2 mb-2">
          <div className="col"><input className="form-control" placeholder="Language" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} required /></div>
          <div className="col"><input className="form-control" placeholder="Duration (HH:MM:SS)" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} required /></div>
          <div className="col"><input className="form-control" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required /></div>
          <div className="col"><input className="form-control" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required /></div>
        </div>
        <input className="form-control mb-2" placeholder="Poster URL" value={form.poster_url} onChange={(e) => setForm({ ...form, poster_url: e.target.value })} />
        <input className="form-control mb-2" placeholder="Trailer URL (YouTube or direct video)" value={form.trailer_url} onChange={(e) => setForm({ ...form, trailer_url: e.target.value })} />
        <button className="btn btn-primary">Save Movie</button>
      </form>

      <form className="card p-3 mb-3" onSubmit={addTheater}>
        <h6>Add Theater</h6>
        <div className="row g-2">
          <div className="col-md-4"><input className="form-control" placeholder="Name" value={theaterForm.name} onChange={(e) => setTheaterForm({ ...theaterForm, name: e.target.value })} required /></div>
          <div className="col-md-4"><input className="form-control" placeholder="City" value={theaterForm.city} onChange={(e) => setTheaterForm({ ...theaterForm, city: e.target.value })} required /></div>
          <div className="col-md-4"><input className="form-control" placeholder="Address" value={theaterForm.address} onChange={(e) => setTheaterForm({ ...theaterForm, address: e.target.value })} required /></div>
        </div>
        <button className="btn btn-secondary mt-3">Create Theater</button>
      </form>

      <form className="card p-3 mb-3" onSubmit={addScreen}>
        <h6>Add Screen with Layout</h6>
        <div className="row g-2 mb-2">
          <div className="col-md-4">
            <select className="form-select" value={screenForm.theater_id} onChange={(e) => setScreenForm({ ...screenForm, theater_id: e.target.value })} required>
              <option value="">Select Theater</option>
              {theaters.map((theater) => (
                <option key={theater.id} value={theater.id}>{theater.name} ({theater.city})</option>
              ))}
            </select>
          </div>
          <div className="col-md-4"><input className="form-control" placeholder="Screen Name" value={screenForm.name} onChange={(e) => setScreenForm({ ...screenForm, name: e.target.value })} required /></div>
          <div className="col-md-2"><input type="number" min="1" max="12" className="form-control" placeholder="Rows" value={screenForm.rows} onChange={(e) => updateLayout(e.target.value, screenForm.columns)} required /></div>
          <div className="col-md-2"><input type="number" min="1" max="12" className="form-control" placeholder="Cols" value={screenForm.columns} onChange={(e) => updateLayout(screenForm.rows, e.target.value)} required /></div>
        </div>
        <div className="mb-3">
          <div className="text-muted mb-2">Click any seat to toggle an aisle/empty space.</div>
          <div className="d-inline-block p-2 bg-light border rounded">
            {screenLayout.map((row, rowIndex) => (
              <div key={rowIndex} className="d-flex gap-1 mb-1">
                {row.map((seat, colIndex) => (
                  <button
                    type="button"
                    key={`${rowIndex}-${colIndex}`}
                    className={`btn btn-sm ${seat ? 'btn-outline-primary' : 'btn-outline-secondary'}`}
                    onClick={() => toggleLayoutCell(rowIndex, colIndex)}
                    style={{ minWidth: 44, minHeight: 34 }}
                  >
                    {seat || '—'}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
        <button className="btn btn-secondary">Create Screen</button>
        {screenMessage && <div className="alert alert-info mt-3">{screenMessage}</div>}
      </form>

      <h6>Saved Screens</h6>
      <div className="list-group mb-3">
        {screens.map((screen) => (
          <div key={screen.id} className="list-group-item">
            <strong>{screen.name}</strong> • Theater {screen.theater_id} • Seats {screen.total_seats}
          </div>
        ))}
      </div>

      <h6>All Bookings</h6>
      <div className="list-group">
        {bookings.map((b) => (
          <div key={b.id} className="list-group-item">
            User #{b.user_id} | Show #{b.show_id} | Seats {b.selected_seats.join(', ')} | Rs {b.total_price}
          </div>
        ))}
      </div>
    </div>
  )
}

function RequireAuth({ children, role }) {
  const auth = getAuth()
  if (!auth.token) return <Navigate to="/login" />
  if (role && auth.role !== role) return <Navigate to="/" />
  return children
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<MoviesPage />} />
        <Route path="/movie/:movieId" element={<MovieIdWrapper />} />
        <Route path="/book/:showId" element={<RequireAuth><BookIdWrapper /></RequireAuth>} />
        <Route path="/history" element={<RequireAuth><BookingHistoryPage /></RequireAuth>} />
        <Route path="/admin" element={<RequireAuth role="admin"><AdminPage /></RequireAuth>} />
      </Routes>
    </>
  )
}

function MovieIdWrapper() {
  const { movieId } = useParams()
  return <MovieDetailsPage movieId={movieId} />
}

function BookIdWrapper() {
  const { showId } = useParams()
  return <BookingPage showId={showId} />
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
