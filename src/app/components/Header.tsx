import { useEffect, useRef, useState } from 'react';
import { LogOut, Menu, ShoppingCart, User, ChevronDown } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from './ui/sheet';
import logoAtelierUrbanize from '../../assets/logo-atelier-urbanize.png';

// Listes partagées par la barre de navigation (grand écran) et le menu replié.
const LIENS_FOURNISSEUR = [
  { to: '/fournisseur', label: 'Accueil' },
  { to: '/fournisseur/leads', label: 'Devis' },
  { to: '/fournisseur/expedition', label: 'Expédition' },
  { to: '/fournisseur/paiement', label: 'Paiement' },
];
const LIENS_EXPERTISE = [
  { to: '/habillage-urbain', label: 'Urbaine' },
  { to: '/solutions-ombrage', label: 'Ombrage' },
];
const LIENS_SITE = [
  { to: '/configurateur', label: 'Configurateur' },
  { to: '/realisations', label: 'Réalisations' },
  { to: '/contact', label: 'Contact' },
];

/** Même seuil que les classes `lg:` ci-dessous. */
const GRAND_ECRAN = '(min-width: 1024px)';

const LIEN_BARRE = 'px-3 py-2 text-sm font-medium text-black hover:bg-slate-100 rounded-lg transition-colors';
const LIEN_MENU = 'flex items-center min-h-11 px-3 text-base font-medium text-black hover:bg-slate-100 rounded-lg transition-colors';

function IconePanier({ nombre }: { nombre: number }) {
  return (
    <>
      <ShoppingCart className="w-6 h-6" />
      {nombre > 0 && (
        <span className="absolute -top-2 -right-2 bg-black text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
          {nombre}
        </span>
      )}
    </>
  );
}

