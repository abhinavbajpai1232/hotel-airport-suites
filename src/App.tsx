
import { useState, type FormEvent } from "react";
import { supabase, supabaseConfigured } from "./lib/supabase";

import heroImage from "../images/MAIN PAGE GALLERY.png";
import bedroomOne from "../images/BEDROOM 1.png";
import bedroomTwo from "../images/BEDROOM 2.png";
import bedroomThree from "../images/BEDROOM 3 WITH SOFAS.png";
import twinBedroom from "../images/BEDROOM WITH 2 BEDS.png";
import washroom from "../images/WASHROOM.png";
import signBoard from "../images/SIGN BOARD.png";

type StayType = "hourly" | "overnight";
type FormStatus =
  | "idle"
  | "sending"
  | "success"
  | "email_error"
  | "error";

const HOTEL_PHONE = "917007752219";

const rooms = [
  { image: bedroomOne, name: "The Room", number: "01" },
  { image: bedroomTwo, name: "A Place to Unwind", number: "02" },
  { image: bedroomThree, name: "Room & Lounge", number: "03" },
  { image: twinBedroom, name: "Twin Accommodation", number: "04" },
];

const gallery = [
  bedroomOne,
  bedroomTwo,
  bedroomThree,
  twinBedroom,
  washroom,
  signBoard,
];

