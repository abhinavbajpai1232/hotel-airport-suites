
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase, supabaseConfigured } from "./lib/supabase";
import type { Session } from "@supabase/supabase-js";

type Profile = {
  role: string;
};

type Counts = {
  reservations: number | null;
  enquiries: number | null;
  rooms: number | null;
  roomTypes: number | null;
};

const navigation = [
  { id: "overview", icon: "◫", label: "Overview" },
  { id: "reservations", icon: "▤", label: "Reservations" },
  { id: "rooms", icon: "▦", label: "Room inventory" },
  { id: "pricing", icon: "₹", label: "Pricing & rates" },
  { id: "guests", icon: "♙", label: "Guests" },
  { id: "enquiries", icon: "✉", label: "Enquiries" },
  { id: "reports", icon: "▥", label: "Reports" },
  { id: "settings", icon: "⚙", label: "Settings" }
];

const emptyCounts: Counts = {
  reservations: null,
  enquiries: null,
  rooms: null,
  roomTypes: null
};

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [counts, setCounts] = useState<Counts>(emptyCounts);
  const [countsLoading, setCountsLoading] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [notice, setNotice] = useState("");

  async function verifyUser(currentSession: Session | null) {
    setSession(currentSession);

    if (!currentSession) {
      setProfile(null);
      setCounts(emptyCounts);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", currentSession.user.id)
      .single();

    if (error || !data || !["admin", "manager", "receptionist"].includes(data.role)) {
      await supabase.auth.signOut();
      setProfile(null);
      setLoginError("This account does not have hotel staff access.");
      setLoading(false);
      return;
    }

    setProfile(data);
    setLoginError("");
    setLoading(false);
    await loadCounts();
  }

  async function loadCounts() {
    setCountsLoading(true);

    const tables = ["reservations", "enquiries", "rooms", "room_types"] as const;

    const results = await Promise.all(
      tables.map((table) =>
        supabase.from(table).select("*", { count: "exact", head: true })
      )
    );

    setCounts({
      reservations: results[0].error ? null : results[0].count,
      enquiries: results[1].error ? null : results[1].count,
      rooms: results[2].error ? null : results[2].count,
      roomTypes: results[3].error ? null : results[3].count
    });

    setCountsLoading(false);
  }

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) void verifyUser(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (mounted) {
          setSession(newSession);
          if (!newSession) {
            setProfile(null);
            setCounts(emptyCounts);
            setLoading(false);
          }
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError("");

    if (!supabaseConfigured) {
      setLoginError("Supabase environment variables have not been configured.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    if (error) {
      setLoginError(error.message);
      setLoading(false);
      return;
    }

    await verifyUser(data.session);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setActiveSection("overview");
  }

  const currentPage = navigation.find((item) => item.id === activeSection);

  if (loading) {
    return (
      <main className="loading-screen">
        <div className="brand-mark">A</div>
        <div className="loading-line" />
        <p>SECURE HOTEL MANAGEMENT</p>
      </main>
    );
  }

  if (!session || !profile) {
    return (
      <main className="login-screen">
        <section className="login-visual">
          <div className="login-visual-overlay" />
          <div className="login-brand">
            <div className="brand-mark">A</div>
            <span>HOTEL AIRPORT SUITES</span>
          </div>
          <div className="login-visual-copy">
            <span className="eyebrow">PROPERTY MANAGEMENT</span>
            <h1>Hospitality,<br />managed beautifully.</h1>
            <p>Your hotel's operations, reservations and performance in one place.</p>
          </div>
          <span className="login-copyright">LUCKNOW · UTTAR PRADESH</span>
        </section>

        <section className="login-panel">
          <div className="login-form-wrap">
            <div className="mobile-brand">
              <div className="brand-mark">A</div>
              <span>HOTEL AIRPORT SUITES</span>
            </div>
            <span className="eyebrow">ADMINISTRATION PORTAL</span>
            <h2>Welcome back.</h2>
            <p className="muted">Sign in to access your hotel dashboard.</p>

            <form onSubmit={handleLogin} className="login-form">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="owner@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />

              {loginError && <div className="error-message">{loginError}</div>}

              <button className="primary-button login-button" type="submit" disabled={loading}>
                {loading ? "Signing in..." : "Sign in to dashboard"}
                <span>→</span>
              </button>
            </form>

            <p className="login-security">Protected access · Authorized hotel staff only</p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">A</div>
          <div>
            <strong>HOTEL AIRPORT SUITES</strong>
            <span>MANAGEMENT SYSTEM</span>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeSection === item.id ? "active" : ""}`}
              onClick={() => {
                setActiveSection(item.id);
                setNotice("");
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
              {item.id === "overview" && <span className="active-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="property-status">
            <span className="status-dot" />
            <div>
              <strong>Management portal</strong>
              <span>Connected to Supabase</span>
            </div>
          </div>
          <button className="logout-button" onClick={handleLogout}>
            <span>↗</span> Sign out
          </button>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span><b>/</b><strong>{currentPage?.label}</strong>
          </div>
          <div className="topbar-right">
            <span className="live-indicator"><i /> SYSTEM ONLINE</span>
            <div className="user-avatar">{session.user.email?.[0]?.toUpperCase() ?? "A"}</div>
            <div className="user-meta">
              <strong>{session.user.email}</strong>
              <span>{profile.role.toUpperCase()}</span>
            </div>
          </div>
        </header>

        <div className="page-content">
          {activeSection === "overview" ? (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">PROPERTY OVERVIEW</span>
                  <h1>Dashboard</h1>
                  <p>Monitor your hotel's operations from one central workspace.</p>
                </div>
                <button className="refresh-button" onClick={loadCounts}>
                  ↻ <span>Refresh data</span>
                </button>
              </div>

              <div className="welcome-strip">
                <div>
                  <span>HOTEL AIRPORT SUITES</span>
                  <h2>Your operations, all in one place.</h2>
                  <p>Live figures are retrieved from your secured hotel database.</p>
                </div>
                <div className="welcome-decoration">A</div>
              </div>

              <div className="section-heading">
                <div>
                  <h3>Property snapshot</h3>
                  <p>Current records in your database</p>
                </div>
                <span className="data-tag"><i /> LIVE DATABASE</span>
              </div>

              <div className="stats-grid">
                <StatCard
                  label="Total reservations"
                  value={counts.reservations}
                  icon="▤"
                  description="All reservation records"
                  loading={countsLoading}
                />
                <StatCard
                  label="Guest enquiries"
                  value={counts.enquiries}
                  icon="✉"
                  description="All enquiry records"
                  loading={countsLoading}
                />
                <StatCard
                  label="Physical rooms"
                  value={counts.rooms}
                  icon="▦"
                  description="Rooms registered"
                  loading={countsLoading}
                />
                <StatCard
                  label="Room categories"
                  value={counts.roomTypes}
                  icon="⌂"
                  description="Configured room types"
                  loading={countsLoading}
                />
              </div>

              <div className="dashboard-lower">
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Management modules</h3>
                      <p>Access the main hotel operations</p>
                    </div>
                  </div>
                  <div className="module-list">
                    {navigation.slice(1).map((item) => (
                      <button
                        key={item.id}
                        className="module-row"
                        onClick={() => setActiveSection(item.id)}
                      >
                        <span className="module-icon">{item.icon}</span>
                        <span>{item.label}</span>
                        <b>→</b>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="panel system-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>System status</h3>
                      <p>Backend connection overview</p>
                    </div>
                  </div>
                  <div className="system-row">
                    <span>Supabase connection</span><b className="system-ok">CONNECTED</b>
                  </div>
                  <div className="system-row">
                    <span>Authenticated session</span><b className="system-ok">ACTIVE</b>
                  </div>
                  <div className="system-row">
                    <span>Access role</span><b>{profile.role.toUpperCase()}</b>
                  </div>
                  <div className="system-row">
                    <span>Payment processing</span><b className="system-pending">NOT ENABLED</b>
                  </div>
                  <div className="system-note">
                    Online payments remain disabled until the hotel owner configures a payment provider.
                  </div>
                </section>
              </div>
            </>
          ) : (
            <div className="module-placeholder">
              <span className="eyebrow">HOTEL MANAGEMENT</span>
              <h1>{currentPage?.label}</h1>
              <p>This module is in the implementation queue. Your authentication and protected dashboard are active.</p>
              <div className="placeholder-card">
                <span className="placeholder-icon">{currentPage?.icon}</span>
                <div>
                  <strong>{currentPage?.label} module</strong>
                  <p>Next development stage: connect this module to its database operations and management interface.</p>
                </div>
              </div>
              <button className="primary-button" onClick={() => setActiveSection("overview")}>
                Return to overview <span>→</span>
              </button>
            </div>
          )}

          {notice && <p className="notice-message">{notice}</p>}
          <footer className="page-footer">
            <span>HOTEL AIRPORT SUITES · MANAGEMENT</span>
            <span>SECURE PROPERTY WORKSPACE</span>
          </footer>
        </div>
      </section>
    </main>
  );
}

function StatCard({
  label,
  value,
  icon,
  description,
  loading
}: {
  label: string;
  value: number | null;
  icon: string;
  description: string;
  loading: boolean;
}) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <strong className="stat-value">
        {loading ? "…" : value === null ? "—" : value}
      </strong>
      <span className="stat-description">{description}</span>
    </article>
  );
}