export function Header() {
  const { items, getTotalItems } = useCart();
  const { isLoggedIn, isBuyer, isSupplier, userLabel, openAuth, logout } = useAuth();
  // Tous les articles du panier (totems, massifs, panneaux, etc.)
  const cartItemsCount = getTotalItems();

  const [menuOuvert, setMenuOuvert] = useState(false);
  const { pathname } = useLocation();

  // Le menu replié se ferme quand la page change (bouton retour compris) ou
  // quand l'écran s'élargit jusqu'à la barre complète (tablette pivotée).
  useEffect(() => setMenuOuvert(false), [pathname]);
  useEffect(() => {
    const requete = window.matchMedia(GRAND_ECRAN);
    const suivre = () => {
      if (requete.matches) setMenuOuvert(false);
    };
    requete.addEventListener('change', suivre);
    return () => requete.removeEventListener('change', suivre);
  }, []);

  const headerRef = useRef<HTMLElement>(null);

  // La hauteur du header n'est pas garantie : un nom d'utilisateur long ou un
  // texte agrandi peut faire passer la nav à la ligne. On mesure donc sa vraie hauteur en continu et on la publie dans la variable
  // --header-height (définie par défaut dans src/styles/theme.css pour le
  // premier rendu serveur/avant hydratation) — seule source utilisée par les
  // pages (pt-[var(--header-height)]) et CartSidebar pour se positionner sous
  // le header sans jamais le deviner à un endroit différent.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const updateHeight = () => {
      document.documentElement.style.setProperty('--header-height', `${el.offsetHeight}px`);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <header ref={headerRef} className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b-2 border-slate-200 z-50 shadow-sm overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 min-w-0">
        <div className="flex items-center justify-between gap-3 min-w-0">
          <Link to={isSupplier ? '/fournisseur' : '/'} className="flex items-center shrink-0">
            <img src={logoAtelierUrbanize} alt="Atelier Urbanize" className="h-[54px] w-auto max-w-[160px] object-contain" />
          </Link>

          <nav className="hidden lg:flex items-center gap-1 sm:gap-4 flex-wrap justify-end min-w-0">
            {isLoggedIn && isSupplier ? (
              <>
                {LIENS_FOURNISSEUR.map(({ to, label }) => (
                  <Link key={to} to={to} className={LIEN_BARRE}>
                    {label}
                  </Link>
                ))}
              </>
            ) : null}

            {!isSupplier ? (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-black hover:bg-slate-100 rounded-lg transition-colors outline-none">
                    Expertise
                    <ChevronDown className="w-4 h-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {LIENS_EXPERTISE.map(({ to, label }) => (
                      <DropdownMenuItem key={to} asChild>
                        <Link to={to}>{label}</Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                {LIENS_SITE.map(({ to, label }) => (
                  <Link key={to} to={to} className={LIEN_BARRE}>
                    {label}
                  </Link>
                ))}
                <Link
                  to="/panier"
                  className="relative text-black hover:text-gray-700 font-medium transition-colors p-1"
                >
                  <IconePanier nombre={cartItemsCount} />
                </Link>
              </>
            ) : null}

            {isLoggedIn ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link
                  to={isSupplier ? '/fournisseur/leads' : '/compte/commandes'}
                  className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-black max-w-[180px] truncate hover:underline"
                  title="Devis"
                >
                  <User className="w-4 h-4 shrink-0" />
                  {userLabel}
                  {isBuyer ? (
                    <span className="text-xs text-slate-500 font-normal">(client)</span>
                  ) : isSupplier ? (
                    <span className="text-xs text-slate-500 font-normal">(partenaire)</span>
                  ) : null}
                </Link>
                <Link
                  to="/compte/parametres"
                  className="hidden sm:inline-flex px-2 py-2 text-xs font-medium text-gray-600 hover:text-black hover:bg-slate-100 rounded-lg"
                >
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-2 px-3 py-2 border-2 border-black text-black font-medium rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Déconnexion</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuth()}
                className="px-4 py-2 bg-black hover:bg-gray-800 text-white font-medium rounded-lg transition-colors shadow-md"
              >
                Connexion
              </button>
            )}
          </nav>

          <div className="flex lg:hidden items-center gap-1">
            {!isSupplier ? (
              <Link
                to="/panier"
                aria-label={`Panier (${cartItemsCount})`}
                className="flex items-center justify-center w-11 h-11 text-black"
              >
                <span className="relative">
                  <IconePanier nombre={cartItemsCount} />
                </span>
              </Link>
            ) : null}

            <Sheet open={menuOuvert} onOpenChange={setMenuOuvert}>
              <SheetTrigger
                aria-label="Ouvrir le menu"
                className="flex items-center justify-center w-11 h-11 text-black hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Menu className="w-6 h-6" />
              </SheetTrigger>
              <SheetContent
                aria-describedby={undefined}
                className="w-[85%] gap-0 bg-white overflow-y-auto [&>button]:top-3 [&>button]:right-3 [&>button]:p-3"
              >
                <SheetTitle className="px-7 pt-4 pb-3 text-base text-black">Menu</SheetTitle>

                <nav aria-label="Menu principal" className="flex flex-col px-4 py-2 border-t border-slate-200">
                  {isLoggedIn && isSupplier
                    ? LIENS_FOURNISSEUR.map(({ to, label }) => (
                        <SheetClose key={to} asChild>
                          <Link to={to} className={LIEN_MENU}>
                            {label}
                          </Link>
                        </SheetClose>
                      ))
                    : null}

                  {!isSupplier ? (
                    <>
                      <p className="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Expertise
                      </p>
                      {LIENS_EXPERTISE.map(({ to, label }) => (
                        <SheetClose key={to} asChild>
                          <Link to={to} className={`${LIEN_MENU} pl-6`}>
                            {label}
                          </Link>
                        </SheetClose>
                      ))}
                      {LIENS_SITE.map(({ to, label }) => (
                        <SheetClose key={to} asChild>
                          <Link to={to} className={LIEN_MENU}>
                            {label}
                          </Link>
                        </SheetClose>
                      ))}
                    </>
                  ) : null}
                </nav>

                <div className="flex flex-col gap-1 px-4 py-4 border-t border-slate-200">
                  {isLoggedIn ? (
                    <>
                      <SheetClose asChild>
                        <Link to={isSupplier ? '/fournisseur/leads' : '/compte/commandes'} className={`${LIEN_MENU} gap-2 py-2`}>
                          <User className="w-4 h-4 shrink-0" />
                          <span className="min-w-0 break-words">{userLabel}</span>
                          {isBuyer ? (
                            <span className="text-xs text-slate-500 font-normal">(client)</span>
                          ) : isSupplier ? (
                            <span className="text-xs text-slate-500 font-normal">(partenaire)</span>
                          ) : null}
                        </Link>
                      </SheetClose>
                      <SheetClose asChild>
                        <Link to="/compte/parametres" className={LIEN_MENU}>
                          Settings
                        </Link>
                      </SheetClose>
                      <SheetClose asChild>
                        <button
                          type="button"
                          onClick={logout}
                          className="inline-flex items-center justify-center gap-2 min-h-11 mt-2 border-2 border-black text-black font-medium rounded-lg hover:bg-slate-50 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Déconnexion
                        </button>
                      </SheetClose>
                    </>
                  ) : (
                    <SheetClose asChild>
                      <button
                        type="button"
                        onClick={() => openAuth()}
                        className="min-h-11 bg-black hover:bg-gray-800 text-white font-medium rounded-lg transition-colors shadow-md"
                      >
                        Connexion
                      </button>
                    </SheetClose>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
