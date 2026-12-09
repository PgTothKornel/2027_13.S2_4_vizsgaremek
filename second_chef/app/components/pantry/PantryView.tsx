"use client";

import { useState, type FormEvent } from "react";
import { categories, type PantryItem } from "@/app/lib/demo-data";
import { pantryNoteMaxLength } from "@/app/lib/chef-input";
import { expiringItems, expiryLabel, expiryStatus, localIsoDate } from "@/app/lib/pantry-dates";
import { photoFor } from "@/app/lib/issue-data";
import { useChef } from "../SecondChefProvider";
import Modal from "../Modal";
import { EmptyState, RecipeLine, SideBlock, ViewOpener } from "../app/Editorial";

const pantryPhoto = photoFor("Pesto genovese friss bazsalikommal");
const pantryUnits = ["db", "g", "kg", "ml", "csomag"];

/** What the pantry modal edits: a new item, or an existing one (ingredient fixed). */
type Editing = { mode: "add" } | { mode: "edit"; item: PantryItem };

/** Request body for an existing item; falls back to valid unit/category values for legacy rows. */
function itemBody(item: PantryItem, changes: Partial<PantryItem> = {}) {
  const next = { ...item, ...changes };
  return {
    ingredientId: next.id,
    qty: next.qty,
    unit: next.unit === "" || pantryUnits.includes(next.unit) ? next.unit : "db",
    category: categories.includes(next.category) ? next.category : "Egyéb",
    expires: next.expires,
    note: next.note,
  };
}

