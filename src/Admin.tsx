
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "./lib/supabase";
import "./admin.css";

type Tab =
  | "overview"
  | "enquiries"
  | "rooms"
  | "room-types"
  | "rates"
  | "reservations"
  | "guests"
  | "settings";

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

type RoomType = {
  id: string;
  name: string;
  description: string | null;
  max_guests: number;
  bed_configuration: string | null;
  amenities: string[] | null;
  image_paths: string[] | null;
  is_active: boolean;
};

type Room = {
  id: string;
  room_number: string;
  room_type_id: string;
  floor: string | null;
  operational_status: string;
  notes: string | null;
};

type RatePlan = {
  id: string;
  name: string;
  stay_type: string;
  duration_hours: number | null;
  amount: number;
  currency: string;
  tax_included: boolean;
  tax_percentage: number;
  valid_from: string | null;
  valid_until: string | null;
  status: string;
  owner_verified: boolean;
};

type Guest = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  created_at: string;
};

type Reservation = {
  id: string;
  booking_reference: string;
  guest_id: string;
  check_in: string;
  check_out: string;
  stay_type: string;
  guest_count: number;
  room_count: number;
  status: string;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  currency: string;
  payment_status: string;
  payment_method: string | null;
  special_requests: string | null;
  internal_notes: string | null;
  created_at: string;
};

type HotelSetting = {
  id: string;
  setting_key: string;
  setting_value: unknown;
  updated_at: string;
};

type StaffRole = "admin" | "manager" | "receptionist";

const STAFF_ROLES: StaffRole[] = [
  "admin",
  "manager",
  "receptionist",
];

const ENQUIRY_STATUSES = [
  "new",
  "in_progress",
  "resolved",
  "spam",
];

const RESERVATION_STATUSES = [
  "pending",
  "confirmed",
  "checked_in",
  "checked_out",
  "cancelled",
  "no_show",
];

const PAYMENT_STATUSES = [
  "unpaid",
  "pending",
  "paid",
  "refunded",
];

const ROOM_STATUSES = [
  "active",
  "maintenance",
  "inactive",
];

const RATE_STATUSES = [
  "draft",
  "active",
  "archived",
];

const NAVIGATION: { id: Tab; label: string; group: string }[] = [
  { id: "overview", label: "Overview", group: "WORKSPACE" },
  { id: "enquiries", label: "Enquiries", group: "WORKSPACE" },
  { id: "reservations", label: "Reservations", group: "WORKSPACE" },
  { id: "guests", label: "Guests", group: "WORKSPACE" },
  { id: "rooms", label: "Rooms", group: "PROPERTY" },
  { id: "room-types", label: "Room types", group: "PROPERTY" },
  { id: "rates", label: "Rate plans", group: "PROPERTY" },
  { id: "settings", label: "Settings", group: "PROPERTY" },
];

