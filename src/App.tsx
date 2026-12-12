import Builder from "./pages/builder/Builder"
import Contact from "./pages/contact/Contact"

/** Two pages, so no router: the path picks one. staticwebapp.config.json sends every path to index.html. */
function App() {
  const path = window.location.pathname.replace(/\/+$/, "")
  return path === "/contact" ? <Contact /> : <Builder />
}

export default App
