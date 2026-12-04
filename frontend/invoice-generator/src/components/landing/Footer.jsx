import { Link, useNavigate } from "react-router-dom";
import CredoraLogo from "../ui/CredoraLogo";

const Footer = () => {
  const navigate = useNavigate();

  const goToHash = (hash) => {
    const id = (hash || "").replace(/^#/, "");
    if (!id) return;
    if (window.location.pathname === "/") {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      navigate("/");
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 200);
    }
  };

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <Link to="/" className="inline-block mb-3">
              <CredoraLogo size="md" lightText />
            </Link>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              Your business finances, intelligently managed. Unified invoicing, payments,
              expenses, reporting, and Credora Intelligence.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Product</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => goToHash("#features")}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Features
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToHash("#how-it-works")}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToHash("#ai-showcase")}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Credora Intelligence
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToHash("#faq")}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Company & Legal</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about" className="text-slate-400 hover:text-white transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-slate-400 hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-slate-400 hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-slate-400 hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-6 mt-10 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} Credora. MIT Licensed (originally derived from Finvoice AI
            by Harsimar Preet Singh Sahota).
          </p>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-slate-300">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-slate-300">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