const currency = (amount: number, code = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: code || "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

function Admin() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [tab, setTab] = useState<Tab>("overview");

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [rates, setRates] = useState<RatePlan[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [settings, setSettings] = useState<HotelSetting[]>([]);

  const [loading, setLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [search, setSearch] = useState("");

  const [enquiryFilter, setEnquiryFilter] = useState("all");

  const [roomTypeName, setRoomTypeName] = useState("");
  const [roomTypeDescription, setRoomTypeDescription] = useState("");
  const [roomTypeCapacity, setRoomTypeCapacity] = useState("2");
  const [roomTypeBeds, setRoomTypeBeds] = useState("");
  const [roomTypeAmenities, setRoomTypeAmenities] = useState("");

  const [roomNumber, setRoomNumber] = useState("");
  const [roomTypeId, setRoomTypeId] = useState("");
  const [roomFloor, setRoomFloor] = useState("");

  const [rateName, setRateName] = useState("");
  const [rateStayType, setRateStayType] = useState("hourly");
  const [rateDuration, setRateDuration] = useState("3");
  const [rateAmount, setRateAmount] = useState("");
  const [rateTax, setRateTax] = useState("0");

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [bookingCheckIn, setBookingCheckIn] = useState("");
  const [bookingCheckOut, setBookingCheckOut] = useState("");
  const [bookingStayType, setBookingStayType] = useState("overnight");
  const [bookingGuests, setBookingGuests] = useState("2");
  const [bookingRooms, setBookingRooms] = useState("1");
  const [bookingAmount, setBookingAmount] = useState("");
  const [bookingRequests, setBookingRequests] = useState("");

  const [settingKey, setSettingKey] = useState("");
  const [settingValue, setSettingValue] = useState("{}");

  const loadAll = useCallback(async () => {
    const [
      enquiryResult,
      roomTypeResult,
      roomResult,
      rateResult,
      reservationResult,
      guestResult,
      settingResult,
    ] = await Promise.all([
      supabase.from("enquiries").select("*").order("created_at", { ascending: false }),
      supabase.from("room_types").select("*").order("name"),
      supabase.from("rooms").select("*").order("room_number"),
      supabase.from("rate_plans").select("*").order("created_at", { ascending: false }),
      supabase.from("reservations").select("*").order("created_at", { ascending: false }),
      supabase.from("guests").select("*").order("created_at", { ascending: false }),
      supabase.from("hotel_settings").select("*").order("setting_key"),
    ]);

    const results = [
      enquiryResult,
      roomTypeResult,
      roomResult,
      rateResult,
      reservationResult,
      guestResult,
      settingResult,
    ];

    const failed = results.find((result) => result.error);

    if (failed?.error) {
      throw new Error(failed.error.message);
    }

    setEnquiries((enquiryResult.data || []) as Enquiry[]);
    setRoomTypes((roomTypeResult.data || []) as RoomType[]);
    setRooms((roomResult.data || []) as Room[]);
    setRates((rateResult.data || []) as RatePlan[]);
    setReservations((reservationResult.data || []) as Reservation[]);
    setGuests((guestResult.data || []) as Guest[]);
    setSettings((settingResult.data || []) as HotelSetting[]);
  }, []);

  const verifyStaff = useCallback(
    async (currentUser: User) => {
      setLoading(true);
      setError("");
      setNotice("");

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .single();

      if (
        profileError ||
        !data ||
        !STAFF_ROLES.includes(data.role as StaffRole)
      ) {
        setRole(null);
        setError("This account does not have verified hotel staff access.");
        setLoading(false);
        return;
      }

      setRole(data.role as StaffRole);

      try {
        await loadAll();
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load hotel records."
        );
      }

      setLoading(false);
    },
    [loadAll]
  );

  useEffect(() => {
    let active = true;

    async function initialise() {
      if (!supabaseConfigured) {
        setError("Supabase is not configured. Check Vercel environment variables.");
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
        await verifyStaff(currentUser);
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

      if (currentUser) {
        window.setTimeout(() => {
          if (active) void verifyStaff(currentUser);
        }, 0);
      } else {
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [verifyStaff]);

  async function refresh() {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await loadAll();
      setNotice("Hotel records refreshed.");
    } catch (refreshError) {
      setError(
        refreshError instanceof Error
          ? refreshError.message
          : "Refresh failed."
      );
    }

    setSaving(false);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginLoading(true);
    setError("");

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoginLoading(false);

    if (loginError) {
      setError(loginError.message);
    } else {
      setPassword("");
      setNotice("Sign-in successful. Verifying staff access...");
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setRole(null);
    setTab("overview");
  }

  async function updateRecord(
    table: string,
    id: string,
    values: Record<string, unknown>,
    successMessage: string
  ) {
    setSaving(true);
    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from(table)
      .update(values)
      .eq("id", id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setNotice(successMessage);
      await loadAll();
    }

    setSaving(false);
  }

  async function addRoomType(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const { error: insertError } = await supabase.from("room_types").insert({
      name: roomTypeName.trim(),
      description: roomTypeDescription.trim() || null,
      max_guests: Number(roomTypeCapacity),
      bed_configuration: roomTypeBeds.trim() || null,
      amenities: roomTypeAmenities
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      image_paths: [],
      is_active: true,
    });

    if (insertError) {
      setError(insertError.message);
    } else {
      setRoomTypeName("");
      setRoomTypeDescription("");
      setRoomTypeCapacity("2");
      setRoomTypeBeds("");
      setRoomTypeAmenities("");
      setNotice("Room type created.");
      await loadAll();
    }

    setSaving(false);
  }

  async function addRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!roomTypeId) {
      setError("Select a room type first.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    const { error: insertError } = await supabase.from("rooms").insert({
      room_number: roomNumber.trim(),
      room_type_id: roomTypeId,
      floor: roomFloor.trim() || null,
      operational_status: "active",
      notes: null,
    });

    if (insertError) {
      setError(insertError.message);
    } else {
      setRoomNumber("");
      setRoomFloor("");
      setNotice("Room created.");
      await loadAll();
    }

    setSaving(false);
  }

  async function addRatePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(rateAmount);
    const tax = Number(rateTax);

    if (!Number.isFinite(amount) || amount < 0 || tax < 0 || tax > 100) {
      setError("Enter a valid amount and tax percentage.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    const { error: insertError } = await supabase.from("rate_plans").insert({
      name: rateName.trim(),
      stay_type: rateStayType,
      duration_hours: rateStayType === "hourly" ? Number(rateDuration) : null,
      amount,
      currency: "INR",
      tax_included: false,
      tax_percentage: tax,
      valid_from: null,
      valid_until: null,
      status: "draft",
      owner_verified: false,
    });

    if (insertError) {
      setError(insertError.message);
    } else {
      setRateName("");
      setRateAmount("");
      setRateTax("0");
      setNotice("Rate plan created as a draft. It is not published or owner-verified.");
      await loadAll();
    }

    setSaving(false);
  }

  async function addReservation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !guestName.trim() ||
      !guestPhone.trim() ||
      !bookingCheckIn ||
      !bookingCheckOut
    ) {
      setError("Complete the guest and date fields.");
      return;
    }

    if (new Date(bookingCheckOut) <= new Date(bookingCheckIn)) {
      setError("Check-out must be later than check-in.");
      return;
    }

    const amount = Number(bookingAmount || 0);

    if (!Number.isFinite(amount) || amount < 0) {
      setError("Enter a valid reservation amount.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    const { data: guest, error: guestError } = await supabase
      .from("guests")
      .insert({
        full_name: guestName.trim(),
        phone: guestPhone.trim(),
        email: guestEmail.trim() || null,
      })
      .select("id")
      .single();

    if (guestError || !guest) {
      setError(guestError?.message || "Could not create guest record.");
      setSaving(false);
      return;
    }

    const reference = `HAS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const { error: reservationError } = await supabase
      .from("reservations")
      .insert({
        booking_reference: reference,
        guest_id: guest.id,
        check_in: new Date(bookingCheckIn).toISOString(),
        check_out: new Date(bookingCheckOut).toISOString(),
        stay_type: bookingStayType,
        guest_count: Number(bookingGuests),
        room_count: Number(bookingRooms),
        status: "pending",
        subtotal: amount,
        tax_amount: 0,
        discount_amount: 0,
        total_amount: amount,
        currency: "INR",
        payment_status: "unpaid",
        payment_method: null,
        special_requests: bookingRequests.trim() || null,
        internal_notes: "Created manually by hotel staff.",
      });

    if (reservationError) {
      setError(
        `Guest saved, but reservation creation failed: ${reservationError.message}`
      );
    } else {
      setGuestName("");
      setGuestPhone("");
      setGuestEmail("");
      setBookingCheckIn("");
      setBookingCheckOut("");
      setBookingAmount("");
      setBookingRequests("");
      setNotice(`Reservation ${reference} created as pending.`);
      await loadAll();
    }

    setSaving(false);
  }

  async function addSetting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    let parsed: unknown;

    try {
      parsed = JSON.parse(settingValue);
    } catch {
      setError("Setting value must be valid JSON.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    const { error: insertError } = await supabase
      .from("hotel_settings")
      .insert({
        setting_key: settingKey.trim(),
        setting_value: parsed,
      });

    if (insertError) {
      setError(insertError.message);
    } else {
      setSettingKey("");
      setSettingValue("{}");
      setNotice("Hotel setting saved.");
      await loadAll();
    }

    setSaving(false);
  }

  const counts = useMemo(
    () => ({
      enquiries: enquiries.length,
      newEnquiries: enquiries.filter((item) => item.status === "new").length,
      pendingReservations: reservations.filter(
        (item) => item.status === "pending"
      ).length,
      confirmedReservations: reservations.filter(
        (item) => item.status === "confirmed"
      ).length,
      rooms: rooms.length,
      activeRooms: rooms.filter(
        (item) => item.operational_status === "active"
      ).length,
      guests: guests.length,
      revenue: reservations
        .filter((item) => item.payment_status === "paid")
        .reduce((total, item) => total + Number(item.total_amount || 0), 0),
    }),
    [enquiries, reservations, rooms, guests]
  );

  const filteredEnquiries = enquiries.filter((item) => {
    const term = search.toLowerCase();
    const matchStatus =
      enquiryFilter === "all" || item.status === enquiryFilter;

    const matchText =
      !term ||
      item.full_name.toLowerCase().includes(term) ||
      item.phone.toLowerCase().includes(term) ||
      (item.email || "").toLowerCase().includes(term);

    return matchStatus && matchText;
  });

  const filteredReservations = reservations.filter((item) => {
    const guest = guests.find((person) => person.id === item.guest_id);
    const term = search.toLowerCase();

    return (
      !term ||
      item.booking_reference.toLowerCase().includes(term) ||
      (guest?.full_name || "").toLowerCase().includes(term) ||
      (guest?.phone || "").toLowerCase().includes(term)
    );
  });

  if (loading) {
    return (
      <main className="admin-loading">
        <div className="admin-loader" />
        <p>SECURELY LOADING HOTEL OPERATIONS</p>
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
            Sign in with an authorised hotel staff account.
          </p>

          <form onSubmit={handleLogin}>
            <label>
              EMAIL ADDRESS
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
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
                required
              />
            </label>

            {error && <div className="admin-alert admin-alert-error">{error}</div>}
            {notice && <div className="admin-alert admin-alert-success">{notice}</div>}

            <button className="admin-primary-button" disabled={loginLoading}>
              {loginLoading ? "VERIFYING..." : "SIGN IN"} ↗
            </button>
          </form>

          <p className="admin-security-note">
            Staff access is checked against your hotel profile.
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

        {["WORKSPACE", "PROPERTY"].map((group) => (
          <div key={group}>
            <div className="admin-sidebar-label">{group}</div>

            {NAVIGATION.filter((item) => item.group === group).map((item) => (
              <button
                key={item.id}
                type="button"
                className={`admin-side-link ${tab === item.id ? "active" : ""}`}
                onClick={() => {
                  setTab(item.id);
                  setSearch("");
                  setError("");
                  setNotice("");
                }}
              >
                <span>▦</span>
                {item.label}
                {item.id === "enquiries" && counts.newEnquiries > 0 && (
                  <b>{counts.newEnquiries}</b>
                )}
              </button>
            ))}
          </div>
        ))}

        <div className="admin-sidebar-bottom">
          <span className="admin-user-avatar">
            {(user.email || "S").charAt(0).toUpperCase()}
          </span>
          <div className="admin-user-info">
            <strong>{user.email}</strong>
            <small>{role.toUpperCase()}</small>
          </div>
          <button type="button" onClick={() => void logout()} title="Sign out">
            ↪
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-kicker">HOTEL OPERATIONS</span>
            <h1>
              {NAVIGATION.find((item) => item.id === tab)?.label || "Overview"}
            </h1>
          </div>

          <div className="admin-topbar-right">
            <span className="admin-live-indicator">SYSTEM CONNECTED</span>
            <button
              type="button"
              className="admin-refresh-button"
              disabled={saving}
              onClick={() => void refresh()}
            >
              ↻ REFRESH
            </button>
          </div>
        </header>

        {error && <div className="admin-alert admin-alert-error">{error}</div>}
        {notice && <div className="admin-alert admin-alert-success">{notice}</div>}

        {tab === "overview" && (
          <>
            <section className="admin-welcome">
              <div>
                <span className="admin-kicker">PROPERTY MANAGEMENT</span>
                <h2>Your hotel, <i>at a glance.</i></h2>
                <p>Monitor hotel activity from one workspace.</p>
              </div>
              <div className="admin-welcome-date">
                <span>WORKSPACE</span>
                <strong>HOTEL AIRPORT SUITES</strong>
              </div>
            </section>

            <section className="admin-stat-grid">
              {[
                ["TOTAL ENQUIRIES", counts.enquiries, "All recorded requests"],
                ["NEW ENQUIRIES", counts.newEnquiries, "Awaiting response"],
                ["PENDING RESERVATIONS", counts.pendingReservations, "Awaiting confirmation"],
                ["CONFIRMED RESERVATIONS", counts.confirmedReservations, "Staff-confirmed bookings"],
                ["TOTAL ROOMS", counts.rooms, "Registered room records"],
                ["ACTIVE ROOMS", counts.activeRooms, "Marked operational"],
                ["REGISTERED GUESTS", counts.guests, "Guest directory"],
                ["RECORDED PAYMENTS", currency(counts.revenue), "Reservations marked paid"],
              ].map(([label, value, description]) => (
                <article className="admin-stat-card" key={String(label)}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <small>{description}</small>
                </article>
              ))}
            </section>

            <section className="admin-panel">
              <div className="admin-section-heading">
                <div>
                  <span className="admin-kicker">RECENT ACTIVITY</span>
                  <h2>Latest enquiries</h2>
                </div>
                <button className="admin-text-button" onClick={() => setTab("enquiries")}>
                  VIEW ALL ↗
                </button>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>GUEST</th>
                      <th>CONTACT</th>
                      <th>REQUEST</th>
                      <th>RECEIVED</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enquiries.slice(0, 5).map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.full_name}</strong></td>
                        <td>{item.phone}</td>
                        <td>{item.subject || "Enquiry"}</td>
                        <td>{dateLabel(item.created_at)}</td>
                        <td><span className={`admin-status status-${item.status}`}>{item.status.replace("_", " ")}</span></td>
                      </tr>
                    ))}
                    {enquiries.length === 0 && (
                      <tr><td colSpan={5} className="admin-empty">No enquiries recorded.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {tab === "enquiries" && (
          <section className="admin-panel">
            <div className="admin-section-heading">
              <div>
                <span className="admin-kicker">GUEST RELATIONS</span>
                <h2>Reservation enquiries</h2>
              </div>
              <span className="admin-record-count">{filteredEnquiries.length} RECORDS</span>
            </div>

            <div className="admin-toolbar">
              <input
                type="search"
                placeholder="Search guest, phone or email..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <select value={enquiryFilter} onChange={(event) => setEnquiryFilter(event.target.value)}>
                <option value="all">All statuses</option>
                {ENQUIRY_STATUSES.map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}
              </select>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>GUEST</th><th>CONTACT</th><th>REQUEST DETAILS</th><th>RECEIVED</th><th>STATUS</th></tr>
                </thead>
                <tbody>
                  {filteredEnquiries.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.full_name}</strong><small>{item.subject}</small></td>
                      <td><a href={`tel:${item.phone}`}>{item.phone}</a>{item.email && <small>{item.email}</small>}</td>
                      <td><details className="admin-details"><summary>VIEW REQUEST</summary><pre>{item.message}</pre></details></td>
                      <td>{dateLabel(item.created_at)}</td>
                      <td>
                        <select
                          value={item.status}
                          disabled={saving}
                          onChange={(event) => void updateRecord("enquiries", item.id, { status: event.target.value }, "Enquiry status updated.")}
                        >
                          {ENQUIRY_STATUSES.map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {filteredEnquiries.length === 0 && <tr><td colSpan={5} className="admin-empty">No enquiries found.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "room-types" && (
          <section className="admin-panel">
            <div className="admin-section-heading">
              <div><span className="admin-kicker">ACCOMMODATION</span><h2>Room types</h2></div>
              <span className="admin-record-count">{roomTypes.length} TYPES</span>
            </div>

            <form className="admin-form-grid" onSubmit={addRoomType}>
              <label>ROOM TYPE NAME<input value={roomTypeName} onChange={(event) => setRoomTypeName(event.target.value)} required /></label>
              <label>MAXIMUM GUESTS<input type="number" min="1" value={roomTypeCapacity} onChange={(event) => setRoomTypeCapacity(event.target.value)} required /></label>
              <label>BED CONFIGURATION<input value={roomTypeBeds} onChange={(event) => setRoomTypeBeds(event.target.value)} placeholder="Confirm with hotel" /></label>
              <label>DESCRIPTION<input value={roomTypeDescription} onChange={(event) => setRoomTypeDescription(event.target.value)} /></label>
              <label className="admin-form-wide">AMENITIES, SEPARATED BY COMMAS<input value={roomTypeAmenities} onChange={(event) => setRoomTypeAmenities(event.target.value)} placeholder="Only verified facilities" /></label>
              <button className="admin-primary-button" disabled={saving}>CREATE ROOM TYPE</button>
            </form>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>ROOM TYPE</th><th>CAPACITY</th><th>BEDS</th><th>AMENITIES</th><th>STATUS</th></tr></thead>
                <tbody>
                  {roomTypes.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.name}</strong><small>{item.description}</small></td>
                      <td>{item.max_guests} guests</td>
                      <td>{item.bed_configuration || "Not specified"}</td>
                      <td>{(item.amenities || []).join(", ") || "Not specified"}</td>
                      <td><select value={item.is_active ? "true" : "false"} onChange={(event) => void updateRecord("room_types", item.id, { is_active: event.target.value === "true" }, "Room type status updated.")}><option value="true">Active</option><option value="false">Inactive</option></select></td>
                    </tr>
                  ))}
                  {roomTypes.length === 0 && <tr><td colSpan={5} className="admin-empty">Create your first room type above.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "rooms" && (
          <section className="admin-panel">
            <div className="admin-section-heading">
              <div><span className="admin-kicker">PROPERTY INVENTORY</span><h2>Rooms</h2></div>
              <span className="admin-record-count">{rooms.length} ROOMS</span>
            </div>

            <form className="admin-form-grid" onSubmit={addRoom}>
              <label>ROOM NUMBER<input value={roomNumber} onChange={(event) => setRoomNumber(event.target.value)} required /></label>
              <label>ROOM TYPE<select value={roomTypeId} onChange={(event) => setRoomTypeId(event.target.value)} required><option value="">Select type</option>{roomTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select></label>
              <label>FLOOR / WING<input value={roomFloor} onChange={(event) => setRoomFloor(event.target.value)} /></label>
              <button className="admin-primary-button" disabled={saving || roomTypes.length === 0}>ADD ROOM</button>
            </form>

            {roomTypes.length === 0 && <p className="admin-hint">Create a room type before adding individual rooms.</p>}

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>ROOM</th><th>ROOM TYPE</th><th>FLOOR</th><th>OPERATIONAL STATUS</th></tr></thead>
                <tbody>
                  {rooms.map((room) => (
                    <tr key={room.id}>
                      <td><strong>{room.room_number}</strong></td>
                      <td>{roomTypes.find((type) => type.id === room.room_type_id)?.name || "Unknown type"}</td>
                      <td>{room.floor || "—"}</td>
                      <td><select value={room.operational_status} onChange={(event) => void updateRecord("rooms", room.id, { operational_status: event.target.value }, "Room status updated.")}>{ROOM_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select></td>
                    </tr>
                  ))}
                  {rooms.length === 0 && <tr><td colSpan={4} className="admin-empty">No rooms have been added.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "rates" && (
          <section className="admin-panel">
            <div className="admin-section-heading">
              <div><span className="admin-kicker">PRICING CONTROL</span><h2>Rate plans</h2></div>
              <span className="admin-record-count">{rates.length} PLANS</span>
            </div>

            <div className="admin-alert admin-alert-warning">
              New rates are saved as drafts and remain unverified until hotel management confirms them.
            </div>

            <form className="admin-form-grid" onSubmit={addRatePlan}>
              <label>PLAN NAME<input value={rateName} onChange={(event) => setRateName(event.target.value)} required /></label>
              <label>STAY TYPE<select value={rateStayType} onChange={(event) => setRateStayType(event.target.value)}><option value="hourly">Hourly</option><option value="overnight">Overnight</option></select></label>
              {rateStayType === "hourly" && <label>DURATION (HOURS)<input type="number" min="1" value={rateDuration} onChange={(event) => setRateDuration(event.target.value)} required /></label>}
              <label>AMOUNT (INR)<input type="number" min="0" step="0.01" value={rateAmount} onChange={(event) => setRateAmount(event.target.value)} required /></label>
              <label>TAX PERCENTAGE<input type="number" min="0" max="100" step="0.01" value={rateTax} onChange={(event) => setRateTax(event.target.value)} /></label>
              <button className="admin-primary-button" disabled={saving}>SAVE DRAFT RATE</button>
            </form>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>PLAN</th><th>STAY</th><th>AMOUNT</th><th>VERIFICATION</th><th>STATUS</th></tr></thead>
                <tbody>
                  {rates.map((rate) => (
                    <tr key={rate.id}>
                      <td><strong>{rate.name}</strong><small>{rate.tax_percentage}% tax</small></td>
                      <td>{rate.stay_type === "hourly" ? `${rate.duration_hours} hours` : "Overnight"}</td>
                      <td>{currency(rate.amount, rate.currency)}</td>
                      <td><span className={`admin-status ${rate.owner_verified ? "status-resolved" : "status-new"}`}>{rate.owner_verified ? "Verified" : "Unverified"}</span></td>
                      <td><select value={rate.status} onChange={(event) => void updateRecord("rate_plans", rate.id, { status: event.target.value }, "Rate plan status updated.")}>{RATE_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select></td>
                    </tr>
                  ))}
                  {rates.length === 0 && <tr><td colSpan={5} className="admin-empty">No rate plans recorded.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "reservations" && (
          <section className="admin-panel">
            <div className="admin-section-heading">
              <div><span className="admin-kicker">BOOKING OPERATIONS</span><h2>Reservations</h2></div>
              <span className="admin-record-count">{reservations.length} RECORDS</span>
            </div>

            <div className="admin-alert admin-alert-warning">
              Staff-created reservations start as pending. Check actual room availability before confirming. This form does not allocate a room.
            </div>

            <form className="admin-form-grid" onSubmit={addReservation}>
              <label>GUEST NAME<input value={guestName} onChange={(event) => setGuestName(event.target.value)} required /></label>
              <label>PHONE<input type="tel" value={guestPhone} onChange={(event) => setGuestPhone(event.target.value)} required /></label>
              <label>EMAIL<input type="email" value={guestEmail} onChange={(event) => setGuestEmail(event.target.value)} /></label>
              <label>CHECK-IN<input type="datetime-local" value={bookingCheckIn} onChange={(event) => setBookingCheckIn(event.target.value)} required /></label>
              <label>CHECK-OUT<input type="datetime-local" value={bookingCheckOut} onChange={(event) => setBookingCheckOut(event.target.value)} required /></label>
              <label>STAY TYPE<select value={bookingStayType} onChange={(event) => setBookingStayType(event.target.value)}><option value="overnight">Overnight</option><option value="hourly">Hourly</option></select></label>
              <label>GUEST COUNT<input type="number" min="1" value={bookingGuests} onChange={(event) => setBookingGuests(event.target.value)} required /></label>
              <label>ROOM COUNT<input type="number" min="1" value={bookingRooms} onChange={(event) => setBookingRooms(event.target.value)} required /></label>
              <label>TOTAL AMOUNT (INR)<input type="number" min="0" step="0.01" value={bookingAmount} onChange={(event) => setBookingAmount(event.target.value)} required /></label>
              <label className="admin-form-wide">SPECIAL REQUESTS<textarea value={bookingRequests} onChange={(event) => setBookingRequests(event.target.value)} /></label>
              <button className="admin-primary-button" disabled={saving}>CREATE PENDING RESERVATION</button>
            </form>

            <div className="admin-toolbar">
              <input type="search" placeholder="Search reference, guest or phone..." value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>REFERENCE / GUEST</th><th>STAY</th><th>DATES</th><th>AMOUNT</th><th>RESERVATION STATUS</th><th>PAYMENT</th></tr></thead>
                <tbody>
                  {filteredReservations.map((reservation) => {
                    const guest = guests.find((item) => item.id === reservation.guest_id);
                    return (
                      <tr key={reservation.id}>
                        <td><strong>{reservation.booking_reference}</strong><small>{guest?.full_name || "Guest record"}</small></td>
                        <td>{reservation.stay_type} · {reservation.guest_count} guests · {reservation.room_count} rooms</td>
                        <td>{dateLabel(reservation.check_in)}<small>to {dateLabel(reservation.check_out)}</small></td>
                        <td>{currency(reservation.total_amount, reservation.currency)}</td>
                        <td><select value={reservation.status} onChange={(event) => void updateRecord("reservations", reservation.id, { status: event.target.value }, "Reservation status updated.")}>{RESERVATION_STATUSES.map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}</select></td>
                        <td><select value={reservation.payment_status} onChange={(event) => void updateRecord("reservations", reservation.id, { payment_status: event.target.value }, "Payment status updated.")}>{PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select></td>
                      </tr>
                    );
                  })}
                  {filteredReservations.length === 0 && <tr><td colSpan={6} className="admin-empty">No reservations found.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "guests" && (
          <section className="admin-panel">
            <div className="admin-section-heading">
              <div><span className="admin-kicker">GUEST RELATIONS</span><h2>Guest directory</h2></div>
              <span className="admin-record-count">{guests.length} GUESTS</span>
            </div>

            <div className="admin-toolbar">
              <input type="search" placeholder="Search guest, phone or email..." value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>GUEST</th><th>PHONE</th><th>EMAIL</th><th>REGISTERED</th></tr></thead>
                <tbody>
                  {guests.filter((guest) => `${guest.full_name} ${guest.phone} ${guest.email || ""}`.toLowerCase().includes(search.toLowerCase())).map((guest) => (
                    <tr key={guest.id}>
                      <td><strong>{guest.full_name}</strong></td>
                      <td><a href={`tel:${guest.phone}`}>{guest.phone}</a></td>
                      <td>{guest.email || "—"}</td>
                      <td>{dateLabel(guest.created_at)}</td>
                    </tr>
                  ))}
                  {guests.length === 0 && <tr><td colSpan={4} className="admin-empty">No guest records yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "settings" && (
          <section className="admin-panel">
            <div className="admin-section-heading">
              <div><span className="admin-kicker">PROPERTY CONFIGURATION</span><h2>Hotel settings</h2></div>
              <span className="admin-record-count">{settings.length} SETTINGS</span>
            </div>

            <form className="admin-form-grid" onSubmit={addSetting}>
              <label>SETTING KEY<input value={settingKey} onChange={(event) => setSettingKey(event.target.value)} placeholder="e.g. contact_email" required /></label>
              <label className="admin-form-wide">SETTING VALUE (JSON)<textarea value={settingValue} onChange={(event) => setSettingValue(event.target.value)} required /></label>
              <button className="admin-primary-button" disabled={saving}>SAVE SETTING</button>
            </form>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>SETTING</th><th>VALUE</th><th>UPDATED</th></tr></thead>
                <tbody>
                  {settings.map((setting) => (
                    <tr key={setting.id}>
                      <td><strong>{setting.setting_key}</strong></td>
                      <td><pre className="admin-json">{JSON.stringify(setting.setting_value, null, 2)}</pre></td>
                      <td>{dateLabel(setting.updated_at)}</td>
                    </tr>
                  ))}
                  {settings.length === 0 && <tr><td colSpan={3} className="admin-empty">No settings recorded.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <footer className="admin-footer">
          <span>HOTEL AIRPORT SUITES · MANAGEMENT</span>
          <span>AUTHENTICATED SESSION · {role.toUpperCase()}</span>
        </footer>
      </section>
    </main>
  );
}

export default Admin;