function itemMeta(item: PantryItem, today: string) {
  if (item.qty === 0) return "Elfogyott";
  const status = expiryStatus(item, today);
  const parts = [
    status && status !== "ok" ? expiryLabel(item.expires!, today) : item.expires ? `lejár: ${item.expires.replaceAll("-", ". ")}.` : "",
    item.note,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : item.qty === null ? "Mennyiség nincs megadva" : "Készleten";
}

export default function PantryView() {
  const { pantry, recipes, data: chefData, addPantry, removePantry, saving, loading, error, canEdit } = useChef();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Editing | null>(null);
  const today = localIsoDate();
  const expiring = expiringItems(pantry, today);
  const inStock = pantry.filter(item => item.qty !== 0).length;
  const groups = pantry
    .filter((item) =>
      item.name.toLocaleLowerCase("hu").includes(query.toLocaleLowerCase("hu")),
    )
    .reduce<Record<string, PantryItem[]>>((result, item) => {
      (result[item.category] ??= []).push(item);
      return result;
    }, {});
  const shelves = Object.entries(
    pantry.reduce<Record<string, number>>((result, item) => {
      result[item.category] = (result[item.category] ?? 0) + 1;
      return result;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const largestShelf = Math.max(1, ...shelves.map(([, count]) => count));
  const cookNow = [...recipes].filter(recipe => recipe.match > 0).sort((a, b) => b.match - a.match).slice(0, 4);
  const halfway = recipes.filter(recipe => recipe.match >= 50).length;
  async function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const ingredientId = Number(data.get('ingredientId'));
    const quantity = String(data.get("qty") ?? "");
    const saved = await addPantry({
        ingredientId,
        qty: quantity ? Number(quantity) : null,
        unit: String(data.get("unit")),
        category: String(data.get("category")),
        expires: String(data.get("expires") ?? "") || null,
        note: String(data.get("note") ?? ""),
    });
    if (saved) { form.reset(); setEditing(null); }
  }
  const editable = !loading && !saving && !!chefData && canEdit;
  const editingItem = editing?.mode === "edit" ? editing.item : null;
  const addButton = (
    <button type="button" className="ed-button" disabled={!editable} onClick={() => setEditing({ mode: "add" })}>
      + Alapanyag
    </button>
  );
  return (
    <>
      <ViewOpener
        kicker="Ami már megvan"
        title="Kamrám"
        dek="Innen indul minden ajánlat. Minél pontosabb a polc, annál jobban illenek a receptek."
        stats={[
          { value: chefData ? inStock : "—", label: "alapanyag készleten" },
          { value: chefData ? shelves.length : "—", label: "polc" },
          { value: chefData ? halfway : "—", label: "recept félig kész" },
        ]}
        photo={pantryPhoto}
        photoAlt="Friss bazsalikom, fenyőmag és parmezán a pestóhoz"
        actions={addButton}
        editable
      />
      <div className="ed-wrap ed-body ed-split">
        <div className="ed-split__main">
          {loading && <p role="status" className="ed-loading">Kamra betöltése…</p>}
          <div className="ed-search-row">
            <input
              type="search"
              aria-label="Keresés a kamrában"
              placeholder="Keresés a kamrában…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {/* Photo recognition is phase 2 of the specification: shown as upcoming, not as a working control. */}
            <button type="button" className="ed-button ed-button--ghost" disabled
              title="A fotóról történő alapanyag-felismerés a következő fejlesztési szakaszban érkezik.">
              ▣ Fotó elemzése <small className="ed-soon">hamarosan</small>
            </button>
          </div>
          <div className="ed-shelves">
            {Object.entries(groups).map(([category, items]) => (
              <section className="ed-shelf" key={category}>
                <h2>{category}<span>{items.length}</span></h2>
                <ul>
                  {items.map((item) => {
                    const status = expiryStatus(item, today);
                    return (
                      <li key={item.id} className={item.qty === 0 ? "is-used-up" : status ? `is-${status}` : undefined}>
                        <button type="button" className="ed-shelf__item" disabled={!editable}
                          aria-label={`${item.name} szerkesztése`} onClick={() => setEditing({ mode: "edit", item })}>
                          <strong>{item.name}</strong>
                          <small>{itemMeta(item, today)}</small>
                        </button>
                        <span className="ed-shelf__qty">{item.qty === 0 || item.qty === null ? "—" : `${item.qty} ${item.unit}`.trim()}</span>
                        {item.qty === 0 ? (
                          <button type="button" className="ed-shelf__used" disabled={!editable}
                            aria-label={`${item.name}: pótolva`} onClick={() => setEditing({ mode: "edit", item })}>Pótolva</button>
                        ) : (
                          <button type="button" className="ed-shelf__used" disabled={!editable}
                            aria-label={`${item.name}: elfogyott`}
                            onClick={() => void addPantry(itemBody(item, { qty: 0 }))}>Elfogyott</button>
                        )}
                        <button type="button" aria-label={`${item.name} törlése`} disabled={!editable}
                          onClick={() => void removePantry(item.id)}>×</button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
          {!loading && !Object.keys(groups).length && (
            error ? (
              <EmptyState mark="⌁" title="A kamra most nem érhető el.">
                <p>A kamra tartalma az adatbázisban van. Amint újra elérhető, itt jelennek meg a polcaid.</p>
              </EmptyState>
            ) : query ? (
              <EmptyState mark="⌕" title="Nincs ilyen a polcon."
                actions={<button type="button" className="ed-button ed-button--ghost" onClick={() => setQuery("")}>Keresés törlése</button>}>
                <p>Próbálj más kifejezést, vagy add hozzá alapanyagként.</p>
              </EmptyState>
            ) : (
              <EmptyState mark="▦" title="Üres a kamra." actions={addButton}>
                <p>Kezdd azzal, ami biztosan otthon van: tojás, hagyma, vaj, rizs. Már pár alapanyagból is lesz ajánlat.</p>
              </EmptyState>
            )
          )}
        </div>
        <aside className="ed-split__aside" aria-label="Kamra összefoglaló">
          {expiring.length > 0 && (
            <SideBlock title="Hamarosan lejár">
              <ul className="ed-expiring">
                {expiring.map(item => (
                  <li key={item.id} className={`is-${expiryStatus(item, today)}`}>
                    <span>{item.name}</span>
                    <strong>{expiryLabel(item.expires!, today)}</strong>
                  </li>
                ))}
              </ul>
              <p className="ed-muted">Az ajánlatok között előre kerülnek azok a receptek, amelyek ezeket használják fel.</p>
            </SideBlock>
          )}
          <SideBlock title="Ebből most főzhetsz">
            {cookNow.length ? (
              <ul className="ed-lines">{cookNow.map(recipe => <RecipeLine key={recipe.id} recipe={recipe} />)}</ul>
            ) : (
              <p className="ed-muted">{chefData ? "Adj hozzá alapanyagot, és itt jelennek meg a legjobban illő receptek." : "Az ajánlatok az adatbázisból érkeznek."}</p>
            )}
            <a className="ed-link" href="#discover">Összes ajánlat</a>
          </SideBlock>
          {shelves.length > 0 && (
            <SideBlock title="Polcok">
              <ul className="ed-bars">
                {shelves.map(([name, count]) => (
                  <li key={name}>
                    <span>{name}</span>
                    <span className="ed-bars__track"><i style={{ width: `${(count / largestShelf) * 100}%` }} /></span>
                    <strong>{count}</strong>
                  </li>
                ))}
              </ul>
            </SideBlock>
          )}
          <SideBlock title="Jó tudni">
            <p className="ed-muted">A só, a bors és az olaj alapnak számít, nem kell felvenned. A mennyiségek a te jegyzeteid: az egyezés csak azt nézi, megvan-e az alapanyag.</p>
          </SideBlock>
        </aside>
      </div>
      <Modal
        open={editing !== null}
        onClose={() => { if (!saving) setEditing(null); }}
        label={editingItem ? `${editingItem.name} szerkesztése` : "Alapanyag hozzáadása"}
        small
      >
        <h2>{editingItem ? editingItem.name : "Alapanyag hozzáadása"}</h2>
        {/* key: a fresh form (and defaults) for every item that is opened */}
        <form onSubmit={addItem} key={editingItem?.id ?? "new"}>
          {editingItem ? (
            <input type="hidden" name="ingredientId" value={editingItem.id} />
          ) : (
            <label>
              Név
              <select name="ingredientId" required defaultValue="">
                <option value="" disabled>Válassz alapanyagot…</option>
                {chefData?.ingredients.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
          )}
          <div className="form-row grid grid-cols-2 gap-3 max-[680px]:grid-cols-1">
            <label>
              Mennyiség
              <input
                name="qty"
                type="number"
                min="0"
                step="0.1"
                placeholder="2"
                defaultValue={editingItem?.qty === 0 ? "" : editingItem?.qty ?? ""}
              />
            </label>
            <label>
              Egység
              <select name="unit" defaultValue={editingItem?.unit || "db"}>
                {pantryUnits.map((unit) => (
                  <option key={unit}>{unit}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Kategória
            <select name="category" defaultValue={editingItem ? itemBody(editingItem).category : categories[0]}>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>
          <div className="form-row grid grid-cols-2 gap-3 max-[680px]:grid-cols-1">
            <label>
              Lejárat <small>(nem kötelező)</small>
              <input name="expires" type="date" min="2000-01-01" max="2100-12-31" defaultValue={editingItem?.expires ?? ""} />
            </label>
            <label>
              Megjegyzés <small>(nem kötelező)</small>
              <input name="note" type="text" maxLength={pantryNoteMaxLength} placeholder="pl. felbontva, fagyasztóban"
                defaultValue={editingItem?.note ?? ""} />
            </label>
          </div>
          <button disabled={saving || loading} className="ed-button" type="submit">
            {saving ? 'Mentés…' : editingItem ? 'Változások mentése' : 'Mentés a kamrába'}
          </button>
        </form>
      </Modal>
    </>
  );
}
