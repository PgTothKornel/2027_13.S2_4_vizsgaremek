"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { photoFor } from "@/app/lib/issue-data";
import { isCommonPassword, passwordMinLength, passwordProblem, passwordRulesText } from "@/app/lib/password-rules";
import { useChef } from "../SecondChefProvider";
import AccountSettings from "./AccountSettings";

type Mode = "login" | "register";
const accountPhoto = photoFor("Pirított fésűkagyló karfiolpürével");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Client-side checks mirror app/lib/auth.ts; the server repeats them and has the final word. */
function validate(mode: Mode, email: string, password: string, confirm: string) {
  if (!emailPattern.test(email.trim())) return "Adj meg egy érvényes e-mail-címet.";
  if (mode === "login") return password ? null : "Add meg a jelszavad.";
  const problem = passwordProblem(password);
  if (problem) return problem;
  if (password !== confirm) return "A két jelszó nem egyezik.";
  return null;
}

export default function AccountView() {
  const { account, authenticate, logout, saving, loading, data, pantry, favorites, route } = useChef();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const ids = useId();
  useEffect(() => {
    if (route !== "account") {
      setPassword("");
      setConfirm("");
      setMessage("");
    }
  }, [route]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = validate(mode, email, password, confirm);
    if (problem) {
      setMessage(problem);
      return;
    }
    setMessage("");
    const failure = await authenticate(mode, email.trim(), password);
    if (failure) {
      setMessage(failure);
      return;
    }
    setPassword("");
    setConfirm("");
    window.location.hash = "discover";
  }
  function switchMode(next: Mode) {
    setMode(next);
    setMessage("");
    setConfirm("");
  }

  const strength = [
    password.length >= passwordMinLength,
    /[A-Za-zÀ-ž]/.test(password) && /\d/.test(password),
    password.length >= 14 && !isCommonPassword(password),
  ];
  const excluded = data?.profile.allergyIds.length ?? 0;

  return (
    <div className="ac">
      <figure className="ac__media">
        <img src={accountPhoto.image} alt="Pirított fésűkagyló karfiolpürével" />
        <figcaption className="ac__media-copy">
          <p className="ed-kicker">Second Chef fiók</p>
          <p className="ac__media-title">Saját kamra, saját ízlés.</p>
          <ul>
            <li>A kamrád és az allergiáid csak a te ajánlataidat alakítják.</li>
            <li>A makrócéljaid alapján rangsoroljuk a recepteket.</li>
            <li>Bármelyik eszközről ugyanott folytatod.</li>
          </ul>
          <small>Fotó: {accountPhoto.artist} / Unsplash</small>
        </figcaption>
      </figure>

      <div className="ac__panel">
        {account ? (
          <section className="ac__card" aria-labelledby={`${ids}-signed-in`}>
            <p className="ed-kicker">Bejelentkezve</p>
            <h1 id={`${ids}-signed-in`} className="ac__title">Szia!</h1>
            <p className="ac__lede">Ezzel a fiókkal vagy bent: <strong>{account.email}</strong></p>
            <dl className="ed-summary ac__facts">
              <div><dt>Kamra</dt><dd>{pantry.length} alapanyag</dd></div>
              <div><dt>Kizárt allergén</dt><dd>{excluded}</dd></div>
              <div><dt>Kedvenc kategória</dt><dd>{data?.profile.preference || "Bármelyik"}</dd></div>
            </dl>
            <div className="ac__actions">
              <a className="ed-button" href="#pantry">Kamrám</a>
              <a className="ed-button ed-button--ghost" href="#profile">Profil beállítása</a>
            </div>
            <button type="button" className="ed-link ac__logout" disabled={saving} onClick={() => void logout()}>
              {saving ? "Kijelentkezés…" : "Kijelentkezés"}
            </button>
            <p className="ed-muted ac__note">A {favorites.length} kedvenced és a bevásárlólistád a fiókodban van, bármelyik eszközről eléred.</p>
            <AccountSettings demo={account.demo} />
          </section>
        ) : (
          <section className="ac__card">
            <p className="ed-kicker">Fiók</p>
            <h1 className="ac__title">{mode === "login" ? "Üdv újra." : "Kezdjük el."}</h1>
            <div className="ac__tabs" role="tablist" aria-label="Bejelentkezés vagy regisztráció">
              {(["login", "register"] as const).map(tab => (
                <button key={tab} type="button" role="tab" id={`${ids}-tab-${tab}`} aria-selected={mode === tab}
                  aria-controls={`${ids}-panel`} tabIndex={mode === tab ? 0 : -1}
                  className={mode === tab ? "active" : ""}
                  onClick={() => switchMode(tab)}
                  onKeyDown={event => {
                    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                      const next = tab === "login" ? "register" : "login";
                      switchMode(next);
                      document.getElementById(`${ids}-tab-${next}`)?.focus();
                    }
                  }}>
                  {tab === "login" ? "Bejelentkezés" : "Regisztráció"}
                </button>
              ))}
            </div>
            <form id={`${ids}-panel`} role="tabpanel" aria-labelledby={`${ids}-tab-${mode}`} className="ac__form"
              onSubmit={submit} noValidate>
              <label className="ed-field">E-mail-cím
                <input type="email" name="email" autoComplete={mode === "login" ? "username" : "email"} inputMode="email"
                  required value={email} onChange={event => setEmail(event.target.value)} placeholder="nev@pelda.hu" />
              </label>
              <label className="ed-field">Jelszó
                <span className="ac__password">
                  <input type={showPassword ? "text" : "password"} name="password" required
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    aria-describedby={mode === "register" ? `${ids}-rules` : undefined}
                    value={password} onChange={event => setPassword(event.target.value)} />
                  <button type="button" onClick={() => setShowPassword(value => !value)}
                    aria-pressed={showPassword} aria-label={showPassword ? "Jelszó elrejtése" : "Jelszó megjelenítése"}>
                    {showPassword ? "Elrejt" : "Mutat"}
                  </button>
                </span>
              </label>
              {mode === "register" && (
                <>
                  <div className="ac__strength" aria-hidden="true">
                    {strength.map((ok, index) => <i key={index} className={ok ? "on" : ""} />)}
                  </div>
                  <p id={`${ids}-rules`} className="ac__rules">{passwordRulesText}</p>
                  <label className="ed-field">Jelszó még egyszer
                    <input type={showPassword ? "text" : "password"} name="confirm" required autoComplete="new-password"
                      value={confirm} onChange={event => setConfirm(event.target.value)} />
                  </label>
                </>
              )}
              {mode === "register" && (
                <p className="ac__rules">
                  A regisztrációval elfogadod, hogy a fiókod adatait az <a href="#privacy">adatkezelési tájékoztató</a> szerint
                  kezeljük. Csak a bejelentkezéshez szükséges sütit használjuk.
                </p>
              )}
              {message && <p className="ac__error" role="alert">{message}</p>}
              <button type="submit" className="ed-button ac__submit" disabled={saving || loading}>
                {saving ? "Egy pillanat…" : mode === "login" ? "Bejelentkezés" : "Fiók létrehozása"}
              </button>
              <p className="ac__switch">
                {mode === "login" ? "Még nincs fiókod? " : "Van már fiókod? "}
                <button type="button" className="ed-link" onClick={() => switchMode(mode === "login" ? "register" : "login")}>
                  {mode === "login" ? "Regisztrálj" : "Jelentkezz be"}
                </button>
              </p>
            </form>
            <p className="ed-muted ac__note">
              Bejelentkezés nélkül csak böngészhetsz: a kamra és a profil a közös bemutatófiókból látszik.
              A kedvenceid és a bevásárlólistád addig ebben a böngészőben maradnak, belépéskor átkerülnek a fiókodba.
              Az új fiók üres kamrával és alapértelmezett makrócélokkal indul.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
