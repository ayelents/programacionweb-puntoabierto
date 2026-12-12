import { Link, Route, Routes } from 'react-router-dom'
import { seleccionarCantidadFavoritos, useFavoritos } from './store/favoritos'
import ConsultaPage from './pages/ConsultaPage'
import DetallePage from './pages/DetallePage'
import NoEncontradaPage from './pages/NoEncontradaPage'

// Coordina la estructura general: encabezado, rutas y pie.
function App() {
  // Dato derivado: se calcula a partir de la lista de favoritos del store.
  const cantidadFavoritos = useFavoritos(seleccionarCantidadFavoritos)

  return (
    <>
      <a href="#contenido" className="saltar-contenido">
        Saltar al contenido principal
      </a>

      <header>
        <h1>
          <Link to="/" className="enlace-titulo">
            Pulso Abierto
          </Link>
        </h1>
        <p>Consulta de precios de criptomonedas</p>
        <p className="contador-favoritos">
          <span aria-hidden="true">★ </span>Favoritos guardados: {cantidadFavoritos}
        </p>
      </header>

      <main id="contenido" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<ConsultaPage />} />
          <Route path="/criptomonedas/:id" element={<DetallePage />} />
          <Route path="*" element={<NoEncontradaPage />} />
        </Routes>
      </main>

      <footer>
        <p>
          Fuente:{' '}
          <a href="https://www.coingecko.com/" target="_blank" rel="noreferrer">
            CoinGecko API
          </a>
        </p>
      </footer>
    </>
  )
}

export default App
