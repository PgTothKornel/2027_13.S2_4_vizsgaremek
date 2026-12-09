"use client";

// Signed-in account settings: password change, own-data download and account deletion.
// Every step is checked again on the server (app/lib/chef-api.ts), which has the final word.
import { useEffect, useId, useState, type FormEvent } from "react";
import { readApiResponse } from "@/app/lib/api-response";
import { passwordProblem, passwordRulesText } from "@/app/lib/password-rules";
import { useChef } from "../SecondChefProvider";

async function send(path: string, method: string, body: unknown) {
  const response = await fetch(`/api/chef/${path}`, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  await readApiResponse<{ ok: boolean }>(response);
}

export default function AccountSettings({ demo }: { demo: boolean }) {
  const { route, refresh, notify } = useChef();
  const ids = useId();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteMessage, setDeleteMessage] = useState("");
  const [busy, setBusy] = useState<"password" | "delete" | null>(null);

  useEffect(() => {
    if (route !== "account") {
      setCurrent(""); setNext(""); setConfirm(""); setDeletePassword("");
      setPasswordMessage(""); setDeleteMessage("");
    }
  }, [route]);

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = !current ? "Add meg a jelenlegi jelszavad."
      : passwordProblem(next) ?? (next !== confirm ? "A két új jelszó nem egyezik."
        : next === current ? "Az új jelszó nem lehet ugyanaz, mint a régi." : null);
    if (problem) { setPasswordMessage(problem); return; }
    setBusy("password");
    setPasswordMessage("");
    try {
      await send("auth/password", "POST", { currentPassword: current, newPassword: next });
      setCurrent(""); setNext(""); setConfirm("");
      notify("A jelszavad megváltozott.");
    } catch (cause) {
      setPasswordMessage(cause instanceof Error ? cause.message : "Nem sikerült a jelszócsere.");
    } finally { setBusy(null); }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!deletePassword) { setDeleteMessage("A törléshez add meg a jelszavad."); return; }
    setBusy("delete");
    setDeleteMessage("");
    try {
      await send("account", "DELETE", { password: deletePassword });
      setDeletePassword("");
      await refresh();
      notify("A fiókodat és minden adatát töröltük.");
      window.location.hash = "home";
    } catch (cause) {
      setDeleteMessage(cause instanceof Error ? cause.message : "Nem sikerült törölni a fiókot.");
    } finally { setBusy(null); }
  }

  return (
    <div className="ac__settings">
      <h2 className="ac__settings-title">Fiókbeállítások</h2>

      <details className="ac__section">
        <summary>Jelszó módosítása</summary>
        {demo ? (
          <p className="ed-muted">Ez a közös bemutatófiók, a jelszava nem módosítható.</p>
        ) : (
          <form className="ac__form" onSubmit={changePassword} noValidate>
            <label className="ed-field">Jelenlegi jelszó
              <input type="password" name="current-password" autoComplete="current-password" required
                value={current} onChange={event => setCurrent(event.target.value)} />
            </label>
            <label className="ed-field">Új jelszó
              <input type="password" name="new-password" autoComplete="new-password" required
                aria-describedby={`${ids}-rules`} value={next} onChange={event => setNext(event.target.value)} />
            </label>
            <p id={`${ids}-rules`} className="ac__rules">{passwordRulesText}</p>
            <label className="ed-field">Új jelszó még egyszer
              <input type="password" name="confirm-password" autoComplete="new-password" required
                value={confirm} onChange={event => setConfirm(event.target.value)} />
            </label>
            {passwordMessage && <p className="ac__error" role="alert">{passwordMessage}</p>}
            <button type="submit" className="ed-button" disabled={busy !== null}>
              {busy === "password" ? "Mentés…" : "Jelszó módosítása"}
            </button>
          </form>
        )}
      </details>

      <details className="ac__section">
        <summary>Saját adataim</summary>
        <p className="ed-muted">
          Letöltheted mindazt, amit a fiókodról tárolunk (kamra, profil, kedvencek, bevásárlólista, értékelések),
          géppel olvasható JSON-fájlban. A jelszavad nincs benne.
        </p>
        <div className="ac__actions">
          <a className="ed-button ed-button--ghost" href="/api/chef/account/export" download>Saját adataim letöltése</a>
          <a className="ed-link" href="#privacy">Adatkezelési tájékoztató</a>
        </div>
      </details>

      <details className="ac__section ac__section--danger">
        <summary>Fiók törlése</summary>
        {demo ? (
          <p className="ed-muted">Ez a közös bemutatófiók, nem törölhető.</p>
        ) : (
          <form className="ac__form" onSubmit={deleteAccount} noValidate>
            <p className="ed-muted" id={`${ids}-delete-note`}>
              A törlés végleges: a kamrád, a profilod, a kedvenceid, a bevásárlólistád és az értékeléseid is törlődnek,
              és nem állíthatók vissza. Előtte érdemes letöltened az adataidat.
            </p>
            <label className="ed-field">Jelszó a megerősítéshez
              <input type="password" name="delete-password" autoComplete="current-password" required
                aria-describedby={`${ids}-delete-note`}
                value={deletePassword} onChange={event => setDeletePassword(event.target.value)} />
            </label>
            {deleteMessage && <p className="ac__error" role="alert">{deleteMessage}</p>}
            <button type="submit" className="ed-button ac__danger" disabled={busy !== null}>
              {busy === "delete" ? "Törlés…" : "Fiók végleges törlése"}
            </button>
          </form>
        )}
      </details>
    </div>
  );
}
