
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
type SubmissionStatus = "idle" | "sending" | "success" | "error";

const HOTEL_PHONE = "917007752219";

const gallery = [
  { src: bedroomOne, title: "Room interiors" },
  { src: bedroomTwo, title: "Guest accommodation" },
  { src: bedroomThree, title: "Seating and comfort" },
  { src: twinBedroom, title: "Twin-bed room" },
  { src: washroom, title: "Washroom" },
  { src: signBoard, title: "Hotel exterior" },
];

function App() {
  const [stayType, setStayType] = useState<StayType>("hourly");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("12:00");
  const [duration, setDuration] = useState("3");
  const [guests, setGuests] = useState("2");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [lightbox, setLightbox] = useState<number | null>(null);

  const [submissionStatus, setSubmissionStatus] =
    useState<SubmissionStatus>("idle");

  const today = new Date().toLocaleDateString("en-CA");

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!supabaseConfigured) {
      setSubmissionStatus("error");
      return;
    }

    setSubmissionStatus("sending");

    const stayLabel =
      stayType === "hourly" ? "Hourly stay" : "Overnight stay";

    const enquirySubject = `${stayLabel} reservation enquiry`;

    const enquiryMessage = [
      `Stay type: ${stayLabel}`,
      `Check-in date: ${date}`,
      `Check-in time: ${time}`,
      `Duration: ${stayType === "hourly" ? `${duration} hours` : "Overnight"}`,
      `Number of guests: ${guests}`,
      `Additional requests: ${message.trim() || "None"}`,
      "",
      "This is a reservation enquiry. Availability and tariff require hotel confirmation.",
    ].join("\n");

    try {
      const { error } = await supabase.from("enquiries").insert({
        full_name: name.trim(),
        phone: phone.trim(),
        email: null,
        subject: enquirySubject,
        message: enquiryMessage,
        status: "new",
      });

      if (error) {
        console.error("Supabase enquiry error:", error);
        setSubmissionStatus("error");
        return;
      }

      setSubmissionStatus("success");
    } catch (error) {
      console.error("Enquiry submission failed:", error);
      setSubmissionStatus("error");
    }
  }

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#home" aria-label="Hotel Airport Suites home">
          <span className="brand-mark">A</span>
          <span className="brand-name">
            HOTEL AIRPORT SUITES
            <small>LUCKNOW · UTTAR PRADESH</small>
          </span>
        </a>

        <nav className="desktop-nav">
          <a href="#home">Home</a>
          <a href="#about">The Hotel</a>
          <a href="#gallery">Gallery</a>
          <a href="#booking">Reservations</a>
          <a href="#location">Location</a>
        </nav>

        <a className="header-cta" href="#booking">
          Book a stay <span>↗</span>
        </a>
      </header>

      <section className="hero" id="home">
        <img className="hero-image" src={heroImage} alt="Hotel Airport Suites" />
        <div className="hero-shade" />

        <div className="hero-content">
          <div className="eyebrow light-eyebrow">
            <span /> A PLACE TO PAUSE
          </div>

          <h1>
            Your stay.
            <br />
            Your own <i>space.</i>
          </h1>

          <p>
            A convenient place to stay in Lucknow, with reservation options
            designed around your schedule.
          </p>

          <div className="hero-actions">
            <a className="button button-gold" href="#booking">
              Explore reservations <span>↗</span>
            </a>

            <a className="text-link light-link" href="#about">
              Discover the hotel <span>↓</span>
            </a>
          </div>
        </div>

        <div className="hero-bottom">
          <span>AMAUSI · LUCKNOW</span>
          <span>26°45' N&nbsp;&nbsp; 80°51' E</span>
          <span>HOSPITALITY, AT YOUR PACE</span>
        </div>
      </section>

      <section className="intro-section section-pad" id="about">
        <div className="section-kicker">01 / THE HOTEL</div>

        <div className="intro-grid">
          <div>
            <h2>
              A stay that
              <br />
              fits <i>your journey.</i>
            </h2>
          </div>

          <div className="intro-copy">
            <p>
              Welcome to Hotel Airport Suites. Whether you need a short break
              or an overnight stay, get in touch with our team to enquire
              about a reservation.
            </p>

            <a className="text-link dark-link" href="#booking">
              Plan your stay <span>↗</span>
            </a>
          </div>
        </div>

        <div className="intro-image-wrap">
          <img src={bedroomThree} alt="Hotel room interior" />
          <div className="image-caption">
            <span>HOTEL AIRPORT SUITES</span>
            <span>YOUR SPACE IN LUCKNOW</span>
          </div>
        </div>
      </section>

      <section className="booking-section section-pad" id="booking">
        <div className="section-kicker">02 / RESERVATIONS</div>

        <div className="booking-heading">
          <div>
            <h2>
              Make room
              <br />
              for <i>your plans.</i>
            </h2>
          </div>

          <p>
            Share your preferred dates and requirements. Our team will confirm
            availability and the applicable tariff with you.
          </p>
        </div>

        <div className="booking-card">
          <div className="booking-card-top">
            <div>
              <span className="form-kicker">RESERVATION ENQUIRY</span>
              <h3>Let's plan your stay.</h3>
            </div>

            <span className="booking-number">HAS / 001</span>
          </div>

          <div className="stay-tabs">
            <button
              type="button"
              className={stayType === "hourly" ? "stay-tab active" : "stay-tab"}
              onClick={() => {
                setStayType("hourly");
                setSubmissionStatus("idle");
              }}
            >
              <span>01</span> Hourly stay
            </button>

            <button
              type="button"
              className={
                stayType === "overnight" ? "stay-tab active" : "stay-tab"
              }
              onClick={() => {
                setStayType("overnight");
                setSubmissionStatus("idle");
              }}
            >
              <span>02</span> Overnight stay
            </button>
          </div>

          <form onSubmit={submitBooking}>
            <div className="form-grid">
              <label>
                <span>CHECK-IN DATE</span>
                <input
                  type="date"
                  min={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>

              <label>
                <span>CHECK-IN TIME</span>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </label>

              {stayType === "hourly" && (
                <label>
                  <span>STAY DURATION</span>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  >
                    <option value="3">3 hours</option>
                    <option value="6">6 hours</option>
                    <option value="9">9 hours</option>
                    <option value="12">12 hours</option>
                  </select>
                </label>
              )}

              <label>
                <span>NUMBER OF GUESTS</span>
                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                >
                  <option value="1">1 guest</option>
                  <option value="2">2 guests</option>
                  <option value="3">3 guests</option>
                  <option value="4">4 guests</option>
                  <option value="5+">5+ guests</option>
                </select>
              </label>

              <label>
                <span>YOUR NAME</span>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={120}
                  required
                />
              </label>

              <label>
                <span>PHONE NUMBER</span>
                <input
                  type="tel"
                  placeholder="Your contact number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  pattern="[0-9+\-\s()]{8,18}"
                  required
                />
              </label>

              <label className="full-field">
                <span>ADDITIONAL REQUESTS (OPTIONAL)</span>
                <textarea
                  placeholder="Tell us if you have any special requirements..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  maxLength={1500}
                />
              </label>
            </div>

            <div className="booking-submit-row">
              <p>
                This is a reservation enquiry, not an instant confirmation.
                The hotel will confirm availability and pricing.
              </p>

              <button
                className="button button-dark"
                type="submit"
                disabled={submissionStatus === "sending"}
              >
                {submissionStatus === "sending"
                  ? "Sending..."
                  : "Send enquiry"}
                <span>↗</span>
              </button>
            </div>

            <div aria-live="polite" role="status">
              {submissionStatus === "success" && (
                <p className="form-success">
                  Your enquiry has been submitted successfully. The hotel
                  team will contact you to confirm availability and pricing.
                </p>
              )}

              {submissionStatus === "error" && (
                <p className="form-error">
                  We could not submit your enquiry. Please try again or contact
                  the hotel directly through WhatsApp.
                </p>
              )}
            </div>
          </form>
        </div>
      </section>

      <section className="gallery-section section-pad" id="gallery">
        <div className="section-kicker">03 / A CLOSER LOOK</div>

        <div className="gallery-heading">
          <h2>
            The spaces.
            <br />
            <i>The details.</i>
          </h2>

          <p>
            Take a look through the hotel's available photographs.
            Select an image to view it in detail.
          </p>
        </div>

        <div className="gallery-grid">
          {gallery.map((item, index) => (
            <button
              className={`gallery-item gallery-item-${index + 1}`}
              key={item.title}
              type="button"
              onClick={() => setLightbox(index)}
              aria-label={`View ${item.title}`}
            >
              <img src={item.src} alt={item.title} />

              <span className="gallery-label">
                <span>
                  0{index + 1} / {item.title}
                </span>
                <span>↗</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="location-section section-pad" id="location">
        <div className="section-kicker">04 / FIND US</div>

        <div className="location-grid">
          <div>
            <h2>
              Find your
              <br />
              way <i>here.</i>
            </h2>

            <p className="location-description">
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
              className="button button-dark"
              href="https://www.google.com/maps/search/?api=1&query=Hotel+Airport+Suites+Amausi+Lucknow"
              target="_blank"
              rel="noreferrer"
            >
              Open directions <span>↗</span>
            </a>
          </div>

          <div className="location-visual">
            <img src={signBoard} alt="Hotel Airport Suites signboard" />

            <div className="location-overlay">
              <span>HOTEL AIRPORT SUITES</span>
              <span>LUCKNOW, INDIA</span>
            </div>
          </div>
        </div>
      </section>

      <section className="contact-strip">
        <div>
          <span className="form-kicker">HAVE A QUESTION?</span>
          <h2>
            Let's get your
            <br />
            stay <i>started.</i>
          </h2>
        </div>

        <div className="contact-actions">
          <a
            className="button button-gold"
            href={`https://wa.me/${HOTEL_PHONE}`}
            target="_blank"
            rel="noreferrer"
          >
            Contact on WhatsApp <span>↗</span>
          </a>

          <a className="contact-phone" href="tel:+917007752219">
            +91 70077 52219
          </a>

          <small>Contact details should be verified by hotel management.</small>
        </div>
      </section>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#home">
          <span className="brand-mark">A</span>
          <span className="brand-name">
            HOTEL AIRPORT SUITES
            <small>LUCKNOW · UTTAR PRADESH</small>
          </span>
        </a>

        <span>© {new Date().getFullYear()} HOTEL AIRPORT SUITES</span>
        <a href="#home">BACK TO TOP ↑</a>
      </footer>

      {lightbox !== null && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          onClick={() => setLightbox(null)}
        >
          <button
            className="lightbox-close"
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Close photo"
          >
            ×
          </button>

          <button
            className="lightbox-arrow lightbox-prev"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((lightbox + gallery.length - 1) % gallery.length);
            }}
            aria-label="Previous photo"
          >
            ←
          </button>

          <img
            src={gallery[lightbox].src}
            alt={gallery[lightbox].title}
            onClick={(e) => e.stopPropagation()}
          />

          <button
            className="lightbox-arrow lightbox-next"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((lightbox + 1) % gallery.length);
            }}
            aria-label="Next photo"
          >
            →
          </button>

          <span className="lightbox-caption">
            {gallery[lightbox].title}
          </span>
        </div>
      )}
    </main>
  );
}

export default App;