function App() {
  const [stayType, setStayType] = useState<StayType>("hourly");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("12:00");
  const [duration, setDuration] = useState("3");
  const [guests, setGuests] = useState("2");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [request, setRequest] = useState("");
  const [status, setStatus] = useState<FormStatus>("idle");
  const [activeImage, setActiveImage] = useState<number | null>(null);

  const today = new Date(
    Date.now() - new Date().getTimezoneOffset() * 60000
  )
    .toISOString()
    .slice(0, 10);

  async function submitEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!supabaseConfigured) {
      console.error("Supabase is not configured.");
      setStatus("error");
      return;
    }

    setStatus("sending");

    const stayLabel =
      stayType === "hourly" ? "Hourly stay" : "Overnight stay";

    const details = [
      `Stay type: ${stayLabel}`,
      `Check-in date: ${date}`,
      `Check-in time: ${time}`,
      `Duration: ${
        stayType === "hourly" ? `${duration} hours` : "Overnight"
      }`,
      `Guests: ${guests}`,
      `Email: ${email.trim() || "Not provided"}`,
      `Special request: ${request.trim() || "None"}`,
      "",
      "Reservation enquiry only. Hotel confirmation required.",
    ].join("\n");

    try {
      // STEP 1: Save the enquiry through the restricted Supabase RPC.
      const { data: enquiryId, error: enquiryError } = await supabase.rpc(
        "submit_public_enquiry",
        {
          p_full_name: name.trim(),
          p_phone: phone.trim(),
          p_email: email.trim() || null,
          p_subject: `${stayLabel} reservation enquiry`,
          p_message: details,
        }
      );

      if (enquiryError || !enquiryId) {
        console.error("Enquiry database error:", enquiryError);
        setStatus("error");
        return;
      }

      // STEP 2: Trigger the hotel email notification.
      const { error: notificationError } =
        await supabase.functions.invoke("super-handler", {
          body: { id: enquiryId },
        });

      // The enquiry is already saved, even if email delivery fails.
      setName("");
      setPhone("");
      setEmail("");
      setRequest("");

      if (notificationError) {
        console.error("Email notification error:", notificationError);
        setStatus("email_error");
        return;
      }

      setStatus("success");
    } catch (error) {
      console.error("Unexpected enquiry error:", error);
      setStatus("error");
    }
  }

  return (
    <main>
      <div className="announcement">
        <span>HOTEL AIRPORT SUITES</span>
        <span>AMAUSI · LUCKNOW · INDIA</span>
      </div>

      <header className="site-header">
        <a href="#home" className="brand">
          <span className="brand-symbol">A</span>
          <span className="brand-copy">
            HOTEL AIRPORT SUITES
            <small>LUCKNOW</small>
          </span>
        </a>

        <nav className="main-nav">
          <a href="#home">Home</a>
          <a href="#rooms">Accommodation</a>
          <a href="#gallery">Gallery</a>
          <a href="#hotel">The Hotel</a>
          <a href="#location">Location</a>
        </nav>

        <a href="#booking" className="nav-book">
          RESERVE YOUR STAY <span>↗</span>
        </a>
      </header>

      <section className="hero" id="home">
        <img
          src={heroImage}
          alt="Hotel Airport Suites"
          className="hero-photo"
        />
        <div className="hero-overlay" />

        <div className="hero-inner">
          <span className="eyebrow hero-eyebrow">
            WELCOME TO LUCKNOW
          </span>
          <h1>
            A little space
            <br />
            to call <i>your own.</i>
          </h1>
          <p>
            Discover Hotel Airport Suites.
            <br />
            Your stay, arranged around your journey.
          </p>
          <a href="#booking" className="gold-button">
            DISCOVER YOUR STAY <span>↗</span>
          </a>
        </div>

        <div className="hero-index">
          <span>26°45' N</span>
          <span>80°51' E</span>
          <span>LUCKNOW, INDIA</span>
        </div>

        <div className="hero-scroll">SCROLL TO EXPLORE ↓</div>
      </section>

      <section className="booking-bar" id="booking">
        <div className="booking-bar-heading">
          <span className="eyebrow">YOUR JOURNEY STARTS HERE</span>
          <h2>Plan your stay</h2>
        </div>

        <form className="reservation-form" onSubmit={submitEnquiry}>
          <div className="stay-selector">
            <button
              type="button"
              className={stayType === "hourly" ? "selected" : ""}
              onClick={() => setStayType("hourly")}
            >
              Hourly
            </button>
            <button
              type="button"
              className={stayType === "overnight" ? "selected" : ""}
              onClick={() => setStayType("overnight")}
            >
              Overnight
            </button>
          </div>

          <div className="booking-fields">
            <label>
              <span>CHECK-IN DATE</span>
              <input
                type="date"
                min={today}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </label>

            <label>
              <span>CHECK-IN TIME</span>
              <input
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                required
              />
            </label>

            {stayType === "hourly" && (
              <label>
                <span>DURATION</span>
                <select
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                >
                  <option value="3">3 hours</option>
                  <option value="6">6 hours</option>
                  <option value="9">9 hours</option>
                  <option value="12">12 hours</option>
                </select>
              </label>
            )}

            <label>
              <span>GUESTS</span>
              <select
                value={guests}
                onChange={(event) => setGuests(event.target.value)}
              >
                <option value="1">1 guest</option>
                <option value="2">2 guests</option>
                <option value="3">3 guests</option>
                <option value="4">4 guests</option>
                <option value="5+">5+ guests</option>
              </select>
            </label>
          </div>

          <div className="booking-contact-fields">
            <label>
              <span>YOUR NAME</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Full name"
                maxLength={120}
                required
              />
            </label>

            <label>
              <span>PHONE NUMBER</span>
              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Contact number"
                pattern="[0-9+\-\s()]{8,18}"
                required
              />
            </label>

            <label>
              <span>EMAIL (OPTIONAL)</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email address"
                maxLength={254}
              />
            </label>
          </div>

          <label className="request-field">
            <span>SPECIAL REQUESTS</span>
            <textarea
              value={request}
              onChange={(event) => setRequest(event.target.value)}
              placeholder="Celebrations, preferences or other requirements..."
              maxLength={1500}
              rows={3}
            />
          </label>

          <div className="booking-action">
            <p>
              Your request will be sent to the hotel for availability and
              tariff confirmation. This is not an instant booking.
            </p>
            <button type="submit" disabled={status === "sending"}>
              {status === "sending" ? "SENDING..." : "SEND ENQUIRY"}{" "}
              <span>↗</span>
            </button>
          </div>

          {status === "success" && (
            <p className="form-success" role="status">
              Your enquiry has been received. The hotel team has been
              notified by email and will contact you.
            </p>
          )}

          {status === "email_error" && (
            <p className="form-error" role="status">
              Your enquiry has been saved successfully, but the email
              notification could not be sent. The hotel can still view it
              in the management portal.
            </p>
          )}

          {status === "error" && (
            <p className="form-error" role="alert">
              Enquiry could not be submitted. Please try again or contact
              the hotel through WhatsApp.
            </p>
          )}
        </form>
      </section>

      <section className="editorial-section" id="hotel">
        <div className="editorial-image">
          <img
            src={bedroomThree}
            alt="Hotel Airport Suites room interior"
          />
        </div>
        <div className="editorial-copy">
          <span className="eyebrow">THE HOTEL · 01</span>
          <h2>
            Hospitality
            <br />
            with room for
            <br />
            <i>your story.</i>
          </h2>
          <p>
            Every journey has its own rhythm. At Hotel Airport Suites,
            enquire about a stay that works around yours, whether you are
            planning a short visit or an overnight break.
          </p>
          <a href="#rooms" className="underlined-link">
            EXPLORE ACCOMMODATION <span>↗</span>
          </a>
        </div>
      </section>

      <section className="rooms-section" id="rooms">
        <div className="section-heading">
          <div>
            <span className="eyebrow">A CLOSER LOOK · 02</span>
            <h2>
              Spaces to <i>stay.</i>
            </h2>
          </div>
          <p>
            Explore the available room photographs.
            Contact the hotel for room details and current tariffs.
          </p>
        </div>

        <div className="rooms-grid">
          {rooms.map((room) => (
            <a href="#booking" className="room-card" key={room.number}>
              <div className="room-image">
                <img src={room.image} alt={room.name} />
                <span className="room-number">{room.number}</span>
              </div>
              <div className="room-card-bottom">
                <h3>{room.name}</h3>
                <span>ENQUIRE ↗</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="quote-section">
        <span className="eyebrow">HOTEL AIRPORT SUITES · LUCKNOW</span>
        <h2>
          Your journey.
          <br />
          Your time.
          <br />
          <i>Your space.</i>
        </h2>
        <a href="#booking" className="gold-button">
          PLAN YOUR STAY <span>↗</span>
        </a>
      </section>

      <section className="gallery-section" id="gallery">
        <div className="section-heading">
          <div>
            <span className="eyebrow">VISUAL JOURNAL · 03</span>
            <h2>
              A look <i>inside.</i>
            </h2>
          </div>
          <p>Select a photograph to view it in detail.</p>
        </div>

        <div className="photo-grid">
          {gallery.map((image, index) => (
            <button
              type="button"
              className={`photo-item photo-${index + 1}`}
              key={image}
              onClick={() => setActiveImage(index)}
              aria-label={`Open photograph ${index + 1}`}
            >
              <img
                src={image}
                alt={`Hotel photograph ${index + 1}`}
              />
              <span>0{index + 1} ↗</span>
            </button>
          ))}
        </div>
      </section>

      <section className="location-section" id="location">
        <div className="location-photo">
          <img src={signBoard} alt="Hotel Airport Suites signboard" />
        </div>
        <div className="location-copy">
          <span className="eyebrow">FIND YOUR WAY · 04</span>
          <h2>
            Meet us
            <br />
            in <i>Lucknow.</i>
          </h2>
          <p>
            Hotel Airport Suites
            <br />
            Rudraksham, Amausi,
            <br />
            Railway Station Road,
            <br />
            Sarojini Nagar, Lucknow,
            <br />
            Uttar Pradesh 226008, India
          </p>
          <a
            className="underlined-link"
            href="https://www.google.com/maps/search/?api=1&query=Hotel+Airport+Suites+Amausi+Lucknow"
            target="_blank"
            rel="noreferrer"
          >
            GET DIRECTIONS ↗
          </a>
        </div>
      </section>

      <section className="contact-section">
        <span className="eyebrow">WE ARE HERE TO HELP</span>
        <h2>
          Let's make
          <br />
          your stay <i>happen.</i>
        </h2>
        <div className="contact-links">
          <a
            href={`https://wa.me/${HOTEL_PHONE}`}
            target="_blank"
            rel="noreferrer"
          >
            WHATSAPP THE HOTEL ↗
          </a>
          <a href="tel:+917007752219">CALL +91 70077 52219 ↗</a>
        </div>
        <small>
          Contact details should be verified by hotel management.
        </small>
      </section>

      <footer className="site-footer">
        <a href="#home" className="footer-brand">
          <span className="brand-symbol">A</span>
          <span>
            HOTEL AIRPORT SUITES
            <small>LUCKNOW · INDIA</small>
          </span>
        </a>

        <div className="footer-nav">
          <a href="#hotel">THE HOTEL</a>
          <a href="#rooms">ACCOMMODATION</a>
          <a href="#gallery">GALLERY</a>
          <a href="#booking">RESERVATIONS</a>
        </div>

        <span className="copyright">
          © {new Date().getFullYear()} HOTEL AIRPORT SUITES
        </span>
      </footer>

      {activeImage !== null && (
        <div
          className="image-viewer"
          onClick={() => setActiveImage(null)}
        >
          <button
            type="button"
            className="viewer-close"
            onClick={() => setActiveImage(null)}
            aria-label="Close image"
          >
            ×
          </button>

          <button
            type="button"
            className="viewer-arrow viewer-left"
            onClick={(event) => {
              event.stopPropagation();
              setActiveImage(
                (activeImage + gallery.length - 1) % gallery.length
              );
            }}
            aria-label="Previous image"
          >
            ←
          </button>

          <img
            src={gallery[activeImage]}
            alt={`Hotel photograph ${activeImage + 1}`}
            onClick={(event) => event.stopPropagation()}
          />

          <button
            type="button"
            className="viewer-arrow viewer-right"
            onClick={(event) => {
              event.stopPropagation();
              setActiveImage((activeImage + 1) % gallery.length);
            }}
            aria-label="Next image"
          >
            →
          </button>
        </div>
      )}
    </main>
  );
}

export default App;
