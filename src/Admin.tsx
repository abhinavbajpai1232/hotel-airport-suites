
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "./lib/supabase";
import "./admin.css";

type Enquiry = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  subject: string | null;
  message: string;
  status: string;
  created_at: string;
};

type StaffRole = "admin" | "manager" | "receptionist";

const ALLOWED_ROLES: StaffRole[] = ["admin", "manager", "receptionist"];

const STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
  { value: "spam", label: "Spam" },
];

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  in_progress: "In progress",
  resolved: "Resolved",
  spam: "Spam",
};

function Admin() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadStaffData = useCallback(async (currentUser: User) => {
    setLoading(true);
    setError("");
    setNotice("");

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", currentUser.id)
      .single();

    if (profileError || !profile || !ALLOWED_ROLES.includes(profile.role)) {
      setRole(null);
      setEnquiries([]);
      setError(
        profileError
          ? "Could not verify your staff account. Check the profiles table and its access policy."
          : "This account does not have hotel staff access."
      );
      setLoading(false);
      return;
    }

    setRole(profile.role as StaffRole);

    const { data, error: enquiryError } = await supabase
      .from("enquiries")
      .select("id, full_name, phone, email, subject, message, status, created_at")
      .order("created_at", { ascending: false });

    if (enquiryError) {
      setError(
        `Your staff account was verified, but enquiries could not be loaded: ${enquiryError.message}`
      );
      setEnquiries([]);
    } else {
      setEnquiries((data || []) as Enquiry[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;

    async function initialise() {
      if (!supabaseConfigured) {
        setError("Supabase is not configured. Check the Vercel environment variables.");
        setLoading(false);
        return;
      }

      const { data, error: sessionError } = await supabase.auth.getSession();

      if (!active) return;

      if (sessionError) {
        setError(sessionError.message);
        setLoading(false);
        return;
      }

      const currentUser = data.session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await loadStaffData(currentUser);
      } else {
        setLoading(false);
      }
    }

    void initialise();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      const currentUser = session?.user ?? null;
      setUser(currentUser);
      setRole(null);
      setEnquiries([]);
      setError("");
      setNotice("");

      if (currentUser) {
        window.setTimeout(() => {
          if (active) void loadStaffData(currentUser);
        }, 0);
      } else {
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadStaffData]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginLoading(true);
    setError("");
    setNotice("");

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoginLoading(false);

    if (loginError) {
      setError(loginError.message);
    } else {
      setPassword("");
      setNotice("Sign-in successful. Verifying staff permissions...");
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setUser(null);
    setRole(null);
    setEnquiries([]);
    setNotice("");
    setError("");
  }

  async function updateStatus(id: string, nextStatus: string) {
    if (!STATUS_OPTIONS.some((option) => option.value === nextStatus)) {
      setError("Invalid enquiry status.");
      return;
    }

    setUpdatingId(id);
    setError("");
    setNotice("");

    const { data, error: updateError } = await supabase
      .from("enquiries")
      .update({ status: nextStatus })
      .eq("id", id)
      .select("id, status")
      .maybeSingle();

    if (updateError) {
      setError(`Could not update enquiry: ${updateError.message}`);
    } else if (!data) {
      setError(
        "No enquiry was updated. Check that your staff account has UPDATE permission through the enquiries RLS policy."
      );
    } else {
      setEnquiries((current) =>
        current.map((item) =>
          item.id === id ? { ...item, status: data.status } : item
        )
      );
      setNotice(`Enquiry marked as ${STATUS_LABELS[data.status] || data.status}.`);
    }

    setUpdatingId(null);
  }

  const filteredEnquiries = useMemo(() => {
    const term = search.trim().toLowerCase();

    return enquiries.filter((item) => {
      const matchesStatus = filter === "all" || item.status === filter;

      const matchesSearch =
        !term ||
        item.full_name.toLowerCase().includes(term) ||
        item.phone.toLowerCase().includes(term) ||
        (item.email || "").toLowerCase().includes(term) ||
        (item.subject || "").toLowerCase().includes(term);

      return matchesStatus && matchesSearch;
    });
  }, [enquiries, filter, search]);

  const counts = useMemo(
    () => ({
      total: enquiries.length,
      new: enquiries.filter((item) => item.status === "new").length,
      inProgress: enquiries.filter((item) => item.status === "in_progress").length,
      resolved: enquiries.filter((item) => item.status === "resolved").length,
      spam: enquiries.filter((item) => item.status === "spam").length,
    }),
    [enquiries]
  );

  if (loading) {
    return (
      <main className="admin-loading">
        <div className="admin-loader" />
        <p>SECURELY LOADING HOTEL DASHBOARD</p>
      </main>
    );
  }

  if (!user || !role) {
    return (
      <main className="admin-login-page">
        <a className="admin-back-link" href="/">
          ← BACK TO HOTEL WEBSITE
        </a>

        <section className="admin-login-card">
          <div className="admin-monogram">A</div>
          <span className="admin-kicker">HOTEL AIRPORT SUITES · LUCKNOW</span>
          <h1>Staff <i>access.</i></h1>
          <p className="admin-login-description">
            Sign in with an authorised hotel staff account to manage enquiries.
          </p>

          <form onSubmit={handleLogin}>
            <label>
              EMAIL ADDRESS
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Staff email address"
                required
              />
            </label>

            <label>
              PASSWORD
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                required
              />
            </label>

            {error && <div className="admin-alert admin-alert-error">{error}</div>}
            {notice && <div className="admin-alert admin-alert-success">{notice}</div>}

            <button className="admin-primary-button" type="submit" disabled={loginLoading}>
              {loginLoading ? "VERIFYING..." : "SIGN IN TO DASHBOARD"} <span>↗</span>
            </button>
          </form>

          <p className="admin-security-note">
            Protected staff area. Access is checked against your hotel profile.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-sidebar-brand" href="/">
          <span className="admin-sidebar-mark">A</span>
          <span>
            HOTEL AIRPORT SUITES
            <small>MANAGEMENT PORTAL</small>
          </span>
        </a>

        <div className="admin-sidebar-label">WORKSPACE</div>
        <a className="admin-side-link active" href="/admin">
          <span>▦</span> Overview
        </a>
        <a className="admin-side-link" href="#enquiries">
          <span>▤</span> Enquiries
          <b>{counts.new}</b>
        </a>

        <div className="admin-sidebar-label admin-sidebar-label-lower">PROPERTY</div>
        <a className="admin-side-link" href="/">
          <span>↗</span> View website
        </a>

        <div className="admin-sidebar-bottom">
          <span className="admin-user-avatar">
            {(user.email || "S").charAt(0).toUpperCase()}
          </span>
          <div className="admin-user-info">
            <strong>{user.email}</strong>
            <small>{role.toUpperCase()}</small>
          </div>
          <button type="button" onClick={handleLogout} title="Sign out">
            ↪
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-kicker">HOTEL OPERATIONS</span>
            <h1>Overview</h1>
          </div>
          <div className="admin-topbar-right">
            <span className="admin-live-indicator">SYSTEM CONNECTED</span>
            <button
              type="button"
              className="admin-refresh-button"
              onClick={() => void loadStaffData(user)}
            >
              ↻ REFRESH
            </button>
          </div>
        </header>

        {error && <div className="admin-alert admin-alert-error">{error}</div>}
        {notice && <div className="admin-alert admin-alert-success">{notice}</div>}

        <section className="admin-welcome">
          <div>
            <span className="admin-kicker">PROPERTY MANAGEMENT</span>
            <h2>Your hotel, <i>at a glance.</i></h2>
            <p>Monitor reservation enquiries and keep track of guest requests.</p>
          </div>
          <div className="admin-welcome-date">
            <span>WORKSPACE</span>
            <strong>HOTEL AIRPORT SUITES</strong>
          </div>
        </section>

        <section className="admin-stat-grid">
          <article className="admin-stat-card">
            <span>TOTAL ENQUIRIES</span>
            <strong>{counts.total}</strong>
            <small>All recorded requests</small>
          </article>
          <article className="admin-stat-card stat-new">
            <span>NEW REQUESTS</span>
            <strong>{counts.new}</strong>
            <small>Awaiting first response</small>
          </article>
          <article className="admin-stat-card stat-contacted">
            <span>IN PROGRESS</span>
            <strong>{counts.inProgress}</strong>
            <small>Being handled by staff</small>
          </article>
          <article className="admin-stat-card stat-confirmed">
            <span>RESOLVED</span>
            <strong>{counts.resolved}</strong>
            <small>Requests handled</small>
          </article>
        </section>

        <section className="admin-enquiries-section" id="enquiries">
          <div className="admin-section-heading">
            <div>
              <span className="admin-kicker">GUEST RELATIONS</span>
              <h2>Reservation enquiries</h2>
            </div>
            <span className="admin-record-count">
              {filteredEnquiries.length} RECORDS
            </span>
          </div>

          <div className="admin-toolbar">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, phone, email..."
              aria-label="Search enquiries"
            />

            <div className="admin-filters">
              {["all", "new", "in_progress", "resolved", "spam"].map((item) => (
                <button
                  type="button"
                  key={item}
                  className={filter === item ? "active" : ""}
                  onClick={() => setFilter(item)}
                >
                  {item === "all" ? "ALL" : STATUS_LABELS[item].toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>GUEST</th>
                  <th>CONTACT</th>
                  <th>REQUEST DETAILS</th>
                  <th>RECEIVED</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {filteredEnquiries.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong className="admin-guest-name">{item.full_name}</strong>
                      <small>{item.subject || "Reservation enquiry"}</small>
                    </td>
                    <td>
                      <a href={`tel:${item.phone}`}>{item.phone}</a>
                      {item.email && <small>{item.email}</small>}
                    </td>
                    <td>
                      <details className="admin-details">
                        <summary>VIEW REQUEST</summary>
                        <pre>{item.message}</pre>
                      </details>
                    </td>
                    <td>
                      <span className="admin-date">
                        {new Date(item.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      <small>
                        {new Date(item.created_at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </small>
                    </td>
                    <td>
                      <select
                        className={`admin-status-select status-${item.status}`}
                        value={item.status}
                        disabled={updatingId === item.id}
                        onChange={(event) =>
                          void updateStatus(item.id, event.target.value)
                        }
                        aria-label={`Update status for ${item.full_name}`}
                      >
                        {STATUS_OPTIONS.map((option) => (
                          <option value={option.value} key={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}

                {filteredEnquiries.length === 0 && (
                  <tr>
                    <td colSpan={5} className="admin-empty">
                      No enquiries match this view.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="admin-footer">
          <span>HOTEL AIRPORT SUITES · MANAGEMENT</span>
          <span>AUTHENTICATED SESSION · {role.toUpperCase()}</span>
        </footer>
      </section>
    </main>
  );
}

export default Admin;
