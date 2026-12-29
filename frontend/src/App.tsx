import { Suspense, lazy, useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider, Toasts } from './contexts/ToastContext';
import Header from './components/Header';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import Home from './pages/Home';
import RestaurantPage from './pages/Restaurant';
import CartPage from './pages/Cart';
import Orders from './pages/Orders';
import OrderTrack from './pages/OrderTrack';
import Login from './pages/Login';
import Register from './pages/Register';
import RecoverPassword from './pages/RecoverPassword';
import Profile from './pages/Profile';
import Favorites from './pages/Favorites';
import Store from './pages/Store';
import Driver from './pages/Driver';
// Admin é carregado sob demanda (puxa xlsx/jspdf, pesados)
const Admin = lazy(() => import('./pages/Admin'));
import Institutional from './pages/Institutional';
import Pricing from './pages/Pricing';
import Features from './pages/Features';
import Contact from './pages/Contact';
import Demo from './pages/Demo';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center">
      <p className="text-7xl">🍔</p>
      <h1 className="mt-4 text-4xl font-black">Página não encontrada</h1>
      <p className="mt-2 text-neutral-500">Essa página não existe ou foi removida. Que tal pedir algo gostoso?</p>
      <Link to="/" className="btn-primary mt-6 inline-block">Voltar para a home</Link>
    </main>
  );
}

export default function App() {
  const [cartOpen, setCartOpen] = useState(false);
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <div className="flex min-h-screen flex-col">
                <Header />
                <div className="flex-1">
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/restaurante/:id" element={<RestaurantPage />} />
                    <Route path="/sacola" element={<CartPage />} />
                    <Route path="/pedidos" element={<Orders />} />
                    <Route path="/pedido/:id" element={<OrderTrack />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/cadastro" element={<Register />} />
                    <Route path="/recuperar-senha" element={<RecoverPassword />} />
                    <Route path="/perfil" element={<Profile />} />
                    <Route path="/favoritos" element={<Favorites />} />
                    <Route path="/loja" element={<Store />} />
                    <Route path="/entregador" element={<Driver />} />
                    <Route path="/admin" element={<Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-10"><div className="h-64 animate-pulse rounded-3xl bg-red-100 dark:bg-neutral-800" /></main>}><Admin /></Suspense>} />
                    <Route path="/institucional" element={<Institutional />} />
                    <Route path="/precos" element={<Pricing />} />
                    <Route path="/recursos" element={<Features />} />
                    <Route path="/contato" element={<Contact />} />
                    <Route path="/demo" element={<Demo />} />
                    <Route path="/privacidade" element={<Privacy />} />
                    <Route path="/termos" element={<Terms />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </div>
                <Footer />
              </div>
              <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
              <Toasts />
              {/* Atalho flutuante da sacola no mobile */}
              <button
                onClick={() => setCartOpen(true)}
                aria-label="Abrir sacola"
                className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-neutral-900 text-2xl text-white shadow-2xl md:hidden"
              >
                🛍️
              </button>
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
